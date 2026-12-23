// התאריך העברי — המנוע של הליבה, מהאפליקציה עצמה (אותו מקור לשניהם)
import { hebDate, hebDayLabel } from '/gius-rag/core/hebrew.js';
// dapim/screen/page.js — מסך התצוגה של גיוס רמת אביב ג׳ («יש קונה עולמו»), בעיצוב של הלקוח.
// הדף אינו נושא מפתח למסד: הכל בשער gr-gate, והקוד שבקישור (אחרי #) נבדק שם בכל בקשה.
// השער מחזיר את היום — השקופיות (אירועים מהכרטיסים, ימי נישואין והקדשות, כל אחת עם שעותיה), «לזכות השותפים» וההגדרות;
// בכל שקופית: שתי שורות קבועות מההגדרות («הפעילות במרכז החסד» · «מוקדשת היום, {תאריך},» — {תאריך} הוא היום העברי), הנוסח של האירוע ונקודתיים, והשם. שקופית עם שעות משתלטת על המסך בשעותיה,
// ובלעדיה — «כל היום» בסבב; ובלי אף אחת — «לזכות השותפים» ושם מתחלף. מתרענן כל דקה ועובר יום בחצות; אינו שומר דבר במכשיר.
// מסך מלא — לחיצה על המסך (או OK בשלט של טלוויזיה חכמה), וגם בדפדפן עצמו: F11, או כרום במצב קיוסק (`--kiosk`) במחשב שמציג.
// טלוויזיה שתלויה על הצד והדפדפן שבה מצייר לרוחב — «סיבוב התמונה» שבהגדרות מסובב את הבמה כולה (cfg.turn, במעלות).
(function () {
  'use strict';
  var GATE = 'https://bwlsogunthyqwklzkrrd.supabase.co/functions/v1/gr-gate?forceFunctionRegion=eu-west-2';
  var POLL_MS = 60 * 1000, RETRY_MS = 30 * 1000, BAD_MS = 5 * 60 * 1000, TICK_MS = 15 * 1000, IDLE_MS = 3000;
  var shown = '';
  var MSG = { bad: 'הקישור אינו בתוקף', net: 'אין חיבור — מנסים שוב' };
  var code = decodeURIComponent((location.hash || '').slice(1));
  var data = null, idx = 0, bIdx = 0, slideT = 0, pollT = 0, busy = false;
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // הבמה בגודל העיצוב, מוקטנת למסך כולו — ומסובבת כשנקבע סיבוב; בתצוגה המוקטנת שבאפליקציה (בתוך iframe) — ישרה תמיד
  var framed = window.top !== window;
  function fit() {
    var st = $('stage'), port = $('scr').classList.contains('port'), turn = !framed && data && +data.cfg.turn || 0;
    var w = port ? 1080 : 1920, h = port ? 1920 : 1080;
    var k = turn ? Math.min(innerWidth / h, innerHeight / w) : Math.min(innerWidth / w, innerHeight / h);
    st.style.transform = 'translate(-50%,-50%) rotate(' + turn + 'deg) scale(' + k + ')';
  }
  // מסך מלא — הדפדפן מרשה רק מתוך לחיצה: עכבר, מגע, או OK בשלט
  function full() {
    var el = document.documentElement, f = el.requestFullscreen || el.webkitRequestFullscreen;
    if (framed || !f || document.fullscreenElement || document.webkitFullscreenElement) return;
    try { var p = f.call(el); if (p && p.catch) p.catch(function () { }); } catch (e) { }
  }
  document.addEventListener('click', full);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter') full(); });
  // השעה והיום — בשעון ירושלים, כמו בשער
  function jlm() {
    var d = new Date();
    return {
      day: new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jerusalem' }).format(d),
      hm: new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hour12: false }).format(d)
    };
  }
  function hebDay(iso) { var h = hebDate(new Date(iso + 'T12:00:00')); return h.ok ? hebDayLabel(h.day) + ' ' + h.monthName : ''; }

  // ── השקופיות של הרגע ──
  function now() {
    if (!data) return [];
    var hm = jlm().hm;
    var timed = data.slides.filter(function (s) { return !s.all_day && s.from <= hm && hm < s.to; });
    return timed.length ? timed : data.slides.filter(function (s) { return s.all_day; });
  }
  function slideHTML(head, name) {
    var line = String(head || '').trim().replace(/:$/, '');
    var fixed = [data.cfg.title, data.cfg.sub.replace('{תאריך}', hebDay(data.day))].filter(function (x) { return x.trim(); });
    return '<p class="head fade">' + fixed.map(function (x) { return '<span>' + esc(x) + '</span>'; }).join('') +
      (line ? '<b>' + esc(line) + ':</b>' : '') + '</p>' +
      '<p class="name fade">' + esc(name) + '</p>';
  }
  // שקופית שאינה משתנה (אחת בלבד, או בלי אירוע) — נשארת כמות שהיא: ציור מחדש היה מריץ את ההופעה ההדרגתית
  // בכל סבב, ונראה כרענון — גם כאן וגם ב«עכשיו במסך» שבאפליקציה
  function show() {
    var list = now(), b = $('body'), h;
    if (list.length) {
      idx = idx % list.length;
      var s = list[idx++];
      h = slideHTML(s.head, s.name);
    } else if (data.vip.length && data.cfg.board) {
      bIdx = bIdx % data.vip.length;
      h = slideHTML(data.cfg.board, data.vip[bIdx++]);
    } else {
      h = '<p class="head fade"><span>' + esc(data.cfg.title) + '</span></p>';
    }
    if (h === shown) return;
    shown = h;
    b.innerHTML = h;
    shrink();
  }
  // שם ארוך — הגופן קטן עד שהשם נכנס במקומו, כמו בעיצוב (שתיים–שלוש שורות)
  function shrink() {
    var n = document.querySelector('.name');
    if (!n) return;
    var port = $('scr').classList.contains('port'), size = port ? 238 : 170;
    n.style.fontSize = size + 'px';
    while (size > 60 && (n.scrollHeight > n.clientHeight + 2 || n.scrollWidth > n.clientWidth + 2)) { size -= 8; n.style.fontSize = size + 'px'; }
  }

  function load() {
    if (busy) return;
    clearTimeout(pollT);
    if (!code) { shown = ''; $('body').innerHTML = '<p class="msg">' + MSG.bad + '</p>'; return; }
    busy = true;
    fetch(GATE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: code }) })
      .then(function (r) {
        if (r.status === 403) throw new Error('bad');
        if (!r.ok) throw new Error('net');
        return r.json();
      })
      .then(function (d) {
        busy = false;
        var first = !data, lay = 'scr ' + (d.cfg.layout === 'land' ? 'land' : 'port');
        // שינוי בהגדרות (פריסה · שניות) — מיד עם הרענון, ולא בטעינה הבאה של הדף
        if (data && (data.cfg.secs !== d.cfg.secs || $('scr').className !== lay)) { first = true; shown = ''; }
        data = d;
        $('scr').className = lay;
        fit();
        if (first) { show(); clearInterval(slideT); slideT = setInterval(show, (d.cfg.secs || 10) * 1000); }
        pollT = setTimeout(load, POLL_MS);
      })
      .catch(function (e) {
        busy = false;
        // קישור שאינו בתוקף — ההודעה, והדף ממשיך לבדוק: איש אינו ליד הטלוויזיה כדי לרענן
        if (e.message === 'bad') { data = null; clearInterval(slideT); shown = ''; $('body').innerHTML = '<p class="msg">' + MSG.bad + '</p>'; pollT = setTimeout(load, BAD_MS); return; }
        if (!data) { shown = ''; $('body').innerHTML = '<p class="msg">' + MSG.net + '</p>'; }
        pollT = setTimeout(load, RETRY_MS);
      });
  }
  // יום חדש — טעינה מחדש בחצות
  function tick() { if (data && data.day !== jlm().day) load(); }

  // המסך דולק כל הזמן — נעילת מסך פעילה כשהדפדפן מאפשר
  function wake() { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { }); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { wake(); load(); } });
  window.addEventListener('hashchange', function () { location.reload(); });
  window.addEventListener('resize', fit);
  // הסמן — גלוי כשמזיזים את העכבר, ונעלם אחרי שלוש שניות בלי תנועה
  var idleT;
  function awake() { document.body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(function () { document.body.classList.add('idle'); }, IDLE_MS); }
  document.addEventListener('mousemove', awake);
  awake();

  fit(); setInterval(tick, TICK_MS);
  wake(); load();
})();
