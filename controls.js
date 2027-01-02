/* =====================================================================
   SUP:RUST — управление (телефон/ПК).
   - Кнопка полного экрана.
   - Выбор: СЕНСОР или КЛАВИАТУРА.
   - Если клавиатура — переназначение клавиш под себя.
   Работает с игрой через синтетические события (игра читает e.code).
   ===================================================================== */
(function (global) {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const LS_KEY = "supRustControls";

  const ACTIONS = [
    { id: "forward", label: "Вперёд", def: "KeyW" },
    { id: "back", label: "Назад", def: "KeyS" },
    { id: "left", label: "Влево", def: "KeyA" },
    { id: "right", label: "Вправо", def: "KeyD" },
    { id: "jump", label: "Прыжок", def: "Space" },
    { id: "crouch", label: "Присед", def: "KeyC" },
    { id: "sprint", label: "Бег", def: "ShiftLeft" },
    { id: "reload", label: "Перезарядка", def: "KeyR" },
    { id: "action", label: "Действие (бомба)", def: "KeyE" },
    { id: "buy", label: "Магазин", def: "KeyB" },
    { id: "weapon1", label: "Оружие 1", def: "Digit1" },
    { id: "weapon2", label: "Оружие 2", def: "Digit2" },
    { id: "weapon3", label: "Оружие 3", def: "Digit3" },
    { id: "score", label: "Счёт (удерж.)", def: "Tab" }
  ];
  const ACTION_BY_ID = {}; ACTIONS.forEach(a => ACTION_BY_ID[a.id] = a);

  const DEFAULTS = {}; ACTIONS.forEach(a => DEFAULTS[a.id] = a.def);

  let state = load();
  function load() {
    let s = { mode: "sensor", map: {} };
    try { const raw = localStorage.getItem(LS_KEY); if (raw) s = Object.assign(s, JSON.parse(raw)); } catch (e) {}
    ACTIONS.forEach(a => { if (!s.map[a.id]) s.map[a.id] = a.def; });
    if (s.mode !== "keyboard") s.mode = "sensor";
    return s;
  }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }

  /* ---------- переназначение клавиш (перехват) ---------- */
  function isTypingTarget(t) {
    if (!t) return false;
    const tag = (t.tagName || "").toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || t.isContentEditable;
  }

  // физический код -> канонический код игры
  function buildReverse() {
    const rev = {};
    const canonToAction = {};
    ACTIONS.forEach(a => { canonToAction[state.map[a.id]] = a.id; });
    ACTIONS.forEach(a => {
      const phys = state.map[a.id];
      const def = DEFAULTS[a.id];
      if (phys !== def) rev[phys] = def;          // пользовательскую клавишу переводим в дефолтную игры
    });
    // клавиши-дефолты, которые «освобождены» (переназначены на другую)
    const freed = {};
    ACTIONS.forEach(a => {
      const def = DEFAULTS[a.id];
      if (state.map[a.id] !== def && !Object.values(state.map).includes(def)) freed[def] = true;
    });
    return { rev, freed };
  }

  function codeToKey(code) {
    if (code.startsWith("Key")) return code.slice(3).toLowerCase();
    if (code.startsWith("Digit")) return code.slice(5);
    const m = { Space: " ", ShiftLeft: "Shift", ShiftRight: "Shift", Tab: "Tab", ControlLeft: "Control" };
    return m[code] || code;
  }

  function synth(type, code, repeat) {
    try {
      const ev = new KeyboardEvent(type, { code: code, key: codeToKey(code), bubbles: true, cancelable: true, repeat: !!repeat });
      ev.__supSynth = true;
      window.dispatchEvent(ev);
    } catch (e) {}
  }

  function installInterceptor() {
    window.addEventListener("keydown", (e) => {
      if (e.__supSynth || isTypingTarget(e.target)) return;
      if (state.mode !== "keyboard") return;
      const { rev, freed } = buildReverse();
      if (rev[e.code]) { e.preventDefault(); e.stopImmediatePropagation(); synth("keydown", rev[e.code], e.repeat); return; }
      if (freed[e.code]) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }, true);
    window.addEventListener("keyup", (e) => {
      if (e.__supSynth || isTypingTarget(e.target)) return;
      if (state.mode !== "keyboard") return;
      const { rev, freed } = buildReverse();
      if (rev[e.code]) { e.preventDefault(); e.stopImmediatePropagation(); synth("keyup", rev[e.code]); return; }
      if (freed[e.code]) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }, true);
  }

  /* ---------- полный экран ---------- */
  function toggleFullscreen() {
    const d = document;
    if (!d.fullscreenElement && !d.webkitFullscreenElement) {
      const el = d.documentElement;
      const r = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (r) r.call(el).catch(() => {});
    } else {
      const x = d.exitFullscreen || d.webkitExitFullscreen || d.msExitFullscreen;
      if (x) x.call(d).catch(() => {});
    }
  }
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }

  /* ---------- сенсор/клавиатура: видимость тач-панели ---------- */
  function applyMode() {
    document.body.classList.toggle("sup-kbd", state.mode === "keyboard");
    document.body.classList.toggle("sup-sensor", state.mode !== "keyboard");
  }

  /* ---------- экран настроек ---------- */
  let listening = null;

  function renderCtrl() {
    const wrap = $("ctrlScreen");
    if (!wrap) return;
    wrap.innerHTML = '' +
    '<div class="ctrl-wrap">' +
      '<div class="mHead"><h2>🎮 УПРАВЛЕНИЕ</h2><span class="sp"></span>' +
        '<button class="xBtn" id="ctrlClose">✕</button></div>' +
      '<div class="ctrl-body">' +
        '<div class="ctrl-mode">' +
          '<button data-mode="sensor" class="' + (state.mode === "sensor" ? "sel" : "") + '">' +
            '<span class="mi">📱</span><b>СЕНСОР</b><span>Экранные кнопки и джойстик</span></button>' +
          '<button data-mode="keyboard" class="' + (state.mode === "keyboard" ? "sel" : "") + '">' +
            '<span class="mi">⌨️</span><b>КЛАВИАТУРА</b><span>Мышь + клавиши, настройка под себя</span></button>' +
        '</div>' +
        '<button class="btn ice" id="ctrlFull" style="width:100%;margin-bottom:16px">⛶ ПОЛНЫЙ ЭКРАН</button>' +
        '<div id="keymapWrap" style="' + (state.mode === "keyboard" ? "" : "display:none") + '">' +
          '<div class="subLabel" style="font-size:10px;font-weight:800;letter-spacing:1.5px;color:var(--mut);margin-bottom:10px">НАЗНАЧЕНИЕ КЛАВИШ (нажмите на клавишу и введите новую)</div>' +
          '<div id="keymapList"></div>' +
          '<button class="btn ghost" id="keysReset" style="width:100%;margin-top:12px">⟲ СБРОСИТЬ КЛАВИШИ</button>' +
        '</div>' +
        '<div class="ctrl-preview">' +
          '<div class="cpl">ПРЕДПРОСМОТР (как будет выглядеть на телефоне)</div>' +
          '<div class="ctrl-btn-demo">' +
            '<div class="demo-btn" style="right:14px;bottom:60px;width:70px;height:70px;border-color:rgba(255,75,75,.7);color:#ff9a8a">ОГОНЬ</div>' +
            '<div class="demo-btn" style="right:96px;bottom:100px;width:44px;height:44px">ПРИЦЕЛ</div>' +
            '<div class="demo-btn" style="right:20px;bottom:146px;width:44px;height:44px">ПРЫЖОК</div>' +
            '<div class="demo-btn" style="right:96px;bottom:44px;width:44px;height:44px">ПРИСЕД</div>' +
            '<div style="position:absolute;left:22px;bottom:22px;width:90px;height:90px;border-radius:50%;border:2px solid rgba(232,163,61,.5);background:rgba(17,13,9,.42)">' +
              '<div style="position:absolute;left:50%;top:50%;width:40px;height:40px;border-radius:50%;background:radial-gradient(circle at 35% 30%,var(--sand2),var(--ember));transform:translate(-50%,-50%)"></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button class="btn pri big" id="ctrlDone" style="margin-top:16px">✓ ГОТОВО</button>' +
      '</div>' +
    '</div>';

    document.querySelectorAll("#ctrlScreen .ctrl-mode button").forEach(b => b.addEventListener("click", () => {
      state.mode = b.dataset.mode; save(); applyMode(); renderCtrl();
    }));
    $("ctrlClose").addEventListener("click", closeCtrl);
    $("ctrlDone").addEventListener("click", closeCtrl);
    $("ctrlFull").addEventListener("click", toggleFullscreen);
    const kr = $("keysReset");
    if (kr) kr.addEventListener("click", () => {
      ACTIONS.forEach(a => state.map[a.id] = a.def); save(); renderKeymap();
    });
    renderKeymap();
  }

  function renderKeymap() {
    const list = $("keymapList");
    if (!list) return;
    list.innerHTML = "";
    ACTIONS.forEach(a => {
      const row = document.createElement("div");
      row.className = "keymap-row";
      row.innerHTML = '<span class="kl">' + a.label + '</span>' +
        '<span class="kk" data-a="' + a.id + '">' + prettyCode(state.map[a.id]) + '</span>';
      row.querySelector(".kk").addEventListener("click", () => startListen(a.id, row.querySelector(".kk")));
      list.appendChild(row);
    });
  }

  function startListen(actionId, el) {
    if (listening) { listening.el.classList.remove("listening"); listening.el.textContent = prettyCode(state.map[listening.id]); }
    listening = { id: actionId, el };
    el.classList.add("listening"); el.textContent = "…клавиша…";
    const onKey = (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code === "Escape") { el.classList.remove("listening"); el.textContent = prettyCode(state.map[actionId]); listening = null; window.removeEventListener("keydown", onKey, true); return; }
      // снять конфликт с другой клавишей
      ACTIONS.forEach(a => { if (a.id !== actionId && state.map[a.id] === e.code) state.map[a.id] = DEFAULTS[a.id]; });
      state.map[actionId] = e.code;
      save();
      el.classList.remove("listening"); el.textContent = prettyCode(e.code);
      listening = null;
      window.removeEventListener("keydown", onKey, true);
      renderKeymap();
    };
    window.addEventListener("keydown", onKey, true);
  }

  function prettyCode(code) {
    if (!code) return "—";
    if (code.startsWith("Key")) return code.slice(3);
    if (code.startsWith("Digit")) return code.slice(5);
    const m = { Space: "SPACE", ShiftLeft: "SHIFT", ShiftRight: "R-SHIFT", Tab: "TAB", ControlLeft: "CTRL", ControlRight: "R-CTRL", ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" };
    return m[code] || code.toUpperCase();
  }

  function openCtrl() { renderCtrl(); const w = $("ctrlScreen"); if (w) w.classList.add("on"); }
  function closeCtrl() { const w = $("ctrlScreen"); if (w) w.classList.remove("on"); }

  /* ---------- CSS-надстройка ---------- */
  const style = document.createElement("style");
  style.textContent = 'body.sup-kbd #touchLayer{display:none!important}';
  document.head.appendChild(style);

  /* ---------- публичный API ---------- */
  global.SUP_CTRL = {
    state: state,
    open: openCtrl,
    close: closeCtrl,
    toggleFullscreen: toggleFullscreen,
    isFullscreen: isFullscreen,
    setMode(m) { state.mode = m; save(); applyMode(); }
  };

  function boot() {
    applyMode();
    installInterceptor();
    document.querySelectorAll("[data-fullscreen]").forEach(b => b.addEventListener("click", toggleFullscreen));
    document.querySelectorAll("[data-controls]").forEach(b => b.addEventListener("click", openCtrl));
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();

})(window);
