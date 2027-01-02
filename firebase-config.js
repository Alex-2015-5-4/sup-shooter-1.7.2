/* =====================================================================
   SUP:RUST — ядро проекта.
   Подключение Firebase (App / Auth / Firestore) + общие функции,
   которыми пользуются: игра (index.html), админка (admin.html) и бот (bot.js).

   ВАЖНО: сюда впиши конфиг СВОЕГО проекта Firebase (см. README.md, шаг 4).
   ===================================================================== */
(function (global) {
  'use strict';

  /* -------- 1. КОНФИГ ПРОЕКТА (замени на свой) -------- */
  const SUP_CONFIG = {
    firebaseConfig: {
      apiKey: "ВСТАВЬ_API_KEY",
      authDomain: "ВСТАВЬ.firebaseapp.com",
      projectId: "ВСТАВЬ_PROJECT_ID",
      storageBucket: "ВСТАВЬ.appspot.com",
      messagingSenderId: "ВСТАВЬ_SENDER_ID",
      appId: "ВСТАВЬ_APP_ID"
    },

    /* Пароль администратора (отдельный от паролей игроков!).
       По умолчанию — заданный. Можно вместо открытого пароля задать
       adminPasswordHash = sha256("пароль") — тогда открытый не нужен. */
    adminPassword: "spen2l&n4co^O@_Br_O&",
    adminPasswordHash: "",            // hex sha-256, если задан — используется он

    /* Главный админ. Его никнейм всегда в списке админов. */
    mainAdminNick: "Alex5.4",

    /* Соль, которой «добиваем» пароль игрока до требований Firebase Auth (мин. 6).
       Сами игроки при этом вводят пароль от 4 символов. Менять не обязательно. */
    passwordSalt: "::sup-rust-v1::",

    /* Коллекции Firestore */
    collections: {
      users: "users",
      nickIndex: "nickIndex",
      phoneIndex: "phoneIndex",
      admins: "admins",
      config: "config",
      chats: "chats",
      reports: "reports"
    }
  };

  global.SUP_CONFIG = SUP_CONFIG;

  /* -------- 2. ИНИЦИАЛИЗАЦИЯ FIREBASE (compat SDK) -------- */
  const FV_VER = "10.12.0";
  let _readyResolve, _readyReject;
  const readyPromise = new Promise((res, rej) => { _readyResolve = res; _readyReject = rej; });

  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.async = true;
      s.onload = res; s.onerror = () => rej(new Error("Не загрузился " + src));
      document.head.appendChild(s);
    });
  }

  async function boot() {
    const base = "https://www.gstatic.com/firebasejs/" + FV_VER + "/";
    try {
      if (!global.firebase) {
        await loadScript(base + "firebase-app-compat.js");
        await loadScript(base + "firebase-auth-compat.js");
        await loadScript(base + "firebase-firestore-compat.js");
      }
      if (!firebase.apps.length) firebase.initializeApp(SUP_CONFIG.firebaseConfig);
      global.SUP.app = firebase.app();
      global.SUP.auth = firebase.auth();
      global.SUP.db = firebase.firestore();
      global.SUP.fv = firebase.firestore.FieldValue;
      global.SUP.ts = firebase.firestore.Timestamp;
      // Оффлайн-кэш, чтобы админка/игра работали стабильнее
      try { await global.SUP.db.enablePersistence({ synchronizeTabs: true }); } catch (e) {}
      _readyResolve(global.SUP);
    } catch (e) {
      console.error("[SUP] Ошибка инициализации Firebase:", e);
      _readyReject(e);
    }
  }

  /* -------- 3. УТИЛИТЫ -------- */
  const C = SUP_CONFIG.collections;

  const SUP = {
    CONFIG: SUP_CONFIG,
    C: C,
    ready: readyPromise,

    /* ник -> нормализованный ключ */
    normNick(n) { return String(n || "").trim().toLowerCase(); },

    /* синтетический email для Firebase Auth: nick@suprust.local */
    nickEmail(n) { return this.normNick(n) + "@suprust.local"; },

    /* телефон -> ключ (только цифры, ведущая 7/8 нормализуется в 7) */
    phoneKey(p) {
      let d = String(p || "").replace(/\D/g, "");
      if (d.length === 11 && d[0] === "8") d = "7" + d.slice(1);
      if (d.length === 10) d = "7" + d;
      return d;
    },

    /* «добивка» пароля до требований Firebase Auth */
    pwd(raw) { return String(raw) + SUP_CONFIG.passwordSalt; },

    /* sha-256 (hex) через WebCrypto */
    async sha256(str) {
      const buf = new TextEncoder().encode(str);
      const h = await crypto.subtle.digest("SHA-256", buf);
      return Array.from(new Uint8Array(h)).map(b => b.toString(16).padStart(2, "0")).join("");
    },

    /* проверка пароля администратора */
    async checkAdminPassword(raw) {
      const cfg = SUP_CONFIG;
      if (cfg.adminPasswordHash) {
        const h = await this.sha256(String(raw));
        return h === cfg.adminPasswordHash.toLowerCase();
      }
      return String(raw) === cfg.adminPassword;
    },

    isMainAdminNick(nick) { return this.normNick(nick) === this.normNick(SUP_CONFIG.mainAdminNick); },

    /* короткая утилита: серверный timestamp */
    now() { return firebase.firestore.FieldValue.serverTimestamp(); },

    /* длительность банов */
    BAN_PRESETS: [
      { key: "4h", label: "4 часа", ms: 4 * 3600 * 1000 },
      { key: "8h", label: "8 часов", ms: 8 * 3600 * 1000 },
      { key: "24h", label: "24 часа", ms: 24 * 3600 * 1000 },
      { key: "3d", label: "3 дня", ms: 3 * 864e5 },
      { key: "1w", label: "Неделя", ms: 7 * 864e5 },
      { key: "3w", label: "3 недели", ms: 21 * 864e5 },
      { key: "1m", label: "Месяц", ms: 30 * 864e5 },
      { key: "1y", label: "Год", ms: 365 * 864e5 },
      { key: "forever", label: "Навсегда", ms: null }
    ],

    banLabel(ban) {
      if (!ban || (!ban.forever && (!ban.until || ban.until < Date.now()))) return null;
      if (ban.forever) return "Навсегда";
      const ms = ban.until - Date.now();
      const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 3600000), m = Math.floor((ms % 3600000) / 60000);
      if (d > 0) return d + " дн " + h + " ч";
      if (h > 0) return h + " ч " + m + " мин";
      return Math.max(1, m) + " мин";
    },

    isBanned(ban) {
      if (!ban) return false;
      if (ban.forever) return true;
      return ban.until && ban.until > Date.now();
    }
  };

  global.SUP = SUP;

  /* -------- 4. ОБЩИЕ ХЕЛПЕРЫ ДАННЫХ -------- */
  SUP.data = {
    /* профиль пользователя по uid */
    async getUser(uid) {
      const d = await SUP.db.collection(C.users).doc(uid).get();
      return d.exists ? Object.assign({ uid: d.id }, d.data()) : null;
    },

    /* профиль по никнейму (через индекс) */
    async getUserByNick(nick) {
      const idx = await SUP.db.collection(C.nickIndex).doc(SUP.normNick(nick)).get();
      if (!idx.exists) return null;
      return this.getUser(idx.data().uid);
    },

    /* профиль по телефону (через индекс) */
    async getUserByPhone(phone) {
      const idx = await SUP.db.collection(C.phoneIndex).doc(SUP.phoneKey(phone)).get();
      if (!idx.exists) return null;
      return this.getUser(idx.data().uid);
    },

    /* список админов (uid[]) */
    async getAdminUids() {
      const snap = await SUP.db.collection(C.admins).get();
      const set = {};
      snap.forEach(d => { set[d.id] = d.data(); });
      return set;
    },

    /* является ли uid админом (учитывая главного админа по нику) */
    async isAdmin(uid, nick) {
      if (SUP.isMainAdminNick(nick)) return true;
      const d = await SUP.db.collection(C.admins).doc(uid).get();
      return d.exists;
    },

    /* пометить онлайн/оффлайн + обновить lastSeen */
    async setPresence(uid, online) {
      try {
        await SUP.db.collection(C.users).doc(uid).set(
          { online: !!online, lastSeen: Date.now() },
          { merge: true }
        );
      } catch (e) {}
    },

    /* выдать/снять бан */
    async setBan(uid, ban) {
      await SUP.db.collection(C.users).doc(uid).set({ ban: ban }, { merge: true });
    },

    /* изменить игровую валюту (silver) на delta */
    async addCurrency(uid, delta) {
      await SUP.db.collection(C.users).doc(uid).set(
        { currency: SUP.fv.increment(delta) },
        { merge: true }
      );
    },

    /* отправить сообщение в чат с игроком */
    async sendChat(uid, from, text, adminNick) {
      await SUP.db.collection(C.chats).doc(uid).collection("messages").add({
        from: from, text: String(text).slice(0, 1000), adminNick: adminNick || null, at: Date.now()
      });
      await SUP.db.collection(C.chats).doc(uid).set(
        { lastMessage: String(text).slice(0, 120), lastAt: Date.now(), lastFrom: from },
        { merge: true }
      );
    }
  };

  boot();

})(window);
