/* =====================================================================
   SUP:RUST — модуль авторизации (регистрация / вход / капча / бан).
   Подключается в index.html. Рисует экран внутри #authScreen.

   Контракт с игрой (её код должен предоставить объект):
     window.SUPGame = {
       onAuthReady(profile, user) {...},   // успешный вход/регистрация
       onLogout() {...}                    // выход / нет сессии
     }
   ===================================================================== */
(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const state = { user: null, profile: null, admin: false, captcha: null, submitting: false };

  /* ---------- КАПЧА ---------- */
  const CAPTCHA_TARGETS = [
    { sym: "❄", name: "снежинки" },
    { sym: "🎯", name: "мишени" },
    { sym: "💣", name: "бомбы" },
    { sym: "🔫", name: "пистолеты" },
    { sym: "🗡", name: "ножи" },
    { sym: "⭐", name: "звёзды" }
  ];
  const CAPTCHA_DISTRACT = ["🍔", "🚗", "🌳", "🐟", "🎈", "🍕", "🐶", "⚽", "🌵", "📦", "🎸", "🍎", "🧊", "🔔", "🦴", "🪓"];

  function buildCaptcha() {
    const target = CAPTCHA_TARGETS[Math.floor(Math.random() * CAPTCHA_TARGETS.length)];
    const cells = new Array(9).fill(null);
    const nTarget = 2 + Math.floor(Math.random() * 3); // 2..4
    const positions = [0,1,2,3,4,5,6,7,8].sort(() => Math.random() - 0.5);
    const targetPos = {};
    for (let i = 0; i < nTarget; i++) { cells[positions[i]] = target.sym; targetPos[positions[i]] = true; }
    const used = new Set();
    for (let i = 0; i < 9; i++) {
      if (cells[i]) continue;
      let d;
      do { d = CAPTCHA_DISTRACT[Math.floor(Math.random() * CAPTCHA_DISTRACT.length)]; }
      while (used.has(d) && used.size < CAPTCHA_DISTRACT.length);
      used.add(d); cells[i] = d;
    }
    state.captcha = { target, cells, targetPos, selected: new Set() };
    renderCaptcha();
  }

  function renderCaptcha() {
    const c = state.captcha; if (!c) return;
    const grid = $("captchaGrid"); if (!grid) return;
    $("captchaTitle").innerHTML = "🎯 ОТМЕТЬТЕ ВСЕ КЛЕТКИ: <b style='color:var(--gold)'>" + c.target.name + " " + c.target.sym + "</b>";
    grid.innerHTML = "";
    c.cells.forEach((sym, i) => {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "captcha-cell" + (c.selected.has(i) ? " selected" : "");
      cell.innerHTML = "<canvas width='80' height='80'></canvas><span class='check'>✓</span>";
      drawCaptchaCell(cell.querySelector("canvas"), sym, i);
      cell.addEventListener("click", () => {
        if (c.selected.has(i)) c.selected.delete(i); else c.selected.add(i);
        cell.classList.toggle("selected");
      });
      grid.appendChild(cell);
    });
  }

  function drawCaptchaCell(cv, sym, seed) {
    const x = cv.getContext("2d");
    const hue = (seed * 53 + 20) % 360;
    const g = x.createLinearGradient(0, 0, 80, 80);
    g.addColorStop(0, "hsl(" + hue + ",35%,22%)");
    g.addColorStop(1, "hsl(" + ((hue + 40) % 360) + ",40%,13%)");
    x.fillStyle = g; x.fillRect(0, 0, 80, 80);
    for (let i = 0; i < 14; i++) {
      x.strokeStyle = "hsla(" + ((hue + i * 25) % 360) + ",60%,60%," + (0.05 + Math.random() * 0.12) + ")";
      x.lineWidth = 1 + Math.random() * 2;
      x.beginPath();
      const x0 = Math.random() * 80, y0 = Math.random() * 80;
      x.moveTo(x0, y0);
      x.lineTo(x0 + (Math.random() - 0.5) * 60, y0 + (Math.random() - 0.5) * 60);
      x.stroke();
    }
    x.font = "40px serif"; x.textAlign = "center"; x.textBaseline = "middle";
    x.save();
    x.translate(40, 42); x.rotate((Math.random() - 0.5) * 0.4);
    x.fillText(sym, 0, 0);
    x.restore();
  }

  function captchaOk() {
    const c = state.captcha; if (!c) return false;
    const need = Object.keys(c.targetPos).length;
    if (c.selected.size !== need) return false;
    for (const k of c.selected) if (!c.targetPos[k]) return false;
    return true;
  }

  /* ---------- ЭКРАН ---------- */
  function screenHTML() {
    return '' +
    '<div class="auth-logo">' +
      '<div class="l1">SUP·RUST</div>' +
      '<div class="l2">POLYGON <b>//</b> SNOWTALE</div>' +
    '</div>' +
    '<div class="auth-card">' +
      '<div class="auth-tabs">' +
        '<button class="auth-tab sel" data-auth="register">РЕГИСТРАЦИЯ</button>' +
        '<button class="auth-tab" data-auth="login">ВХОД</button>' +
      '</div>' +
      '<div class="auth-body">' +

      /* --- РЕГИСТРАЦИЯ --- */
      '<div class="auth-form active" id="formRegister">' +
        '<div class="field"><label>Никнейм (имя в игре)</label>' +
          '<input type="text" id="rgNick" placeholder="Например: КОБРА-29" maxlength="16" autocomplete="off" spellcheck="false">' +
          '<div class="hint">3–16 символов: буквы, цифры, <b>_ - .</b></div></div>' +
        '<div class="field"><label>Реальное имя</label>' +
          '<input type="text" id="rgName" placeholder="Иван Иванов" maxlength="40" autocomplete="name"></div>' +
        '<div class="field"><label>Номер телефона</label>' +
          '<input type="tel" id="rgPhone" placeholder="+7 (999) 123-45-67" maxlength="20" autocomplete="tel">' +
          '<div class="hint">Нужен для будущего доната и восстановления доступа.</div></div>' +
        '<div class="field"><label>Пароль (мин. 4 символа)</label>' +
          '<div class="pwRow"><input type="password" id="rgPass" placeholder="••••••" maxlength="40" autocomplete="new-password">' +
          '<button type="button" class="pwToggle" data-pw="rgPass">👁</button></div></div>' +
        '<div class="field"><label>Повторите пароль</label>' +
          '<input type="password" id="rgPass2" placeholder="••••••" maxlength="40" autocomplete="new-password"></div>' +
        '<div class="captcha-box">' +
          '<div class="captcha-title" id="captchaTitle">🎯 ЗАГРУЗКА КАПЧИ…</div>' +
          '<div class="captcha-grid" id="captchaGrid"></div>' +
          '<button type="button" class="btn ghost captcha-refresh" id="captchaRefresh">🔄 ДРУГОЕ ЗАДАНИЕ</button>' +
        '</div>' +
        '<button class="btn pri big" id="rgSubmit">✓ ЗАРЕГИСТРИРОВАТЬСЯ</button>' +
        '<div class="status" id="rgStatus"></div>' +
      '</div>' +

      /* --- ВХОД --- */
      '<div class="auth-form" id="formLogin">' +
        '<div class="field"><label>Никнейм или телефон</label>' +
          '<input type="text" id="lgId" placeholder="Ваш ник или +7..." maxlength="20" autocomplete="username"></div>' +
        '<div class="field"><label>Пароль</label>' +
          '<div class="pwRow"><input type="password" id="lgPass" placeholder="••••••" maxlength="40" autocomplete="current-password">' +
          '<button type="button" class="pwToggle" data-pw="lgPass">👁</button></div></div>' +
        '<button class="btn pri big" id="lgSubmit">▶ ВОЙТИ</button>' +
        '<div class="status" id="lgStatus"></div>' +
        '<div class="auth-note">Нет аккаунта? Нажмите вкладку <b>РЕГИСТРАЦИЯ</b> сверху.</div>' +
      '</div>' +

      '</div>' +
    '</div>';
  }

  function status(el, msg, kind) {
    el.textContent = msg || "";
    el.className = "status" + (kind ? " " + kind : "");
  }

  /* ---------- РЕГИСТРАЦИЯ ---------- */
  async function doRegister() {
    if (state.submitting) return;
    const nick = $("rgNick").value.trim();
    const name = $("rgName").value.trim();
    const phone = $("rgPhone").value.trim();
    const pass = $("rgPass").value;
    const pass2 = $("rgPass2").value;
    const st = $("rgStatus");

    if (!/^[A-Za-zА-Яа-я0-9_.\-]{3,16}$/.test(nick)) return status(st, "Никнейм: 3–16 символов (буквы, цифры, _ - .)", "err");
    if (name.length < 2) return status(st, "Введите реальное имя", "err");
    const pk = SUP.phoneKey(phone);
    if (pk.length !== 11) return status(st, "Введите корректный номер телефона", "err");
    if (pass.length < 4) return status(st, "Пароль должен быть минимум 4 символа", "err");
    if (pass !== pass2) return status(st, "Пароли не совпадают", "err");
    if (!captchaOk()) return status(st, "Капча не пройдена — отметьте нужные клетки", "err");

    state.submitting = true; status(st, "Проверка данных…");
    try {
      const nickKey = SUP.normNick(nick);
      const nickDoc = await SUP.db.collection(SUP.C.nickIndex).doc(nickKey).get();
      if (nickDoc.exists) { state.submitting = false; return status(st, "Этот никнейм уже занят", "err"); }
      const phoneDoc = await SUP.db.collection(SUP.C.phoneIndex).doc(pk).get();
      if (phoneDoc.exists) { state.submitting = false; return status(st, "Этот телефон уже зарегистрирован", "err"); }

      status(st, "Создание аккаунта…");
      const cred = await SUP.auth.createUserWithEmailAndPassword(SUP.nickEmail(nick), SUP.pwd(pass));
      const uid = cred.user.uid;

      await SUP.db.collection(SUP.C.nickIndex).doc(nickKey).set({ uid, nick });
      await SUP.db.collection(SUP.C.phoneIndex).doc(pk).set({ uid, phone });
      await SUP.db.collection(SUP.C.users).doc(uid).set({
        uid, nickname: nick, nickname_lc: nickKey, realName: name, phone,
        role: "player", currency: 0,
        stats: { matches: 0, wins: 0, kills: 0, deaths: 0 },
        ban: { until: null, forever: false, reason: "", by: "", at: 0 },
        online: true, createdAt: Date.now(), lastSeen: Date.now()
      });

      // Главный админ сам попадает в реестр админов
      if (SUP.isMainAdminNick(nick)) {
        try { await SUP.db.collection(SUP.C.admins).doc(uid).set({ nickname: nick, main: true, addedAt: Date.now() }); } catch (e) {}
      }

      status(st, "Готово! Входим…", "ok");
      // onAuthStateChanged подхватит дальше
    } catch (e) {
      state.submitting = false;
      let m = "Ошибка регистрации";
      if (e && e.code === "auth/email-already-in-use") m = "Этот никнейм уже зарегистрирован";
      else if (e && e.code === "auth/weak-password") m = "Слишком слабый пароль";
      else if (e && e.message) m = e.message;
      status(st, m, "err");
    }
  }

  /* ---------- ВХОД ---------- */
  async function doLogin() {
    if (state.submitting) return;
    const id = $("lgId").value.trim();
    const pass = $("lgPass").value;
    const st = $("lgStatus");
    if (!id) return status(st, "Введите никнейм или телефон", "err");
    if (pass.length < 4) return status(st, "Пароль минимум 4 символа", "err");

    state.submitting = true; status(st, "Поиск аккаунта…");
    try {
      let profile = null;
      const digits = id.replace(/\D/g, "");
      if (/^[\d\s()+\-]+$/.test(id) && SUP.phoneKey(id).length === 11) {
        profile = await SUP.data.getUserByPhone(id);
      } else {
        profile = await SUP.data.getUserByNick(id);
      }
      if (!profile) { state.submitting = false; return status(st, "Аккаунт не найден", "err"); }
      if (SUP.isBanned(profile.ban)) { state.submitting = false; return showBan(profile.ban); }

      status(st, "Проверка пароля…");
      await SUP.auth.signInWithEmailAndPassword(SUP.nickEmail(profile.nickname), SUP.pwd(pass));
      // дальше onAuthStateChanged
    } catch (e) {
      state.submitting = false;
      let m = "Неверный пароль";
      if (e && e.code === "auth/wrong-password") m = "Неверный пароль";
      else if (e && e.code === "auth/user-not-found") m = "Аккаунт не найден";
      else if (e && e.code === "auth/too-many-requests") m = "Слишком много попыток. Подождите.";
      else if (e && e.message) m = e.message;
      status(st, m, "err");
    }
  }

  function showBan(ban) {
    const wrap = $("authScreen");
    const rem = SUP.banLabel(ban) || "неограниченно";
    wrap.innerHTML = '' +
      '<div class="auth-logo"><div class="l1">ДОСТУП ЗАКРЫТ</div><div class="l2">БЛОКИРОВКА АККАУНТА</div></div>' +
      '<div class="auth-card"><div class="auth-body center">' +
      '<div style="font-size:52px">🚫</div>' +
      '<div class="status err" style="font-size:15px;margin-top:12px">Вы забанены на ' + rem + '</div>' +
      '<div class="auth-note" style="text-align:left"><b>Причина:</b> ' + (ban.reason || "не указана") +
      (ban.by ? '<br><b>Кто выдал:</b> ' + ban.by : '') + '</div>' +
      '<button class="btn ghost big" id="banBack">← НАЗАД КО ВХОДУ</button>' +
      '</div></div>';
    $("banBack").addEventListener("click", () => { render(); });
  }

  /* ---------- СЕССИЯ ---------- */
  let heartbeat = null;

  async function handleUser(user) {
    if (!user) {
      state.user = null; state.profile = null; state.admin = false;
      global.SUP.user = null; global.SUP.profile = null; global.SUP.isAdmin = false;
      stopPresence();
      if (global.SUPGame && global.SUPGame.onLogout) global.SUPGame.onLogout();
      render();
      return;
    }
    let profile;
    try { profile = await SUP.data.getUser(user.uid); } catch (e) { profile = null; }
    if (!profile) { try { await SUP.auth.signOut(); } catch (e) {} return; }
    if (SUP.isBanned(profile.ban)) { try { await SUP.auth.signOut(); } catch (e) {} showBan(profile.ban); return; }

    state.user = user; state.profile = profile;
    state.admin = await SUP.data.isAdmin(user.uid, profile.nickname);
    global.SUP.user = user; global.SUP.profile = profile; global.SUP.isAdmin = state.admin;
    startPresence(user.uid);
    if (global.SUPGame && global.SUPGame.onAuthReady) global.SUPGame.onAuthReady(profile, user);
  }

  function startPresence(uid) {
    stopPresence();
    SUP.data.setPresence(uid, true);
    heartbeat = setInterval(() => SUP.data.setPresence(uid, true), 30000);
  }
  function stopPresence() { if (heartbeat) { clearInterval(heartbeat); heartbeat = null; } }

  global.addEventListener("beforeunload", () => {
    if (state.user) SUP.data.setPresence(state.user.uid, false);
  });
  global.addEventListener("pagehide", () => {
    if (state.user) SUP.data.setPresence(state.user.uid, false);
  });

  /* ---------- РЕНДЕР + СОБЫТИЯ ---------- */
  function wire() {
    document.querySelectorAll(".auth-tab").forEach(t => t.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach(x => x.classList.remove("sel"));
      t.classList.add("sel");
      const which = t.dataset.auth;
      $("formRegister").classList.toggle("active", which === "register");
      $("formLogin").classList.toggle("active", which === "login");
      if (which === "register" && state.captcha) renderCaptcha();
    }));
    document.querySelectorAll(".pwToggle").forEach(b => b.addEventListener("click", () => {
      const inp = $(b.dataset.pw);
      inp.type = inp.type === "password" ? "text" : "password";
      b.textContent = inp.type === "password" ? "👁" : "🙈";
    }));
    $("captchaRefresh").addEventListener("click", buildCaptcha);
    $("rgSubmit").addEventListener("click", doRegister);
    $("lgSubmit").addEventListener("click", doLogin);
    ["rgPass2", "lgPass"].forEach(id => {
      const el = $(id); if (el) el.addEventListener("keydown", e => { if (e.key === "Enter") (id === "lgPass" ? doLogin() : doRegister()); });
    });
  }

  function render() {
    const wrap = $("authScreen");
    if (!wrap) return;
    wrap.innerHTML = screenHTML();
    wrap.classList.add("on");
    buildCaptcha();
    wire();
    state.submitting = false;
    const loginTab = document.querySelector('.auth-tab[data-auth="login"]');
  }

  global.SUP = global.SUP || {};
  global.SUP.logout = async function () {
    stopPresence();
    if (state.user) { try { await SUP.data.setPresence(state.user.uid, false); } catch (e) {} }
    try { await SUP.auth.signOut(); } catch (e) {}
  };
  global.SUP.showAuth = render;
  global.SUP.authState = state;

  /* Запуск после инициализации Firebase */
  SUP.ready.then(() => {
    SUP.auth.onAuthStateChanged(handleUser);
  }).catch(err => {
    const wrap = $("authScreen");
    if (wrap) wrap.innerHTML = '<div class="bigPanel"><h2>⚠ ОШИБКА</h2><div class="sub">Firebase не настроен</div>' +
      '<div class="auth-note">Впишите свой конфиг в <b>firebase-config.js</b> (см. README).</div>' +
      '<div class="status err">' + (err && err.message ? err.message : err) + '</div></div>';
  });

})(window);
