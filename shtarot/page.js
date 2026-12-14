// טקסט חופשי עם הדגשה וקו תחתון — המודול של הליבה, מהאפליקציה עצמה (אותו מקור לשניהם)
import { richHTML, richShow } from '/gius/core/rich.js';
// dapim/shtarot/page.js — דף השגרירים של השטרות (גיוס).
// הדף אינו נושא מפתח למסד: כל קריאה וכתיבה עוברות בשער g-gate, והקוד האישי שבקישור (אחרי #) נבדק שם בכל בקשה.
// עובד ברשת בלבד, ואינו שומר דבר במכשיר — מלבד מזהה הלשונית, לזמן שהיא פתוחה, כדי שרענון לא ינעל את האיש מפני עצמו.
(function () {
  'use strict';
  var GATE = 'https://zrftjkghhjhqzopvdzou.supabase.co/functions/v1/g-gate?forceFunctionRegion=eu-central-1';
  var RETRY_MS = 2 * 60 * 60 * 1000, BEAT_MS = 60 * 1000, POLL_MS = 30 * 1000, PAGE = 60;
  var STATUS = {
    na: { l: 'לא ענה', cls: '' }, wrong: { l: 'מספר שגוי', cls: '' }, yes: { l: 'תרם', cls: 'ok' }, pl: { l: 'התחייב', cls: 'gold' },
    int: { l: 'ממתין לפרטים', cls: 'brand' }, cb: { l: 'לחזור אליו', cls: 'warn' },
    no: { l: 'לא מעוניין', cls: '' }, rmv: { l: 'להסיר מהרשימה', cls: 'bad' }
  };
  var GIVE = ['yes', 'pl'];
  // «ממתינים לטיפול» — המצב · הכפתור · המצבים הבאים; כמו באפליקציה (SHT_NEXT).
  // «נסלק» (בלי מצב הבא) — אינה תוצאה ואינה שיחה: רק הסימון «טופל» על שיחת «תרם», שהכסף נסלק.
  var NEXT = [['int', 'טופל', ['pl', 'yes']], ['pl', 'תרם', ['yes']], ['yes', 'נסלק', []]];
  // תפריט התוצאות שבשיחה — בלי «נסלק», שמגיעים אליה רק מ«ממתינים לטיפול».
  var PICK = ['yes', 'pl', 'int', 'cb', 'no', 'rmv'];
  var NO_NAME = 'שם לא ידוע';
  // ההודעות — מחרוזת למשתמש היא קבוע, כמו באפליקציה.
  var MSG = {
    starT: 'פנייה באישור אלישע', starB: 'הכרטיס של האיש מסומן בכוכב. פונים אליו רק אחרי אישור מאלישע.',
    cleared: 'נסלק',
    clearedPre: 'לסמן שהתרומה של ',
    clearedQ: ' נסלקה?',
    stale: 'המצב כבר השתנה — הרשימה תתרענן',
    clearFail: 'הסימון נכשל — נסו שוב',
    clearedOk: 'סומן שנסלק',
    clearNet: 'אין חיבור — לא סומן',
    pickNext: 'נא לבחור את המצב הבא',
    amountPos: 'נא להזין סכום גדול מאפס',
    moveFail: 'ההעברה נכשלה — נסו שוב',
    moved: 'הועבר',
    moveNet: 'אין חיבור — לא הועבר',
    locked: 'האיש בשימוש אצל טלפן אחר',
    net: 'אין חיבור — נסו שוב',
    pickStatus: 'נא לבחור את תוצאת השיחה',
    saveFail: 'השמירה נכשלה — נסו שוב',
    callSaved: 'השיחה נשמרה',
    callNet: 'אין חיבור — השיחה לא נשמרה',
    personEdit: 'עריכת הפרטים',
    needPhone: 'נא למלא טלפון',
    saved: 'נשמר',
    saveNet: 'אין חיבור — לא נשמר',
    dup: 'כפילות',
    dupPre: 'כבר ברשימה: ',
    dupQ: '. לשמור בכל זאת?',
    save: 'שמירה',
    del: 'מחיקה',
    delPerson: 'למחוק את האיש מרשימת השטרות? השיחות שלו יימחקו איתו. המחיקה רכה וניתנת לשחזור במסד.',
    delFail: 'המחיקה נכשלה — נסו שוב',
    deleted: 'נמחק',
    delNet: 'אין חיבור — לא נמחק',
    callEdit: 'עריכת שיחה',
    delCall: 'למחוק את השיחה? המחיקה רכה וניתנת לשחזור במסד.',
    linkBroken: 'הקישור אינו שלם',
    linkBrokenHelp: 'נא לפתוח את הקישור האישי שקיבלתם.',
    linkDead: 'הקישור אינו בתוקף',
    linkDeadHelp: 'נא לבקש קישור חדש.',
    loadFail: 'הטעינה נכשלה',
    loadFailHelp: 'נא לבדוק את החיבור לאינטרנט.'
  };
  var ICONS = {
    call: '<path d="M6.2 3.8h3l1.5 4-2 1.5a12 12 0 0 0 6 6l1.5-2 4 1.5v3a1.6 1.6 0 0 1-1.7 1.6A16.2 16.2 0 0 1 4.6 5.5 1.6 1.6 0 0 1 6.2 3.8z"/>',
    whatsapp: '<g transform="translate(1.6 1.6) scale(.0578)" fill="currentColor" stroke="none"><path fill-rule="evenodd" d="M307.546 52.5655C273.709 18.685 228.706 0.0171895 180.756 0C81.951 0 1.53846 80.404 1.50408 179.235C1.48689 210.829 9.74646 241.667 25.4319 268.844L0 361.736L95.0236 336.811C121.203 351.096 150.683 358.616 180.679 358.625H180.756C279.544 358.625 359.966 278.212 360 179.381C360.017 131.483 341.392 86.4547 307.546 52.5741V52.5655ZM180.756 328.354H180.696C153.966 328.346 127.744 321.16 104.865 307.589L99.4242 304.358L43.034 319.149L58.0834 264.168L54.5423 258.53C39.6304 234.809 31.749 207.391 31.7662 179.244C31.8006 97.1036 98.6334 30.2707 180.817 30.2707C220.61 30.2879 258.015 45.8015 286.145 73.9665C314.276 102.123 329.755 139.562 329.738 179.364C329.703 261.513 262.871 328.346 180.756 328.346V328.354ZM262.475 216.777C257.997 214.534 235.978 203.704 231.869 202.209C227.761 200.713 224.779 199.966 221.796 204.452C218.814 208.939 210.228 219.029 207.615 222.011C205.002 225.002 202.389 225.372 197.911 223.128C193.434 220.885 179.003 216.158 161.891 200.902C148.578 189.024 139.587 174.362 136.975 169.875C134.362 165.389 136.7 162.965 138.934 160.739C140.945 158.728 143.412 155.505 145.655 152.892C147.899 150.279 148.638 148.406 150.133 145.423C151.629 142.432 150.881 139.82 149.764 137.576C148.646 135.333 139.691 113.287 135.952 104.323C132.316 95.5909 128.621 96.777 125.879 96.6309C123.266 96.5019 120.284 96.4762 117.293 96.4762C114.302 96.4762 109.454 97.5935 105.346 102.08C101.238 106.566 89.6691 117.404 89.6691 139.441C89.6691 161.478 105.716 182.785 107.959 185.776C110.202 188.767 139.544 234.001 184.469 253.408C195.153 258.023 203.498 260.782 210.004 262.845C220.731 266.257 230.494 265.776 238.212 264.624C246.816 263.335 264.71 253.786 268.44 243.326C272.17 232.866 272.17 223.893 271.053 222.028C269.936 220.163 266.945 219.037 262.467 216.794L262.475 216.777Z"/></g>',
    chat: '<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4.5 3.8V16A2.5 2.5 0 0 1 4 13.5z"/>',
    down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5.5 12.5l4.2 4.2L18.5 8"/>', edit: '<path d="M14.5 5.5l4 4L9 19H5v-4z"/><path d="M12.5 7.5l4 4"/>', prev: '<path d="M9 6l6 6-6 6"/>', next: '<path d="M15 6l-6 6 6 6"/>'
  };
  function icon(n) { return '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[n] + '</svg>'; }

  var code = decodeURIComponent(String(location.hash || '').replace(/^#/, ''));
  var dev = (function () {
    var k = 'dapim_sht_tab', v = null;
    try { v = sessionStorage.getItem(k); } catch (e) { }
    if (!v) { v = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random()); try { sessionStorage.setItem(k, v); } catch (e) { } }
    return 'page-' + v;
  })();
  var st = { amb: '', admin: false, ambF: '', people: [], calls: [], methods: [], ambs: [], donors: [], q: '', f: 'queue', lim: PAGE, open: null, call: null, nav: [], busy: false };
  var ix = null, beat = 0;

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function phoneShow(ph) { var d = digits(ph); return d.length === 10 && d.charAt(0) === '0' ? d.slice(0, 3) + '-' + d.slice(3) : String(ph || ''); }
  function waLink(ph) { var d = digits(ph); return 'https://wa.me/' + (d.charAt(0) === '0' ? '972' + d.slice(1) : d); }
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function whenShow(ms) { var d = new Date(ms); return p2(d.getDate()) + '/' + p2(d.getMonth() + 1) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function localInput(iso) { if (!iso) return ''; var d = new Date(iso); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + 'T' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function ils(n) { return '₪' + Math.round(Number(n) || 0).toLocaleString('he-IL'); }
  function initials(name) { var w = String(name).trim().split(/\s+/); return (w[0].charAt(0) + (w[1] ? w[1].charAt(0) : '')); }
  function isToday(iso) { return new Date(iso).toDateString() === new Date().toDateString(); }

  var toastT = 0;
  function toast(msg, warn) {
    var box = $('#toast');
    box.innerHTML = '<div' + (warn ? ' class="warn"' : '') + '>' + esc(msg) + '</div>';
    clearTimeout(toastT); toastT = setTimeout(function () { box.innerHTML = ''; }, 3500);
  }

  function gate(body, keepalive) {
    body.code = code;
    return fetch(GATE, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), keepalive: !!keepalive })
      .then(function (r) { return r.json().catch(function () { return { ok: false, why: 'server' }; }); });
  }

  // ── הנגזרות — כמו במסך שבאפליקציה ──
  function callsOf(pid) {
    if (!ix) {
      ix = {};
      st.calls.forEach(function (c) { (ix[c.person_client_id] || (ix[c.person_client_id] = [])).push(c); });
      Object.keys(ix).forEach(function (k) { ix[k].sort(function (a, b) { return Date.parse(a.call_at) - Date.parse(b.call_at); }); });
    }
    return ix[pid] || [];
  }
  function personById(id) { for (var i = 0; i < st.people.length; i++) if (st.people[i].client_id === id) return st.people[i]; return null; }
  function callById(id) { for (var i = 0; i < st.calls.length; i++) if (st.calls[i].client_id === id) return st.calls[i]; return null; }
  function pState(p) {
    var cs = callsOf(p.client_id), last = cs[cs.length - 1], now = Date.now(), t;
    if (!last) return { k: 'new', rank: 1, at: 0 };
    if (last.status === 'cb') { t = last.callback_at ? Date.parse(last.callback_at) : 0; return { k: 'cb', rank: t <= now ? 0 : 3, at: t, last: last }; }
    if (last.status === 'na') { t = Date.parse(last.call_at) + RETRY_MS; return { k: 'na', rank: t <= now ? 2 : 3, at: t, last: last }; }
    return { k: 'done', rank: 9, at: Date.parse(last.call_at), last: last };
  }
  // הסינון — «כל התור», «טרם התקשרו», וכפתור לכל תוצאה, בשמה ובסדרה כמו בתפריט התוצאות שבשיחה; כמו באפליקציה.
  var ORDER = ['na', 'wrong', 'yes', 'pl', 'int', 'cb', 'no', 'rmv'];
  var FILTERS = { queue: function (s) { return s.k !== 'done'; }, 'new': function (s) { return s.k === 'new'; } };
  var FILTER_LIST = [['queue', 'כל התור'], ['new', 'טרם התקשרו']], TITLES = { queue: 'התור', 'new': 'טרם התקשרו' };
  // «נסלק» — מעל «תרם»: מי ששיחת ה«תרם» האחרונה שלו סומנה שנסלקה; ו«תרם» — מי שטרם נסלק.
  ORDER.forEach(function (k) {
    if (k === 'yes') {
      FILTERS.cleared = function (s) { return !!s.last && s.last.status === 'yes' && !!s.last.handled; };
      FILTER_LIST.push(['cleared', 'נסלק']); TITLES.cleared = 'נסלק';
      FILTERS.yes = function (s) { return !!s.last && s.last.status === 'yes' && !s.last.handled; };
    } else FILTERS[k] = function (s) { return !!s.last && s.last.status === k; };
    FILTER_LIST.push([k, STATUS[k].l]); TITLES[k] = STATUS[k].l;
  });
  function matches() {
    var q = st.q.trim().toLowerCase(), qd = digits(q), f = FILTERS[st.f] || FILTERS.queue, rows = [];
    st.people.forEach(function (p) {
      if (st.ambF && (st.ambF === '-' ? p.amb : p.amb !== st.ambF)) return;
      var s = pState(p);
      if (!f(s, p)) return;
      var name = p.name || '';
      if (q && name.toLowerCase().indexOf(q) < 0 && !(qd && digits(p.phone).indexOf(qd) >= 0)) return;
      rows.push({ p: p, st: s, name: name });
    });
    return rows.sort(function (a, b) {
      if (a.st.rank !== b.st.rank) return a.st.rank - b.st.rank;
      if (a.st.rank === 9) return b.st.at - a.st.at;
      if (a.st.at !== b.st.at) return a.st.at - b.st.at;
      if (!a.name !== !b.name) return a.name ? -1 : 1;
      return a.name.localeCompare(b.name, 'he') || String(a.p.phone).localeCompare(String(b.p.phone));
    });
  }

  // התרומות שלי היום — כמו באפליקציה: השינוי מתחילת היום, לכל איש שהשיחה האחרונה שלו היום היא שלי;
  // נכנס לתרומה (התחייב · תרם · נסלק) — נספר, יצא ממנה — יורד, והסכום — ההפרש מהשיחה שלפני היום.
  function giveToday() {
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); t0 = +t0;
    var n = 0, s = 0, g = function (c) { return !!c && GIVE.indexOf(c.status) >= 0; }, a = function (c) { return g(c) ? (Number(c.amount) || 0) : 0; };
    st.people.forEach(function (p) {
      var cs = callsOf(p.client_id), last = cs[cs.length - 1], before = null;
      if (!last || Date.parse(last.call_at) < t0 || last.ambassador !== st.amb) return;
      for (var i = cs.length - 1; i >= 0; i--) if (Date.parse(cs[i].call_at) < t0) { before = cs[i]; break; }
      n += (g(last) ? 1 : 0) - (g(before) ? 1 : 0);
      s += a(last) - a(before);
    });
    return { n: n, sum: s };
  }

  // ── ממתינים לטיפול ──
  // כמו באפליקציה: חלק לכל מצב שממתין לפעולה, כל השיחות של כל השגרירים; הכפתור מעביר למצב הבא —
  // שיחה חדשה ביום הלחיצה, בשגריר של הקישור, והקודמת מסומנת «טופל» ויוצאת מהרכיב.
  function nextOf(c) { for (var i = 0; i < NEXT.length; i++) if (NEXT[i][0] === c.status) return NEXT[i]; return null; }
  function waitHTML() {
    var h = '', total = 0;
    NEXT.forEach(function (part) {
      var list = st.calls.filter(function (c) { return c.status === part[0] && !c.handled && personById(c.person_client_id); })
        .sort(function (a, b) { return Date.parse(b.call_at) - Date.parse(a.call_at); });
      if (!list.length) return;
      total += list.length;
      var give = GIVE.indexOf(part[0]) >= 0, day = '';
      h += '<div class="w-sub">' + esc(STATUS[part[0]].l) + ' <span class="cnt">' + list.length + '</span></div>' + list.map(function (c) {
        var p = personById(c.person_client_id), d = whenShow(Date.parse(c.call_at)).slice(0, 5), hd = d !== day ? '<div class="w-day">' + d + '</div>' : '';
        day = d;
        return hd + '<div class="w-row"><button class="w-main" data-act="open" data-id="' + esc(p.client_id) + '">' +
          (give ? '<b class="w-amt">' + (c.amount != null ? ils(c.amount) : '—') + '</b>' : '') +
          '<span class="w-who"><b>' + esc(p.name || NO_NAME) + '</b><small>' + [esc(c.ambassador || ''), c.note ? richShow(c.note) : ''].filter(Boolean).join(' · ') + '</small></span>' +
          (give && c.method ? '<small class="w-m">' + esc(c.method) + '</small>' : '') + '</button>' +
          '<button class="btn soft sm" data-act="next" data-id="' + esc(c.client_id) + '">' + icon('check') + 'סמן כ' + part[1] + '</button></div>';
      }).join('');
    });
    // רשימה נפתחת, כמו באפליקציה — סגורה בכניסה; הכותרת והמונה תמיד גלויים
    return h ? '<section class="card wait' + (st.waitOpen ? ' open' : '') + '"><h2 class="fold" data-act="wait-toggle" aria-expanded="' + !!st.waitOpen + '">ממתינים לטיפול<span class="cnt">' + total + '</span>' +
      '<span class="st">' + icon(st.waitOpen ? 'up' : 'down') + '</span></h2>' + (st.waitOpen ? h : '') + '</section>' : '';
  }
  function formNext(c) {
    var nx = nextOf(c), p = personById(c.person_client_id);
    if (!nx || !p) return;
    // «נסלק» — שאלה אחת, והסימון «טופל» על שיחת ה«תרם»; בלי שיחה חדשה.
    if (!nx[2].length) {
      sure(MSG.cleared, MSG.clearedPre + (p.name || NO_NAME) + (c.amount != null ? ' (' + ils(c.amount) + ')' : '') + MSG.clearedQ, MSG.cleared).then(function (y) {
        if (!y) return;
        gate({ a: 'cleared', id: c.client_id, dev: dev }).then(function (r) {
          if (!r.ok || !r.calls) { toast(r.why === 'state' ? MSG.stale : MSG.clearFail, true); return; }
          r.calls.forEach(putCall); afterChange(); toast(MSG.clearedOk);
        }, function () { toast(MSG.clearNet, true); });
      });
      return;
    }
    var to = nx[2], one = to.length === 1;
    mdl((p.name || NO_NAME) + ' · ' + nx[1],
      '<div class="fld"><span>המצב הבא</span><div class="os">' + to.map(function (k) {
        return '<button type="button" class="o ' + STATUS[k].cls + (one ? ' on' : '') + '" aria-pressed="' + one + '" data-act="n-to" data-v="' + k + '">' + esc(STATUS[k].l) + '</button>';
      }).join('') + '</div></div>' +
      '<label class="fld"><span>סכום</span><input class="inp" id="n-amt" inputmode="decimal" value="' + esc(c.amount == null ? '' : c.amount) + '"></label>' +
      '<div class="fld"><span>אמצעי</span><div class="os" role="radiogroup" aria-label="אמצעי">' + st.methods.map(function (m) {
        var on = c.method === m;
        return '<button type="button" class="o' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="n-method" data-v="' + esc(m) + '">' + esc(m) + '</button>';
      }).join('') + '</div></div>',
      '<button class="btn ghost" data-act="m-close">ביטול</button><button class="btn" data-act="n-save" data-id="' + esc(c.client_id) + '">' + icon('check') + 'העברה</button>');
  }
  function saveNext(id) {
    var to = $('.o.on[data-act="n-to"]'), a = $('#n-amt'), m = $('.o.on[data-act="n-method"]');
    if (!to) { toast(MSG.pickNext, true); return; }
    var amount = a && a.value.trim() !== '' ? Number(a.value.replace(/[^\d.]/g, '')) : null;
    if (amount != null && !(amount > 0)) { toast(MSG.amountPos, true); return; }
    var btn = $('[data-act="n-save"]'); busy(btn, true);
    gate({ a: 'next', from: id, to: to.dataset.v, amount: amount, method: m ? m.dataset.v : null, dev: dev,
           id: crypto.randomUUID ? crypto.randomUUID() : 'pg-' + Date.now() + '-' + Math.random().toString(36).slice(2) }).then(function (r) {
      busy(btn, false);
      if (!r.ok || !r.calls) { toast(r.why === 'state' ? MSG.stale : MSG.moveFail, true); return; }
      r.calls.forEach(putCall); mdlClose(); afterChange(); toast(MSG.moved);
    }, function () { busy(btn, false); toast(MSG.moveNet, true); });
  }

  // ── המסך ──
  // הלוח — נתונים בלבד, לא סינון: כמה בתור, והשיחות והתרומות של השגריר היום.
  // העיגולים — נתונים בלבד, כמו באפליקציה: בצבע האפליקציה, והסכום בירוק
  function kShort(v) { var a = Math.abs(v); return a >= 1e6 ? (Math.round(v / 1e5) / 10) + 'M' : a >= 1000 ? Math.round(v / 100) / 10 + 'K' : String(Math.round(v)); }
  function dashHTML() {
    var queue = 0;
    st.people.forEach(function (p) { if (pState(p).k !== 'done') queue++; });
    var mine = st.calls.filter(function (c) { return c.ambassador === st.amb && isToday(c.call_at); }), g = giveToday();
    return [['בתור', String(queue), ''], ['השיחות שלי היום', String(mine.length), ''], ['התרומות שלי היום', String(g.n), ''], ['הסכום שלי היום', kShort(g.sum), 'ok', ils(g.sum)]].map(function (t) {
      return '<div class="dot ' + t[2] + '" title="' + esc(t[0] + ' ' + (t[3] || t[1])) + '"><span class="dot-c"><b>' + esc(t[1]) + '</b></span><span class="dot-t">' + t[0] + '</span></div>';
    }).join('');
  }

  // היום לפי שגריר — לשגריר מנהל, שרואה את כולם: לכל שגריר כמה בתור אצלו (השגריר של האיש), ומה עשה היום (השגריר שבשיחה) —
  // שיחות, תרומות וסכום, באותו חשבון כמו בלוח; לחיצה על שורה מסננת את הרשימה אליו.
  function byAmbHTML() {
    if (!st.admin) return '';
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); t0 = +t0;
    var rows = {}, row = function (a) { return rows[a] || (rows[a] = { q: 0, calls: 0, n: 0, sum: 0 }); };
    var g = function (c) { return !!c && GIVE.indexOf(c.status) >= 0; }, amt = function (c) { return g(c) ? (Number(c.amount) || 0) : 0; };
    st.people.forEach(function (p) {
      if (pState(p).k !== 'done') row(p.amb || '').q++;
      var cs = callsOf(p.client_id), last = cs[cs.length - 1], before = null;
      cs.forEach(function (c) { if (Date.parse(c.call_at) >= t0) row(c.ambassador || '').calls++; });
      if (!last || Date.parse(last.call_at) < t0) return;
      for (var i = cs.length - 1; i >= 0; i--) if (Date.parse(cs[i].call_at) < t0) { before = cs[i]; break; }
      var r = row(last.ambassador || '');
      r.n += (g(last) ? 1 : 0) - (g(before) ? 1 : 0);
      r.sum += amt(last) - amt(before);
    });
    var order = st.ambs.concat(Object.keys(rows)).filter(function (a, i, all) { return all.indexOf(a) === i && rows[a] && (rows[a].q || rows[a].calls); });
    if (!order.length) return '';
    return '<section class="card by-amb"><h2>היום לפי שגריר</h2><div class="ba-t">' +
      '<div class="ba-r hd"><span>שגריר</span><span>בתור</span><span>שיחות</span><span>תרומות</span><span>סכום</span></div>' +
      order.map(function (a) {
        var r = rows[a];
        return '<button class="ba-r' + (st.ambF === (a || '-') ? ' on' : '') + '" data-act="amb-f" data-v="' + esc(a || '-') + '"><b>' + esc(a || 'ללא שגריר') + '</b>' +
          '<span>' + r.q + '</span><span>' + r.calls + '</span><span>' + r.n + '</span><span class="ok">' + (r.sum ? ils(r.sum) : '—') + '</span></button>';
      }).join('') + '</div></section>';
  }
  function ambSelHTML() {
    if (!st.admin) return '';
    var n = {};
    st.people.forEach(function (p) { if (pState(p).k !== 'done') { var a = p.amb || '-'; n[a] = (n[a] || 0) + 1; } });
    var list = st.ambs.filter(function (a) { return n[a]; });
    if (n['-']) list.push('-');
    return '<select class="inp' + (st.ambF ? ' on' : '') + '" id="amb-f" aria-label="סינון לפי שגריר"><option value="">כל השגרירים</option>' + list.map(function (a) {
      return '<option value="' + esc(a) + '"' + (st.ambF === a ? ' selected' : '') + '>' + esc(a === '-' ? 'ללא שגריר' : a) + ' · ' + n[a] + '</option>';
    }).join('') + '</select>';
  }
  function badge(s) {
    if (s.k === 'new') return '';
    if (s.k === 'cb') return '<span class="badge warn">' + (s.at ? 'לחזור ' + esc(whenShow(s.at)) : 'לחזור') + '</span>';
    if (s.k === 'na') return '<span class="badge">' + (s.rank === 3 ? 'לא ענה · שוב ב-' + esc(whenShow(s.at).slice(6)) : 'לא ענה') + '</span>';
    var d = STATUS[s.last.status] || { l: s.last.status, cls: '' };
    return '<span class="badge ' + d.cls + '">' + esc(s.last.status === 'yes' && s.last.handled ? 'נסלק' : d.l) + '</span>';
  }
  function listHTML() {
    var list = matches();
    var h = '<h2>' + TITLES[st.f] + '<span class="cnt">' + list.length + '</span></h2>';
    if (!list.length) return h + '<div class="empty">אין כאן אף אחד כרגע</div>';
    h += list.slice(0, st.lim).map(function (r) {
      var n = callsOf(r.p.client_id).length;
      return '<button class="row' + (r.st.rank === 3 ? ' later' : '') + (starred(r.p) ? ' star' : '') + '" data-act="open" data-id="' + esc(r.p.client_id) + '">' +
        '<span class="av">' + (r.name ? esc(initials(r.name)) : icon('call')) + '</span>' +
        '<span class="main"><b' + (r.name ? '' : ' class="unk"') + '>' + esc(r.name || NO_NAME) + '</b><small dir="ltr">' + esc(phoneShow(r.p.phone)) + '</small>' +
          (n ? '<small> · ' + n + ' שיחות</small>' : '') + (st.admin && r.p.amb ? '<small> · ' + esc(r.p.amb) + '</small>' : '') + '</span>' + badge(r.st) + '</button>';
    }).join('');
    if (list.length > st.lim) h += '<div class="more"><button class="btn ghost" data-act="more">הצג עוד · ' + (list.length - st.lim) + '</button></div>';
    return h;
  }
  // «לפי תוצאה» — בורר אחד לשמונה התוצאות, בסדר התפריט שבשיחה, וליד כל אחת — כמה שזו תוצאת השיחה האחרונה שלהם.
  function resHTML() {
    var n = {};
    st.people.forEach(function (p) {
      var s = pState(p);
      FILTER_LIST.slice(2).forEach(function (o) { if (FILTERS[o[0]](s)) n[o[0]] = (n[o[0]] || 0) + 1; });
    });
    return '<select class="inp' + (FILTERS[st.f] && FILTER_LIST.slice(2).some(function (o) { return o[0] === st.f; }) ? ' on' : '') + '" id="res" aria-label="סינון לפי תוצאה">' +
      '<option value="">הכל</option>' + FILTER_LIST.slice(2).map(function (o) {
        return '<option value="' + o[0] + '"' + (st.f === o[0] ? ' selected' : '') + '>' + esc(o[1]) + ' · ' + (n[o[0]] || 0) + '</option>';
      }).join('') + '</select>';
  }
  function toolsSync() {
    var w = $('#wait'); if (w) w.innerHTML = waitHTML();
    var ba = $('#by-amb'); if (ba) ba.innerHTML = byAmbHTML();
    var af = $('#amb-f'); if (af && document.activeElement !== af) af.outerHTML = ambSelHTML();
    document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b.dataset.v === st.f); });
    var r = $('#res');
    if (r && document.activeElement !== r) r.outerHTML = resHTML();
  }
  function viewHTML() {
    // בראש — רכיב אחד: חיפוש וסינון, ומתחתם בקו מקווקו העיגולים; ואחריו «היום לפי שגריר», «ממתינים לטיפול» והרשימה
    return '<section class="card"><input class="inp search" id="q" aria-label="חיפוש לפי שם או טלפון" placeholder="חיפוש לפי שם או טלפון" value="' + esc(st.q) + '">' +
        '<div class="tools"><div class="seg" role="group" aria-label="סינון">' + FILTER_LIST.slice(0, 2).map(function (o) {
          return '<button class="' + (st.f === o[0] ? 'on' : '') + '" data-act="filter" data-v="' + o[0] + '">' + o[1] + '</button>';
        }).join('') + '</div>' + resHTML() + ambSelHTML() + '</div><div class="dash" id="dash">' + dashHTML() + '</div></section>' +
      '<div id="by-amb">' + byAmbHTML() + '</div><div id="wait">' + waitHTML() + '</div>' +
      '<section class="card" id="list">' + listHTML() + '</section>';
  }
  function refresh() {
    ix = null;
    var d = $('#dash'), l = $('#list');
    if (!d || !l) { $('#view').innerHTML = viewHTML(); return; }
    d.innerHTML = dashHTML(); l.innerHTML = listHTML();
    toolsSync();
  }

  // ── חלון האיש ──
  function oBtn(k, cur) {
    return '<button type="button" class="o ' + STATUS[k].cls + (cur === k ? ' on' : '') + '" aria-pressed="' + (cur === k) + '" data-act="st" data-v="' + k + '">' + esc(STATUS[k].l) + '</button>';
  }
  function cardHTML(p) {
    var cs = callsOf(p.client_id), cur = st.call ? callById(st.call) : null, s = cur ? cur.status : '', i = st.nav.indexOf(p.client_id);
    var facts = [['תרומות קודמות', p.past], ['שם במאגר', p.db_name], ['קבוצות וואטסאפ', p.wa_groups], ['מופיע במאגרים', p.sources], ['ניסה לתרום', p.tried], ['הערות', p.note]]
      .filter(function (f) { return f[1]; });
    var hist = cs.filter(function (c) { return !cur || c.client_id !== cur.client_id; }).reverse();
    // הפס — «כרטיס איש קשר», כמו בכרטיסים שבאפליקציה: ✕ בפינה, העיגול והשם במרכז, הטלפון מתחתם, וחיוג · וואטסאפ · עריכה עם תווית
    var act = function (ic, l, attrs, tag) { return '<' + (tag || 'button') + ' class="cb-act" ' + attrs + ' aria-label="' + l + '">' + icon(ic) + '<span>' + l + '</span></' + (tag || 'button') + '>'; };
    var h = '<div class="band cb"><button class="cb-x" data-act="close" aria-label="סגירה">' + icon('close') + '</button>' +
      '<span class="av">' + (p.name ? esc(initials(p.name)) : icon('call')) + '</span>' +
      '<h3 class="cb-name">' + esc(p.name || NO_NAME) + '</h3><div class="cb-sub"><span dir="ltr">' + esc(phoneShow(p.phone)) + '</span></div>' +
      '<div class="cb-acts">' + act('call', 'חיוג', 'href="tel:' + esc(p.phone) + '"', 'a') +
        act('whatsapp', 'וואטסאפ', 'href="' + esc(waLink(p.phone)) + '" target="_blank" rel="noopener noreferrer"', 'a') +
        act('edit', 'עריכה', 'data-act="p-edit"') + '</div></div><div class="body">';
    if (facts.length) h += '<dl class="facts">' + facts.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>';
    var give = GIVE.indexOf(s) >= 0;
    h += '<div id="form"><div class="fld"><span>לא נוצר קשר</span><div class="os">' + oBtn('na', s) + oBtn('wrong', s) + '</div></div>' +
      '<div class="fld"><span>תוצאת השיחה</span><div class="os">' + PICK.map(function (k) { return oBtn(k, s); }).join('') + '</div></div>' +
      '<div id="give-box"' + (give ? '' : ' hidden') + '><label class="fld"><span>סכום</span><input class="inp" id="amt" inputmode="decimal" value="' + esc(cur && cur.amount != null ? cur.amount : '') + '"></label>' +
        '<div class="fld"><span>אמצעי</span><div class="os" role="radiogroup" aria-label="אמצעי">' + st.methods.map(function (m) {
          var on = !!cur && cur.method === m;
          return '<button type="button" class="o' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="method" data-v="' + esc(m) + '">' + esc(m) + '</button>';
        }).join('') + '</div></div></div>' +
      '<label class="fld" id="when-box"' + (s === 'cb' ? '' : ' hidden') + '><span>מתי לחזור</span><input class="inp" type="datetime-local" id="when" value="' + esc(cur ? localInput(cur.callback_at) : '') + '"></label>' +
      '<label class="fld"><span>סיכום השיחה</span>' + richHTML('note', cur ? cur.note : '', { cls: 'inp', ph: 'מה נאמר, מה הוסכם…' }) + '</label>' +
      '<button class="btn save" data-act="save">' + (cur ? 'עדכון השיחה' : 'שמירת השיחה') + '</button></div>';
    if (hist.length) {
      h += '<div class="sec">שיחות קודמות<span class="cnt">' + hist.length + '</span></div><div class="hist">' + hist.map(function (c) {
        var d = STATUS[c.status] || { l: c.status, cls: '' };
        return '<div class="h"><button class="ib h-edit" data-act="c-edit" data-id="' + esc(c.client_id) + '" aria-label="עריכת השיחה" title="עריכת השיחה">' + icon('edit') + '</button><div><span class="badge ' + d.cls + '">' + esc(d.l) + '</span> <small>' + esc(whenShow(Date.parse(c.call_at))) + ' · ' + esc(c.ambassador) + '</small></div>' +
          ((c.amount != null || c.method) ? '<div><b>' + (c.amount != null ? ils(c.amount) : '') + '</b> ' + esc(c.method || '') + '</div>' : '') +
          (c.status === 'cb' && c.callback_at ? '<div><small>לחזור ב-' + esc(whenShow(Date.parse(c.callback_at))) + '</small></div>' : '') +
          (c.note ? '<div class="hn">' + richShow(c.note) + '</div>' : '') + '</div>';
      }).join('') + '</div>';
    }
    return h + '<div class="nav"><button class="btn ghost" data-act="step" data-d="-1"' + (i > 0 ? '' : ' disabled') + '>' + icon('prev') + 'הקודם</button>' +
      '<button class="btn" data-act="step" data-d="1"' + (i >= 0 && i < st.nav.length - 1 ? '' : ' disabled') + '>הבא' + icon('next') + '</button></div></div>';
  }
  function winDraw(top) {
    var win = $('#win'), p = st.open && personById(st.open);
    if (!p) { win.innerHTML = ''; return; }
    var inn = $('.win-in', win);
    if (inn) inn.innerHTML = cardHTML(p);
    else win.innerHTML = '<div class="win" role="dialog" aria-modal="true" aria-label="' + esc(p.name || NO_NAME) + '"><div class="win-bg" data-act="close"></div><div class="win-in">' + cardHTML(p) + '</div></div>';
    if (top) $('.win-in', win).scrollTop = 0;
    snap = formState();
  }

  // ── שינויים שלא נשמרו ──
  // הטופס נשמר בכפתור; יציאה ממנו כשהשתנה — שאלה: «שמירה» · «סגירה בלי שמירה», והרקע — חזרה לטופס.
  var snap = '';
  function pickedStatus() { var on = $('.o.on[data-act="st"]'); return on ? on.dataset.v : ''; }
  function formState() {
    var f = $('#form'); if (!f) return '';
    var on = $('.o.on[data-act="method"]');
    return [pickedStatus(), on ? on.dataset.v : '', ($('#amt') || {}).value, ($('#when') || {}).value, ($('#note') || {}).value].join('\u0001');
  }
  function dirty() { return !!st.open && formState() !== snap; }
  function leave(go) {
    if (!dirty()) { go(); return; }
    var box = document.createElement('div');
    box.className = 'ask';
    box.innerHTML = '<div class="ask-bg" data-ask="back"></div><div class="ask-in" role="alertdialog" aria-modal="true" aria-label="שינויים שלא נשמרו">' +
      '<h3>שינויים שלא נשמרו</h3><p>לשמור את השיחה לפני היציאה?</p>' +
      '<div class="ask-btns"><button class="btn ghost" data-ask="drop">סגירה בלי שמירה</button><button class="btn" data-ask="save">שמירה</button></div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ask]'); if (!b) return;
      box.remove();
      if (b.dataset.ask === 'drop') go();
      else if (b.dataset.ask === 'save') { var w = save(); if (w) w.then(function (ok) { if (ok) go(); }); }
    });
  }

  // ── הנעילה — בשער ──
  function beatSet() {
    clearInterval(beat); beat = 0;
    if (st.open) beat = setInterval(function () { if (st.open) gate({ a: 'beat', person: st.open, dev: dev }).catch(function () { }); }, BEAT_MS);
  }
  function release(pid, keepalive) { if (pid) gate({ a: 'release', person: pid, dev: dev }, keepalive).catch(function () { }); }
  // כרטיס בגיוס שמסומן בכוכב — פונים רק באישור אלישע, כמו באפליקציה.
  function starred(p) { var d = p && p.donor_client_id ? donorById(p.donor_client_id) : null; return !!(d && d.starred); }
  function askStar() {
    return new Promise(function (res) {
      var box = document.createElement('div'); box.className = 'ask';
      box.innerHTML = '<div class="ask-bg" data-ask="no"></div><div class="ask-in" role="alertdialog" aria-modal="true" aria-label="' + MSG.starT + '">' +
        '<h3>' + MSG.starT + '</h3><p>' + MSG.starB + '</p>' +
        '<div class="ask-btns"><button class="btn ghost" data-ask="no">ביטול</button><button class="btn" data-ask="yes">יש אישור</button></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ask]'); if (!b) return;
        box.remove(); res(b.dataset.ask === 'yes');
      });
    });
  }
  function open(id, keepNav) {
    if (st.busy) return Promise.resolve(false);
    if (starred(personById(id))) return askStar().then(function (ok) { return ok ? openNow(id, keepNav) : false; });
    return openNow(id, keepNav);
  }
  function openNow(id, keepNav) {
    st.busy = true;
    if (!keepNav) st.nav = matches().map(function (r) { return r.p.client_id; });
    return gate({ a: 'open', person: id, dev: dev }).then(function (r) {
      st.busy = false;
      if (!r.ok) { toast(r.why === 'locked' ? MSG.locked : MSG.net, true); return false; }
      if (st.open && st.open !== id) release(st.open);
      st.open = id; st.call = null; beatSet(); winDraw(true);
      return true;
    }, function () { st.busy = false; toast(MSG.net, true); return false; });
  }
  function step(d) {
    function at(j) {
      if (j < 0 || j >= st.nav.length) return Promise.resolve(false);
      if (!personById(st.nav[j])) return at(j + d);
      return open(st.nav[j], true).then(function (ok) { return ok || at(j + d); });
    }
    return at(st.nav.indexOf(st.open) + d);
  }
  function close() { release(st.open); st.open = null; st.call = null; snap = ''; beatSet(); winDraw(); refresh(); }

  // ── השיחה ──
  function save() {
    var p = personById(st.open), s = pickedStatus();
    if (!p) return null;
    if (!STATUS[s]) { toast(MSG.pickStatus, true); return null; }
    var give = GIVE.indexOf(s) >= 0, a = $('#amt'), w = $('#when'), n = $('#note'), on = $('.o.on[data-act="method"]');
    var c = { amount: give && a && a.value.trim() !== '' ? Number(a.value.replace(/[^\d.]/g, '')) : null,
              method: give && on ? on.dataset.v : null,
              callback_at: s === 'cb' && w && w.value ? new Date(w.value).toISOString() : null,
              note: n && n.value.trim() ? n.value.trim() : null };
    if (c.amount != null && !(c.amount > 0)) { toast(MSG.amountPos, true); return null; }
    c.status = s; c.person_client_id = p.client_id;
    c.client_id = st.call || (crypto.randomUUID ? crypto.randomUUID() : 'pg-' + Date.now() + '-' + Math.random().toString(36).slice(2));
    return gate({ a: 'call', call: c }).then(function (r) {
      if (!r.ok || !r.call) { toast(MSG.saveFail, true); return false; }
      st.call = r.call.client_id;
      var i = st.calls.findIndex(function (x) { return x.client_id === r.call.client_id; });
      if (i >= 0) st.calls[i] = r.call; else st.calls.push(r.call);
      ix = null;
      winDraw();
      var d = $('#dash'), l = $('#list');
      if (d) d.innerHTML = dashHTML();
      if (l) l.innerHTML = listHTML();
      toolsSync();
      toast(MSG.callSaved);
      return true;
    }, function () { toast(MSG.callNet, true); return false; });
  }

  // ── העריכה — כמו באפליקציה: פרטי האיש ומחיקתו, וכל שיחה קודמת ומחיקתה. ──
  function mdl(title, body, foot) {
    mdlClose();
    var box = document.createElement('div');
    box.className = 'mdl';
    box.innerHTML = '<div class="ask-bg" data-act="m-close"></div><div class="mdl-in" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="mdl-hd"><h3>' + esc(title) + '</h3><button class="ib ghost" data-act="m-close" aria-label="סגירה">' + icon('close') + '</button></div>' +
      '<div class="mdl-body">' + body + '</div><div class="mdl-ft">' + foot + '</div></div>';
    document.body.appendChild(box);
  }
  function mdlClose() { var m = $('.mdl'); if (m) m.remove(); }
  // danger — שאלת מחיקה: האישור באדום הרך; בלעדיו — בצבע האפליקציה, כמו חלון השאלה באפליקציה.
  function sure(title, text, ok, danger) {
    return new Promise(function (res) {
      var box = document.createElement('div');
      box.className = 'ask';
      box.innerHTML = '<div class="ask-bg" data-ask="no"></div><div class="ask-in" role="alertdialog" aria-modal="true" aria-label="' + esc(title) + '">' +
        '<h3>' + esc(title) + '</h3><p>' + esc(text) + '</p>' +
        '<div class="ask-btns"><button class="btn ghost" data-ask="no">ביטול</button><button class="btn' + (danger ? ' danger' : '') + '" data-ask="yes">' + esc(ok) + '</button></div></div>';
      document.body.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target.closest('[data-ask]'); if (!b) return;
        box.remove(); res(b.dataset.ask === 'yes');
      });
    });
  }
  function nul(v) { v = String(v == null ? '' : v).trim(); return v || null; }
  function donorById(id) { for (var i = 0; i < st.donors.length; i++) if (st.donors[i].client_id === id) return st.donors[i]; return null; }
  function afterChange() {
    ix = null; winDraw();
    var d = $('#dash'), l = $('#list');
    if (d) d.innerHTML = dashHTML();
    if (l) l.innerHTML = listHTML();
      toolsSync();
  }
  function busy(el, on) { if (el) el.disabled = on; }

  // פרטי האיש — «שם»: שדה אחד, כמו באפליקציה — ההקלדה מחפשת בכרטיסים, ובחירה משייכת לכרטיס (והשם ממנו); ומה שהוקלד בלי בחירה — שם חופשי; טלפון חובה; הערה.
  function donorListHTML(q) {
    q = String(q || '').trim().toLowerCase();
    if (!q) return '';
    var qd = digits(q), hit = st.donors.filter(function (d) {
      return String(d.name || '').toLowerCase().indexOf(q) >= 0 || (qd && digits(d.phone).indexOf(qd) >= 0);
    }).sort(function (a, b) { return String(a.name).localeCompare(String(b.name), 'he'); }).slice(0, 30);
    if (!hit.length) return '<div class="d-none">לא נמצא כרטיס</div>';
    return hit.map(function (d) {
      return '<button type="button" class="d-it" data-act="d-pick" data-id="' + esc(d.client_id) + '"><b>' + esc(d.name) + '</b>' +
        (d.phone ? '<small dir="ltr">' + esc(phoneShow(d.phone)) + '</small>' : '') + '</button>';
    }).join('');
  }
  function donorBoxHTML(d, name) {
    return d ? '<div class="d-on"><b>' + esc(d.name) + '</b><button type="button" class="ib ghost" data-act="d-clear" aria-label="ביטול הבחירה">' + icon('close') + '</button></div>'
             : '<input class="inp" id="d-q" aria-label="שם — חיפוש כרטיס או שם חופשי" placeholder="חיפוש כרטיס או שם חופשי…" autocomplete="off" value="' + esc(name || '') + '"><div id="d-list" class="d-list"></div>';
  }
  function donorPick(id) {
    var d = id ? donorById(id) : null, box = $('#d-box'), ph = $('#p-phone');
    $('#p-donor').value = d ? d.client_id : '';
    box.innerHTML = donorBoxHTML(d);
    if (ph && d && d.phone && !ph.value.trim()) ph.value = d.phone;
    if (!d) { var q = $('#d-q'); if (q) q.focus(); }
  }
  function formPerson(p) {
    var d = p.donor_client_id ? donorById(p.donor_client_id) : null;
    mdl(MSG.personEdit,
      '<div class="f2"><div class="fld"><span>שם</span><input type="hidden" id="p-donor" value="' + esc(d ? d.client_id : '') + '"><div id="d-box">' + donorBoxHTML(d, p.name) + '</div></div>' +
      '<label class="fld"><span>טלפון *</span><input class="inp" id="p-phone" inputmode="tel" dir="ltr" value="' + esc(p.phone || '') + '"></label></div>' +
      '<label class="fld"><span>הערות</span><input class="inp" id="p-note" value="' + esc(p.note || '') + '"></label>' +
      // השגריר — רק לשגריר מנהל, כמו איש הקשר בתכנית: נלקח מהכרטיס כברירה, ונשמר באיש בלבד — הכרטיס אינו משתנה
      (st.admin ? '<label class="fld"><span>שגריר</span><select class="inp" id="p-amb"><option value="">— ללא —</option>' +
        st.ambs.concat(p.amb && st.ambs.indexOf(p.amb) < 0 ? [p.amb] : []).map(function (a) { return '<option' + (p.amb === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></label>' : ''),
      '<button class="btn ghost" data-act="m-close">ביטול</button><button class="btn danger" data-act="p-del">מחיקה</button>' +
      '<button class="btn" data-act="p-save">שמירה</button>');
  }
  // כפילות — אותו טלפון או אותו שם; אזהרה, והשמירה ממשיכה רק באישור.
  function dupOf(id, name, phone) {
    var pd = digits(phone), nm = String(name || '').trim();
    for (var i = 0; i < st.people.length; i++) {
      var o = st.people[i];
      if (o.client_id === id) continue;
      if ((pd && digits(o.phone) === pd) || (nm && (o.name || '') === nm)) return o;
    }
    return null;
  }
  function savePerson() {
    var p = personById(st.open); if (!p) return;
    var donor = $('#p-donor').value || null, phone = $('#p-phone').value.replace(/[\s-]/g, ''), name = donor ? '' : ($('#d-q') ? $('#d-q').value.trim() : '');
    if (!digits(phone)) { toast(MSG.needPhone, true); return; }
    var dup = dupOf(p.client_id, donor ? donorById(donor).name : name, phone);
    var go = function () {
      var btn = $('[data-act="p-save"]'); busy(btn, true);
      var body = { a: 'person', id: p.client_id, donor: donor, name: nul(name), phone: phone, note: nul($('#p-note').value), dev: dev };
      if (st.admin && $('#p-amb')) body.amb = $('#p-amb').value || null;
      return gate(body).then(function (r) {
        busy(btn, false);
        if (!r.ok || !r.person) { toast(r.why === 'phone' ? MSG.needPhone : MSG.saveFail, true); return; }
        var i = st.people.findIndex(function (x) { return x.client_id === p.client_id; });
        if (i >= 0) st.people[i] = r.person;
        mdlClose(); afterChange(); toast(MSG.saved);
      }, function () { busy(btn, false); toast(MSG.saveNet, true); });
    };
    if (!dup) return go();
    sure(MSG.dup, MSG.dupPre + (dup.name || NO_NAME) + ' · ' + phoneShow(dup.phone) + MSG.dupQ, MSG.save).then(function (y) { if (y) go(); });
  }
  function delPerson() {
    var p = personById(st.open); if (!p) return;
    sure(MSG.del, MSG.delPerson, MSG.del, true).then(function (y) {
      if (!y) return;
      gate({ a: 'person_del', id: p.client_id, dev: dev }).then(function (r) {
        if (!r.ok) { toast(MSG.delFail, true); return; }
        st.people = st.people.filter(function (x) { return x.client_id !== p.client_id; });
        st.calls = st.calls.filter(function (x) { return x.person_client_id !== p.client_id; });
        mdlClose(); st.open = null; st.call = null; snap = ''; beatSet(); ix = null; winDraw(); refresh(); toast(MSG.deleted);
      }, function () { toast(MSG.delNet, true); });
    });
  }

  // שיחה קודמת — תוצאה · שגריר, ולפי התוצאה סכום ואמצעי או מועד לחזור, סיכום; ומחיקה.
  function formCall(c) {
    var give = GIVE.indexOf(c.status) >= 0, ambs = st.ambs.slice();
    if (ambs.indexOf(c.ambassador) < 0) ambs.push(c.ambassador);
    mdl(MSG.callEdit,
      '<div class="f2"><label class="fld"><span>תוצאה *</span><select class="inp" id="c-status">' + Object.keys(STATUS).map(function (k) {
          return '<option value="' + k + '"' + (c.status === k ? ' selected' : '') + '>' + esc(STATUS[k].l) + '</option>'; }).join('') + '</select></label>' +
        '<label class="fld"><span>שגריר מטלפן *</span><select class="inp" id="c-amb">' + ambs.map(function (a) {
          return '<option' + (c.ambassador === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></label></div>' +
      '<div id="c-give"' + (give ? '' : ' hidden') + '><label class="fld"><span>סכום</span><input class="inp" id="c-amt" inputmode="decimal" value="' + esc(c.amount == null ? '' : c.amount) + '"></label>' +
        '<div class="fld"><span>אמצעי</span><div class="os" role="radiogroup" aria-label="אמצעי">' + st.methods.map(function (m) {
          var on = c.method === m;
          return '<button type="button" class="o' + (on ? ' on' : '') + '" role="radio" aria-checked="' + on + '" data-act="c-method" data-v="' + esc(m) + '">' + esc(m) + '</button>';
        }).join('') + '</div></div></div>' +
      '<label class="fld" id="c-when-box"' + (c.status === 'cb' ? '' : ' hidden') + '><span>מתי לחזור</span><input class="inp" type="datetime-local" id="c-when" value="' + esc(localInput(c.callback_at)) + '"></label>' +
      '<label class="fld"><span>סיכום השיחה</span>' + richHTML('c-note', c.note, { cls: 'inp' }) + '</label>',
      '<button class="btn ghost" data-act="m-close">ביטול</button><button class="btn danger" data-act="c-del" data-id="' + esc(c.client_id) + '">מחיקה</button>' +
      '<button class="btn" data-act="c-save" data-id="' + esc(c.client_id) + '">שמירה</button>');
  }
  function putCall(c) {
    var i = st.calls.findIndex(function (x) { return x.client_id === c.client_id; });
    if (i >= 0) st.calls[i] = c; else st.calls.push(c);
  }
  function saveCallEdit(id) {
    var s = $('#c-status').value, give = GIVE.indexOf(s) >= 0, a = $('#c-amt'), w = $('#c-when'), on = $('.o.on[data-act="c-method"]');
    if (!STATUS[s]) { toast(MSG.pickStatus, true); return; }
    var c = { client_id: id, status: s, ambassador: $('#c-amb').value,
              amount: give && a && a.value.trim() !== '' ? Number(a.value.replace(/[^\d.]/g, '')) : null,
              method: give && on ? on.dataset.v : null,
              callback_at: s === 'cb' && w && w.value ? new Date(w.value).toISOString() : null, note: nul($('#c-note').value) };
    if (c.amount != null && !(c.amount > 0)) { toast(MSG.amountPos, true); return; }
    var btn = $('[data-act="c-save"]'); busy(btn, true);
    gate({ a: 'call_edit', call: c, dev: dev }).then(function (r) {
      busy(btn, false);
      if (!r.ok || !r.call) { toast(MSG.saveFail, true); return; }
      putCall(r.call); mdlClose(); afterChange(); toast(MSG.callSaved);
    }, function () { busy(btn, false); toast(MSG.callNet, true); });
  }
  function delCall(id) {
    sure(MSG.del, MSG.delCall, MSG.del, true).then(function (y) {
      if (!y) return;
      gate({ a: 'call_del', id: id, dev: dev }).then(function (r) {
        if (!r.ok) { toast(MSG.delFail, true); return; }
        st.calls = st.calls.filter(function (x) { return x.client_id !== id; });
        if (st.call === id) st.call = null;
        mdlClose(); afterChange(); toast(MSG.deleted);
      }, function () { toast(MSG.delNet, true); });
    });
  }

  // ── המאזינים ──
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var a = el.dataset.act, cur;
    if (a === 'wait-toggle') { st.waitOpen = !st.waitOpen; var w = $('#wait'); if (w) w.innerHTML = waitHTML(); }
    if (a === 'filter') { st.f = el.dataset.v; st.lim = PAGE; refresh(); }
    else if (a === 'amb-f') { st.ambF = st.ambF === el.dataset.v ? '' : el.dataset.v; st.lim = PAGE; refresh(); }
    else if (a === 'more') { st.lim += PAGE * 4; refresh(); }
    else if (a === 'open') open(el.dataset.id);
    else if (a === 'close') leave(close);
    else if (a === 'step') { var d = +el.dataset.d; leave(function () { step(d); }); }
    else if (a === 'save') save();
    else if (a === 'st' || a === 'method') {
      var was = el.classList.contains('on'), grp = a === 'st' ? 'aria-pressed' : 'aria-checked';
      document.querySelectorAll('.o[data-act="' + a + '"]').forEach(function (b) { b.classList.remove('on'); b.setAttribute(grp, 'false'); });
      if (!was) { el.classList.add('on'); el.setAttribute(grp, 'true'); }
      if (a === 'st') { var v = pickedStatus(); $('#give-box').hidden = GIVE.indexOf(v) < 0; $('#when-box').hidden = v !== 'cb'; }
    }
    else if (a === 'reload') location.reload();
    else if (a === 'p-edit') { var pe = personById(st.open); if (pe) formPerson(pe); }
    else if (a === 'c-edit') { var ce = callById(el.dataset.id); if (ce) formCall(ce); }
    else if (a === 'm-close') mdlClose();
    else if (a === 'p-save') savePerson();
    else if (a === 'p-del') delPerson();
    else if (a === 'c-save') saveCallEdit(el.dataset.id);
    else if (a === 'c-del') delCall(el.dataset.id);
    else if (a === 'c-method') {
      var wasM = el.classList.contains('on');
      document.querySelectorAll('.o[data-act="c-method"]').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-checked', 'false'); });
      if (!wasM) { el.classList.add('on'); el.setAttribute('aria-checked', 'true'); }
    }
    else if (a === 'd-pick') donorPick(el.dataset.id);
    else if (a === 'next') { var nc = callById(el.dataset.id); if (nc) formNext(nc); }
    else if (a === 'n-save') saveNext(el.dataset.id);
    else if (a === 'n-to' || a === 'n-method') {
      var wasN = el.classList.contains('on'), attr = a === 'n-to' ? 'aria-pressed' : 'aria-checked';
      document.querySelectorAll('.o[data-act="' + a + '"]').forEach(function (x) { x.classList.remove('on'); x.setAttribute(attr, 'false'); });
      if (!wasN || a === 'n-to') { el.classList.add('on'); el.setAttribute(attr, 'true'); }
    }
    else if (a === 'd-clear') donorPick('');
  });
  document.addEventListener('change', function (e) {
    if (e.target.id === 'res') { st.f = e.target.value || 'queue'; st.lim = PAGE; refresh(); return; }
    if (e.target.id === 'amb-f') { st.ambF = e.target.value; st.lim = PAGE; refresh(); return; }
    if (e.target.id === 'c-status') { var v = e.target.value; $('#c-give').hidden = GIVE.indexOf(v) < 0; $('#c-when-box').hidden = v !== 'cb'; }
  });
  document.addEventListener('input', function (e) {
    if (e.target.id === 'd-q') { var dl = $('#d-list'); if (dl) dl.innerHTML = donorListHTML(e.target.value); return; }
    if (e.target.id === 'q') { st.q = e.target.value; st.lim = PAGE; var l = $('#list'); if (l) l.innerHTML = listHTML();
      toolsSync(); }
  });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if ($('.mdl')) { mdlClose(); return; } if (st.open && !$('.ask')) leave(close); });
  window.addEventListener('pagehide', function () { if (st.open) release(st.open, true); });

  function fail(title, text, retry) {
    $('#view').innerHTML = '<div class="msg"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
      (retry ? '<button class="btn" data-act="reload">ניסיון נוסף</button>' : '') + '</div>';
  }

  // ── עלייה ──
  if (!code) { fail(MSG.linkBroken, MSG.linkBrokenHelp); return; }
  gate({ a: 'load' }).then(function (r) {
    if (!r.ok) {
      if (r.why === 'code') fail(MSG.linkDead, MSG.linkDeadHelp);
      else fail(MSG.loadFail, MSG.loadFailHelp, true);
      return;
    }
    st.amb = r.amb; st.admin = !!r.admin; st.people = r.people; st.calls = r.calls; st.methods = r.methods || []; st.ambs = r.ambs || []; st.donors = r.donors || [];
    $('#amb').textContent = r.amb;
    $('#view').innerHTML = viewHTML();
    // השיחות מתרעננות ברקע — מה שטלפנים אחרים רשמו נכנס לתור בלי רענון הדף.
    setInterval(function () {
      if (document.visibilityState === 'hidden') return;
      gate({ a: 'calls' }).then(function (x) {
        if (!x.ok) return;
        st.calls = x.calls; ix = null;
        var d = $('#dash'), l = $('#list');
        if (d) d.innerHTML = dashHTML();
        if (l) l.innerHTML = listHTML();
      toolsSync();
      }).catch(function () { });
    }, POLL_MS);
  }, function () { fail(MSG.loadFail, MSG.loadFailHelp, true); });
})();
