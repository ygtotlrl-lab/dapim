// התאריך העברי — המנוע של הליבה, מהאפליקציה עצמה (אותו מקור לשניהם)
import { hebrewDate } from '/gius-rag/core/hebrew.js';
// dapim/screen/page.js — מסך התצוגה של גיוס רמת אביב ג׳ («יש קונה עולמו»).
// הדף אינו נושא מפתח למסד: הכל בשער gr-gate, והקוד שבקישור (אחרי #) נבדק שם בכל בקשה.
// השער מחזיר את היום — השקופיות (אירועים מהכרטיסים והקדשות, כל אחת עם שעותיה), «לזכות השותפים» וההגדרות;
// הדף מציג בכל רגע רק את מה שבשעה שלו, מחליף שקופית כל כמה שניות, מתרענן כל חמש דקות ועובר יום בחצות. אינו שומר דבר במכשיר.
(function () {
  'use strict';
  var GATE = 'https://bwlsogunthyqwklzkrrd.supabase.co/functions/v1/gr-gate?forceFunctionRegion=eu-west-2';
  var POLL_MS = 5 * 60 * 1000, RETRY_MS = 30 * 1000, BOARD_MS = 6000, LONG_NAME = 28;
  var DOW = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];
  var MSG = { bad: 'הקישור אינו בתוקף', net: 'אין חיבור — מנסים שוב' };
  // אייקון לכל סוג — קו אחד, כמו באפליקציה
  var ICONS = {
    birth: '<path d="M4 20h16M5 20v-6a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v6"/><path d="M5 16.5c1.2 1 2.3 1 3.5 0s2.3-1 3.5 0 2.3 1 3.5 0 2.3-1 3.5 0"/><path d="M8 13v-3M12 13v-3M16 13v-3"/><path d="M8 6.5c0-.8.6-1.5 0-2.5-.6 1-0 1.7 0 2.5zM12 6.5c0-.8.6-1.5 0-2.5-.6 1-0 1.7 0 2.5zM16 6.5c0-.8.6-1.5 0-2.5-.6 1-0 1.7 0 2.5z"/>',
    family: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
    yahrzeit: '<path d="M9 21h6M10 21V10h4v11"/><path d="M12 7.5c1.3-1 1.3-2.6 0-4.5-1.3 1.9-1.3 3.5 0 4.5z"/>',
    other: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    wed: '<circle cx="9" cy="14" r="5"/><circle cx="15" cy="14" r="5"/><path d="M13.5 6.5l1.5-2.5 1.5 2.5z"/>',
    ded: '<path d="M5 4h11l3 3v13H5z"/><path d="M8.5 10h7M8.5 13.5h7M8.5 17h4"/>'
  };
  var code = decodeURIComponent((location.hash || '').slice(1));
  var data = null, idx = 0, bIdx = 0, slideT = 0, pollT = 0, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // השעה והיום — בשעון ירושלים, כמו בשער
  function jlm() {
    var d = new Date();
    return {
      day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d),
      hm: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
    };
  }
  function tick() {
    var n = jlm(), noon = new Date(n.day + 'T12:00:00');
    $('clock').textContent = n.hm;
    $('hdate').textContent = 'יום ' + DOW[noon.getDay()] + ' · ' + hebrewDate(noon);
    $('gdate').textContent = n.day.split('-').reverse().join('.');
    if (data && data.day !== n.day) load();
  }

  // ── השקופיות של הרגע ──
  // מה במסך עכשיו — שקופית עם שעות משתלטת על המסך בשעות שלה (וכמה כאלה באותה שעה — מתחלפות ביניהן);
  // ובלעדיה — כל שקופיות «כל היום» בסבב
  function now() {
    if (!data) return [];
    var hm = jlm().hm;
    var timed = data.slides.filter(function (s) { return !s.all_day && s.from <= hm && hm < s.to; });
    return timed.length ? timed : data.slides.filter(function (s) { return s.all_day; });
  }
  function show() {
    var list = now(), st = $('stage');
    if (!list.length) {
      st.innerHTML = '<div class="idle"><span class="s-logo"><img src="/gius-rag/design/icon-master.svg" alt=""></span><b>בית חב״ד רמת אביב ג׳</b></div>';
      return;
    }
    idx = idx % list.length;
    var s = list[idx], name = String(s.name || '');
    st.innerHTML = '<article class="slide k-' + esc(s.kind) + (name.length > LONG_NAME ? ' long' : '') + '">' +
      '<svg class="s-ic" viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[s.kind] || ICONS.other) + '</svg>' +
      (s.head ? '<h2>' + esc(s.head) + '</h2>' : '') + '<p>' + esc(name) + '</p></article>' +
      (list.length > 1 ? '<div class="dots">' + list.map(function (_, i) { return '<i' + (i === idx ? ' class="on"' : '') + '></i>'; }).join('') + '</div>' : '');
    idx++;
  }
  function board() {
    var el = $('board-n'), box = el.parentNode, v = data ? data.vip : [];
    $('board-t').textContent = data ? data.cfg.board : '';
    box.classList.toggle('none', !v.length || !data.cfg.board);
    if (!v.length) return;
    bIdx = bIdx % v.length;
    el.textContent = v[bIdx++];
    el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
  }

  function load() {
    if (busy) return;
    clearTimeout(pollT);
    if (!code) { $('stage').innerHTML = '<p class="msg">' + MSG.bad + '</p>'; return; }
    busy = true;
    fetch(GATE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code }) })
      .then(function (r) {
        if (r.status === 403) throw new Error('bad');
        if (!r.ok) throw new Error('net');
        return r.json();
      })
      .then(function (d) {
        busy = false;
        var first = !data;
        data = d;
        $('scr').className = 'scr ' + (d.cfg.layout === 'port' ? 'port' : 'land');
        if (first) { show(); board(); start(); }
        pollT = setTimeout(load, POLL_MS);
      })
      .catch(function (e) {
        busy = false;
        if (e.message === 'bad') { data = null; $('stage').innerHTML = '<p class="msg">' + MSG.bad + '</p>'; $('board-n').parentNode.classList.add('none'); return; }
        if (!data) $('stage').innerHTML = '<p class="msg">' + MSG.net + '</p>';
        pollT = setTimeout(load, RETRY_MS);
      });
  }
  function start() {
    clearInterval(slideT);
    slideT = setInterval(function () { show(); }, (data.cfg.secs || 10) * 1000);
    setInterval(board, BOARD_MS);
  }

  // המסך דולק כל הזמן — נעילת מסך פעילה כשהדפדפן מאפשר, ולחיצה פותחת מסך מלא
  function wake() { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { wake(); load(); } });
  document.addEventListener('click', function () { if (document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(function () { }); });
  window.addEventListener('hashchange', function () { location.reload(); });

  tick(); setInterval(tick, 1000 * 15);
  wake(); load();
})();
