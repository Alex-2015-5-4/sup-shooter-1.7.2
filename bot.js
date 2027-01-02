/* =====================================================================
   SUP:RUST — бот-модератор.
   Следит за статистикой игроков и пишет ПРЕДУПРЕЖДЕНИЯ (красные) в
   коллекцию reports → их видят администраторы в админ-панели.
   Игроку ничего не отправляется.
   Запускается автоматически в админ-панели (admin.html) и/или на bot.html.
   ===================================================================== */
(function () {
  'use strict';

  const SCAN_MS = 60000;         // период анализа
  const LS_KEY = 'supBotCooldown';
  let timer = null, running = false, booted = false;

  /* ---------- правила ---------- */
  // Возвращают объект-нарушение или null
  const RULES = [
    {
      type: 'no-deaths',
      test(u) {
        const s = u.stats || {};
        if ((s.matches || 0) >= 3 && (s.deaths || 0) === 0 && (s.kills || 0) >= 15) {
          const kpm = ((s.kills || 0) / s.matches).toFixed(1);
          return {
            severity: 'high', title: 'Подозрение на читерство',
            text: 'Игрок имеет ' + s.kills + ' убийств и 0 смертей за ' + s.matches + ' матчей (' + kpm + ' убийств/матч). Аномально высокий результат без смертей.',
            data: 'K/D = ∞ · убийств/матч = ' + kpm,
            suggestion: 'Бан 3 дня до проверки (запись/скриншоты) по п.2.1 правил',
            suggestPreset: '3d', suggestReason: 'Подозрение на читерство (0 смертей)'
          };
        }
        return null;
      }
    },
    {
      type: 'high-kpm',
      test(u) {
        const s = u.stats || {};
        if ((s.matches || 0) >= 5) {
          const kpm = (s.kills || 0) / s.matches;
          if (kpm >= 30) {
            return {
              severity: 'mid', title: 'Очень высокая результативность',
              text: 'Среднее число убийств за матч: ' + kpm.toFixed(1) + ' (порог 30). Возможен aim/чит или бот.',
              data: 'убийств/матч = ' + kpm.toFixed(1) + ' · матчей ' + s.matches,
              suggestion: 'Проверить записи; при подтверждении — бан до 24 часов (п.2.1)',
              suggestPreset: '24h', suggestReason: 'Аномальная результативность'
            };
          }
        }
        return null;
      }
    },
    {
      type: 'high-kd',
      test(u) {
        const s = u.stats || {};
        if ((s.matches || 0) >= 5 && (s.deaths || 0) >= 3) {
          const kd = (s.kills || 0) / s.deaths;
          if (kd >= 8) {
            return {
              severity: 'mid', title: 'Подозрительно высокий K/D',
              text: 'K/D = ' + kd.toFixed(2) + ' при ' + s.matches + ' матчах. Значительно выше среднего по серверу.',
              data: 'K/D = ' + kd.toFixed(2),
              suggestion: 'Наблюдение; при повторе — проверка на читы (п.2.1)',
              suggestPreset: '8h', suggestReason: 'Подозрительный K/D'
            };
          }
        }
        return null;
      }
    },
    {
      type: 'bad-name',
      test(u) {
        const bad = ['admin', 'админ', 'moderator', 'модер', 'cheat', 'hack'];
        const n = (u.nickname || '').toLowerCase();
        for (const w of bad) if (n.includes(w) && !SUP.isMainAdminNick(n)) {
          return {
            severity: 'low', title: 'Подозрительный никнейм',
            text: 'Никнейм «' + u.nickname + '» содержит «' + w + '» — возможная выдача себя за администрацию.',
            data: 'ник: ' + u.nickname,
            suggestion: 'Запросить смену никнейма; при отказе — бан 4 часа (п.2.8)',
            suggestPreset: '4h', suggestReason: 'Никнейм, выдающий себя за админа'
          };
        }
        return null;
      }
    },
    {
      type: 'fast-growth',
      test(u) {
        const s = u.stats || {};
        // очень много убийств при очень малом числе матчей
        if ((s.matches || 0) >= 1 && (s.matches || 0) <= 2 && (s.kills || 0) >= 40) {
          return {
            severity: 'mid', title: 'Всплеск активности',
            text: s.kills + ' убийств всего за ' + s.matches + ' матч(а). Проверить легитимность.',
            data: 'убийств ' + s.kills + ' за ' + s.matches + ' матч.',
            suggestion: 'Наблюдение, проверка логов (п.2.1)',
            suggestPreset: '8h', suggestReason: 'Аномальный всплеск убийств'
          };
        }
        return null;
      }
    }
  ];

  /* ---------- защита от спама отчётов ---------- */
  function cooldowns() { try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch (e) { return {}; } }
  function setCooldown(uid, type) { const c = cooldowns(); c[uid + ':' + type] = Date.now(); try { localStorage.setItem(LS_KEY, JSON.stringify(c)); } catch (e) {} }
  function onCooldown(uid, type) {
    const c = cooldowns(); const t = c[uid + ':' + type];
    return t && (Date.now() - t) < 6 * 3600 * 1000; // 6 часов между одинаковыми предупреждениями
  }

  /* ---------- анализ ---------- */
  async function scan() {
    if (running) return; running = true;
    try {
      const snap = await SUP.db.collection(SUP.C.users).get();
      const users = []; snap.forEach((d) => users.push(Object.assign({ uid: d.id }, d.data())));

      // уже существующие непрочитанные отчёты (чтобы не дублировать)
      let existing = [];
      try { const rs = await SUP.db.collection(SUP.C.reports).where('seen', '==', false).limit(300).get(); rs.forEach((d) => existing.push(d.data())); } catch (e) {}

      for (const u of users) {
        if (!u.nickname) continue;
        if (SUP.isMainAdminNick(u.nickname)) continue;
        for (const rule of RULES) {
          const v = rule.test(u); if (!v) continue;
          if (onCooldown(u.uid, rule.type)) continue;
          const dup = existing.some((r) => r.uid === u.uid && r.type === rule.type);
          if (dup) continue;
          await SUP.db.collection(SUP.C.reports).add({
            uid: u.uid, nickname: u.nickname, type: rule.type,
            severity: v.severity, title: v.title, text: v.text, data: v.data || '',
            suggestion: v.suggestion, suggestPreset: v.suggestPreset, suggestReason: v.suggestReason,
            at: Date.now(), seen: false, by: 'bot'
          });
          setCooldown(u.uid, rule.type);
        }
      }
    } catch (e) {
      console.warn('[SUP BOT]', e && e.message);
    }
    running = false;
  }

  function start() {
    if (timer) return;
    // первый прогон — с задержкой, чтобы Firebase успел
    setTimeout(scan, 5000);
    timer = setInterval(scan, SCAN_MS);
  }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  function boot() {
    if (booted) return; booted = true;
    if (window.SUP && SUP.ready) SUP.ready.then(start).catch(() => {});
    else setTimeout(boot, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.SUP_BOT = { scan: scan, start: start, stop: stop, RULES: RULES };
})();
