/* =====================================================================
   SUP:RUST — мост между игрой (game.js) и Firebase.
   - Показывает экран входа до меню.
   - Ставит никнейм игрока в игру.
   - Синхронизирует статистику, валюту (серебро) и данные для слежки.
   - Чат игрок ↔ администрация.
   - Кнопки Админ / Правила / Донат / Выход.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  let UID = null, PROFILE = null, IS_ADMIN = false;
  let unsubCur = null, unsubChat = null;
  let lastCur = null, curBusy = false;
  let lastChatAt = 0;
  let statsTimer = null, watchTimer = null, curTimer = null;

  /* ---------- ожидание игрового API ---------- */
  function whenInternals() {
    return new Promise((res) => {
      const t = setInterval(() => {
        if (window.SUPGameInternals && window.SUPGameInternals.isRunning && window.SUPGameInternals.isRunning()) {
          clearInterval(t); res(window.SUPGameInternals);
        }
      }, 120);
      // если игра долго грузится — всё равно отдадим через 12с (объект уже есть)
      setTimeout(() => { clearInterval(t); res(window.SUPGameInternals || null); }, 12000);
    });
  }

  /* ---------- всплывашки ---------- */
  function toast(text, kind) {
    const host = $('toasts'); if (!host) return;
    const t = document.createElement('div');
    t.className = 'toast' + (kind === 'err' ? ' err' : kind === 'ok' ? ' ok' : kind === 'ice' ? ' ice' : '');
    t.textContent = text;
    host.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; }, 2600);
    setTimeout(() => t.remove(), 3100);
  }

  /* ---------- профиль ---------- */
  async function applyProfile(profile) {
    PROFILE = profile;
    const api = await whenInternals();
    if (api) api.setPlayerName(profile.nickname);

    // прячем экран входа, показываем меню
    const a = $('authScreen'); if (a) a.classList.remove('on');
    const m = $('menuScreen'); if (m) m.classList.add('on');

    // чип в шапке + профиль
    const chip = $('userChip');
    if (chip) {
      chip.style.display = '';
      $('ucNick').textContent = profile.nickname;
      $('ucRole').textContent = IS_ADMIN ? '👑 АДМИН' : 'ИГРОК';
      $('ucRole').className = 'urole' + (IS_ADMIN ? ' admin' : '');
    }
    if ($('pfNick')) $('pfNick').textContent = profile.nickname;
    if ($('pfRole')) $('pfRole').textContent = IS_ADMIN ? '👑 АДМИНИСТРАТОР' : 'ИГРОК';
    if ($('pfSilver')) $('pfSilver').textContent = (profile.currency || 0).toLocaleString('ru-RU');

    // админ-кнопки подсветить
    if (IS_ADMIN) { const b = $('pfAdmin'); if (b) b.textContent = '👑 ОТКРЫТЬ АДМИН-ПАНЕЛЬ'; }

    startSync();
  }

  function clearProfile() {
    UID = null; PROFILE = null; IS_ADMIN = false; lastCur = null; lastChatAt = 0;
    stopSync();
    const chip = $('userChip'); if (chip) chip.style.display = 'none';
    const m = $('menuScreen'); if (m) m.classList.remove('on');
    if ($('pfNick')) $('pfNick').textContent = '—';
    if ($('pfRole')) $('pfRole').textContent = 'ИГРОК';
    if ($('pfSilver')) $('pfSilver').textContent = '0';
  }

  /* ---------- синхронизация ---------- */
  function startSync() {
    stopSync();
    const db = SUP.db, C = SUP.C;
    const userRef = db.collection(C.users).doc(UID);

    // валюта: подписка на изменения (админ может добавить/забрать)
    lastCur = (PROFILE.currency || 0);
    unsubCur = userRef.onSnapshot((doc) => {
      const d = doc.data(); if (!d) return;
      if (typeof d.currency === 'number' && d.currency !== lastCur) {
        lastCur = d.currency;
        const api = window.SUPGameInternals;
        if (api) api.setSilver(d.currency);
        if ($('pfSilver')) $('pfSilver').textContent = d.currency.toLocaleString('ru-RU');
      }
    });

    // статистика (раз в 5с)
    statsTimer = setInterval(pushStats, 5000);
    // валюта (раз в 5с) — если игра начислила серебро
    curTimer = setInterval(pushCurrency, 5000);
    // слежка (раз в 1с)
    watchTimer = setInterval(pushWatch, 1000);

    // чат: входящие от админов
    const q = db.collection(C.chats).doc(UID).collection('messages').orderBy('at', 'desc').limit(1);
    unsubChat = q.onSnapshot((snap) => {
      snap.docChanges().forEach((ch) => {
        const m = ch.doc.data();
        if (m.from === 'admin' && m.at > lastChatAt && lastChatAt !== 0) {
          toast('📩 Админ: ' + m.text, 'ice');
          pingChat();
        }
        if (m.at > lastChatAt) lastChatAt = m.at;
      });
    });
  }
  function stopSync() {
    if (unsubCur) { try { unsubCur(); } catch (e) {} unsubCur = null; }
    if (unsubChat) { try { unsubChat(); } catch (e) {} unsubChat = null; }
    if (statsTimer) { clearInterval(statsTimer); statsTimer = null; }
    if (watchTimer) { clearInterval(watchTimer); watchTimer = null; }
    if (curTimer) { clearInterval(curTimer); curTimer = null; }
  }

  async function pushStats() {
    const api = window.SUPGameInternals; if (!api || !UID) return;
    const s = api.save.stats;
    try {
      await SUP.db.collection(SUP.C.users).doc(UID).set({
        stats: { matches: s.matches | 0, wins: s.wins | 0, kills: s.kills | 0, deaths: s.deaths | 0 }
      }, { merge: true });
    } catch (e) {}
  }

  async function pushCurrency() {
    const api = window.SUPGameInternals; if (!api || !UID || curBusy) return;
    const v = Math.max(0, Math.round(api.save.silver || 0));
    if (v === lastCur) return;
    curBusy = true;
    try {
      lastCur = v;
      await SUP.db.collection(SUP.C.users).doc(UID).set({ currency: v }, { merge: true });
      if ($('pfSilver')) $('pfSilver').textContent = v.toLocaleString('ru-RU');
    } catch (e) { lastCur = null; }
    curBusy = false;
  }

  async function pushWatch() {
    const api = window.SUPGameInternals; if (!api || !UID) return;
    const G = api.game, M = api.match, P = api.player;
    const inGame = G && G.state === 'game';
    const data = {
      online: true,
      lastSeen: Date.now(),
      watch: {
        inGame: !!inGame,
        map: api.activeMap ? api.activeMap.name : '—',
        mode: M ? M.mode : '—',
        scoreRed: M ? M.score.red : 0,
        scoreBlue: M ? M.score.blue : 0,
        hp: P ? Math.round(P.hp) : 0,
        alive: P ? !P.dead : false,
        kills: M ? M.stats.kills : 0,
        deaths: M ? M.stats.deaths : 0,
        x: P ? Math.round(P.pos.x * 10) / 10 : 0,
        z: P ? Math.round(P.pos.z * 10) / 10 : 0,
        yaw: P ? Math.round(P.yaw * 100) / 100 : 0,
        weapon: P ? P.wep : '—',
        at: Date.now()
      }
    };
    try { await SUP.db.collection(SUP.C.users).doc(UID).set(data, { merge: true }); } catch (e) {}
  }

  /* ---------- чат игрока с админом ---------- */
  let chatBox = null;
  function ensureChatBox() {
    if (chatBox) return chatBox;
    chatBox = document.createElement('div');
    chatBox.className = 'modal';
    chatBox.id = 'playerChatModal';
    chatBox.innerHTML = '' +
      '<div class="mPanel" style="width:min(560px,94vw)">' +
        '<div class="mHead"><h2>💬 ЧАТ С АДМИНИСТРАЦИЕЙ</h2><span class="sp"></span>' +
          '<button class="xBtn" id="pcClose">✕</button></div>' +
        '<div class="mScroll">' +
          '<div class="chat-box"><div class="chat-log" id="pcLog"></div>' +
            '<div class="chat-input"><input id="pcInput" maxlength="500" placeholder="Ваше сообщение админу…">' +
            '<button class="btn pri" id="pcSend">➤</button></div></div>' +
        '</div>' +
      '</div>';
    document.body.appendChild(chatBox);
    $('pcClose').addEventListener('click', () => chatBox.classList.remove('on'));
    $('pcSend').addEventListener('click', sendPlayerMsg);
    $('pcInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendPlayerMsg(); });
    return chatBox;
  }

  async function openPlayerChat() {
    ensureChatBox();
    chatBox.classList.add('on');
    const log = $('pcLog'); log.innerHTML = '<div class="empty-note">Загрузка…</div>';
    try {
      const snap = await SUP.db.collection(SUP.C.chats).doc(UID).collection('messages').orderBy('at', 'asc').limit(80).get();
      log.innerHTML = '';
      if (snap.empty) log.innerHTML = '<div class="empty-note">История пуста. Напишите первым.</div>';
      snap.forEach((d) => {
        const m = d.data();
        const el = document.createElement('div');
        el.className = 'chat-msg ' + (m.from === 'admin' ? 'from' : 'mine');
        el.innerHTML = '<div class="who">' + (m.from === 'admin' ? '👑 Админ ' + (m.adminNick || '') : 'Вы') + '</div>' + escapeHtml(m.text);
        log.appendChild(el);
      });
      log.scrollTop = log.scrollHeight;
    } catch (e) { log.innerHTML = '<div class="empty-note">Ошибка загрузки</div>'; }
  }

  async function sendPlayerMsg() {
    const inp = $('pcInput'); const text = (inp.value || '').trim(); if (!text) return;
    inp.value = '';
    try {
      await SUP.data.sendChat(UID, 'player', text, null);
      const log = $('pcLog');
      const el = document.createElement('div'); el.className = 'chat-msg mine';
      el.innerHTML = '<div class="who">Вы</div>' + escapeHtml(text);
      if (log.querySelector('.empty-note')) log.innerHTML = '';
      log.appendChild(el); log.scrollTop = log.scrollHeight;
    } catch (e) { toast('Не удалось отправить', 'err'); }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '\u0026': '\u0026amp;', '\u003c': '\u0026lt;', '\u003e': '\u0026gt;', '\u0022': '\u0026quot;', '\u0027': '\u0026#39;' }[c];
    });
  }

  /* ---------- пульс чата (метка «есть непрочитанные» у админа) ---------- */
  function pingChat() {
    // для админа отобразит значок в админке; игроку просто напоминание
  }

  /* ---------- кнопки ---------- */
  function wireButtons() {
    // Правила
    const openRules = () => $('rulesScreen').classList.add('on');
    const closeRules = () => $('rulesScreen').classList.remove('on');
    $('mRulesBtn') && $('mRulesBtn').addEventListener('click', openRules);
    $('pfRules') && $('pfRules').addEventListener('click', openRules);
    $('rulesClose') && $('rulesClose').addEventListener('click', closeRules);

    // Донат
    const openDon = () => $('donateScreen').classList.add('on');
    const closeDon = () => $('donateScreen').classList.remove('on');
    $('pfDonate') && $('pfDonate').addEventListener('click', openDon);
    $('donateClose') && $('donateClose').addEventListener('click', closeDon);

    // Чат с админом (кнопка создаётся здесь)
    const extra = document.querySelector('#profileInfo ~ .extra-btns');
    if (extra && !$('pfChat')) {
      const b = document.createElement('button');
      b.className = 'btn ghost'; b.id = 'pfChat'; b.style.gridColumn = '1/-1';
      b.textContent = '💬 ЧАТ С АДМИНИСТРАЦИЕЙ';
      b.addEventListener('click', openPlayerChat);
      extra.appendChild(b);
    }

    // Админ
    const openAdmin = () => { $('adminStatus').textContent = ''; $('adminLoginModal').classList.add('on'); };
    $('mAdminBtn') && $('mAdminBtn').addEventListener('click', openAdmin);
    $('pfAdmin') && $('pfAdmin').addEventListener('click', openAdmin);
    $('adminLoginClose') && $('adminLoginClose').addEventListener('click', () => $('adminLoginModal').classList.remove('on'));
    $('adminLoginBtn') && $('adminLoginBtn').addEventListener('click', doAdminLogin);
    $('adminPass') && $('adminPass').addEventListener('keydown', (e) => { if (e.key === 'Enter') doAdminLogin(); });

    // Выход
    $('mLogoutBtn') && $('mLogoutBtn').addEventListener('click', () => {
      if (confirm('Выйти из аккаунта?')) SUP.logout();
    });

    // переключатели пароля
    document.querySelectorAll('.pwToggle').forEach((btn) => {
      if (btn.dataset.wired) return; btn.dataset.wired = '1';
      btn.addEventListener('click', () => {
        const inp = $(btn.dataset.pw); if (!inp) return;
        inp.type = inp.type === 'password' ? 'text' : 'password';
        btn.textContent = inp.type === 'password' ? '👁' : '🙈';
      });
    });
  }

  async function doAdminLogin() {
    const st = $('adminStatus');
    const pass = $('adminPass').value;
    if (!UID) { st.textContent = 'Сначала войдите в аккаунт'; st.className = 'status err'; return; }
    if (!pass) { st.textContent = 'Введите пароль администратора'; st.className = 'status err'; return; }
    st.textContent = 'Проверка…'; st.className = 'status';
    const pwOk = await SUP.checkAdminPassword(pass);
    const adminOk = await SUP.data.isAdmin(UID, PROFILE ? PROFILE.nickname : '');
    if (!pwOk) { st.textContent = 'Неверный пароль администратора'; st.className = 'status err'; return; }
    if (!adminOk) { st.textContent = 'Ваш никнейм не в списке админов. Попросите главного админа добавить вас.'; st.className = 'status err'; return; }
    st.textContent = 'Доступ разрешён. Открываю панель…'; st.className = 'status ok';
    setTimeout(() => { location.href = 'admin.html'; }, 500);
  }

  /* ---------- привязка к auth.js ---------- */
  window.SUPGame = {
    onAuthReady: async function (profile, user) {
      UID = user.uid;
      IS_ADMIN = !!(window.SUP && SUP.isAdmin);
      // роль по профилю/реестру
      try { IS_ADMIN = await SUP.data.isAdmin(UID, profile.nickname); } catch (e) {}
      await applyProfile(profile);
      toast('Добро пожаловать, ' + profile.nickname + '!', 'ok');
    },
    onLogout: function () {
      clearProfile();
      // вернуть экран входа
      if (window.SUP && SUP.showAuth) SUP.showAuth();
    }
  };

  /* ---------- инициализация ---------- */
  function boot() {
    wireButtons();
    // открыть правила по ссылке index.html#rules
    if (location.hash === '#rules') { const r = $('rulesScreen'); if (r) r.classList.add('on'); }
    // на случай, если сессия уже восстановлена до нашей привязки
    if (window.SUP) {
      SUP.ready.then(() => {
        if (SUP.user && SUP.profile) window.SUPGame.onAuthReady(SUP.profile, SUP.user);
      }).catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
