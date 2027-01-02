/* =====================================================================
   SUP:RUST — админ-панель.
   Доступ: пользователь должен быть в реестре админов + ввести пароль админа.
   ===================================================================== */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '\u0026': '\u0026amp;', '\u003c': '\u0026lt;', '\u003e': '\u0026gt;', '\u0022': '\u0026quot;', '\u0027': '\u0026#39;' }[c];
  });
  const fmt = (n) => Number(n || 0).toLocaleString('ru-RU');
  const dt = (ts) => ts ? new Date(ts).toLocaleString('ru-RU') : '—';

  let ME = null;                 // { uid, nickname }
  let USERS = [];                // массив профилей
  let ADMINS = {};               // uid -> data
  let page = 1, PER = 20;
  let usersUnsub = null, reportsUnsub = null, watchUnsub = null;
  let currentTarget = null;      // профиль для модалок

  /* ---------- утилиты ---------- */
  function toast(text, kind) {
    const host = $('toasts'); if (!host) return;
    const t = document.createElement('div');
    t.className = 'toast' + (kind === 'err' ? ' err' : kind === 'ok' ? ' ok' : '');
    t.textContent = text; host.appendChild(t);
    setTimeout(() => { t.style.transition = 'opacity .4s'; t.style.opacity = '0'; }, 2400);
    setTimeout(() => t.remove(), 2900);
  }
  function isOnline(u) { return !!u.online && (Date.now() - (u.lastSeen || 0) < 65000); }
  function banActive(u) { return SUP.isBanned(u.ban); }

  /* ---------- ГЕЙТ ДОСТУПА ---------- */
  async function startGate() {
    try { await SUP.ready; } catch (e) { gateFail('Firebase не настроен. См. firebase-config.js и README.'); return; }
    SUP.auth.onAuthStateChanged(async (user) => {
      if (!user) { gateFail('Вы не авторизованы. Войдите в игру под своим аккаунтом.'); return; }
      const profile = await SUP.data.getUser(user.uid);
      if (!profile) { gateFail('Профиль не найден. Войдите в игру.'); return; }
      const admin = await SUP.data.isAdmin(user.uid, profile.nickname);
      if (!admin) { gateFail('Ваш никнейм не в реестре админов. Попросите главного админа (' + SUP.CONFIG.mainAdminNick + ') добавить вас.'); return; }
      ME = { uid: user.uid, nickname: profile.nickname };
      // запрос пароля админа
      $('gateBody').style.display = 'none';
      $('gatePassWrap').style.display = 'block';
      $('gateBtn').addEventListener('click', async () => {
        const ok = await SUP.checkAdminPassword($('gatePass').value);
        const st = $('gatePassStatus');
        if (!ok) { st.textContent = 'Неверный пароль администратора'; st.className = 'status err'; return; }
        st.textContent = 'Доступ разрешён'; st.className = 'status ok';
        setTimeout(openPanel, 400);
      });
      $('gatePass').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('gateBtn').click(); });
    });
  }
  function gateFail(msg) {
    $('gateBody').innerHTML = '<div style="font-size:44px">⛔</div>' +
      '<div class="status err" style="margin-top:12px">' + esc(msg) + '</div>';
  }

  function openPanel() {
    $('gate').classList.remove('on');
    $('adminApp').style.display = 'block';
    $('adWho').textContent = '👑 ' + ME.nickname;
    $('mainAdminNick').textContent = SUP.CONFIG.mainAdminNick;
    wirePanel();
    loadAdmins();
    subscribeUsers();
    subscribeReports();
    renderBanPresets();
  }

  /* ---------- ПОДПИСКИ ---------- */
  function subscribeUsers() {
    if (usersUnsub) usersUnsub();
    usersUnsub = SUP.db.collection(SUP.C.users).onSnapshot((snap) => {
      USERS = [];
      snap.forEach((d) => USERS.push(Object.assign({ uid: d.id }, d.data())));
      USERS.sort((a, b) => (isOnline(b) ? 1 : 0) - (isOnline(a) ? 1 : 0) || (a.nickname || '').localeCompare(b.nickname || ''));
      renderStats(); renderPlayers();
    }, (err) => toast('Ошибка чтения игроков: ' + err.message, 'err'));
  }

  function subscribeReports() {
    if (reportsUnsub) reportsUnsub();
    reportsUnsub = SUP.db.collection(SUP.C.reports).orderBy('at', 'desc').limit(100).onSnapshot((snap) => {
      const list = []; snap.forEach((d) => list.push(Object.assign({ id: d.id }, d.data())));
      $('cntReports').textContent = list.filter((r) => !r.seen).length;
      renderReports(list);
    }, () => {});
  }

  /* ---------- СТАТИСТИКА ---------- */
  function renderStats() {
    let online = 0, banned = 0, silver = 0;
    USERS.forEach((u) => { if (isOnline(u)) online++; if (banActive(u)) banned++; silver += (u.currency || 0); });
    $('adUsers').textContent = fmt(USERS.length);
    $('adOnline').textContent = fmt(online);
    $('adBanned').textContent = fmt(banned);
    $('adSilver').textContent = fmt(silver);
    $('cntPlayers').textContent = USERS.length;
  }

  /* ---------- ТАБЛИЦА ИГРОКОВ ---------- */
  function filteredUsers() {
    const q = ($('pSearch').value || '').trim().toLowerCase();
    const f = $('pFilter').value;
    return USERS.filter((u) => {
      if (f === 'online' && !isOnline(u)) return false;
      if (f === 'banned' && !banActive(u)) return false;
      if (!q) return true;
      return (u.nickname || '').toLowerCase().includes(q) ||
        (u.realName || '').toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q);
    });
  }

  function renderPlayers() {
    const list = filteredUsers();
    const pages = Math.max(1, Math.ceil(list.length / PER));
    if (page > pages) page = pages;
    const slice = list.slice((page - 1) * PER, page * PER);
    const body = $('playersBody'); body.innerHTML = '';
    if (!slice.length) { body.innerHTML = '<tr><td colspan="10" class="empty-note">Никого не найдено</td></tr>'; }
    slice.forEach((u) => {
      const tr = document.createElement('tr');
      const banned = banActive(u);
      if (banned) tr.className = 'banned';
      const kd = (u.stats && u.stats.deaths) ? ((u.stats.kills || 0) / u.stats.deaths).toFixed(2) : (u.stats && u.stats.kills ? '∞' : '0.00');
      tr.innerHTML =
        '<td><span class="online-dot ' + (isOnline(u) ? 'on' : '') + '"></span>' + (isOnline(u) ? 'Онлайн' : 'Оффлайн') + '</td>' +
        '<td><b>' + esc(u.nickname) + '</b>' + (u.uid === ME.uid ? ' <span class="badge you">ВЫ</span>' : '') + (ADMINS[u.uid] ? ' <span class="badge admin">ADMIN</span>' : '') + '</td>' +
        '<td>' + esc(u.realName) + '</td>' +
        '<td class="mono">' + esc(u.phone) + '</td>' +
        '<td class="mono">' + ((u.stats && u.stats.matches) || 0) + '</td>' +
        '<td class="mono">' + ((u.stats && u.stats.kills) || 0) + '</td>' +
        '<td class="mono">' + kd + '</td>' +
        '<td class="mono">' + fmt(u.currency) + '</td>' +
        '<td>' + (banned ? '<span class="badge ban">' + SUP.banLabel(u.ban) + '</span>' : '<span class="badge">—</span>') + '</td>';
      const td = document.createElement('td');
      const acts = document.createElement('div'); acts.className = 'row-actions';
      acts.appendChild(mkBtn('🚫 Бан', 'danger', () => openBan(u)));
      acts.appendChild(mkBtn('💰 Валюта', 'acid', () => openCur(u)));
      acts.appendChild(mkBtn('💬 Чат', 'blue', () => openChat(u)));
      acts.appendChild(mkBtn('🎥 Слежка', '', () => openWatch(u)));
      td.appendChild(acts); tr.appendChild(td);
      body.appendChild(tr);
    });
    $('pgInfo').textContent = page + ' / ' + pages;
    $('pgPrev').disabled = page <= 1;
    $('pgNext').disabled = page >= pages;
  }
  function mkBtn(text, cls, fn) { const b = document.createElement('button'); if (cls) b.className = cls; b.textContent = text; b.addEventListener('click', fn); return b; }

  /* ---------- БАН ---------- */
  let banPreset = null;
  function renderBanPresets() {
    const host = $('banPresets'); host.innerHTML = ''; banPreset = null;
    SUP.BAN_PRESETS.forEach((p) => {
      const b = document.createElement('button'); b.textContent = p.label; b.dataset.k = p.key;
      b.addEventListener('click', () => {
        host.querySelectorAll('button').forEach((x) => x.classList.remove('sel'));
        b.classList.add('sel'); banPreset = p;
      });
      host.appendChild(b);
    });
  }
  function openBan(u) {
    currentTarget = u;
    $('banWho').textContent = u.nickname;
    $('banStatus').textContent = '';
    renderBanPresets();
    if (banActive(u)) { $('banReason').value = u.ban.reason || ''; }
    else $('banReason').value = '';
    $('banModal').classList.add('on');
  }
  async function applyBan() {
    if (!currentTarget) return;
    if (!banPreset) { $('banStatus').textContent = 'Выберите срок'; $('banStatus').className = 'status err'; return; }
    const reason = ($('banReason').value || '').trim() || 'Нарушение правил';
    const ban = { until: banPreset.ms ? Date.now() + banPreset.ms : null, forever: !banPreset.ms, reason: reason, by: ME.nickname, at: Date.now() };
    try {
      await SUP.data.setBan(currentTarget.uid, ban);
      await SUP.db.collection(SUP.C.chats).doc(currentTarget.uid).collection('messages').add({
        from: 'admin', text: '🚫 Вам выдан бан (' + banPreset.label + '). Причина: ' + reason, adminNick: ME.nickname, at: Date.now()
      });
      toast('Бан выдан: ' + currentTarget.nickname + ' · ' + banPreset.label, 'ok');
      $('banModal').classList.remove('on');
    } catch (e) { $('banStatus').textContent = 'Ошибка: ' + e.message; $('banStatus').className = 'status err'; }
  }
  async function liftBan() {
    if (!currentTarget) return;
    try {
      await SUP.data.setBan(currentTarget.uid, { until: null, forever: false, reason: '', by: ME.nickname, at: Date.now() });
      await SUP.db.collection(SUP.C.chats).doc(currentTarget.uid).collection('messages').add({
        from: 'admin', text: '✓ Ваш бан снят администратором ' + ME.nickname, adminNick: ME.nickname, at: Date.now()
      });
      toast('Бан снят: ' + currentTarget.nickname, 'ok');
      $('banModal').classList.remove('on');
    } catch (e) { $('banStatus').textContent = 'Ошибка: ' + e.message; $('banStatus').className = 'status err'; }
  }

  /* ---------- ВАЛЮТА ---------- */
  function openCur(u) {
    currentTarget = u;
    $('curWho').textContent = u.nickname;
    $('curNow').textContent = fmt(u.currency);
    $('curAmount').value = 100;
    $('curStatus').textContent = '';
    $('curModal').classList.add('on');
  }
  async function changeCur(sign) {
    if (!currentTarget) return;
    const amt = Math.abs(parseInt($('curAmount').value, 10) || 0);
    if (!amt) { $('curStatus').textContent = 'Введите сумму'; $('curStatus').className = 'status err'; return; }
    try {
      await SUP.data.addCurrency(currentTarget.uid, sign * amt);
      toast((sign > 0 ? 'Выдано +' : 'Забрано −') + amt + ' 💰 игроку ' + currentTarget.nickname, 'ok');
      $('curModal').classList.remove('on');
    } catch (e) { $('curStatus').textContent = 'Ошибка: ' + e.message; $('curStatus').className = 'status err'; }
  }

  /* ---------- ЧАТ ---------- */
  let chatUnsub = null;
  function openChat(u) {
    currentTarget = u;
    $('chatWho').textContent = u.nickname;
    $('chatLog').innerHTML = '<div class="empty-note">Загрузка…</div>';
    $('chatModal').classList.add('on');
    if (chatUnsub) { chatUnsub(); chatUnsub = null; }
    const ref = SUP.db.collection(SUP.C.chats).doc(u.uid).collection('messages').orderBy('at', 'asc').limit(100);
    chatUnsub = ref.onSnapshot((snap) => {
      const log = $('chatLog'); log.innerHTML = '';
      if (snap.empty) log.innerHTML = '<div class="empty-note">История пуста</div>';
      snap.forEach((d) => {
        const m = d.data();
        const el = document.createElement('div');
        el.className = 'chat-msg ' + (m.from === 'admin' ? 'mine' : 'from');
        el.innerHTML = '<div class="who">' + (m.from === 'admin' ? '👑 ' + esc(m.adminNick || ME.nickname) : 'Игрок ' + esc(u.nickname)) + '</div>' + esc(m.text);
        log.appendChild(el);
      });
      log.scrollTop = log.scrollHeight;
    });
  }
  async function sendChat() {
    const inp = $('chatInput'); const text = (inp.value || '').trim(); if (!text || !currentTarget) return;
    inp.value = '';
    try { await SUP.data.sendChat(currentTarget.uid, 'admin', text, ME.nickname); } catch (e) { toast('Ошибка отправки', 'err'); }
  }

  /* ---------- СЛЕЖКА ---------- */
  function openWatch(u) {
    currentTarget = u;
    $('watchWho').textContent = u.nickname;
    $('watchModal').classList.add('on');
    if (watchUnsub) { watchUnsub(); watchUnsub = null; }
    watchUnsub = SUP.db.collection(SUP.C.users).doc(u.uid).onSnapshot((d) => {
      const data = d.data() || {}; const w = data.watch;
      const msg = $('wMsg');
      if (!w) { msg.innerHTML = 'Нет данных слежки.<br>Игрок должен быть в игре.'; return; }
      msg.style.display = 'none';
      $('wMap').textContent = 'КАРТА: ' + (w.map || '—');
      $('wMode').textContent = 'РЕЖИМ: ' + (w.mode || '—') + (w.inGame ? '' : ' · В МЕНЮ');
      $('wHp').textContent = w.hp;
      $('wHpBar').style.width = Math.max(0, Math.min(100, w.hp)) + '%';
      $('wPos').textContent = 'ПОЗИЦИЯ: X ' + w.x + ' · Z ' + w.z + ' · ОРУЖИЕ: ' + w.weapon;
      $('wScore').textContent = 'СЧЁТ: ' + w.scoreRed + ' : ' + w.scoreBlue + ' · УБ ' + w.kills + ' / СМ ' + w.deaths;
      $('watchMeta').textContent = 'Обновлено: ' + new Date(w.at || Date.now()).toLocaleTimeString('ru-RU') + ' · ' + (w.inGame ? 'В ИГРЕ' : 'в меню');
    });
  }

  /* ---------- ПРЕДУПРЕЖДЕНИЯ БОТА ---------- */
  function renderReports(list) {
    const host = $('reportsList');
    if (!list.length) { host.innerHTML = '<div class="empty-note">Предупреждений нет. Бот следит за статистикой.</div>'; return; }
    host.innerHTML = '';
    list.forEach((r) => {
      const div = document.createElement('div');
      const sev = r.severity === 'high' ? 'sev-high' : r.severity === 'low' ? 'sev-low' : 'sev-mid';
      div.className = 'report ' + sev + (r.seen ? '' : '');
      div.innerHTML =
        '<div class="rh"><span style="font-size:18px">' + (r.severity === 'high' ? '🚨' : r.severity === 'low' ? 'ℹ️' : '⚠️') + '</span>' +
        '<span class="rtitle">' + esc(r.title || 'Предупреждение') + '</span>' +
        '<span class="rtime">' + dt(r.at) + '</span></div>' +
        '<div class="rtext">' + esc(r.text) + '<br><b>Игрок:</b> ' + esc(r.nickname) + (r.data ? ' · ' + esc(r.data) : '') + '</div>' +
        (r.suggestion ? '<div class="rsug">⚖ Рекомендация бота: ' + esc(r.suggestion) + '</div>' : '');
      const acts = document.createElement('div'); acts.className = 'racts';
      if (r.uid) acts.appendChild(mkBtn('🚫 Применить наказание', 'danger', () => applyReport(r)));
      acts.appendChild(mkBtn('👁 Пометить прочитанным', '', () => SUP.db.collection(SUP.C.reports).doc(r.id).set({ seen: true }, { merge: true })));
      acts.appendChild(mkBtn('🗑 Удалить', '', () => SUP.db.collection(SUP.C.reports).doc(r.id).delete()));
      div.appendChild(acts);
      host.appendChild(div);
    });
  }
  async function applyReport(r) {
    const u = USERS.find((x) => x.uid === r.uid);
    if (!u) { toast('Игрок не найден (возможно, удалён)', 'err'); return; }
    openBan(u);
    // предвыбрать пресет по рекомендации
    if (r.suggestPreset) {
      const p = SUP.BAN_PRESETS.find((x) => x.key === r.suggestPreset);
      if (p) {
        const host = $('banPresets'); host.querySelectorAll('button').forEach((b) => b.classList.remove('sel'));
        const b = host.querySelector('button[data-k="' + p.key + '"]'); if (b) b.classList.add('sel');
        banPreset = p;
      }
    }
    $('banReason').value = r.suggestReason || r.title || 'Нарушение правил';
    await SUP.db.collection(SUP.C.reports).doc(r.id).set({ seen: true }, { merge: true });
  }

  /* ---------- АДМИНЫ ---------- */
  function loadAdmins() {
    SUP.db.collection(SUP.C.admins).onSnapshot((snap) => {
      ADMINS = {}; snap.forEach((d) => { ADMINS[d.id] = d.data(); });
      renderAdmins();
      renderPlayers();
    });
  }
  function renderAdmins() {
    const body = $('adminsBody'); body.innerHTML = '';
    // главный админ (по нику) всегда
    const mainNick = SUP.CONFIG.mainAdminNick;
    const mainUser = USERS.find((u) => SUP.normNick(u.nickname) === SUP.normNick(mainNick));
    const rows = [];
    rows.push({ nick: mainNick + (mainUser ? '' : ' (не зарегистрирован)'), role: '👑 ГЛАВНЫЙ АДМИН', by: '—', uid: mainUser ? mainUser.uid : null, main: true });
    Object.keys(ADMINS).forEach((uid) => {
      if (mainUser && uid === mainUser.uid) return;
      const u = USERS.find((x) => x.uid === uid);
      rows.push({ nick: (u && u.nickname) || ADMINS[uid].nickname || uid, role: '🛡 АДМИН', by: ADMINS[uid].addedBy || '—', uid: uid, main: false });
    });
    rows.forEach((r) => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td><b>' + esc(r.nick) + '</b></td><td>' + esc(r.role) + '</td><td>' + esc(r.by) + '</td>';
      const td = document.createElement('td'); const acts = document.createElement('div'); acts.className = 'row-actions';
      if (!r.main && r.uid) acts.appendChild(mkBtn('🗑 Снять права', 'danger', () => removeAdmin(r.uid, r.nick)));
      td.appendChild(acts); tr.appendChild(td);
      body.appendChild(tr);
    });
  }
  async function addAdmin() {
    const nick = ($('newAdminNick').value || '').trim();
    if (!nick) { toast('Введите никнейм', 'err'); return; }
    if (SUP.isMainAdminNick(nick)) { toast('Это главный админ', 'err'); return; }
    const u = USERS.find((x) => SUP.normNick(x.nickname) === SUP.normNick(nick));
    if (!u) { toast('Игрок с таким никнеймом не найден', 'err'); return; }
    try {
      await SUP.db.collection(SUP.C.admins).doc(u.uid).set({ nickname: u.nickname, addedBy: ME.nickname, addedAt: Date.now() });
      await SUP.db.collection(SUP.C.chats).doc(u.uid).collection('messages').add({
        from: 'admin', text: '👑 Вы назначены администратором. Войдите в админ-панель с паролем администратора.', adminNick: ME.nickname, at: Date.now()
      });
      $('newAdminNick').value = '';
      toast('Админ добавлен: ' + u.nickname, 'ok');
    } catch (e) { toast('Ошибка: ' + e.message, 'err'); }
  }
  async function removeAdmin(uid, nick) {
    if (!confirm('Снять права администратора с ' + nick + '?')) return;
    try { await SUP.db.collection(SUP.C.admins).doc(uid).delete(); toast('Права сняты: ' + nick, 'ok'); }
    catch (e) { toast('Ошибка: ' + e.message, 'err'); }
  }

  /* ---------- ЭКСПОРТ ---------- */
  function exportJSON() {
    const data = USERS.map((u) => ({
      uid: u.uid, nickname: u.nickname, realName: u.realName, phone: u.phone,
      role: ADMINS[u.uid] ? 'admin' : (SUP.isMainAdminNick(u.nickname) ? 'main-admin' : 'player'),
      currency: u.currency || 0, stats: u.stats || {}, ban: u.ban || null,
      online: isOnline(u), lastSeen: u.lastSeen || 0, createdAt: u.createdAt || 0
    }));
    download('sup-rust-players.json', JSON.stringify(data, null, 2), 'application/json');
  }
  function exportExcel() {
    const head = ['Никнейм', 'Реальное имя', 'Телефон', 'Матчи', 'Победы', 'Убийства', 'Смерти', 'K/D', 'Серебро', 'Статус', 'Бан', 'Последний вход'];
    const lines = [head.join(';')];
    USERS.forEach((u) => {
      const s = u.stats || {};
      const kd = s.deaths ? (s.kills / s.deaths).toFixed(2) : (s.kills ? 'inf' : '0');
      const ban = banActive(u) ? ('БАН ' + SUP.banLabel(u.ban) + ' — ' + (u.ban.reason || '')) : '';
      lines.push([
        u.nickname || '', u.realName || '', u.phone || '',
        s.matches || 0, s.wins || 0, s.kills || 0, s.deaths || 0, kd,
        u.currency || 0, isOnline(u) ? 'онлайн' : 'оффлайн', ban, dt(u.lastSeen)
      ].map(csvCell).join(';'));
    });
    // BOM + разделитель ; → Excel открывает корректно
    download('sup-rust-players.csv', '\uFEFF' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  }
  function csvCell(v) { const s = String(v == null ? '' : v); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function download(name, content, type) {
    const blob = new Blob([content], { type: type });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    toast('Файл сохранён: ' + name, 'ok');
  }

  /* ---------- ВЕРСТКА СОБЫТИЙ ---------- */
  function wirePanel() {
    document.querySelectorAll('.admin-tabs button').forEach((b) => b.addEventListener('click', () => {
      document.querySelectorAll('.admin-tabs button').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      ['players', 'reports', 'admins'].forEach((t) => { $('tab' + t[0].toUpperCase() + t.slice(1)).style.display = (t === b.dataset.tab) ? '' : 'none'; });
    }));
    $('pSearch').addEventListener('input', () => { page = 1; renderPlayers(); });
    $('pFilter').addEventListener('change', () => { page = 1; renderPlayers(); });
    $('pgPrev').addEventListener('click', () => { page--; renderPlayers(); });
    $('pgNext').addEventListener('click', () => { page++; renderPlayers(); });
    $('btnExportJson').addEventListener('click', exportJSON);
    $('btnExportXls').addEventListener('click', exportExcel);
    $('btnClearReports').addEventListener('click', clearReports);
    $('btnAddAdmin').addEventListener('click', addAdmin);
    $('adLogout').addEventListener('click', () => SUP.auth.signOut().then(() => location.href = 'index.html'));
    $('adRules').addEventListener('click', () => window.open('index.html#rules', '_self'));
    // бан
    $('banClose').addEventListener('click', () => $('banModal').classList.remove('on'));
    $('banApply').addEventListener('click', applyBan);
    $('banLift').addEventListener('click', liftBan);
    // валюта
    $('curClose').addEventListener('click', () => $('curModal').classList.remove('on'));
    $('curAdd').addEventListener('click', () => changeCur(1));
    $('curTake').addEventListener('click', () => changeCur(-1));
    document.querySelectorAll('#curModal [data-quick]').forEach((b) => b.addEventListener('click', () => { $('curAmount').value = b.dataset.quick; }));
    // чат
    $('chatClose').addEventListener('click', () => { if (chatUnsub) { chatUnsub(); chatUnsub = null; } $('chatModal').classList.remove('on'); });
    $('chatSend').addEventListener('click', sendChat);
    $('chatInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') sendChat(); });
    // слежка
    $('watchClose').addEventListener('click', () => { if (watchUnsub) { watchUnsub(); watchUnsub = null; } $('watchModal').classList.remove('on'); });
    // переключатели пароля
    document.querySelectorAll('.pwToggle').forEach((btn) => btn.addEventListener('click', () => {
      const inp = $(btn.dataset.pw); if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.textContent = inp.type === 'password' ? '👁' : '🙈';
    }));
  }

  async function clearReports() {
    try {
      const snap = await SUP.db.collection(SUP.C.reports).where('seen', '==', true).get();
      const batch = SUP.db.batch(); snap.forEach((d) => batch.delete(d.ref));
      await batch.commit(); toast('Очищено: ' + snap.size, 'ok');
    } catch (e) { toast('Ошибка: ' + e.message, 'err'); }
  }

  /* ---------- СТАРТ ---------- */
  startGate();
})();
