/* Adhkār 10 — core: utilities, icons, state, catalogue, progress, stats, native bridge.
   No view code here. Religious text comes only from window.DATA (tools/build_content.py). */
(function () {
  'use strict';
  var A = (window.A = {});
  A.playLink = 'https://play.google.com/store/apps/details?id=com.b3labs.adhkar';
  var D = window.DATA,
    P = window.Prayer;

  /* ================= utils ================= */
  A.$ = function (s, r) {
    return (r || document).querySelector(s);
  };
  A.$$ = function (s, r) {
    return Array.prototype.slice.call((r || document).querySelectorAll(s));
  };
  /* The main pages stay laid out behind the one on the screen (ui.js, `.parked`), so that a tab opens at once. To the rest
     of the app a parked page is not there: searches from the document and from the page's frame pass over it. */
  A.live = function (n) {
    return !!n && n.isConnected && !(A.parked && n.closest && n.closest('.parked'));
  };
  A.parked = 0;
  function passOver(host) {
    var one = host.querySelector,
      all = host.querySelectorAll;
    host.querySelector = function (s) {
      var n = one.call(host, s);
      if (!n || !A.parked || !n.closest('.parked')) return n;
      return host.querySelectorAll(s)[0] || null;
    };
    host.querySelectorAll = function (s) {
      var l = all.call(host, s);
      if (!A.parked) return l;
      return Array.prototype.filter.call(l, function (n) {
        return !n.closest('.parked');
      });
    };
  }
  passOver(document);
  A.passOver = passOver;
  var byId = document.getElementById;
  document.getElementById = function (id) {
    var n = byId.call(document, id);
    if (!n || !A.parked || !n.closest('.parked')) return n;
    return document.querySelectorAll('[id="' + id + '"]')[0] || null;
  };
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  A.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ESC[c];
    });
  };
  A.clamp = function (n, a, b) {
    return Math.max(a, Math.min(b, n));
  };
  A.plural = function (n, one, many) {
    return n + ' ' + (n === 1 ? one : many || one + 's');
  };
  A.fmtN = function (n) {
    n = Number(n || 0);
    if (n >= 0 && n < 1000 && (n | 0) === n) return String(n);
    return n.toLocaleString('en-US');
  };
  A.debounce = function (fn, ms) {
    var t;
    function invoke() {
      t = null;
      return fn();
    }
    function run(immediate) {
      clearTimeout(t);
      if (immediate === true) return invoke();
      t = setTimeout(invoke, ms);
    }
    run.flush = function () {
      if (t != null) run(true);
    };
    return run;
  };

  /* ================= icons (24px line set) ================= */
  var IC = {
    home: 'M3.5 11.2 12 4.5l8.5 6.7M5.6 9.6V19.5h12.8V9.6M10 19.5v-5.2h4v5.2',
    book: 'M12 6.6C10 5.1 7.4 4.6 4 4.6v13.2c3.4 0 6 .5 8 2 2-1.5 4.6-2 8-2V4.6c-3.4 0-6 .5-8 2zM12 6.6v13.2',
    beads: 'M12 3a9 9 0 1 0 9 9M12 7v5l3 2M16 3.9l2 1.3M20 7l.7 1.5',
    mosque:
      'M2.4 20.5h19.2M4.2 20.5v-8.3h10.8v8.3M4.2 12.2c0-3.7 2.8-5 5.4-7.6 2.6 2.6 5.4 3.9 5.4 7.6M9.6 4.6V2.7M7.8 20.5v-2.4a1.8 1.8 0 0 1 3.6 0v2.4M18.1 20.5V8.4l1.3-2.7 1.3 2.7v12.1M17.4 11.4h4',
    user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.5 20.5c1-3.7 4-5.5 7.5-5.5s6.5 1.8 7.5 5.5',
    sunrise: 'M3 18h18M6 14.5a6 6 0 0 1 12 0M12 3v5M9.2 5.8 12 3l2.8 2.8M4.5 11.5l1.4.8M19.5 11.5l-1.4.8M7 21.5h10',
    sunset: 'M3 18h18M6 14.5a6 6 0 0 1 12 0M12 8V3M9.2 5.2 12 8l2.8-2.8M4.5 11.5l1.4.8M19.5 11.5l-1.4.8M7 21.5h10',
    halfsun: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 3.5v17',
    sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
    cloud: 'M7.2 17.5a4 4 0 0 1-.5-8 5.5 5.5 0 0 1 10.6 1.3 3.4 3.4 0 0 1-.4 6.7z',
    rain: 'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5zM8.4 18.4l-.8 2.4M12.3 18.4l-.8 2.4M16.2 18.4l-.8 2.4',
    /* the weather outside: weather.js shows the one that is there now */
    wxday:
      'M7.2 19.8a3.7 3.7 0 0 1-.4-7.4 5.1 5.1 0 0 1 9.8 1.2 3.1 3.1 0 0 1-.4 6.2zM12.9 7.3a3.7 3.7 0 1 1 5.5 4.5M16.4 2v.9M20.9 3.9l-.65.65M22.8 8.4h-.9M11.9 3.9l.65.65M20.9 12.9l-.5-.5',
    wxnight:
      'M7.2 19.8a3.7 3.7 0 0 1-.4-7.4 5.1 5.1 0 0 1 9.8 1.2 3.1 3.1 0 0 1-.4 6.2zM13.1 7.1a5.3 5.3 0 0 1 4-4.4 4.3 4.3 0 0 0 5.2 5.8 5.3 5.3 0 0 1-3 3.7',
    wxstorm:
      'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5zM12.7 17l-2.2 2.7h2.9l-2 2.6M7.9 18.2l-.7 2.1M16.8 18.2l-.7 2.1',
    wxsnow:
      'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5zM7.6 18.5h.01M11.9 19.6h.01M16.2 18.5h.01M9.6 21.9h.01M14.3 21.9h.01',
    wxfog:
      'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5zM4.6 18.4h9.8M17.6 18.4h1.8M7.4 21.2h1.4M11.8 21.2h6.6',
    wxdust:
      'M2.8 8.6h9.8a2.45 2.45 0 1 0-2.3-3.3M2.8 12.2h14.8a2.75 2.75 0 1 1-2.6 3.7M2.8 15.8h7.6M5.4 19.6h.01M9.2 20.8h.01M12.6 19.4h.01M18.6 7.4h.01M21 9.2h.01',
    wxoff: 'M8.9 6.3a5.4 5.4 0 0 1 8 2.6 3.3 3.3 0 0 1 2 5.4M15.6 15.4H6.9a3.9 3.9 0 0 1-.4-7.8M4 3.6l16 16.8',
    drop: 'M12 3.2c3.4 4 5.8 7 5.8 10.3a5.8 5.8 0 0 1-11.6 0C6.2 10.2 8.6 7.2 12 3.2zM9.3 14a2.8 2.8 0 0 0 2.4 2.7',
    shower:
      'M5 20.5V7.2a3.4 3.4 0 0 1 6.6-1.1M8.2 10a4.4 4.4 0 0 1 8.2-2.7zM11.3 13l-.6 1.6M15 11.2l-.6 1.6M18.4 12.4l-.6 1.6M13.6 16.4l-.6 1.6M17 16l-.6 1.6',
    wave: 'M4 10v4M8 7v10M12 4v16M16 8v8M20 10.5v3',
    moon: 'M20.5 14.5A8.5 8.5 0 1 1 9.5 3.5a7 7 0 0 0 11 11z',
    bed: 'M3 19v-8M3 15h18v4M21 15v-2.5a3 3 0 0 0-3-3h-7v5.5M6.8 12.6a1.6 1.6 0 1 0 0-.1z',
    bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9zM10 20a2.2 2.2 0 0 0 4 0',
    belloff: 'M6 9a6 6 0 0 1 9.4-4.9M18 9.5c.2 5.3 2.5 7 2.5 7H8M3.5 16.5S6 15 6 9.5M10 20a2.2 2.2 0 0 0 4 0M3 3l18 18',
    compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z',
    spark: 'M12 3c1 4 3 6 7 7-4 1-6 3-7 7-1-4-3-6-7-7 4-1 6-3 7-7z',
    search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.6-4.6',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    down: 'M6 9l6 6 6-6',
    people:
      'M12 4.2a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2zM7.5 15.5c0-2.7 1.9-4.3 4.5-4.3s4.5 1.6 4.5 4.3M4 20.5c0-1.7 1.1-2.8 2.7-2.8s2.7 1.1 2.7 2.8M14.6 20.5c0-1.7 1.1-2.8 2.7-2.8s2.7 1.1 2.7 2.8',
    flag: 'M6 21V4.5M6 5h11.5l-2.3 3.8 2.3 3.700H6',
    fork: 'M12 20.5v-6.2c0-3.6-5.6-3.4-5.6-9.3M12 14.3c0-3.6 5.6-3.4 5.6-9.3M3.6 7.7L6.4 4.9l2.8 2.8M14.8 7.7l2.8-2.8 2.8 2.8',
    split: 'M12 3.5v17M8.5 7.5H4v9h4.5M15.5 7.5H20v9h-4.5',
    up: 'M6 15l6-6 6 6',
    close: 'M6 6l12 12M18 6 6 18',
    more: 'M12 6.5h.01M12 12h.01M12 17.5h.01',
    share: 'M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V12',
    bookmark: 'M6.5 3.5h11v17L12 16.5l-5.5 4z',
    check: 'M5 12.5l4.5 4.5L19 7.5',
    plus: 'M12 5v14M5 12h14',
    minus: 'M5 12h14',
    pause: 'M8.5 5.5v13M15.5 5.5v13',
    /* solid shapes for the player's buttons, drawn with .fill */
    pausef: 'M7 5h3.6v14H7zM13.4 5H17v14h-3.6z',
    stopf: 'M6.5 6.5h11v11h-11z',
    skipb: 'M18 5.5v13L9.5 12zM6 5.5h2.4v13H6z',
    skipf: 'M6 5.5v13l8.5-6.5zM15.6 5.5H18v13h-2.4z',
    stop: 'M8 6.5h8A1.5 1.5 0 0 1 17.5 8v8a1.5 1.5 0 0 1-1.5 1.5H8A1.5 1.5 0 0 1 6.5 16V8A1.5 1.5 0 0 1 8 6.5z',
    repeat: 'M17 2.5l3 3-3 3M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5l-3-3 3-3M20 13v1.5a4 4 0 0 1-4 4H4',
    tune: 'M4 7.5h8.2M17.8 7.5H20M15 4.7a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6zM4 16.5h2.2M11.8 16.5H20M9 13.7a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z',
    reset: 'M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5',
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5V12l3 2',
    cal: 'M4 6h16v14H4zM4 10h16M8 3.5v5M16 3.5v5',
    flame:
      'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.6-8.3.4 1.6 1.4 2.6 2.4 3.1C12 6.4 13.5 4 15.4 3c-.5 2.6.6 4.6 2 6.4 1.1 1.4 1.6 3 1.6 4.8 0 3.9-3 6.8-7 6.8z',
    trophy:
      'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5v1a3.5 3.5 0 0 0 3.6 3.5M16 6h3.5v1a3.5 3.5 0 0 1-3.6 3.5M12 13v4M8.5 20.5h7M9.5 17h5v3.5h-5z',
    heart:
      'M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4 7.6 4c2 0 3.4 1.1 4.4 2.6C13 5.1 14.4 4 16.4 4 20 4 22.4 7.6 21.2 11.1 19.5 15.9 12 20.5 12 20.5z',
    face: 'M4 8.5V6a2 2 0 0 1 2-2h2.5M15.5 4H18a2 2 0 0 1 2 2v2.5M20 15.5V18a2 2 0 0 1-2 2h-2.5M8.5 20H6a2 2 0 0 1-2-2v-2.5M9 9.2v1.3M15 9.2v1.3M12.2 9.2v3.6h-1M9 15.2c1.8 1.5 4.2 1.5 6 0',
    finger:
      'M6.2 18.2c.9-1.8 1.2-3.7 1.2-6.2a4.6 4.6 0 0 1 9.2 0c0 1.2 0 2.3-.2 3.4M12 11.8c0 3.6-.6 6.3-2.1 8.8M16 18.2c-.2.9-.5 1.7-.8 2.5M4.4 15.2c.2-1 .3-2 .3-3.2a7.3 7.3 0 0 1 11.6-5.9M18.5 8.7c.5 1 .8 2.1.8 3.3 0 1.5-.1 2.9-.3 4.2',
    shield: 'M12 2.8 4.5 5.6V11c0 4.9 3.2 8.6 7.5 10.2 4.3-1.6 7.5-5.3 7.5-10.2V5.6z',
    star: 'M12 2.6L14.75 5.35L18.65 5.35L18.65 9.25L21.4 12L18.65 14.75L18.65 18.65L14.75 18.65L12 21.4L9.25 18.65L5.35 18.65L5.35 14.75L2.6 12L5.35 9.25L5.35 5.35L9.25 5.35z',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5.5M12 7.5v.5',
    help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.4 9.3a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2.1-2.6 3.7M12 17.2v.4',
    mail: 'M4.5 5.5h15A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17V7a1.5 1.5 0 0 1 1.5-1.5zM3.5 6.5l8.5 6.5 8.5-6.5',
    coffee:
      'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10.5h1.4a2.6 2.6 0 0 1 0 5.2H16M8 3.5c-.7.8-.7 1.7 0 2.5M12 3.5c-.7.8-.7 1.7 0 2.5',
    link: 'M14 4h6v6M20 4l-9 9M18 14v5.5a.5.5 0 0 1-.5.5h-13a.5.5 0 0 1-.5-.5v-13a.5.5 0 0 1 .5-.5H10',
    copy: 'M9 9h10.5v11.5H9zM5 15H4.5V3.5H16V4',
    text: 'M3.8 18.2 8.6 5.8l4.8 12.4M5.4 14.3h6.4M15.4 11.5h5.6M18.2 8.7v5.6',
    langAr:
      'M15.6 6.2C14.3 5 11.4 4.8 10.1 6.3 8.9 7.7 9.6 10.1 12.2 10.2c1.4.1 2.7-.2 3.8-.7M12.2 10.2C8.7 10.8 6.6 13.1 6.8 15.7c.2 2.7 2.8 4.1 6.3 3.7 1.6-.2 3.1-.7 4.3-1.5',
    langEn: 'M4.5 7.5h5.5M4.5 7.5v9h5.5M4.5 12h4.5M13.5 16.5v-5.5M13.5 12.6a2.8 2.8 0 0 1 5.5.4v3.5',
    shareText: 'M4.5 6.5h15M4.5 11.5h12M4.5 16.5h7.5M17.5 19.5v-6M14.8 16.2l2.7-2.7 2.7 2.7',
    vib: 'M8 4h8v16H8zM4 8v8M20 8v8M2 10v4M22 10v4',
    phones:
      'M4.5 15v-2.5a7.5 7.5 0 0 1 15 0V15M4.5 14.5h2A1.5 1.5 0 0 1 8 16v2.5A1.5 1.5 0 0 1 6.5 20h-.5a1.5 1.5 0 0 1-1.5-1.5zM19.5 14.5h-2A1.5 1.5 0 0 0 16 16v2.5a1.5 1.5 0 0 0 1.5 1.5h.5a1.5 1.5 0 0 0 1.5-1.5z',
    vol: 'M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11',
    widget: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    download: 'M12 4v11M7.8 11.2 12 15.4l4.2-4.2M4.5 16.2v1.8a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1.8',
    upload: 'M12 15V3M7.5 7.5 12 3l4.5 4.5M4 20.5h16',
    trash: 'M4 7h16M10 11v6M14 11v6M5.5 7l1 13h11l1-13M9 7V4h6v3',
    edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
    kaaba:
      'M4 7.5 12 4l8 3.5v9.6L12 20.6l-8-3.5zM4 7.5l8 3.5 8-3.5M12 11v9.6M4 10.6l8 3.5 8-3.5M14.4 19.5v-3.6l2.4-1.1v3.7',
    alarm: 'M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM12 10v3.5l2.5 1.5M3.5 6 7 3M20.5 6 17 3',
    chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
    bars: 'M4.6 12.5h3v6h-3zM10.5 5.5h3v13h-3zM16.4 9.5h3v9h-3zM3 21.5h18',
    play: 'M7 4.5v15l12-7.5z',
    palette:
      'M12 3a9 9 0 0 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-1-.8-1.4-.8-2.4 0-.9.7-1.6 1.6-1.6H17a4 4 0 0 0 4-4C21 6.6 17 3 12 3zM7.5 12.5h.01M9.5 8h.01M14.5 8h.01M17 12h.01',
    globe:
      'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c2.5 2.6 3.7 5.6 3.7 9s-1.2 6.4-3.7 9c-2.5-2.6-3.7-5.6-3.7-9S9.5 5.6 12 3z',
    hands:
      'M3.2 21.8C4.5 20.4 4.7 19.1 4.1 17.6C3 14.9 2.2 13.2 2.4 10.8L2.6 9.1C2.8 7.4 5.3 7.4 5.4 9.2L5.5 12.4M5 7.8L6.9 4.1C7.4 3.1 8.6 2.9 9.2 3.8M7.7 10.8L8.9 4.6C9.4 1.7 11.4 2 10.9 5.2C10.5 7.6 10.4 9.5 9.8 11.4M6.9 12.9C9 13.8 9.9 15.6 9.6 17.7L8.9 21.8M20.8 21.8C19.5 20.4 19.3 19.1 19.9 17.6C21 14.9 21.8 13.2 21.6 10.8L21.4 9.1C21.2 7.4 18.7 7.4 18.6 9.2L18.5 12.4M19 7.8L17.1 4.1C16.6 3.1 15.4 2.9 14.8 3.8M16.3 10.8L15.1 4.6C14.6 1.7 12.6 2 13.1 5.2C13.5 7.6 13.6 9.5 14.2 11.4M17.1 12.9C15 13.8 14.1 15.6 14.4 17.7L15.1 21.8',
    leaf: 'M5 19C5 10 10 4.5 20 4c-.5 10-6 15-15 15zM5 19l7-7',
    eyeoff:
      'M4 4l16 16M9.9 5.700A10 10 0 0 1 12 5.500c6.400 0 10 6.500 10 6.500a17 17 0 0 1-3 3.700M6.300 7.300A16.500 16.500 0 0 0 2 12s3.600 6.500 10 6.500a9.700 9.700 0 0 0 4.300-1M9.900 9.900a3 3 0 0 0 4.200 4.200',
    eye: 'M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 11.5v1',
    locate: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3',
    swap: 'M7 4 3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7',
    moonstar:
      'M19 15.5A8 8 0 1 1 8.5 5a6.5 6.5 0 0 0 10.5 10.5zM17 3l.7 1.8L19.5 5.5l-1.8.7L17 8l-.7-1.8-1.8-.7 1.8-.7z',
    tracker:
      'M13.2 3.6a8.5 8.5 0 1 0 7.2 7.2M18.2 3.9a1.9 1.9 0 1 0 0 3.8 1.9 1.9 0 0 0 0-3.8zM8.4 12.2l2.5 2.5 4.6-4.9',
    insights: 'M4 19V5M4 19h16M7.5 15l3.5-4.5 3 2.5 4.5-6M18.5 7h-2.5M18.5 7v2.5',
    fast: 'M3.6 12.8h16.8c-.2 3.5-2.2 5.9-5.2 7H8.8c-3-1.1-5-3.5-5.2-7zM9 21.5h6M15.4 7.6a3.9 3.9 0 1 1-3.5-5.3 3.1 3.1 0 0 0 3.5 5.3z',
    table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14',
    tap: 'M9.4 13.4V7.2a1.55 1.55 0 0 1 3.1 0v4.6l4.7 1.2a2.3 2.3 0 0 1 1.7 2.7l-.7 3.4a2.3 2.3 0 0 1-2.3 1.9h-3.7a3 3 0 0 1-2.5-1.3l-3.4-5a1.4 1.4 0 0 1 2.2-1.7zM6.6 9.4a4.9 4.9 0 1 1 8.7 0',
    fingers:
      'M7.6 13V6.4a1.3 1.3 0 0 1 2.6 0V4.7a1.3 1.3 0 0 1 2.6 0v1.1a1.3 1.3 0 0 1 2.6 0v2a1.3 1.3 0 0 1 2.6 0v7a6.3 6.3 0 0 1-6.3 6.3c-2.6 0-4.1-1.1-5.4-3.2l-2.5-4.1a1.4 1.4 0 0 1 2.4-1.5zM10.2 6.4v4.8M12.8 5.8v5.4M15.4 7.8v3.6',
    wudu: 'M2.8 14.6h2.7c1.2 0 2.1.3 3 1l1 .7h3.4a1.5 1.5 0 0 1 0 3H9.4M14 18.3l4.5-2.2a1.5 1.5 0 0 1 1.5 2.6l-5.4 2.8c-1 .5-2 .6-3.1.3l-4.3-1.2H2.8M13.6 2.8c2 2.4 3.1 4 3.1 5.6a3.1 3.1 0 0 1-6.2 0c0-1.6 1.1-3.2 3.1-5.6z',
    give: 'M2.8 14.6h2.7c1.2 0 2.1.3 3 1l1 .7h3.4a1.5 1.5 0 0 1 0 3H9.4M14 18.3l4.5-2.2a1.5 1.5 0 0 1 1.5 2.6l-5.4 2.8c-1 .5-2 .6-3.1.3l-4.3-1.2H2.8M13.6 3.4a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2zM13.6 6v3',
    dates:
      'M12.4 2.8c-.4 2.2-1.9 3.8-4.6 5M12.4 2.8c.2 2.8 1.3 4.7 3.6 6.2M12.4 2.8h2.8M7.6 7.8c-1.7 0-3 2.3-3 5.1s1.3 5.1 3 5.1 3-2.3 3-5.1-1.3-5.1-3-5.1zM16.2 9c-1.7 0-3 2.3-3 5.1s1.3 5.1 3 5.1 3-2.3 3-5.1-1.3-5.1-3-5.1zM7.4 11.2c-.4 1-.4 2.4 0 3.4M16 12.4c-.4 1-.4 2.4 0 3.4',
    quran:
      'M12 6C10 4.6 7.2 4.1 3.6 4.3v13.9c3.6-.2 6.4.3 8.4 1.7 2-1.4 4.8-1.9 8.4-1.7V4.3C16.8 4.1 14 4.6 12 6zM12 6v13.9M7.8 9.6l1.6 2-1.6 2-1.6-2zM16.2 9.6l1.6 2-1.6 2-1.6-2z',
    adhkar:
      'M9.6 3.74A8.6 8.6 0 1 0 20.26 14.4A7.6 7.6 0 0 1 9.6 3.74zM12.65 3.48a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0zM16.13 4.79a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0zM18.74 7.44a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0zM19.99 10.95a0.55 0.55 0 1 0 1.1 0a0.55 0.55 0 1 0 -1.1 0z',
    journal: 'M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6zM6 3.5v17M9.5 8h5.5M9.5 11.5h5.5',
    minbar:
      'M2.6 20.6h18.8M4.2 20.6v-3.3h3.5V14h3.5v-3.3h3.4M14.6 20.6V8.8h5.2v11.8M14 8.8c0-2 1.6-2.9 3.2-4.6 1.6 1.7 3.2 2.6 3.2 4.6zM17.2 4.2V2.6',
    mat: 'M5.8 4.4h12.4v15.2H5.8zM9 16.6v-5.2c0-2 1.6-2.7 3-4.2 1.4 1.5 3 2.2 3 4.2v5.2zM7.8 2.4v2M12 2.4v2M16.2 2.4v2M7.8 19.6v2M12 19.6v2M16.2 19.6v2',
    hourglass:
      'M6 3.2h12M6 20.8h12M7.5 3.2v3.2c0 2.6 3.4 3.5 3.4 5.6s-3.4 3-3.4 5.6v3.2M16.5 3.2v3.2c0 2.6-3.4 3.5-3.4 5.6s3.4 3 3.4 5.6v3.2M9.7 6.9h4.6',
    lock: 'M7 10.4h10a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8H7a1.8 1.8 0 0 1-1.8-1.8v-6.4A1.8 1.8 0 0 1 7 10.4zM8 10.4V7.6a4 4 0 0 1 8 0v2.8M12 14.4v2.2',
    qibla: 'M7.9 6.1a8.1 8.1 0 1 0 8.2 0M9.4 2.4h5.2v5.2H9.4zM9.4 4.5h5.2M12 17.4v-6.2M9.3 13.7 12 11l2.7 2.7',
    garment:
      'M9.2 2.8 4.8 5.2 6 10.8l2-.6-1.2 11h10.4L16 10.2l2 .6 1.2-5.6-4.4-2.4c-.5 1-1.5 1.6-2.8 1.6s-2.3-.6-2.8-1.6zM12 4.4v6',
    archive: 'M3.8 4.4h16.4v4.4H3.8zM5.2 8.8v10.8h13.6V8.8M12 11.6v5M9.8 14.6l2.2 2.2 2.2-2.2',
    image:
      'M5.6 4.2h12.8a1.8 1.8 0 0 1 1.8 1.8v12a1.8 1.8 0 0 1-1.8 1.8H5.6A1.8 1.8 0 0 1 3.8 18V6a1.8 1.8 0 0 1 1.8-1.8zM4 16.8l4.6-4.6 3.6 3.6 2.4-2.2 5.4 4.6M15.6 9.2h.01',
    print:
      'M7 8.6V3.4h10v5.2M7 17.2H5.2a1.8 1.8 0 0 1-1.8-1.8v-5a1.8 1.8 0 0 1 1.8-1.8h13.6a1.8 1.8 0 0 1 1.8 1.8v5a1.8 1.8 0 0 1-1.8 1.8H17M7 13.6h10v7H7zM17.2 11.2h.01',
    notebook:
      'M6.4 3.2h10.8a1.6 1.6 0 0 1 1.6 1.6v14.4a1.6 1.6 0 0 1-1.6 1.6H6.4zM6.4 3.2v17.6M4.4 7h3.8M4.4 12h3.8M4.4 17h3.8M12.4 3.2v6.4l1.7-1.4 1.7 1.4V3.2',
    speed: 'M4.4 17.2a8.8 8.8 0 1 1 15.2 0M12 14.2l4.2-4.2M12 14.2a1.2 1.2 0 1 0 0 .01'
  };
  /* duotone layer: a soft tinted fill beneath the line drawing */
  var FILL = {
    home: 'M5.6 9.6 12 4.9l6.4 4.7v9.9H5.6z',
    book: 'M12 6.6C10 5.1 7.4 4.6 4 4.6v13.2c3.4 0 6 .5 8 2z',
    tracker: 'M12 5.8a6.2 6.2 0 1 0 0 12.4 6.2 6.2 0 0 0 0-12.4z',
    mosque: 'M4.2 12.2c0-3.7 2.8-5 5.4-7.6 2.6 2.6 5.4 3.9 5.4 7.6z',
    user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    halfsun: 'M12 3.5a8.5 8.5 0 0 1 0 17z',
    sun: 'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z',
    rain: 'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5z',
    cloud: 1,
    wxday: 'M7.2 19.8a3.7 3.7 0 0 1-.4-7.4 5.1 5.1 0 0 1 9.8 1.2 3.1 3.1 0 0 1-.4 6.2z',
    wxnight: 'M7.2 19.8a3.7 3.7 0 0 1-.4-7.4 5.1 5.1 0 0 1 9.8 1.2 3.1 3.1 0 0 1-.4 6.2z',
    wxstorm: 'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5z',
    wxsnow: 'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5z',
    wxfog: 'M6.9 15.4a3.9 3.9 0 0 1-.4-7.8 5.4 5.4 0 0 1 10.4 1.3 3.3 3.3 0 0 1-.4 6.5z',
    moon: 1,
    moonstar: 1,
    bell: 'M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z',
    compass: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    spark: 1,
    star: 1,
    heart: 1,
    shield: 1,
    flame: 1,
    bars: 1,
    bookmark: 1,
    pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z',
    trophy: 'M8 4h8v5a4 4 0 0 1-8 0z',
    cal: 'M4 6h16v4H4z',
    kaaba: 'M4 7.5 12 4l8 3.5-8 3.5z',
    insights: 'M7.5 15l3.5-4.5 3 2.5 4.5-6V19H7.5z',
    fast: 'M3.6 12.8h16.8c-.2 3.5-2.2 5.9-5.2 7H8.8c-3-1.1-5-3.5-5.2-7z',
    bed: 'M3 15h18v4H3z',
    clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    alarm: 'M12 6.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14z',
    target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    sunrise: 'M6 14.5a6 6 0 0 1 12 0z',
    sunset: 'M6 14.5a6 6 0 0 1 12 0z',
    widget: 'M4 4h7v7H4z',
    leaf: 1,
    gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    help: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    mail: 'M4.5 5.5h15A1.5 1.5 0 0 1 21 7v10a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17V7a1.5 1.5 0 0 1 1.5-1.5z',
    palette: 1,
    globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
    hands:
      'M3.2 21.8C4.5 20.4 4.7 19.1 4.1 17.6C3 14.9 2.2 13.2 2.4 10.8L2.6 9.1C2.7 8.3 3.3 7.9 4 7.9L5 7.8L6.9 4.1C7.4 3.1 8.4 2.9 9.2 3.8C9.7 2 11.4 2.2 10.9 5.2C10.5 7.6 10.4 9.5 9.8 11.4L8.7 14.1C9.6 15.2 9.8 16.4 9.6 17.7L8.9 21.8ZM20.8 21.8C19.5 20.4 19.3 19.1 19.9 17.6C21 14.9 21.8 13.2 21.6 10.8L21.4 9.1C21.3 8.3 20.7 7.9 20 7.9L19 7.8L17.1 4.1C16.6 3.1 15.6 2.9 14.8 3.8C14.3 2 12.6 2.2 13.1 5.2C13.5 7.6 13.6 9.5 14.2 11.4L15.3 14.1C14.4 15.2 14.2 16.4 14.4 17.7L15.1 21.8Z',
    stop: 1,
    tap: 'M9.4 13.4V7.2a1.55 1.55 0 0 1 3.1 0v4.6l4.7 1.2a2.3 2.3 0 0 1 1.7 2.7l-.7 3.4a2.3 2.3 0 0 1-2.3 1.9h-3.7a3 3 0 0 1-2.5-1.3l-3.4-5a1.4 1.4 0 0 1 2.2-1.7z',
    fingers:
      'M7.6 13V6.4a1.3 1.3 0 0 1 2.6 0V4.7a1.3 1.3 0 0 1 2.6 0v1.1a1.3 1.3 0 0 1 2.6 0v2a1.3 1.3 0 0 1 2.6 0v7a6.3 6.3 0 0 1-6.3 6.3c-2.6 0-4.1-1.1-5.4-3.2l-2.5-4.1a1.4 1.4 0 0 1 2.4-1.5z',
    wudu: 'M13.6 2.8c2 2.4 3.1 4 3.1 5.6a3.1 3.1 0 0 1-6.2 0c0-1.6 1.1-3.2 3.1-5.6z',
    give: 'M13.6 3.4a4.1 4.1 0 1 0 0 8.2 4.1 4.1 0 0 0 0-8.2z',
    dates:
      'M7.6 7.8c-1.7 0-3 2.3-3 5.1s1.3 5.1 3 5.1 3-2.3 3-5.1-1.3-5.1-3-5.1zM16.2 9c-1.7 0-3 2.3-3 5.1s1.3 5.1 3 5.1 3-2.3 3-5.1-1.3-5.1-3-5.1z',
    quran: 'M12 6C10 4.6 7.2 4.1 3.6 4.3v13.9c3.6-.2 6.4.3 8.4 1.7z',
    adhkar: 1,
    journal: 'M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6z',
    minbar: 'M14 8.8c0-2 1.6-2.9 3.2-4.6 1.6 1.7 3.2 2.6 3.2 4.6z',
    mat: 'M9 16.6v-5.2c0-2 1.6-2.7 3-4.2 1.4 1.5 3 2.2 3 4.2v5.2z',
    hourglass: 'M7.5 20.8v-1.6c0-1.6 2-2.2 4.5-2.2s4.5.6 4.5 2.2v1.6z',
    lock: 'M7 10.4h10a1.8 1.8 0 0 1 1.8 1.8v6.4a1.8 1.8 0 0 1-1.8 1.8H7a1.8 1.8 0 0 1-1.8-1.8v-6.4A1.8 1.8 0 0 1 7 10.4z',
    qibla: 'M9.4 2.4h5.2v5.2H9.4z',
    garment:
      'M9.2 2.8 4.8 5.2 6 10.8l2-.6-1.2 11h10.4L16 10.2l2 .6 1.2-5.6-4.4-2.4c-.5 1-1.5 1.6-2.8 1.6s-2.3-.6-2.8-1.6z',
    archive: 'M3.8 4.4h16.4v4.4H3.8z',
    print: 'M7 13.6h10v7H7z',
    notebook: 'M6.4 3.2h10.8a1.6 1.6 0 0 1 1.6 1.6v14.4a1.6 1.6 0 0 1-1.6 1.6H6.4z',
    speed: 'M5.2 17.2a8 8 0 1 1 13.6 0z'
  };
  /* the same icons filled, for the tab that is open and the large shortcuts; what is cut out of them is evenodd */
  var SOLID = {
    home: 'M12 3.6 2.9 10.8l1.2 1.5.9-.7v8.6h4.6v-5.3h4.8v5.3H19v-8.6l.9.7 1.2-1.5z',
    adhkar:
      'M9.6 3.74A8.6 8.6 0 1 0 20.26 14.4A7.6 7.6 0 0 1 9.6 3.74zM11.58 3.15a1.35 1.35 0 1 0 2.7 0a1.35 1.35 0 1 0 -2.7 0zM15.45 4.51a1.35 1.35 0 1 0 2.7 0a1.35 1.35 0 1 0 -2.7 0zM18.31 7.46a1.35 1.35 0 1 0 2.7 0a1.35 1.35 0 1 0 -2.7 0zM19.53 11.38a1.35 1.35 0 1 0 2.7 0a1.35 1.35 0 1 0 -2.7 0z',
    quran:
      'M11.3 6.3C9.2 4.8 6.3 4.3 2.9 4.5v13.9c3.4-.2 6.3.3 8.4 1.8zM7.1 9.3l1.8 2.3-1.8 2.3-1.8-2.3zM12.7 6.3c2.1-1.5 5-2 8.4-1.8v13.9c-3.4-.2-6.3.3-8.4 1.8zM16.9 9.3l1.8 2.3-1.8 2.3-1.8-2.3z',
    tracker:
      'M15.06 3.32A9.2 9.2 0 1 0 20.68 8.94A4 4 0 0 1 15.06 3.32zM16 5.6a2.4 2.4 0 1 0 4.8 0a2.4 2.4 0 1 0 -4.8 0zM8.36 11.92L10.57 14.05L14.81 9.55L16.19 10.85L10.63 16.75L7.04 13.28z',
    mosque:
      'M2.6 20.9v-1.6h1.2v-7.3h.4c0-3.5 2.9-4.5 4.6-6.6V2.7h1.6v2.7c1.7 2.1 4.6 3.1 4.6 6.6h.4v7.3h1V8.2l1.6-3.3 1.6 3.3v11.1h1.2v1.6h-9.3v-2.7a1.9 1.9 0 0 0-3.8 0v2.7z',
    user: 'M7.5 7.8a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0 -9 0zM3.8 20.9c.9-4.3 4.2-6.5 8.2-6.5s7.3 2.2 8.2 6.5z',
    journal:
      'M6.2 3h11.2a1.8 1.8 0 0 1 1.8 1.8v14.4a1.8 1.8 0 0 1-1.8 1.8H6.2zM9.4 7.3v1.6h6.4V7.3zM9.4 11.2v1.6h6.4v-1.6z',
    star: 'M12 2.2L14.95 5.05L18.95 5.05L18.95 9.05L21.8 12L18.95 14.95L18.95 18.95L14.95 18.95L12 21.8L9.05 18.95L5.05 18.95L5.05 14.95L2.2 12L5.05 9.05L5.05 5.05L9.05 5.05zM9.1 12a2.9 2.9 0 1 0 5.8 0a2.9 2.9 0 1 0 -5.8 0z',
    phones:
      'M12 3.2a8.7 8.7 0 0 0-8.7 8.7v5.9a2.8 2.8 0 0 0 2.8 2.8h1.4a1.1 1.1 0 0 0 1.1-1.1v-5.6a1.1 1.1 0 0 0-1.1-1.1H5.4v-.9a6.6 6.6 0 0 1 13.2 0v.9h-2.1a1.1 1.1 0 0 0-1.1 1.1v5.6a1.1 1.1 0 0 0 1.1 1.1h1.4a2.8 2.8 0 0 0 2.8-2.8v-5.9A8.7 8.7 0 0 0 12 3.2z',
    clock: 'M2.6 12a9.4 9.4 0 1 0 18.8 0a9.4 9.4 0 1 0 -18.8 0zM11.05 6.9h1.9v4.6l2.7 1.8-1.05 1.6-3.55-2.4z',
    moon: 1,
    moonstar: 1
  };
  /* an icon's stroke and fill paths, for drawing it on a canvas (the desktop pill) */
  A.iconPaths = function (n) {
    var d = IC[n] || IC.spark,
      f = FILL[n];
    return { d: d, f: f === 1 ? d : f || null };
  };
  /* cls "solid" draws the filled form alone; "both" carries it hidden, for a link that fills when it is the current one */
  A.icon = function (n, cls) {
    var d = IC[n] || IC.spark,
      f = FILL[n],
      fd = f === 1 ? d : f,
      sd = SOLID[n] === 1 ? d : SOLID[n],
      so = sd && / solid /.test(' ' + cls + ' ');
    return (
      '<svg class="ic' +
      (n === 'left' || n === 'right' ? ' flip' : '') +
      /* "s" is also the grey second line of a row: a small icon must never take its colour */
      (cls ? ' ' + cls.replace(/\bs\b/, 'i-s') : '') +
      '" viewBox="0 0 24 24" aria-hidden="true">' +
      (so
        ? '<path class="sd" d="' + sd + '"/>'
        : (fd ? '<path class="f" d="' + fd + '"/>' : '') +
          '<path d="' +
          d +
          '"/>' +
          (sd && / both /.test(' ' + cls + ' ') ? '<path class="sd" d="' + sd + '"/>' : '')) +
      '</svg>'
    );
  };

  /* ================= state ================= */
  var KEY = 'adhkar.v10';
  function todayISO() {
    var d = new Date();
    return (
      d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    );
  }
  function defaults() {
    return {
      v: 10,
      /* when this state was last written; the native mirror is preferred at start when it is newer */
      savedAt: 0,
      receipts: { wEvents: '', shelfEvents: '', tEvents: '' },
      profile: { name: '', hue: 'gold', since: todayISO(), onboarded: false, gender: '' },
      loc: null,
      cities: [],
      calc: {
        method: 'mwl',
        asr: 'std',
        highLat: 'angle',
        auto: true,
        adj: { fajr: 0, sunrise: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0 }
      },
      offsets: { ds: 20, de: 15 },
      prefs: {
        accent: 'gold',
        floatRecitation: true,
        floatRecitationSet: false,
        wasiyyahReminder: true,
        autoLoc: true,
        imsak: 0,
        theme: 'auto',
        /* the home-screen widgets: 'app' keeps to the app's own theme, 'auto' to the phone's */
        wTheme: 'app',
        ar: 24,
        arV: 0,
        tr: true,
        en: true,
        h24: false,
        haptics: true,
        motion: true,
        progressNotices: false,
        /* the masjid on Today: 'auto' is that of the country, or one of js/land.js */
        masjid: 'auto',
        weather: false,
        tree: true,
        /* with the weather switched on: 'real' shows it in the sky, 'clear' keeps the sky clear */
        wxSky: 'real',
        calm: false,
        wake: true,
        autoNext: true,
        hfWait: false,
        recite: {
          morning: { mode: 'off', times: 'full' },
          evening: { mode: 'off', times: 'full' },
          sleep: { mode: 'off', times: 'full' },
          route: 'any',
          vol: 0.7,
          silent: false
        },
        todayShortcut: 'deeds',
        hijriAdj: 0,
        /* before hijriFrom the calendar keeps hijriPrev: correcting one month leaves the days already past as they were */
        hijriFrom: '',
        hijriPrev: 0,
        /* the speed of every count in the app: 1, 1.5 or 2 (pace.js) */
        speed: 1,
        /* adhkār / hands-free recitation audio speed */
        auRate: 1,
        /* a copy of everything in Downloads once a week (Android) */
        autoCopy: false,
        /* the tahlīl of the morning and the evening: 10 times, or the 100 of the day */
        tahlil: 10,
        /* subḥānallāh, al-ḥamdu lillāh and Allāhu akbar, a hundred each, morning and evening: only for those who choose them */
        hundreds: false,
        /* the three Quls after Fajr and Maghrib: once, as after every prayer, or the three of morning and evening */
        salahQuls: 1,
        trackPrayers: true,
        sound: false,
        count: 'fingers',
        pace: 'steady',
        lang: null,
        nudge: {
          on: true,
          every: 20,
          over: true,
          tray: true,
          style: 'misbaha',
          light: 'accent',
          motion: 'full',
          size: 'auto',
          /* how firmly the phone answers each count on it: off, light, medium, strong */
          touch: 'light',
          /* the first tap begins a round of 33 at your pace, another pauses it; off, each tap counts one */
          auto: true
        },
        nudgeV: 0,
        widgets: true,
        wearSync: false,
        duaLive: false,
        /* the share card offered at the finish: the day it was last shown, and how often it was waved away */
        shareOffer: {},
        /* the desktop pill: where it sits, how big, what it shows */
        pill: { place: 'top', size: 'compact', hover: true, friday: true, adhkar: true, fast: true }
      },
      notif: {
        enabled: true,
        adhan: true,
        prayers: { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true },
        pre: 0,
        morning: { on: true, after: 20, from: 'fajr' },
        evening: { on: true, after: 30, from: 'asr' },
        sleep: { on: false, at: '22:30' },
        night: { on: false, off: 0, beforeFajr: 0 },
        duha: { on: false },
        white: { on: false },
        cards: { on: true },
        /* once in the evening, when a prayer of the day is not written down (logging.js) */
        log: { on: true },
        friday: { on: true },
        ramadan: { suhoor: true, suhoorMin: 45, iftar: true, ten: true, fitr: true, qada: true },
        smart: true
      },
      counts: {},
      archivedCounts: {},
      archivedItems: {},
      done: {},
      prayed: {},
      removedPrayed: {},
      nights: {},
      fajrSunnah: {},
      duha: {},
      tasbih: {
        cur: 'subhanallah',
        target: 33,
        days: {},
        total: 0,
        per: {},
        live: 0,
        liveBy: {},
        laps: 0,
        custom: [],
        log: [],
        pd: {},
        removedLog: {},
        removedCustom: {},
        /* the batches of counts already taken from the floating island, saved with them so none is counted twice; the
           phone lets a batch go once the app's own copy on disk holds its id */
        nudgeSeen: []
      },
      fasts: {},
      fastPlan: {},
      deeds: {},
      ramadan: { skip: {}, taraweeh: {}, khatm: { juz: {}, done: 0 }, owed: 0, owedFrom: '', fitr: {} },
      jumuah: {
        days: {},
        khutbah: 0,
        overlay: true,
        kahf: { page: 0, verse: 1, rec: '', rate: 1, rep: 1, loopN: 1, loopRep: 0, hint: 0, last: 0 }
      },
      excused: {
        on: false,
        since: null,
        endedAt: 0,
        ended: {},
        days: {},
        cycles: [],
        habit: null,
        remind: false,
        snooze: null,
        kind: 'hayd',
        nifas: []
      },
      qada: { fajr: 0, dhuhr: 0, asr: 0, maghrib: 0, isha: 0, made: 0 },
      iqama: {
        on: false,
        mode: 'offset',
        masjid: '',
        fajr: 20,
        dhuhr: 15,
        asr: 15,
        maghrib: 5,
        isha: 15,
        /* when it was last set, so that two of your devices keep the newer one */
        at: 0,
        fixed: { fajr: '', dhuhr: '', asr: '', maghrib: '', isha: '' }
      },
      silence: { on: false, min: 20, jumuah: 50 },
      journal: { items: [], nudge: { night: true, friday: true, adhan: '' } },
      memo: {},
      /* the Qurʾān (quran.js): the last place, pages read each day, the khatm, what is memorised, saved verses, sūrahs led */
      quran: {
        /* f: where this sitting began, for what "mark as read" records */
        at: { p: 0, t: 0, f: 0 },
        /* the page is on the screen: an app closed on it opens on it again (ui.js) */
        open: 0,
        /* where the small player was put, from its own place: over the page, and over the rest of the app */
        pill: [0, 0, 0, 0],
        /* where else one is reading: left for a look at another page, and still waiting */
        trail: [],
        /* the last verse heard, for the voice to go on from */
        heard: { s: 0, a: 0, t: 0 },
        days: {},
        khatm: { on: false, start: '', end: '', from: 1, by: 'prayer', read: {}, past: [] },
        hifz: {},
        verses: {},
        pageStamp: {},
        removedMarks: {},
        removedDays: {},
        dayStamp: {},
        closedPlans: {},
        planId: '',
        atDone: 0,
        fridayPages: {},
        juzCredit: {},
        marks: [],
        led: {},
        lead: { len: 'usual', plan: {} },
        /* qiyām al-layl / tarāwīḥ: behind an imam, leading or at home, rakʿahs, and the quarter reached each night */
        tw: { way: '', rak: 8, part: 0, end: 0, to: {} },
        /* stay: the notice waits among the notices until its share is done */
        rem: { khatm: '', tw: '', twRam: false, hifz: '', stay: false },
        /* the review of what is memorised: pages a day (0, all that is due), the step its beginning was left at, the day
           it began from, and the pages gone over on the last day of it */
        rv: { n: 0, step: 0, from: '', day: '', done: [] },
        /* what is being memorised now. way: where it goes on from (up from an-Nās, down from al-Baqarah, sN, jN); size: lines
           a day; reps: times each verse is recited; rest: days of the week without a new lesson; last: the day of the last
           one; rec: lessons recited daily until they are firm, { s, a, b, n: good days, l: last day, x: day it slipped };
           now, redo: the lesson open, and one gone over again: { set: [[s, a, b]], i: step, c: times said, n: reps, t } */
        hz: {
          on: false,
          t: 0,
          way: 'up',
          size: 5,
          reps: 10,
          rest: [],
          last: '',
          rec: [],
          now: null,
          redo: null,
          echo: true,
          yrs: 0,
          goal: '',
          from: '',
          off: '',
          sum: 0,
          done: {},
          said: {}
        },
        home: '',
        night: '',
        till: 'on',
        set: 0,
        hint: 0
      },
      travel: { on: true, km: 80, home: null, day: '', dismissed: '', dismissCount: 0, dismissPlace: '' },
      hints: {},
      learn: { last: null, done: {}, quiz: {}, qlog: [], tj: {}, tjLang: '' },
      recent: [],
      paceMs: {},
      saved: [],
      savedStamp: {},
      removedSaved: {},
      last: null,
      badges: {},
      goals: { tasbih: 100 },
      /* updates: asked for once a day; out is when the release came out, asked what was last offered, and when */
      upd: { auto: true, at: 0, attempt: 0, v: '', size: 0, notes: '', asked: '', askedAt: 0 }
    };
  }
  function cleanMap(v) {
    var out = {};
    Object.keys(v).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      out[k] = v[k];
    });
    return out;
  }
  function merge(base, x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return base;
    Object.keys(base).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(x, k)) return;
      var b = base[k],
        v = x[k];
      /* a stored or imported value is kept only when its shape matches the default: never null for an object, never an
         object for an array, so a damaged backup can not break the app */
      var obj = function (o) {
        return !!o && typeof o === 'object' && !Array.isArray(o);
      };
      if (Array.isArray(b)) {
        if (Array.isArray(v)) base[k] = v;
      } else if (obj(b)) {
        if (obj(v)) base[k] = Object.keys(b).length ? merge(b, v) : cleanMap(v);
      } else if (b === null) {
        if (v !== undefined && !Array.isArray(v) && typeof v !== 'function') base[k] = v;
      } else if (typeof v === typeof b && (typeof v !== 'number' || isFinite(v))) base[k] = v;
    });
    return base;
  }
  var ISO_RE = /^\d{4}-\d{2}-\d{2}$/,
    HM_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/,
    ACCENTS = { gold: 1, emerald: 1, sapphire: 1, rose: 1, pearl: 1 },
    THEMES_OK = { auto: 1, dark: 1, light: 1 },
    HIGHLATS = { angle: 1, mid: 1, seventh: 1, none: 1 },
    PRAYER_SET = { fajr: 1, dhuhr: 1, asr: 1, maghrib: 1, isha: 1 };
  /* values whose default is null, enums, dates and free-form maps/arrays are checked so a damaged or crafted backup
     can neither crash a view nor freeze the app */
  function sane(s) {
    var num = function (n) {
      return typeof n === 'number' && isFinite(n);
    };
    s.cities = s.cities
      .filter(function (c) {
        if (
          !c ||
          typeof c.name !== 'string' ||
          typeof c.tz !== 'string' ||
          !c.tz ||
          !Number.isFinite(c.lat) ||
          !Number.isFinite(c.lng) ||
          Math.abs(c.lat) > 90 ||
          Math.abs(c.lng) > 180
        )
          return false;
        try {
          new Intl.DateTimeFormat('en', { timeZone: c.tz });
          return true;
        } catch (e) {
          return false;
        }
      })
      .slice(0, 8);
    var l = s.loc;
    if (l && !(typeof l === 'object' && num(l.lat) && num(l.lng) && Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180))
      s.loc = null;
    var h = s.travel.home;
    if (h && !(typeof h === 'object' && num(h.lat) && num(h.lng) && Math.abs(h.lat) <= 90 && Math.abs(h.lng) <= 180))
      s.travel.home = null;
    if (!P.METHODS || !Object.prototype.hasOwnProperty.call(P.METHODS, s.calc.method)) s.calc.method = 'mwl';
    if (s.calc.asr !== 'std' && s.calc.asr !== 'hanafi') s.calc.asr = 'std';
    if (!Object.prototype.hasOwnProperty.call(HIGHLATS, s.calc.highLat)) s.calc.highLat = 'angle';
    if (!Object.prototype.hasOwnProperty.call(THEMES_OK, s.prefs.theme)) s.prefs.theme = 'auto';
    if (s.prefs.wTheme !== 'app' && !Object.prototype.hasOwnProperty.call(THEMES_OK, s.prefs.wTheme))
      s.prefs.wTheme = 'app';
    if (!Object.prototype.hasOwnProperty.call(ACCENTS, s.prefs.accent)) s.prefs.accent = 'gold';
    var rc = s.prefs.recite;
    ['morning', 'evening', 'sleep'].forEach(function (id) {
      if (['auto', 'voice'].indexOf(rc[id].mode) < 0) rc[id].mode = 'off';
      if (rc[id].times !== 'once') rc[id].times = 'full';
    });
    if ([0.4, 0.7, 1].indexOf(rc.vol) < 0) rc.vol = 0.7;
    if (rc.route !== 'headphones') rc.route = 'any';
    rc.silent = rc.silent === true;
    s.prefs.ar = A.clamp(s.prefs.ar, 18, 54);
    if (s.prefs.arV !== 1) {
      if (s.prefs.ar === 30) s.prefs.ar = 24;
      s.prefs.arV = 1;
    }
    s.prefs.hijriAdj = A.clamp(Math.round(s.prefs.hijriAdj), -2, 2);
    s.prefs.hijriPrev = A.clamp(Math.round(s.prefs.hijriPrev), -2, 2);
    if (!/^\d{4}-\d\d-\d\d$/.test(s.prefs.hijriFrom)) s.prefs.hijriFrom = '';
    s.ramadan.owed = A.clamp(Math.round(s.ramadan.owed) || 0, 0, 400);
    /* counting is on the fingers for everyone: the tap counter is gone, and so is the choice of it */
    s.prefs.count = 'fingers';
    s.prefs.nudge.every = A.clamp(Math.round(s.prefs.nudge.every) || 20, 5, 180);
    /* 14.6.1: the island reaches you over other apps (Android asks once for the permission) and counts on its own */
    if (s.prefs.nudgeV !== 1) {
      s.prefs.nudge.over = true;
      s.prefs.nudge.auto = true;
      s.prefs.nudgeV = 1;
    }
    if (!ISO_RE.test(s.profile.since)) s.profile.since = todayISO();
    if (!HM_RE.test(s.notif.sleep.at)) s.notif.sleep.at = '22:30';
    var night = s.notif.night;
    if ([-30, 0, 30, 60].indexOf(night.off) < 0) night.off = 0;
    night.beforeFajr = A.clamp(Math.round(night.beforeFajr), 0, 480);
    /* what is known of the rules of tajwīd: a box from 0 to 5, when it was last asked, and what it was taken for */
    Object.keys(s.learn.tj).forEach(function (k) {
      var x = s.learn.tj[k];
      if (!/^[a-zA-Z]{3,16}$/.test(k) || !x || typeof x !== 'object' || !(x.at >= 0)) return delete s.learn.tj[k];
      x.b = Math.max(0, Math.min(5, Math.round(+x.b) || 0));
      x.at = Math.min(+x.at, Date.now());
      if (x.x && typeof x.x !== 'string') delete x.x;
    });
    if (s.learn.tjLang !== 'ar' && s.learn.tjLang !== 'en') s.learn.tjLang = '';
    if (
      s.learn.last &&
      (typeof s.learn.last !== 'object' || typeof s.learn.last.p !== 'string' || !/^[a-z]+$/.test(s.learn.last.p))
    )
      s.learn.last = null;
    if (s.last) {
      var la = s.last;
      if (
        typeof la !== 'object' ||
        typeof la.c !== 'string' ||
        !/^[a-z0-9-]+$/i.test(la.c) ||
        !ISO_RE.test(la.d || '') ||
        (la.p != null && !Object.prototype.hasOwnProperty.call(PRAYER_SET, la.p))
      )
        s.last = null;
    }
    if (s.prefs.lang !== null && s.prefs.lang !== 'ar' && s.prefs.lang !== 'en') s.prefs.lang = null;
    if (s.excused.since != null) {
      var lp = P.partsIn(Date.now(), (s.loc && s.loc.tz) || ''),
        t0 = P.keyOf(lp.y, lp.m, lp.d);
      if (
        typeof s.excused.since !== 'string' ||
        !ISO_RE.test(s.excused.since) ||
        s.excused.since < P.shiftKey(t0, -400) ||
        s.excused.since > P.shiftKey(t0, 2)
      ) {
        s.excused.on = false;
        s.excused.since = null;
      }
    } else if (s.excused.on) {
      s.excused.on = false;
    }
    /* hers alone: a brother's record never holds one, whatever a backup says */
    if (s.excused.on && s.profile && s.profile.gender === 'm') s.excused.on = false;
    /* sanitize free-form map & array entries so totals and views never throw on damaged backups */
    (function (q) {
      if (!q || typeof q !== 'object') return;
      var page = function (p) {
        return (num(p) || typeof p === 'string') && /^[1-9]\d{0,2}$/.test(String(p)) && +p <= 604;
      };
      function date(k) {
        if (typeof k !== 'string' || !ISO_RE.test(k)) return false;
        var ms = Date.parse(k + 'T00:00:00Z');
        return isFinite(ms) && new Date(ms).toISOString().slice(0, 10) === k;
      }
      function period(x) {
        return !!x && typeof x === 'object' && !Array.isArray(x) && date(x.start) && date(x.end) && x.start <= x.end;
      }
      var maxAyah = function (sura) {
        return window.QURAN && window.QURAN.s && window.QURAN.s[sura - 1] ? window.QURAN.s[sura - 1][3] : 286;
      };
      Object.keys(q.days).forEach(function (k) {
        var d = q.days[k];
        if (!date(k)) delete q.days[k];
        else if (Array.isArray(d)) {
          var seen = {},
            out = [];
          for (var i = 0; i < d.length && out.length < 604; i++) {
            var v = d[i];
            if (page(v)) {
              var n = +v;
              if (!seen[n]) {
                seen[n] = 1;
                out.push(n);
              }
            }
          }
          if (out.length) q.days[k] = out;
          else delete q.days[k];
        } else if (!num(d) || d <= 0 || d > 604 || d % 1) delete q.days[k];
      });
      q.khatm.on = q.khatm.on === true;
      if (q.khatm.on && !period(q.khatm)) q.khatm.on = false;
      if (!date(q.khatm.start)) q.khatm.start = '';
      if (!date(q.khatm.end)) q.khatm.end = '';
      if (q.khatm.by !== 'day') q.khatm.by = 'prayer';
      q.khatm.past = q.khatm.past
        .filter(period)
        .map(function (x) {
          return { start: x.start, end: x.end };
        })
        .slice(-500);
      q.khatm.from = page(q.khatm.from) ? +q.khatm.from : 1;
      Object.keys(q.khatm.read).forEach(function (p) {
        if (!page(p) || !date(q.khatm.read[p])) delete q.khatm.read[p];
      });
      Object.keys(q.hifz).forEach(function (p) {
        var h = q.hifz[p];
        if (!page(p) || !Array.isArray(h) || [1, 2, 3].indexOf(h[0]) < 0 || !date(h[1])) delete q.hifz[p];
        else {
          var iv = num(h[2]) && h[2] >= 1 && h[2] <= 60 && h[2] % 1 === 0 ? h[2] : h[0] === 3 ? 14 : 1;
          q.hifz[p] = [h[0], h[1], iv];
        }
      });
      var seenMarks = {},
        cleanMarks = [];
      for (var mi = 0; mi < q.marks.length && cleanMarks.length < 200; mi++) {
        var m = q.marks[mi];
        if (
          !m ||
          typeof m !== 'object' ||
          Array.isArray(m) ||
          !Number.isInteger(m.s) ||
          m.s < 1 ||
          m.s > 114 ||
          !Number.isInteger(m.a) ||
          m.a < 1 ||
          m.a > maxAyah(m.s)
        )
          continue;
        var mk = m.s + ':' + m.a;
        if (seenMarks[mk]) continue;
        seenMarks[mk] = 1;
        var mt = num(m.t) && m.t >= 0 && isFinite(new Date(m.t).getTime()) ? m.t : 0;
        cleanMarks.push({ s: m.s, a: m.a, t: mt });
      }
      q.marks = cleanMarks;
      q.at.p = page(q.at.p) ? +q.at.p : 0;
      if (!q.at.p || !Number.isInteger(q.atDone) || q.atDone < 0 || q.atDone > 605) q.atDone = 0;
      q.at.t = num(q.at.t) && q.at.t >= 0 ? q.at.t : 0;
      q.at.f = page(q.at.f) && +q.at.f <= q.at.p ? +q.at.f : q.at.p;
      q.open = q.open ? 1 : 0;
      for (const key of Object.keys(q.verses)) {
        const [s, a] = key.split(':').map(Number),
          h = q.verses[key];
        if (
          key !== s + ':' + a ||
          !(s >= 1 && s <= 114 && a >= 1 && a <= maxAyah(s) && Number.isInteger(s) && Number.isInteger(a)) ||
          !Array.isArray(h) ||
          ![0, 1, 2, 3].includes(h[0]) ||
          !date(h[1]) ||
          !Number.isInteger(h[2]) ||
          h[2] < 1 ||
          h[2] > 60 ||
          !num(h[3])
        )
          delete q.verses[key];
      }
      for (const field of ['removedMarks', 'removedDays', 'dayStamp', 'closedPlans', 'pageStamp', 'fridayPages'])
        for (const key of Object.keys(q[field])) if (!num(q[field][key])) delete q[field][key];
      for (const p of Object.keys(q.juzCredit)) if (!page(p) || !date(q.juzCredit[p])) delete q.juzCredit[p];
      if (!Array.isArray(q.pill) || q.pill.length !== 4) q.pill = [0, 0, 0, 0];
      q.pill = q.pill.map(function (v) {
        return num(v) && Math.abs(v) <= 1 ? v : 0;
      });
      q.trail = q.trail
        .filter(function (x) {
          return x && typeof x === 'object' && page(x.p) && num(x.t) && x.t >= 0;
        })
        .map(function (x) {
          return { p: +x.p, t: x.t };
        })
        .slice(0, 3);
      if (!(Number.isInteger(q.heard.s) && q.heard.s >= 1 && q.heard.s <= 114)) q.heard = { s: 0, a: 0, t: 0 };
      else if (!(Number.isInteger(q.heard.a) && q.heard.a >= 1 && q.heard.a <= maxAyah(q.heard.s))) q.heard.a = 1;
      q.heard.t = num(q.heard.t) && q.heard.t >= 0 ? q.heard.t : 0;
      if (['', 'on', 'deep', 'off'].indexOf(q.night) < 0) q.night = '';
      if (['page', 'sura', 'on'].indexOf(q.till) < 0) q.till = 'on';
      q.set = num(q.set) && q.set >= 0 ? Math.floor(q.set) : 0;
      q.hint = q.hint ? 1 : 0;
      /* a passage is a sūrah's number, or 'r' and the number of a quarter of a ḥizb */
      var place = function (x) {
        var str = String(x),
          r = /^r([1-9]\d{0,2})$/.exec(str);
        return r ? +r[1] <= 240 : /^[1-9]\d{0,2}$/.test(str) && +str <= 114;
      };
      Object.keys(q.led).forEach(function (x) {
        if (!place(x) || !date(q.led[x])) delete q.led[x];
      });
      var PLAN_KEY = /^(?:fajr|maghrib|isha|tarawih):(?:short|usual|long)(?:2|4|6|8|10|20)?$/;
      Object.keys(q.lead.plan).forEach(function (k) {
        var set = q.lead.plan[k];
        if (!PLAN_KEY.test(k) || !Array.isArray(set)) {
          delete q.lead.plan[k];
          return;
        }
        var clean = [];
        for (var pi = 0; pi < set.length && clean.length < 20; pi++) {
          var id = set[pi];
          if ((num(id) || typeof id === 'string') && place(id))
            clean.push(typeof id === 'string' && id.charAt(0) === 'r' ? id : +id);
        }
        if (clean.length) q.lead.plan[k] = clean;
        else delete q.lead.plan[k];
      });
      if (['short', 'usual', 'long'].indexOf(q.lead.len) < 0) q.lead.len = 'usual';
      if (['imam', 'lead', 'home'].indexOf(q.tw.way) < 0) q.tw.way = '';
      if ([1, 2].indexOf(q.tw.part) < 0) q.tw.part = 0;
      if (!(q.tw.end >= 20 && q.tw.end <= 29) || q.tw.end % 1) q.tw.end = 0;
      ['khatm', 'tw', 'hifz'].forEach(function (k) {
        if (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].indexOf(q.rem[k]) < 0) q.rem[k] = '';
      });
      q.rem.stay = q.rem.stay === true;
      q.rem.twRam = !!q.rem.tw && q.rem.twRam === true;
      if ([2, 5, 10, 20].indexOf(q.rv.n) < 0) q.rv.n = 0;
      if ([1, 2, 3].indexOf(q.rv.step) < 0) q.rv.step = 0;
      if (!date(q.rv.from)) q.rv.from = '';
      if (!date(q.rv.day)) q.rv.day = '';
      q.rv.done = Array.isArray(q.rv.done)
        ? q.rv.done
            .filter(function (p, i, all) {
              return page(p) && all.indexOf(p) === i;
            })
            .map(Number)
        : [];
      (function (z) {
        const verses = (s, a, b) =>
          [s, a, b].every(Number.isInteger) && s >= 1 && s <= 114 && a >= 1 && a <= b && b <= maxAyah(s);
        const lesson = (x) =>
          x &&
          typeof x === 'object' &&
          Array.isArray(x.set) &&
          x.set.length &&
          x.set.length <= 6 &&
          x.set.every((r) => Array.isArray(r) && verses(r[0], r[1], r[2]))
            ? {
                set: x.set.map((r) => r.slice(0, 3)),
                i: Number.isInteger(x.i) && x.i >= 0 && x.i < 3000 ? x.i : 0,
                c: Number.isInteger(x.c) && x.c >= 0 && x.c < 100 ? x.c : 0,
                n: [3, 5, 10, 20, 40].includes(x.n) ? x.n : 10,
                t: num(x.t) && x.t >= 0 ? x.t : 0
              }
            : null;
        const juz = /^j([1-9]\d?)$/.exec(z.way),
          sura = /^s([1-9]\d{0,2})$/.exec(z.way);
        z.on = z.on === true;
        z.echo = z.echo !== false;
        z.t = num(z.t) && z.t >= 0 ? z.t : 0;
        if (!(z.way === 'up' || z.way === 'down' || (juz && +juz[1] <= 30) || (sura && +sura[1] <= 114))) z.way = 'up';
        /* lines a day, by the half: chosen, or worked out from the years it is to take */
        if (!(num(z.size) && z.size >= 1.5 && z.size <= 40 && Number.isInteger(z.size * 2))) z.size = 5;
        if (![1, 2, 3, 5, 10].includes(z.yrs)) z.yrs = 0;
        if (!date(z.goal)) z.goal = '';
        if (!date(z.from)) z.from = '';
        /* the day it was paused */
        if (z.on || !date(z.off)) z.off = '';
        if (!(num(z.sum) && z.sum > 0 && z.sum < 1e4)) z.sum = 0;
        /* each day: the verses learnt for the first time, and how many lines were recited from memory */
        const done = {},
          said = {};
        for (const k of Object.keys(Object(z.done)))
          if (date(k) && Array.isArray(z.done[k])) {
            const list = z.done[k].filter((id, i, all) => {
              const m = /^(\d+):(\d+)-(\d+)$/.exec(id);
              return m && verses(+m[1], +m[2], +m[3]) && all.indexOf(id) === i;
            });
            if (list.length) done[k] = list;
          }
        for (const k of Object.keys(Object(z.said)))
          if (date(k) && num(z.said[k]) && z.said[k] > 0 && z.said[k] < 1e5) said[k] = z.said[k];
        z.done = done;
        z.said = said;
        if (![5, 10, 20, 40].includes(z.reps)) z.reps = 10;
        z.rest = Array.isArray(z.rest)
          ? z.rest.filter((d, i, all) => Number.isInteger(d) && d >= 0 && d <= 6 && all.indexOf(d) === i)
          : [];
        if (z.rest.length > 6) z.rest = [];
        if (!date(z.last)) z.last = '';
        const seen = {};
        z.rec = (Array.isArray(z.rec) ? z.rec : [])
          .filter((r) => {
            if (!r || typeof r !== 'object' || !verses(r.s, r.a, r.b) || !date(r.l)) return false;
            const id = r.s + ':' + r.a + '-' + r.b;
            if (seen[id]) return false;
            return (seen[id] = true);
          })
          .map((r) => ({
            s: r.s,
            a: r.a,
            b: r.b,
            n: Number.isInteger(r.n) && r.n >= 0 && r.n < 7 ? r.n : 0,
            l: r.l,
            x: date(r.x) ? r.x : ''
          }))
          .slice(-200);
        z.now = lesson(z.now);
        z.redo = lesson(z.redo);
      })(q.hz);
      if (['khatm', 'hifz', 'off'].indexOf(q.home) < 0) q.home = '';
      if ([2, 4, 6, 8, 10, 20].indexOf(q.tw.rak) < 0) q.tw.rak = 8;
      Object.keys(q.tw.to).forEach(function (k) {
        var n = q.tw.to[k];
        if (!date(k) || !(num(n) || typeof n === 'string') || !/^[1-9]\d{0,2}$/.test(String(n)) || +n > 240)
          delete q.tw.to[k];
        else q.tw.to[k] = +n;
      });
    })(s.quran);
    Object.keys(s.counts).forEach(function (k) {
      if (!num(s.counts[k]) || s.counts[k] < 0) delete s.counts[k];
    });
    Object.keys(s.archivedCounts).forEach(function (k) {
      if (!ISO_RE.test(k) || !num(s.archivedCounts[k]) || s.archivedCounts[k] < 0) delete s.archivedCounts[k];
    });
    Object.keys(s.archivedItems).forEach(function (d) {
      var row = s.archivedItems[d];
      if (!ISO_RE.test(d) || !row || typeof row !== 'object' || Array.isArray(row)) {
        delete s.archivedItems[d];
        return;
      }
      row = s.archivedItems[d] = cleanMap(row);
      Object.keys(row).forEach(function (k) {
        if (!num(row[k]) || row[k] < 0) delete row[k];
      });
    });
    Object.keys(s.prayed).forEach(function (k) {
      if (!s.prayed[k] || typeof s.prayed[k] !== 'object' || Array.isArray(s.prayed[k])) delete s.prayed[k];
    });
    for (const key of Object.keys(s.removedPrayed)) if (!num(s.removedPrayed[key])) delete s.removedPrayed[key];
    for (const key of Object.keys(s.savedStamp)) if (!num(s.savedStamp[key])) delete s.savedStamp[key];
    for (const key of Object.keys(s.removedSaved)) if (!num(s.removedSaved[key])) delete s.removedSaved[key];
    /* a number of rakʿahs is written on the page as it stands: from a file, only a number passes */
    function rakahs(v) {
      return num(v) ? A.clamp(Math.floor(v), 0, 200) : 0;
    }
    Object.keys(s.ramadan.taraweeh).forEach(function (k) {
      var n = ISO_RE.test(k) && rakahs(s.ramadan.taraweeh[k]);
      if (n) s.ramadan.taraweeh[k] = n;
      else delete s.ramadan.taraweeh[k];
    });
    Object.keys(s.nights).forEach(function (k) {
      var n = s.nights[k];
      if (!ISO_RE.test(k) || !n || typeof n !== 'object' || Array.isArray(n)) delete s.nights[k];
      else {
        n.witr = n.witr === true;
        n.rak = rakahs(n.rak);
      }
    });
    Object.keys(s.fajrSunnah).forEach(function (k) {
      if (!ISO_RE.test(k) || s.fajrSunnah[k] !== true) delete s.fajrSunnah[k];
    });
    Object.keys(s.tasbih.days).forEach(function (k) {
      if (!num(s.tasbih.days[k]) || s.tasbih.days[k] < 0) delete s.tasbih.days[k];
    });
    s.tasbih.nudgeSeen = s.tasbih.nudgeSeen
      .filter(function (x) {
        return typeof x === 'string' && x.length < 80;
      })
      .slice(-20);
    if (!num(s.savedAt) || s.savedAt < 0) s.savedAt = 0;
    Object.keys(s.tasbih.per).forEach(function (k) {
      if (!num(s.tasbih.per[k]) || s.tasbih.per[k] < 0) delete s.tasbih.per[k];
    });
    Object.keys(s.tasbih.pd).forEach(function (d) {
      var row = s.tasbih.pd[d];
      if (!row || typeof row !== 'object' || Array.isArray(row)) {
        delete s.tasbih.pd[d];
        return;
      }
      row = s.tasbih.pd[d] = cleanMap(row);
      Object.keys(row).forEach(function (k) {
        if (!num(row[k]) || row[k] < 0) delete row[k];
      });
    });
    Object.keys(s.deeds).forEach(function (d) {
      var row = s.deeds[d];
      if (row && typeof row === 'object' && !Array.isArray(row)) s.deeds[d] = cleanMap(row);
      else delete s.deeds[d];
    });
    Object.keys(s.tasbih.liveBy || {}).forEach(function (k) {
      if (!ISO_RE.test(k) || !num(s.tasbih.liveBy[k]) || s.tasbih.liveBy[k] <= 0) delete s.tasbih.liveBy[k];
    });
    for (const key of Object.keys(s.tasbih.removedLog || {}))
      if (!num(s.tasbih.removedLog[key])) delete s.tasbih.removedLog[key];
    for (const key of Object.keys(s.tasbih.removedCustom || {}))
      if (!num(s.tasbih.removedCustom[key])) delete s.tasbih.removedCustom[key];
    s.tasbih.log = s.tasbih.log.filter(function (x) {
      if (!x || typeof x !== 'object' || !num(x.t)) return false;
      if (x.d && (typeof x.d !== 'object' || Array.isArray(x.d))) delete x.d;
      else if (x.d) {
        x.d = cleanMap(x.d);
        Object.keys(x.d).forEach(function (dk) {
          if (!ISO_RE.test(dk) || !num(x.d[dk]) || x.d[dk] <= 0) delete x.d[dk];
        });
        if (!Object.keys(x.d).length) delete x.d;
      }
      return true;
    });
    if (Array.isArray(s.tasbih.custom)) {
      s.tasbih.custom = s.tasbih.custom.filter(function (x) {
        return (
          x &&
          typeof x === 'object' &&
          typeof x.id === 'string' &&
          x.id.length > 0 &&
          typeof x.ar === 'string' &&
          typeof x.tr === 'string'
        );
      });
    } else s.tasbih.custom = [];
    s.saved = Array.isArray(s.saved)
      ? s.saved.filter(function (x) {
          return typeof x === 'string' && x.indexOf(':') > 0 && x.length < 120;
        })
      : [];
    s.recent = Array.isArray(s.recent)
      ? s.recent
          .filter(function (x) {
            return typeof x === 'string' && x.length > 0 && x.length < 80;
          })
          .slice(0, 30)
      : [];
    if (s.excused) {
      if (Array.isArray(s.excused.cycles))
        s.excused.cycles = s.excused.cycles.filter(function (x) {
          return x && typeof x === 'object' && ISO_RE.test(x.from || '') && (!x.to || ISO_RE.test(x.to));
        });
      else s.excused.cycles = [];
      if (Array.isArray(s.excused.nifas))
        s.excused.nifas = s.excused.nifas.filter(function (x) {
          return x && typeof x === 'object' && ISO_RE.test(x.from || '') && (!x.to || ISO_RE.test(x.to));
        });
      else s.excused.nifas = [];
    }
    s.journal.items = s.journal.items
      .filter(function (x) {
        return x && typeof x === 'object' && typeof x.text === 'string';
      })
      .map(function (x, i) {
        if (typeof x.id !== 'string' || !x.id) x.id = 'd' + i;
        if (typeof x.since !== 'string' || !ISO_RE.test(x.since)) x.since = todayISO();
        if (x.done && (typeof x.done !== 'string' || !ISO_RE.test(x.done))) x.done = null;
        return x;
      });
    s.learn.qlog = s.learn.qlog.filter(function (x) {
      return x && typeof x === 'object' && num(x.r) && num(x.n);
    });
    if (s.iqama) {
      if (s.iqama.mode !== 'fixed') s.iqama.mode = 'offset';
      if (typeof s.iqama.masjid !== 'string') s.iqama.masjid = '';
      else s.iqama.masjid = s.iqama.masjid.slice(0, 40);
      if (!num(s.iqama.at) || s.iqama.at < 0) s.iqama.at = 0;
      s.iqama.fixed = s.iqama.fixed && typeof s.iqama.fixed === 'object' ? cleanMap(s.iqama.fixed) : {};
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(function (p) {
        var fv = s.iqama.fixed[p];
        s.iqama.fixed[p] = typeof fv === 'string' && HM_RE.test(fv) ? fv : '';
      });
    }
    return s;
  }
  A.storageOk = true;
  function storedDefaults() {
    var s = defaults();
    s.notif.enabled = false;
    return s;
  }
  function load() {
    var raw = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch (e) {
      A.storageOk = false;
    }
    if (raw) {
      try {
        var local = JSON.parse(raw);
        /* the native mirror is written to disk at once; if the WebView lost its last write in a crash, the mirror is
           newer and is the one to trust */
        try {
          var mir = window.AndroidBridge && window.AndroidBridge.loadState && window.AndroidBridge.loadState(),
            at = mir && /"savedAt":(\d+)/.exec(mir);
          if (at && +at[1] > (+local.savedAt || 0)) {
            var mm = JSON.parse(mir);
            if (mm && mm.v === 10) local = mm;
          }
        } catch (e) {}
        return compactCounts(sane(merge(storedDefaults(), local)));
      } catch (e) {
        try {
          localStorage.setItem(KEY + '.corrupt.' + Date.now(), raw);
        } catch (_) {}
      }
    }
    /* WebView storage can be wiped (cleared data, WebView reset): fall back to the native mirror */
    try {
      var mirror = window.AndroidBridge && window.AndroidBridge.loadState && window.AndroidBridge.loadState();
      if (mirror) {
        var m = JSON.parse(mirror);
        if (m && m.v === 10) {
          A.restoredFromMirror = true;
          return compactCounts(sane(merge(storedDefaults(), m)));
        }
      }
    } catch (e) {}
    var s = defaults();
    try {
      var v8 = localStorage.getItem('adhkar.v8');
      if (v8) {
        s = storedDefaults();
        importV8(s, JSON.parse(v8));
        A.migrated = true;
      }
    } catch (e) {}
    return s;
  }
  /* v8/v9 backups → v10 (counts keys are compatible: date|collection|id) */
  function importV8(s, r) {
    if (!r || r.v !== 8) throw new Error('Not an Adhkār backup');
    var re = /^\d{4}-\d{2}-\d{2}$/;
    Object.keys(r.counts || {}).forEach(function (k) {
      var p = k.split('|');
      if (p.length !== 3 || !re.test(p[0])) return;
      var n = r.counts[k];
      if (typeof n === 'number' && n > 0 && n < 1e6) s.counts[k] = Math.floor(n);
    });
    Object.keys(r.nights || {}).forEach(function (k) {
      var x = r.nights[k];
      if (re.test(k) && x) s.nights[k] = { dhikr: !!x.dhikr, pray: !!x.pray, rak: x.rak | 0, witr: x.witr === true };
    });
    Object.keys(r.duha || {}).forEach(function (k) {
      if (re.test(k)) s.duha[k] = r.duha[k] | 0 || 2;
    });
    Object.keys(r.wake || {}).forEach(function (k) {
      if (re.test(k) && r.wake[k]) s.counts[k + '|waking|wake'] = 1;
    });
    if (r.prefs) {
      ['tr', 'en', 'h24', 'haptics', 'motion', 'wake', 'autoNext'].forEach(function (k) {
        if (typeof r.prefs[k] === 'boolean') s.prefs[k] = r.prefs[k];
      });
      if (['auto', 'dark', 'light'].indexOf(r.prefs.theme) >= 0) s.prefs.theme = r.prefs.theme;
      if (r.prefs.ar >= 22 && r.prefs.ar <= 52) s.prefs.ar = r.prefs.ar;
    }
    if (r.offsets) s.offsets = { ds: r.offsets.ds | 0 || 20, de: r.offsets.de | 0 || 15 };
    if (Array.isArray(r.saved))
      s.saved = r.saved
        .filter(function (x) {
          return typeof x === 'string';
        })
        .slice(0, 500);
    s.needsRebuild = true;
  }
  /* rebuild session completion marks from counts (after the catalogue exists) */
  function rebuildDone(s) {
    var seen = {};
    Object.keys(s.counts).forEach(function (k) {
      var p = k.split('|'),
        sk = p[0] + '|' + p[1];
      if (!seen[sk]) {
        seen[sk] = 1;
        markIfDone(s, p[0], p[1]);
      }
    });
    delete s.needsRebuild;
  }
  A.S = load();
  var S = A.S;
  /* Arabic readers read the Arabic itself; their stored English choice is kept for when they switch back */
  A.showTr = function () {
    return !(A.ar ? A.ar() : S.prefs.lang === 'ar') && S.prefs.tr !== false;
  };
  A.showEn = function () {
    return !(A.ar ? A.ar() : S.prefs.lang === 'ar') && S.prefs.en !== false;
  };
  var storageWarned = false;
  /* The record as text. The days put away (archivedItems) never change while the app is open, and a merge or an import
     brings a new object, so their text is made once and joined on: a count tapped after years costs what it cost at first. */
  var away = { of: null, json: '' };
  function stateJSON() {
    var old = S.archivedItems;
    if (!old) return JSON.stringify(S);
    if (away.of !== old) away = { of: old, json: JSON.stringify(old) };
    S.archivedItems = undefined;
    try {
      return JSON.stringify(S).slice(0, -1) + ',"archivedItems":' + away.json + '}';
    } finally {
      S.archivedItems = old;
    }
  }
  var saveTimer,
    notifyPending = false;
  var saveNow = function (flush) {
    clearTimeout(saveTimer);
    S.savedAt = Math.max(Date.now(), (S.savedAt || 0) + 1);
    var json = stateJSON();
    try {
      localStorage.setItem(KEY, json);
      A.storageOk = true;
    } catch (e) {
      A.storageOk = false;
      if (!storageWarned && A.toast) {
        storageWarned = true;
        A.toast('Storage is full or blocked; export a backup to keep your record safe.', 'info');
      }
    }
    if (notifyPending) A.N.sync(!!flush);
    else if (flush && A.N.sync.flush) A.N.sync.flush();
    notifyPending = false;
    if (flush) A.N.readingShelf?.flush?.();
    mirrorSoon(json, !!flush);
  };
  var mirrorJson = null,
    mirrorT = null;
  function mirrorPush() {
    try {
      if (mirrorJson && window.AndroidBridge && window.AndroidBridge.saveState)
        window.AndroidBridge.saveState(mirrorJson);
    } catch (e) {}
  }
  function mirrorSoon(json, immediate) {
    mirrorJson = json;
    clearTimeout(mirrorT);
    if (immediate) {
      mirrorPush();
      return;
    }
    mirrorT = setTimeout(mirrorPush, 1500);
  }
  /* A.rev tracks changes consumed by cached views. */
  A.rev = 0;
  /* Local visual preferences and audio checkpoints have no scheduler consumers.
    A local write must never cancel a pending domain change. */
  A.flushState = function () {
    saveNow(true);
  };
  A.saveLocal = function () {
    sums = null;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 300);
  };
  A.save = function (now) {
    notifyPending = true;
    A.rev++;
    if (now) saveNow(true);
    else {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveNow, 300);
    }
  };
  A.reset = function () {
    notifyPending = true;
    A.rev++;
    var d = defaults();
    Object.keys(S).forEach(function (k) {
      delete S[k];
    });
    Object.assign(S, d);
    if (A.wx) A.wx.forget();
    saveNow(true);
  };
  /* settings as they came: appearance, reminders, the on-screen dhikr and the desktop pill. Your counts, logs,
     profile, location and prayer calculation are kept; so is the language you chose */
  A.resetSettings = function () {
    notifyPending = true;
    A.rev++;
    var d = defaults(),
      lang = S.prefs && S.prefs.lang;
    S.prefs = d.prefs;
    S.prefs.lang = lang || null;
    S.notif = d.notif;
    S.offsets = d.offsets;
    saveNow(true);
  };
  A.defaultNudge = function () {
    return defaults().prefs.nudge;
  };
  A.exportJSON = function () {
    return JSON.stringify({ app: 'adhkar', exported: new Date().toISOString(), state: S }, null, 1);
  };
  function sumCounts(row) {
    return Object.keys(row).reduce(function (sum, k) {
      return sum + row[k];
    }, 0);
  }
  /* Remove repeated dates from old count keys while keeping the detail needed to merge a backup. Every save writes the
     whole record, so what no page asks for by item any more is put away early: two months are kept as they were counted. */
  var KEEP_COUNTS = 60;
  function compactCounts(s) {
    var cutoff = P.shiftKey(todayISO(), -KEEP_COUNTS);
    Object.keys(s.counts).forEach(function (k) {
      var d = k.slice(0, 10);
      if (ISO_RE.test(d) && (d < cutoff || s.archivedCounts[d] != null || s.archivedItems[d])) {
        var row = (s.archivedItems[d] = s.archivedItems[d] || Object.create(null)),
          item = k.slice(10);
        row[item] = Math.max(row[item] || 0, s.counts[k]);
        delete s.counts[k];
      }
    });
    Object.keys(s.archivedItems).forEach(function (d) {
      // shortcut: a legacy daily total has no item breakdown, keep the larger supported total until an older detailed backup is available.
      s.archivedCounts[d] = Math.max(s.archivedCounts[d] || 0, sumCounts(s.archivedItems[d]));
    });
    return s;
  }
  /* two devices' reading joined: a day's pages are the pages of both, the khatm begun last is kept with what each read of
     it, and a page's memorisation is that practised last */
  function mergeQuran(a, b) {
    if (!b) return;
    if (((b.at && b.at.t) || 0) > (a.at.t || 0)) {
      a.atDone = b.atDone;
      a.at = Object.assign({}, b.at);
      a.trail = Array.isArray(b.trail) ? b.trail.slice() : [];
    }
    Object.keys(b.days || {}).forEach(function (k) {
      var x = a.days[k],
        y = b.days[k];
      if (Array.isArray(x) && Array.isArray(y))
        a.days[k] = x.concat(
          y.filter(function (p) {
            return x.indexOf(p) < 0;
          })
        );
      else if (!x) a.days[k] = Array.isArray(y) ? y.slice() : y;
      else if (!Array.isArray(x) || !Array.isArray(y))
        a.days[k] = Math.max(Array.isArray(x) ? x.length : +x || 0, Array.isArray(y) ? y.length : +y || 0);
    });
    var ka = a.khatm,
      kb = b.khatm || {};
    for (const field of ['closedPlans', 'removedMarks', 'removedDays', 'dayStamp', 'fridayPages'])
      for (const key of Object.keys(b[field] || {})) a[field][key] = Math.max(a[field][key] || 0, b[field][key]);
    if (ka.on && a.closedPlans[a.planId || ka.start]) {
      ka.on = false;
      ka.read = {};
    }
    const incoming = kb.on && !a.closedPlans[b.planId || kb.start];
    if (incoming && (!ka.on || kb.start > ka.start || (kb.start === ka.start && (b.planId || '') > (a.planId || '')))) {
      a.planId = b.planId || '';
      a.juzCredit = Object.assign({}, b.juzCredit);

      a.khatm = Object.assign({}, kb, { read: Object.assign({}, kb.read || {}), past: ka.past });
    } else if (incoming && ka.on && kb.start === ka.start && (a.planId || '') === (b.planId || ''))
      Object.keys(kb.read || {}).forEach(function (p) {
        if (!ka.read[p]) ka.read[p] = kb.read[p];
      });
    /* honour pages unmarked on either device after they were logged */
    Object.keys(a.removedDays || {}).forEach(function (rk) {
      var rt = a.removedDays[rk] || 0;
      if (!rt || rt <= ((a.dayStamp && a.dayStamp[rk]) || 0)) return;
      var i = rk.lastIndexOf(':'),
        dk = rk.slice(0, i),
        p = +rk.slice(i + 1);
      if (Array.isArray(a.days[dk])) {
        a.days[dk] = a.days[dk].filter(function (x) {
          return x !== p;
        });
        if (!a.days[dk].length) delete a.days[dk];
      }
      if (a.khatm && a.khatm.read && a.khatm.read[p] === dk) delete a.khatm.read[p];
      if (a.juzCredit && a.juzCredit[p] === dk) delete a.juzCredit[p];
    });
    /* Keep distinct completions from both devices. For repeated same-day readings keep
       the larger count, so importing the same backup twice never adds a completion. */
    var past = a.khatm.past,
      matched = {};
    past.forEach(function (x) {
      var id = x.start + '/' + x.end;
      matched[id] = (matched[id] || 0) + 1;
    });
    (kb.past || []).forEach(function (x) {
      var id = x.start + '/' + x.end;
      if (matched[id]) matched[id]--;
      else past.push({ start: x.start, end: x.end });
    });
    past.sort(function (x, y) {
      return x.end < y.end ? -1 : x.end > y.end ? 1 : 0;
    });
    for (const p of Object.keys(b.pageStamp || {}))
      if (b.pageStamp[p] > (a.pageStamp[p] || 0)) {
        a.pageStamp[p] = b.pageStamp[p];
        if (b.hifz[p]) a.hifz[p] = b.hifz[p].slice();
        else delete a.hifz[p];
      }
    for (const k of Object.keys(b.verses || {}))
      if (!a.verses[k] || b.verses[k][3] > a.verses[k][3]) a.verses[k] = b.verses[k].slice();
    Object.keys(b.hifz || {}).forEach(function (p) {
      if ((b.pageStamp[p] || 0) >= (a.pageStamp[p] || 0) && (!a.hifz[p] || b.hifz[p][1] > a.hifz[p][1]))
        a.hifz[p] = b.hifz[p].slice();
    });
    Object.keys(b.led || {}).forEach(function (s) {
      if (!a.led[s] || b.led[s] > a.led[s]) a.led[s] = b.led[s];
    });
    if (b.lead) {
      if (!a.lead) a.lead = { len: 'usual', plan: {} };
      if (!a.lead.plan) a.lead.plan = {};
      if (a.lead.len === 'usual' && b.lead.len && b.lead.len !== 'usual') a.lead.len = b.lead.len;
      Object.keys(b.lead.plan || {}).forEach(function (k) {
        if (!a.lead.plan[k] && Array.isArray(b.lead.plan[k])) a.lead.plan[k] = b.lead.plan[k].slice();
      });
    }
    if (b.tw) {
      if (!a.tw) a.tw = { way: '', rak: 8, part: 0, end: 0, to: {} };
      if (!a.tw.to) a.tw.to = {};
      if (!a.tw.way && b.tw.way) {
        a.tw.way = b.tw.way;
        if (b.tw.rak) a.tw.rak = b.tw.rak;
        if (b.tw.part) a.tw.part = b.tw.part;
        if (b.tw.end) a.tw.end = b.tw.end;
      } else {
        if (!a.tw.part && b.tw.part) a.tw.part = b.tw.part;
        if (!a.tw.end && b.tw.end) a.tw.end = b.tw.end;
      }
      Object.keys(b.tw.to || {}).forEach(function (k) {
        a.tw.to[k] = Math.max(a.tw.to[k] || 0, b.tw.to[k]);
      });
    }
    if (b.rem) {
      if (!a.rem) a.rem = { khatm: '', tw: '', hifz: '' };
      if (!a.rem.tw && b.rem.tw) a.rem.twRam = b.rem.twRam === true;
      ['khatm', 'tw', 'hifz'].forEach(function (k) {
        if (!a.rem[k] && b.rem[k]) a.rem[k] = b.rem[k];
      });
      if (b.rem.stay === true) a.rem.stay = true;
    }
    if (b.rv) {
      if (!a.rv) a.rv = { n: 0, step: 0, from: '', day: '', done: [] };
      if (!a.rv.n && b.rv.n) {
        a.rv.n = b.rv.n;
        a.rv.from = b.rv.from || '';
        a.rv.step = 0;
      }
      const theirs = Array.isArray(b.rv.done) ? b.rv.done : [];
      if ((b.rv.day || '') > (a.rv.day || '')) {
        a.rv.day = b.rv.day;
        a.rv.done = theirs.slice();
      } else if (b.rv.day && b.rv.day === a.rv.day) a.rv.done = [...new Set(a.rv.done.concat(theirs))];
    }
    if (b.hz) {
      const x = a.hz || (a.hz = { on: false, t: 0, way: 'up', size: 5, reps: 10, rest: [], last: '', rec: [] }),
        y = b.hz;
      if ((y.t || 0) > (x.t || 0))
        for (const k of ['on', 't', 'way', 'size', 'reps', 'rest', 'yrs', 'goal', 'from', 'off', 'sum'])
          x[k] = Array.isArray(y[k]) ? y[k].slice() : y[k];
      if ((y.last || '') > (x.last || '')) x.last = y.last;
      x.done = x.done || {};
      x.said = x.said || {};
      for (const k of Object.keys(y.done || {})) x.done[k] = [...new Set((x.done[k] || []).concat(y.done[k]))];
      for (const k of Object.keys(y.said || {})) x.said[k] = Math.max(x.said[k] || 0, y.said[k]);
      for (const k of ['now', 'redo'])
        if (y[k] && (!x[k] || (y[k].t || 0) > (x[k].t || 0))) x[k] = JSON.parse(JSON.stringify(y[k]));
      for (const r of y.rec || []) {
        const mine = x.rec.find((m) => m.s === r.s && m.a === r.a && m.b === r.b);
        if (!mine) x.rec.push(Object.assign({}, r));
        else if (r.l > mine.l || (r.l === mine.l && r.n > mine.n)) Object.assign(mine, r);
        /* the same day on both: one of them has gone over it again since it slipped */
        else if (r.l === mine.l && r.n === mine.n && !r.x) mine.x = '';
      }
    }
    if (!a.home && b.home) a.home = b.home;
    if (!a.night && b.night) a.night = b.night;
    if (!a.at.p && b.till && b.till !== 'on') a.till = b.till;
    (b.marks || []).forEach(function (m) {
      if (
        !a.marks.some(function (x) {
          return x.s === m.s && x.a === m.a;
        })
      )
        a.marks.push({ s: m.s, a: m.a, t: m.t || 0 });
    });
    a.marks = a.marks.filter((m) => !a.removedMarks[m.s + ':' + m.a] || m.t > a.removedMarks[m.s + ':' + m.a]);
    a.marks.sort(function (x, y) {
      return (y.t || 0) - (x.t || 0);
    });
    if (a.marks.length > 200) a.marks = a.marks.slice(0, 200);
  }
  function mergeRecords(cur, inc) {
    var maxMap = function (dst, src) {
      Object.keys(src || {}).forEach(function (k) {
        dst[k] = Math.max(dst[k] || 0, src[k] || 0);
      });
    };
    var unionMap = function (dst, src) {
      Object.keys(src || {}).forEach(function (k) {
        if (!dst[k]) dst[k] = src[k];
      });
    };
    maxMap(cur.counts, inc.counts);
    maxMap(cur.archivedCounts, inc.archivedCounts);
    Object.keys(inc.archivedItems).forEach(function (d) {
      var row = (cur.archivedItems[d] = cur.archivedItems[d] || Object.create(null));
      maxMap(row, inc.archivedItems[d]);
    });
    unionMap(cur.done, inc.done);
    maxMap(cur.removedPrayed, inc.removedPrayed);
    Object.keys(inc.prayed || {}).forEach(function (d) {
      cur.prayed[d] = cur.prayed[d] || {};
      maxMap(cur.prayed[d], inc.prayed[d]);
    });
    Object.keys(cur.prayed || {}).forEach(function (d) {
      var o = cur.prayed[d];
      Object.keys(o).forEach(function (p) {
        var rt = cur.removedPrayed[d + ':' + p] || 0;
        if (rt && rt >= (o[p] || 0)) delete o[p];
      });
      if (!Object.keys(o).length) delete cur.prayed[d];
    });
    Object.keys(inc.nights || {}).forEach(function (d) {
      var a = cur.nights[d] || {},
        b = inc.nights[d] || {};
      cur.nights[d] = {
        dhikr: !!(a.dhikr || b.dhikr),
        pray: !!(a.pray || b.pray),
        rak: Math.max(a.rak || 0, b.rak || 0),
        witr: !!(a.witr || b.witr)
      };
    });
    maxMap(cur.duha, inc.duha);
    unionMap(cur.fajrSunnah, inc.fajrSunnah);
    unionMap(cur.fasts, inc.fasts);
    unionMap(cur.fastPlan, inc.fastPlan);
    Object.keys(inc.deeds).forEach(function (d) {
      cur.deeds[d] = cur.deeds[d] || {};
      unionMap(cur.deeds[d], inc.deeds[d]);
    });
    Object.keys(inc.memo || {}).forEach(function (k) {
      var a = cur.memo[k],
        b = inc.memo[k];
      if (!a) {
        cur.memo[k] = typeof b === 'object' && b ? Object.assign({}, b) : b;
        return;
      }
      var norm = function (v) {
        if (typeof v === 'object' && v)
          return {
            lvl: Math.max(0, v.lvl | 0),
            seen: Math.max(0, v.seen | 0),
            known: !!v.known,
            next: typeof v.next === 'string' ? v.next : '',
            at: typeof v.at === 'number' && isFinite(v.at) ? v.at : 0
          };
        return {
          lvl: 2,
          seen: 1,
          known: true,
          next: typeof v === 'string' && ISO_RE.test(v) ? A.shift(v, 7) : '',
          at: 1
        };
      };
      var na = norm(a),
        nb = norm(b);
      /* Keep each rating atomic (lvl, known, next stay together from the latest review) */
      if (nb.at > na.at || (nb.at === na.at && nb.seen > na.seen)) cur.memo[k] = nb;
      else cur.memo[k] = na;
    });
    unionMap(cur.badges, inc.badges);
    unionMap(cur.excused.days, inc.excused.days);
    var cyKey = function (x) {
      return (x && x.from ? x.from : '') + '|' + (x && x.to ? x.to : '');
    };
    var cySort = function (a, b) {
      return (a.from || '').localeCompare(b.from || '');
    };
    cur.excused.cycles = mergeList(cur.excused.cycles || [], (inc.excused && inc.excused.cycles) || [], cyKey)
      .filter(function (x) {
        return x && x.from && x.to;
      })
      .sort(cySort)
      .slice(-24);
    cur.excused.nifas = mergeList(cur.excused.nifas || [], (inc.excused && inc.excused.nifas) || [], cyKey)
      .filter(function (x) {
        return x && x.from && x.to;
      })
      .sort(cySort)
      .slice(-12);
    cur.excused.ended = cur.excused.ended || {};
    var incEnded = (inc.excused && inc.excused.ended) || {};
    maxMap(cur.excused.ended, incEnded);
    if (inc.excused && inc.excused.endedAt) {
      var iek = A.keyAt(inc.excused.endedAt);
      cur.excused.ended[iek] = Math.max(cur.excused.ended[iek] || 0, inc.excused.endedAt);
      cur.excused.endedAt = Math.max(cur.excused.endedAt || 0, inc.excused.endedAt);
    }
    var logKey = function (x) {
      return x.t + '|' + x.id + '|' + x.n;
    };
    var subSession = function (tb, x) {
      var by = x.d && Object.keys(x.d).length ? x.d : null,
        days = by ? Object.keys(by) : [A.keyAt(x.t)],
        rem = x.n || 0;
      tb.total = Math.max(0, (tb.total || 0) - rem);
      if (tb.per && tb.per[x.id] != null) {
        tb.per[x.id] = Math.max(0, tb.per[x.id] - rem);
        if (!tb.per[x.id]) delete tb.per[x.id];
      }
      days.forEach(function (dk) {
        var take = by ? by[dk] : rem;
        if (tb.days && tb.days[dk] != null) {
          tb.days[dk] = Math.max(0, tb.days[dk] - take);
          if (!tb.days[dk]) delete tb.days[dk];
        }
        if (tb.pd && tb.pd[dk] && tb.pd[dk][x.id] != null) {
          tb.pd[dk][x.id] = Math.max(0, tb.pd[dk][x.id] - take);
          if (!tb.pd[dk][x.id]) delete tb.pd[dk][x.id];
          if (!Object.keys(tb.pd[dk]).length) delete tb.pd[dk];
        }
      });
    };
    var curRmLog = cur.tasbih.removedLog || {},
      incRmLog = (inc.tasbih && inc.tasbih.removedLog) || {};
    var incTb = {
      total: inc.tasbih.total || 0,
      days: Object.assign({}, inc.tasbih.days),
      per: Object.assign({}, inc.tasbih.per),
      pd: {}
    };
    Object.keys(inc.tasbih.pd || {}).forEach(function (d) {
      incTb.pd[d] = Object.assign({}, inc.tasbih.pd[d]);
    });
    (inc.tasbih.log || []).forEach(function (x) {
      var k = logKey(x);
      if (curRmLog[k] && !incRmLog[k]) subSession(incTb, x);
    });
    (cur.tasbih.log || []).forEach(function (x) {
      var k = logKey(x);
      if (incRmLog[k] && !curRmLog[k]) subSession(cur.tasbih, x);
    });
    cur.tasbih.removedLog = curRmLog;
    maxMap(cur.tasbih.removedLog, incRmLog);
    maxMap(cur.tasbih.days, incTb.days);
    /* batches from the floating island either side already holds, so the phone's copy is not counted again */
    (inc.tasbih.nudgeSeen || []).forEach(function (b) {
      if (typeof b === 'string' && cur.tasbih.nudgeSeen.indexOf(b) < 0) cur.tasbih.nudgeSeen.push(b);
    });
    cur.tasbih.nudgeSeen = cur.tasbih.nudgeSeen.slice(-20);
    maxMap(cur.tasbih.per, incTb.per);
    Object.keys(incTb.pd || {}).forEach(function (d) {
      cur.tasbih.pd[d] = cur.tasbih.pd[d] || {};
      maxMap(cur.tasbih.pd[d], incTb.pd[d]);
    });
    Object.keys(cur.tasbih.pd).forEach(function (d) {
      cur.tasbih.days[d] = Math.max(cur.tasbih.days[d] || 0, sumCounts(cur.tasbih.pd[d]));
    });
    cur.tasbih.total = Math.max(cur.tasbih.total, incTb.total, sumCounts(cur.tasbih.days), sumCounts(cur.tasbih.per));
    cur.tasbih.log = mergeList(cur.tasbih.log, inc.tasbih.log, logKey)
      .filter(function (x) {
        return !cur.tasbih.removedLog[logKey(x)];
      })
      .sort(function (a, b) {
        return b.t - a.t;
      })
      .slice(0, 200);
    cur.tasbih.removedCustom = cur.tasbih.removedCustom || {};
    maxMap(cur.tasbih.removedCustom, (inc.tasbih && inc.tasbih.removedCustom) || {});
    var cids = {};
    cur.tasbih.custom = cur.tasbih.custom.filter(function (c) {
      if (!c || !c.id || cur.tasbih.removedCustom[c.id]) return false;
      cids[c.id] = 1;
      return true;
    });
    (inc.tasbih.custom || []).forEach(function (c) {
      if (c && c.id && !cids[c.id] && !cur.tasbih.removedCustom[c.id]) {
        cids[c.id] = 1;
        cur.tasbih.custom.push(c);
      }
    });
    if (!Object.values(cur.qada).some(Boolean)) Object.assign(cur.qada, inc.qada);
    unionMap(cur.ramadan.skip, inc.ramadan.skip);
    maxMap(cur.ramadan.taraweeh, inc.ramadan.taraweeh);
    unionMap(cur.ramadan.fitr, inc.ramadan.fitr);
    if (inc.ramadan.owed > cur.ramadan.owed) {
      cur.ramadan.owed = inc.ramadan.owed;
      cur.ramadan.owedFrom = inc.ramadan.owedFrom;
    }
    var ck = cur.ramadan.khatm,
      ik = inc.ramadan.khatm;
    if (ik.done > ck.done) {
      ck.done = ik.done;
      ck.juz = ik.juz;
    } else if (ik.done === ck.done) unionMap(ck.juz, ik.juz);
    Object.keys((inc.jumuah && inc.jumuah.days) || {}).forEach(function (d) {
      cur.jumuah.days[d] = cur.jumuah.days[d] || {};
      unionMap(cur.jumuah.days[d], inc.jumuah.days[d]);
    });
    if (inc.jumuah && inc.jumuah.kahf)
      cur.jumuah.kahf.page = Math.max(cur.jumuah.kahf.page || 0, inc.jumuah.kahf.page || 0);
    mergeQuran(cur.quran, inc.quran);
    var jids = {};
    cur.journal.items.forEach(function (d) {
      if (d && d.id) jids[d.id] = 1;
    });
    (inc.journal.items || []).forEach(function (d) {
      if (d && d.id && !jids[d.id]) {
        jids[d.id] = 1;
        cur.journal.items.push(d);
      }
    });
    maxMap(cur.savedStamp, inc.savedStamp);
    maxMap(cur.removedSaved, inc.removedSaved);
    (inc.saved || []).forEach(function (u) {
      if (cur.saved.indexOf(u) < 0) cur.saved.push(u);
    });
    cur.saved = cur.saved.filter(function (u) {
      var rt = cur.removedSaved[u] || 0;
      return !rt || (cur.savedStamp[u] || 0) > rt;
    });
    unionMap(cur.learn.done, inc.learn.done);
    Object.keys((inc.learn && inc.learn.quiz) || {}).forEach(function (k) {
      var a = cur.learn.quiz[k],
        b = inc.learn.quiz[k];
      if (!a || (b && (b.b || 0) > (a.b || 0))) cur.learn.quiz[k] = b;
    });
    /* of each tajwīd rule, whichever device practised it last */
    Object.keys((inc.learn && inc.learn.tj) || {}).forEach(function (k) {
      var a = (cur.learn.tj = cur.learn.tj || {})[k],
        b = inc.learn.tj[k];
      if (!a || (b && (b.at || 0) > (a.at || 0))) cur.learn.tj[k] = b;
    });
    if (inc.profile && inc.profile.since && inc.profile.since < cur.profile.since)
      cur.profile.since = inc.profile.since;
    return compactCounts(cur);
  }
  function mergeList(a, b, key) {
    var seen = new Set();
    return a.concat(b).filter(function (x) {
      var k = key(x);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  A.readBackup = function (text) {
    var r = JSON.parse(text),
      s = storedDefaults(),
      raw = r && r.app === 'adhkar' ? r.state : r;
    if (
      raw &&
      raw.v === 10 &&
      (r.app === 'adhkar' ||
        (raw.profile &&
          typeof raw.profile === 'object' &&
          !Array.isArray(raw.profile) &&
          raw.counts &&
          typeof raw.counts === 'object' &&
          !Array.isArray(raw.counts)))
    )
      s = sane(merge(s, raw));
    else importV8(s, r);
    return s;
  };
  A.hasLocalBackupData = function () {
    var empty = sane(storedDefaults());
    empty.profile.since = S.profile.since;
    /* before setup is finished there are only settings the app itself began with; a record is what would be lost */
    var own = S.profile.onboarded
      ? []
      : ['profile', 'prefs', 'notif', 'hints', 'upd', 'loc', 'calc', 'offsets', 'savedAt'];
    return Object.keys(empty).some(function (k) {
      if (own.indexOf(k) >= 0) return false;
      return JSON.stringify(S[k]) !== JSON.stringify(empty[k]);
    });
  };
  A.importJSON = function (text, mode, finishSetup) {
    var s = A.readBackup(text);
    // Permission for scheduled sound belongs to this installation.
    s.prefs.recite = defaults().prefs.recite;
    // So does asking for the weather: what is chosen here stays, and a backup never turns it on.
    s.prefs.weather = S.prefs.weather;
    // And the link with the watch, which is asked for on this device.
    s.prefs.wearSync = S.prefs.wearSync;
    if (s.needsRebuild) rebuildDone(s);
    var next = mode === 'merge' ? mergeRecords(JSON.parse(JSON.stringify(S)), s) : compactCounts(s);
    if (finishSetup) next.profile.onboarded = true;
    commitRecord(next);
  };
  /* Strict backup schema validator + atomic LAN sync merge (clone-before-commit so storage failure never mutates live S) */
  A.validBackup = function (text) {
    var r = JSON.parse(text);
    if (!r || r.app !== 'adhkar' || !r.state || r.state.v !== 10) throw new Error('Invalid Adhkār backup');
    if (
      !r.state.profile ||
      typeof r.state.profile !== 'object' ||
      Array.isArray(r.state.profile) ||
      !r.state.counts ||
      typeof r.state.counts !== 'object' ||
      Array.isArray(r.state.counts)
    )
      throw new Error('Incomplete backup state');
    return A.readBackup(text);
  };
  A.mergeSync = function (text) {
    var s = A.validBackup(text);
    if (s.needsRebuild) rebuildDone(s);
    var next = JSON.parse(JSON.stringify(S));
    mergeRecords(next, s);
    /* Merge explicitly agreed non-destructive settings: iqāmah masjid/schedule (latest timestamp wins) */
    if (s.iqama) {
      var la = (next.iqama && next.iqama.at) || 0,
        ra = s.iqama.at || 0,
        remoteHas = !!(s.iqama.masjid || s.iqama.mode === 'fixed' || s.iqama.on),
        localHas = !!(next.iqama && (next.iqama.masjid || next.iqama.mode === 'fixed' || next.iqama.on));
      if (ra > la || (remoteHas && !localHas && ra === la)) next.iqama = Object.assign({}, s.iqama);
    }
    return commitRecord(next);
  };
  /* File import and sync both commit once, before changing the live record or native mirror. */
  function commitRecord(next) {
    next.savedAt = Math.max(Date.now(), (S.savedAt || 0) + 1);
    var json = JSON.stringify(next);
    localStorage.setItem(KEY, json);
    Object.keys(S).forEach(function (k) {
      delete S[k];
    });
    Object.assign(S, next);
    A.rev++;
    A.storageOk = true;
    clearTimeout(saveTimer);
    A.N.sync(true);
    mirrorSoon(json, true);
    return true;
  }
  /* End-to-end encrypted local Wi-Fi sync cryptography (PBKDF2-SHA256 + AES-256-GCM + SHA-256 verifier) */
  var SYNC_ALPHA = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  function toHex(buf) {
    var b = new Uint8Array(buf),
      s = '';
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s;
  }
  function fromHex(hex) {
    var b = new Uint8Array(hex.length / 2);
    for (var i = 0; i < b.length; i++) b[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    return b;
  }
  function toB64(buf) {
    var b = new Uint8Array(buf),
      s = '';
    for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromB64(s) {
    var bin = atob(s),
      b = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  A.syncCrypto = {
    normCode: function (raw) {
      var s = String(raw || '')
        .replace(/[٠-٩]/g, function (c) {
          return String(c.charCodeAt(0) - 0x0660);
        })
        .replace(/[۰-۹]/g, function (c) {
          return String(c.charCodeAt(0) - 0x06f0);
        })
        .toUpperCase()
        .replace(/[^2-9A-HJ-NP-Z]/g, '');
      return s;
    },
    fmtCode: function (c) {
      return c.length === 10 ? c.slice(0, 5) + '-' + c.slice(5) : c;
    },
    genCode: function () {
      var r = new Uint8Array(10),
        out = '';
      crypto.getRandomValues(r);
      for (var i = 0; i < 10; i++) out += SYNC_ALPHA[r[i] & 31];
      return out;
    },
    randHex: function (n) {
      var r = new Uint8Array(n);
      crypto.getRandomValues(r);
      return toHex(r);
    },
    derivePair: function (code, saltHex) {
      var enc = new TextEncoder().encode(code);
      return crypto.subtle
        .importKey('raw', enc, 'PBKDF2', false, ['deriveBits'])
        .then(function (base) {
          return crypto.subtle.deriveBits(
            { name: 'PBKDF2', salt: fromHex(saltHex), iterations: 150000, hash: 'SHA-256' },
            base,
            512
          );
        })
        .then(function (bits) {
          var bytes = new Uint8Array(bits);
          var keyBytes = bytes.slice(0, 32),
            authBytes = bytes.slice(32, 64);
          return crypto.subtle
            .importKey('raw', keyBytes, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
            .then(function (key) {
              keyBytes.fill(0);
              var authTag = toHex(authBytes);
              authBytes.fill(0);
              return { key: key, authTag: authTag };
            });
        });
    },
    authTag: function (code, saltHex) {
      return A.syncCrypto.derivePair(code, saltHex).then(function (p) {
        return p.authTag;
      });
    },
    deriveKey: function (code, saltHex) {
      return A.syncCrypto.derivePair(code, saltHex).then(function (p) {
        return p.key;
      });
    },
    seal: function (key, plaintext, aad) {
      var iv = new Uint8Array(12);
      crypto.getRandomValues(iv);
      var te = new TextEncoder();
      return crypto.subtle
        .encrypt({ name: 'AES-GCM', iv: iv, additionalData: te.encode(aad) }, key, te.encode(plaintext))
        .then(function (ct) {
          return JSON.stringify({ v: 2, iv: toB64(iv), ct: toB64(ct) });
        });
    },
    open: function (key, envJson, aad) {
      var env = typeof envJson === 'string' ? JSON.parse(envJson) : envJson;
      if (!env || env.v !== 2 || !env.iv || !env.ct) return Promise.reject(new Error('Invalid sync envelope'));
      var te = new TextEncoder();
      return crypto.subtle
        .decrypt({ name: 'AES-GCM', iv: fromB64(env.iv), additionalData: te.encode(aad) }, key, fromB64(env.ct))
        .then(function (pt) {
          return new TextDecoder().decode(pt);
        });
    }
  };

  /* ================= time & location ================= */
  A.tz = function () {
    return (S.loc && S.loc.tz) || '';
  };
  A.parts = function (ms) {
    return P.partsIn(ms == null ? Date.now() : ms, A.tz());
  };
  A.keyAt = function (ms) {
    var p = A.parts(ms);
    return P.keyOf(p.y, p.m, p.d);
  };
  A.today = function () {
    return A.keyAt(Date.now());
  };
  A.shift = P.shiftKey;
  A.dow = function (key) {
    var a = key.split('-');
    return new Date(Date.UTC(+a[0], +a[1] - 1, +a[2])).getUTCDay();
  };
  var dayCache = {},
    dayCacheSig = '',
    dayCacheN = 0;
  function calcOpts(loc) {
    return {
      lat: loc.lat,
      lng: loc.lng,
      elev: 0,
      method: S.calc.method,
      asr: S.calc.asr,
      highLat: S.calc.highLat,
      adj: S.calc.adj,
      offsets: S.offsets
    };
  }
  A.calcSig = function () {
    return S.loc
      ? [
          S.loc.lat,
          S.loc.lng,
          S.loc.tz || '',
          S.calc.method,
          S.calc.asr,
          S.calc.highLat,
          JSON.stringify(S.calc.adj),
          S.offsets.ds,
          S.offsets.de,
          /* Umm al-Qurā's ʿIshāʾ is later in Ramaḍān, so a corrected month changes the times as well */
          S.prefs.hijriAdj,
          S.prefs.hijriFrom,
          S.prefs.hijriPrev
        ].join('|')
      : '';
  };
  A.placeDay = function (loc, key) {
    var opts = calcOpts(loc);
    if (loc !== S.loc && S.calc.auto && loc.cc) {
      opts.method = P.methodFor(loc.cc);
      opts.asr = ['PK', 'IN', 'BD', 'AF', 'AZ', 'UZ', 'TJ', 'KZ', 'KG', 'TM'].indexOf(loc.cc) >= 0 ? 'hanafi' : 'std';
    }
    if (opts.method === 'makkah' && A.hijri(key).m === 9) opts.ramadan = true;
    var t = P.day(key, opts);
    if (loc.tz && isFinite(t.dhuhr)) {
      var p = P.partsIn(t.dhuhr, loc.tz),
        dk = P.keyOf(p.y, p.m, p.d);
      if (dk !== key) t = P.day(P.shiftKey(key, dk > key ? -1 : 1), opts);
    }
    return t;
  };
  A.pday = function (key) {
    if (!S.loc) return null;
    var cs = A.calcSig();
    if (cs !== dayCacheSig || dayCacheN > 120) {
      dayCache = {};
      dayCacheSig = cs;
      dayCacheN = 0;
    }
    if (!dayCache[key]) {
      dayCache[key] = A.placeDay(S.loc, key);
      dayCacheN++;
    }
    return dayCache[key];
  };
  /* Resolve a civil wall-clock HH:MM on civil date key in the active IANA timezone (DST-safe, fall-fold canonical) */
  function civilTimeMs(key, hh, mm, minMs) {
    var a = key.split('-'),
      y = +a[0],
      m = +a[1],
      d = +a[2],
      target = Date.UTC(y, m - 1, d, hh, mm, 0, 0),
      g = target;
    for (var i = 0; i < 3; i++) {
      var pt = A.parts(g),
        actual = Date.UTC(pt.y, pt.m - 1, pt.d, pt.h, pt.min, 0, 0),
        delta = target - actual;
      if (!delta) break;
      g += delta;
    }
    var matches = function (ms) {
      var c = A.parts(ms);
      return c.y === y && c.m === m && c.d === d && c.h === hh && c.min === mm;
    };
    if (!matches(g)) return NaN;
    /* Fall-back DST fold: collect both matching occurrences in chronological order, pick earliest >= minMs */
    var cands = [];
    if (matches(g - 3600000)) cands.push(g - 3600000);
    cands.push(g);
    if (matches(g + 3600000)) cands.push(g + 3600000);
    if (minMs != null && isFinite(minMs)) {
      for (var j = 0; j < cands.length; j++) if (cands[j] >= minMs) return cands[j];
    }
    return cands[0];
  }
  A.civilMs = civilTimeMs;
  function iqamaUpper(p, t) {
    if (p === 'fajr') return t.sunrise;
    if (p === 'dhuhr') return t.asr;
    if (p === 'asr') return t.maghrib;
    if (p === 'maghrib') return t.isha;
    return t.nextFajr;
  }
  A.iqamaFixedMs = function (key, p, t) {
    t = t || A.pday(key);
    var iq = S.iqama || {};
    if (!t || !isFinite(t[p]) || !iq.on || iq.mode !== 'fixed' || !iq.fixed || !HM_RE.test(iq.fixed[p] || ''))
      return NaN;
    var hm = iq.fixed[p].split(':'),
      hh = +hm[0],
      mm = +hm[1],
      fx = civilTimeMs(key, hh, mm, t[p]);
    if (p === 'isha' && (!isFinite(fx) || fx < t[p])) fx = civilTimeMs(A.shift(key, 1), hh, mm, t[p]);
    var ub = iqamaUpper(p, t);
    if (isFinite(fx) && fx >= t[p] && (!isFinite(ub) || fx < ub)) return fx;
    return NaN;
  };
  /* iqāmah timestamp for prayer p on civil day key: fixed masjid civil time if valid, else adhān + offset (clamped before next prayer) */
  A.iqamaTime = function (key, p, t) {
    t = t || A.pday(key);
    if (!t || !isFinite(t[p])) return 0;
    var fx = A.iqamaFixedMs(key, p, t);
    if (isFinite(fx)) return fx;
    var iq = S.iqama || {},
      off = iq.on ? +(iq[p] != null ? iq[p] : 15) : 20,
      res = t[p] + off * 60000,
      ub = iqamaUpper(p, t);
    if (isFinite(ub) && ub > t[p] && res >= ub) res = Math.max(t[p], ub - 60000);
    return res;
  };
  /* active-recall spaced memorisation: compatible with legacy string entries ('YYYY-MM-DD') and structured review objects */
  var MEMO_DAYS = [1, 3, 7, 14, 30];
  A.memoKnown = function (uid) {
    var m = S.memo && S.memo[uid];
    return !!(m && (typeof m === 'string' || m.known));
  };
  A.memoRate = function (uid, solid) {
    var cur = S.memo[uid],
      lvl = typeof cur === 'object' && cur ? cur.lvl || 0 : typeof cur === 'string' ? 2 : 0,
      seen = typeof cur === 'object' && cur ? cur.seen || 0 : cur ? 1 : 0,
      nextLvl = solid ? Math.min(MEMO_DAYS.length - 1, lvl + 1) : 0;
    S.memo[uid] = {
      lvl: nextLvl,
      seen: seen + 1,
      known: solid && nextLvl >= 1,
      next: A.shift(A.today(), MEMO_DAYS[nextLvl]),
      at: Date.now()
    };
    A.save();
    return S.memo[uid];
  };
  A.memoDue = function (dayKey) {
    var today = dayKey || A.today(),
      out = [];
    if (!S.memo) return out;
    var keys = Object.keys(S.memo);
    if (!keys.length) return out;
    A.COLS.forEach(function (c) {
      if (c.perPrayer) return;
      A.items(c.id).forEach(function (it, idx) {
        var m = S.memo[it.uid];
        if (!m) return;
        if (typeof m === 'object' && m.next && m.next <= today) out.push({ cid: c.id, idx: idx, it: it, entry: m });
        else if (typeof m === 'string' && ISO_RE.test(m) && A.shift(m, 7) <= today)
          out.push({
            cid: c.id,
            idx: idx,
            it: it,
            entry: { lvl: 2, seen: 1, known: true, next: A.shift(m, 7), at: 1 }
          });
      });
    });
    return out;
  };
  A.fmtT = function (ms, opt) {
    if (!isFinite(ms)) return '·';
    var p = A.parts(ms),
      h = p.h,
      m = String(p.min).padStart(2, '0');
    if (S.prefs.h24) return String(h).padStart(2, '0') + ':' + m;
    var ap = h < 12 ? 'am' : 'pm';
    h = h % 12 || 12;
    return h + ':' + m + (opt === 'bare' ? '' : '<small class="ap"> ' + ap + '</small>');
  };
  A.fmtTxt = function (ms) {
    if (!isFinite(ms)) return '·';
    return A.fmtT(ms, 'bare') + (S.prefs.h24 ? '' : A.parts(ms).h < 12 ? ' am' : ' pm');
  };
  /* from one time to another, each kept whole where the line breaks */
  A.span = function (from, to) {
    return '<span class="t-sp"><span>' + A.fmtTxt(from) + ' →</span> <span>' + A.fmtTxt(to) + '</span></span>';
  };
  A.fmtDur = function (ms, long) {
    var m = Math.max(0, Math.floor(ms / 60000)),
      h = Math.floor(m / 60);
    m = m % 60;
    if (long) return h ? h + ' hr ' + (m ? m + ' min' : '') : m + ' min';
    return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm';
  };
  A.fmtCountdown = function (ms) {
    var s = Math.max(0, Math.floor(ms / 1000)),
      h = Math.floor(s / 3600),
      m = Math.floor((s % 3600) / 60),
      ss = s % 60;
    return h
      ? h + 'h ' + String(m).padStart(2, '0') + 'm'
      : m
        ? m + 'm ' + String(ss).padStart(2, '0') + 's'
        : ss + 's';
  };
  var MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  A.MONTHS = MONTHS;
  A.DOW = DOW;
  A.fmtDate = function (key, style) {
    var a = key.split('-').map(Number),
      dw = DOW[A.dow(key)];
    if (style === 'short') return dw.slice(0, 3) + ', ' + a[2] + ' ' + MONTHS[a[1] - 1].slice(0, 3);
    return dw + ', ' + a[2] + ' ' + MONTHS[a[1] - 1];
  };

  /* Hijri (Umm al-Qurā via Intl), with user adjustment. */
  var HM = [
    'Muḥarram',
    'Ṣafar',
    'Rabīʿ al-Awwal',
    'Rabīʿ al-Ākhir',
    'Jumādā al-Ūlā',
    'Jumādā al-Ākhirah',
    'Rajab',
    'Shaʿbān',
    'Ramaḍān',
    'Shawwāl',
    'Dhū al-Qaʿdah',
    'Dhū al-Ḥijjah'
  ];
  var HM_AR = [
    'محرم',
    'صفر',
    'ربيع الأول',
    'ربيع الآخر',
    'جمادى الأولى',
    'جمادى الآخرة',
    'رجب',
    'شعبان',
    'رمضان',
    'شوال',
    'ذو القعدة',
    'ذو الحجة'
  ];
  var hfmt = null;
  try {
    hfmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      timeZone: 'UTC',
      day: 'numeric',
      month: 'numeric',
      year: 'numeric'
    });
  } catch (e) {
    hfmt = null;
  }
  A.hijri = function (key) {
    var P = S.prefs,
      adj = P.hijriAdj | 0,
      prev = P.hijriPrev | 0;
    if (!P.hijriFrom || key > P.hijriFrom || (key === P.hijriFrom && adj >= prev)) return umm(A.shift(key, adj));
    if (key < P.hijriFrom) return umm(A.shift(key, prev));
    /* the day a month of 29 was found to have 30 */
    var h = umm(A.shift(A.shift(key, -1), prev));
    return { d: h.d + 1, m: h.m, y: h.y, name: h.name, ar: h.ar };
  };
  /* A month that began on another day where you live. s: the day the calendar calls the first; by: +1 when it came a
     day later, -1 a day earlier. Returns the change to make, or null when it can not be (no month has 28 or 31 days).
     whole: the shift may move every month instead, as before a month has begun. */
  A.monthMove = function (s, by, whole) {
    var P = S.prefs,
      cur = P.hijriAdj | 0,
      adj = cur - by,
      len = A.hijri(A.shift(s, -1)).d,
      from = by > 0 ? s : A.shift(s, -1);
    if (adj < -2 || adj > 2) return null;
    if (P.hijriFrom === from && adj === (P.hijriPrev | 0)) return { adj: adj, from: '', prev: 0 };
    if (len === (by > 0 ? 29 : 30)) return { adj: adj, from: from, prev: cur };
    return whole ? { adj: adj, from: '', prev: 0 } : null;
  };
  /* a date never changes its Hijri day, so each is worked out once: finding Ramaḍān walks most of a year of them */
  var ummCache = {},
    ummN = 0;
  function umm(k) {
    var h = ummCache[k];
    if (!h) {
      if (ummN++ > 3000) {
        ummCache = {};
        ummN = 1;
      }
      h = ummCache[k] = ummOf(k);
    }
    return { d: h.d, m: h.m, y: h.y, name: h.name, ar: h.ar };
  }
  function ummOf(k) {
    var a = k.split('-').map(Number);
    if (hfmt) {
      var p = {};
      hfmt.formatToParts(new Date(Date.UTC(a[0], a[1] - 1, a[2], 12))).forEach(function (x) {
        p[x.type] = x.value;
      });
      var d = parseInt(p.day, 10),
        m = parseInt(p.month, 10),
        y = parseInt(String(p.year).replace(/\D/g, ''), 10);
      if (d && m && y) return { d: d, m: m, y: y, name: HM[m - 1], ar: HM_AR[m - 1] };
    }
    /* arithmetic (tabular) fallback */
    var jd = Math.floor(Date.UTC(a[0], a[1] - 1, a[2]) / 86400000 + 2440587.5) + 0.5;
    var l = Math.floor(jd) - 1948440 + 10632,
      n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j =
      Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
      Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
    l =
      l -
      Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
      Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
      29;
    var mm = Math.floor((24 * l) / 709),
      dd = l - Math.floor((709 * mm) / 24),
      yy = 30 * n + j - 30;
    return { d: dd, m: mm, y: yy, name: HM[mm - 1], ar: HM_AR[mm - 1] };
  }
  A.hijriText = function (key) {
    var h = A.hijri(key);
    return h.d + ' ' + h.name + ' ' + h.y + ' AH';
  };
  /* Whether the given moment (or now) falls inside Ramaḍān by the Islamic day, which begins at Maghrib
     and honours the user's Hijri adjustment: includes the evening 1 Ramaḍān begins and ends at Maghrib
     on the last day of Ramaḍān (the evening before ʿĪd al-Fiṭr). */
  A.isRamadanNow = function (ms) {
    var now = ms != null ? ms : Date.now(),
      k = A.keyAt(now),
      t = S.loc ? A.pday(k) : null,
      evening = t && isFinite(t.maghrib) ? now >= t.maghrib : A.parts(now).h >= 18;
    return A.hijri(evening ? A.shift(k, 1) : k).m === 9;
  };
  /* Whether the night following civil day k (Maghrib of k to Fajr of k+1) is a night of Ramaḍān. */
  A.isRamadanNight = function (k) {
    return A.hijri(A.shift(k, 1)).m === 9;
  };
  /* Name of the night prayer: Tarāwīḥ in Ramaḍān, Qiyām al-layl outside it. */
  A.nightPrayerName = function (inRamadan) {
    var rm = inRamadan === undefined ? A.isRamadanNow() : !!inRamadan;
    return rm ? (A.ar() ? 'التراويح' : 'Tarāwīḥ') : A.ar() ? 'قيام الليل' : 'Qiyām al-layl';
  };

  /* Current position in the prayer day. */
  A.now = function () {
    var now = Date.now(),
      key = A.today();
    if (!S.loc) return { key: key, now: now, nightKey: key };
    var t = A.pday(key),
      y = A.pday(A.shift(key, -1)),
      tm = A.pday(A.shift(key, 1));
    /* yesterday's maghrib and ʿishāʾ lead the sequence: at high latitudes ʿishāʾ can fall after midnight */
    var seq = [
      ['maghrib', y.maghrib, A.shift(key, -1)],
      ['isha', y.isha, A.shift(key, -1)]
    ]
      .concat(
        P.ORDER.map(function (k) {
          return [k, t[k], key];
        })
      )
      .concat([['fajr', tm.fajr, A.shift(key, 1)]])
      .filter(function (x) {
        return isFinite(x[1]);
      })
      .sort(function (a, b) {
        return a[1] - b[1];
      });
    if (!seq.length) {
      return {
        key: key,
        now: now,
        t: t,
        prev: { k: 'fajr', at: now, key: key },
        next: { k: 'fajr', at: now + 3600000, key: key },
        cur: null,
        nightKey: key,
        night: t
      };
    }
    var i = 1;
    while (i < seq.length && seq[i][1] <= now) i++;
    var prev = seq[i - 1],
      next = seq[Math.min(i, seq.length - 1)];
    /* 'current' prayer ignores sunrise (sunrise ends Fajr's time) */
    var cur = prev[0] === 'sunrise' ? null : prev[0];
    var nightKey = now < t.fajr ? A.shift(key, -1) : key;
    return {
      key: key,
      now: now,
      t: t,
      prev: { k: prev[0], at: prev[1], key: prev[2] },
      next: { k: next[0], at: next[1], key: next[2] },
      cur: cur,
      nightKey: nightKey,
      night: A.pday(nightKey)
    };
  };

  /* ================= catalogue ================= */
  var COL = {};
  D.collections.forEach(function (c) {
    COL[c.id] = c;
  });
  A.COLS = D.collections;
  A.PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  A.col = function (id) {
    return Object.prototype.hasOwnProperty.call(COL, id) ? COL[id] : null;
  };
  var QULS = ['ikhlas', 'falaq', 'nas'],
    QULS_1 = [
      { l: 'Sunan Abī Dāwūd 1523', u: 'https://sunnah.com/abudawud:1523' },
      { l: 'Ḥiṣn al-Muslim 70', u: 'https://sunnah.com/hisn:70' }
    ],
    QULS_3 = [
      { l: 'Sunan Abī Dāwūd 5082', u: 'https://sunnah.com/abudawud:5082' },
      { l: 'Jāmiʿ at-Tirmidhī 3575', u: 'https://sunnah.com/tirmidhi:3575' }
    ];
  A.QULS = { ids: QULS, once: QULS_1, three: QULS_3 };
  A.qulsThree = function (prayer) {
    return S.prefs.salahQuls === 3 && (prayer === 'fajr' || prayer === 'maghrib');
  };
  /* Resolved item list. For after-ṣalāh the prayer filters 'only' items. colKey is the tracking key. */
  A.items = function (cid, prayer) {
    var c = A.col(cid);
    if (!c) return [];
    return c.items
      .filter(function (e) {
        return (!e.opt || S.prefs[e.opt] === true) && (!e.only || (prayer && e.only.indexOf(prayer) >= 0));
      })
      .map(function (e, i) {
        var it = D.items[e.u],
          target = e.n != null ? e.n : it.count,
          full = e.u === 'tahlil' && c.track && S.prefs.tahlil === 100 && D.items.daily100,
          refs = full ? full.refs : it.refs;
        /* the hundred of the day, said here by those who choose it: its number and its reference come together */
        if (full) target = full.count;
        /* the three Quls after ṣalāh: once, or by choice the three of morning and evening, after Fajr and Maghrib only */
        if (cid === 'salah' && QULS.indexOf(e.u) >= 0) {
          var three = A.qulsThree(prayer);
          if (three) target = 3;
          refs = it.refs
            .filter(function (r) {
              return /quran\.com/.test(r.u || '');
            })
            .concat(three ? QULS_3 : QULS_1);
        }
        return {
          uid: e.u,
          id: e.u.split(':').pop(),
          qs: it.qs,
          au: it.au,
          lt: it.lt || 0,
          rd: it.rd || 0,
          quran: !!it.quran,
          title: it.title,
          ar: it.ar,
          tr: it.tr,
          en: it.en,
          note: it.note,
          refs: refs,
          tag: it.tag,
          long: !!it.long,
          kind: it.kind === 'flag' ? 'flag' : target ? 'fixed' : 'open',
          target: it.kind === 'flag' ? 1 : target || null,
          only: e.only
        };
      });
  };
  A.colKey = function (cid, prayer) {
    return COL[cid] && COL[cid].perPrayer ? cid + '-' + (prayer || 'fajr') : cid;
  };
  A.cnt = function (date, ck, id) {
    return S.counts[date + '|' + ck + '|' + id] || 0;
  };
  A.setCnt = function (date, ck, id, n) {
    var k = date + '|' + ck + '|' + id,
      had = S.counts[k] || 0;
    if (n > 0) S.counts[k] = n;
    else delete S.counts[k];
    var was = !!S.done[date + '|' + ck];
    /* a finished session stays finished when a number is raised later, or a remembrance added: only taking away opens it */
    if (!was || n < had) markIfDone(S, date, ck);
    var is = !!S.done[date + '|' + ck];
    if (is && !was && ck.indexOf('salah-') === 0 && A.logBySaying) A.logBySaying(date, ck.slice(6));
    A.save();
    return { completed: !was && is };
  };
  function markIfDone(s, date, ck) {
    var base = ck.indexOf('salah-') === 0 ? 'salah' : ck,
      prayer = base === 'salah' ? ck.slice(6) : null,
      c = COL[base];
    if (!c || !c.track) return;
    var items = A.items ? A.items(base, prayer) : [];
    var all =
      items.length &&
      items.every(function (it) {
        var n = s.counts[date + '|' + ck + '|' + it.id] || 0;
        return it.kind === 'open' || n >= it.target;
      });
    if (all) {
      if (!s.done[date + '|' + ck]) s.done[date + '|' + ck] = Date.now();
    } else delete s.done[date + '|' + ck];
  }
  /* what the morning and evening hold was changed by choice: one that is now whole is finished, a finished one stays so */
  A.settle = function () {
    ['morning', 'evening'].forEach(function (cid) {
      var day = A.sessionDay(cid);
      if (!S.done[day + '|' + cid]) markIfDone(S, day, cid);
    });
  };
  A.progress = function (date, cid, prayer) {
    var items = A.items(cid, prayer),
      ck = A.colKey(cid, prayer),
      whole = !!S.done[date + '|' + ck],
      done = 0,
      units = 0,
      ud = 0;
    items.forEach(function (it) {
      var n = A.cnt(date, ck, it.id);
      if (it.kind !== 'open') {
        units += it.target;
        ud += whole ? it.target : Math.min(n, it.target);
        if (whole || n >= it.target) done++;
      }
    });
    var total = items.filter(function (it) {
      return it.kind !== 'open';
    }).length;
    return {
      done: done,
      total: total,
      frac: units ? ud / units : 0,
      complete: total > 0 && done === total,
      started: ud > 0,
      items: items,
      ck: ck
    };
  };
  A.firstOpen = function (date, cid, prayer) {
    var p = A.progress(date, cid, prayer);
    if (p.complete) return 0;
    for (var i = 0; i < p.items.length; i++) {
      var it = p.items[i];
      if (it.kind !== 'open' && A.cnt(date, p.ck, it.id) < it.target) return i;
    }
    return 0;
  };
  /* rough recitation time: ~0.38 s per Arabic word */
  A.estimate = function (cid, prayer) {
    var s = 0;
    A.items(cid, prayer).forEach(function (it) {
      if (A.pace) s += A.pace.total(it, it.target || 1) / 1000;
      else {
        var w = it.ar.split(/\s+/).length;
        s += (it.long ? 120 : w * 0.38 + 1.2) * (it.target || 1);
      }
    });
    return Math.max(1, Math.round(s / 60));
  };
  A.isSaved = function (cid, id) {
    return S.saved.indexOf(cid + '|' + id) >= 0;
  };
  A.toggleSaved = function (cid, id) {
    var k = cid + '|' + id,
      i = S.saved.indexOf(k),
      t = Date.now();
    S.savedStamp = S.savedStamp || {};
    S.removedSaved = S.removedSaved || {};
    if (i >= 0) {
      S.saved.splice(i, 1);
      S.removedSaved[k] = Math.max(t, (S.savedStamp[k] || 0) + 1);
    } else {
      S.saved.unshift(k);
      S.savedStamp[k] = Math.max(t, (S.removedSaved[k] || 0) + 1);
      delete S.removedSaved[k];
    }
    A.save();
    return i < 0;
  };
  A.markPrayedRemoved = function (d, p, on) {
    S.removedPrayed = S.removedPrayed || {};
    if (on) S.removedPrayed[d + ':' + p] = Date.now();
    else delete S.removedPrayed[d + ':' + p];
  };
  /* lower-case, strip Latin diacritics and transliteration marks: "subhanallah" finds "Subḥānallāh" */
  /* an image or file shipped with the app; the single-file build supplies them embedded (window.ASSETS) */
  A.asset = function (path) {
    return (window.ASSETS && window.ASSETS[path]) || path;
  };
  /* Lazy loader for release route chunks produced by tools/bundle.py (no-op in dev, jsdom & standalone HTML). */
  var chunkPromises = Object.create(null);
  function resource(file) {
    var css = file.endsWith('.css'),
      el = document.createElement(css ? 'link' : 'script');
    if (css) {
      el.rel = 'stylesheet';
      el.href = file;
    } else el.src = file;
    return new Promise(function (resolve, reject) {
      function finish(ok) {
        clearTimeout(timer);
        el.onload = el.onerror = null;
        if (ok) resolve();
        else {
          el.remove();
          reject(new Error('Unavailable: ' + file));
        }
      }
      var timer = setTimeout(function () {
        finish(false);
      }, 10000);
      el.onload = function () {
        finish(true);
      };
      el.onerror = function () {
        finish(false);
      };
      document.head.appendChild(el);
    });
  }
  A.loadChunk = function (name, ready) {
    var files = (window.ADHKAR_CHUNKS || {})[name];
    if (!files) return Promise.resolve();
    if (!chunkPromises[name]) {
      chunkPromises[name] = files
        .slice()
        .sort(function (a, b) {
          return Number(a.endsWith('.js')) - Number(b.endsWith('.js'));
        })
        .reduce(function (prev, file) {
          return prev.then(function () {
            return resource(file);
          });
        }, Promise.resolve())
        .then(function () {
          if (ready && !ready()) throw new Error('Missing view: ' + name);
        })
        .catch(function (err) {
          delete chunkPromises[name];
          throw err;
        });
    }
    return chunkPromises[name];
  };
  /* The verses that answer what is typed (quran-find.js). What is needed is fetched the first time; until it is here the
     answer is null, and `then` is called once when it has come (or could not). */
  A.verses = function (raw, then) {
    if (A.find && A.find.ready(raw)) return A.find.search(raw);
    if (!then) return null;
    var here = A.find
      ? Promise.resolve()
      : (window.ADHKAR_CHUNKS || {})['quran-find']
        ? A.loadChunk('quran-find', function () {
            return !!A.find;
          })
        : resource('js/quran-find.js');
    here
      .then(function () {
        return A.find.load(raw);
      })
      .then(
        function () {
          then(A.find.ready(raw));
        },
        function () {
          then(false);
        }
      );
    return null;
  };
  A.fold = function (s) {
    return String(s || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[ʿʾ’'‘`-]/g, '')
      .toLowerCase();
  };
  /* ================= stats ================= */
  A.dayDone = function (date) {
    var o = {
      morning: !!S.done[date + '|morning'],
      evening: !!S.done[date + '|evening'],
      sleep: !!S.done[date + '|sleep'],
      waking: !!S.done[date + '|waking'],
      salah: {}
    };
    A.PRAYERS.forEach(function (p) {
      o.salah[p] = !!S.done[date + '|salah-' + p];
    });
    o.salahN = A.PRAYERS.filter(function (p) {
      return o.salah[p];
    }).length;
    o.fajrSunnah = !!S.fajrSunnah[date];
    o.duha = !!S.duha[date];
    o.witr = !!(S.nights[date] && S.nights[date].witr);
    o.night = !!(S.nights[date] && (S.nights[date].pray || S.nights[date].dhikr));
    o.score =
      (o.morning ? 1 : 0) +
      (o.evening ? 1 : 0) +
      (o.sleep ? 1 : 0) +
      (o.waking ? 1 : 0) +
      o.salahN * 0.4 +
      (o.fajrSunnah ? 1 : 0) +
      (o.duha ? 1 : 0) +
      (o.witr ? 1 : 0) +
      (o.night ? 1 : 0);
    return o;
  };
  function activeDays() {
    var set = {};
    Object.keys(S.done).forEach(function (k) {
      set[k.slice(0, 10)] = 1;
    });
    Object.keys(S.fajrSunnah).forEach(function (k) {
      set[k] = 1;
    });
    Object.keys(S.duha).forEach(function (k) {
      set[k] = 1;
    });
    Object.keys(S.nights).forEach(function (k) {
      var n = S.nights[k];
      if (n && (n.pray || n.dhikr || n.witr)) set[k] = 1;
    });
    Object.keys(S.fasts || {}).forEach(function (k) {
      set[k] = 1;
    });
    Object.keys((S.quran && S.quran.days) || {}).forEach(function (k) {
      set[k] = 1;
    });
    return set;
  }
  /* Break-from-ṣalāh days are protected: they never break a streak (and never add to it on their own). */
  A.streaks = function () {
    var set = activeDays(),
      today = A.today(),
      ex = function (d) {
        return A.isExcused(d);
      };
    var d = set[today] || ex(today) ? today : A.shift(today, -1),
      cur = 0,
      guard = 0;
    while ((set[d] || ex(d)) && guard++ < 5000) {
      if (set[d]) cur++;
      d = A.shift(d, -1);
    }
    var keys = Object.keys(set).sort(),
      best = 0,
      run = 0,
      prev = null;
    keys.forEach(function (k) {
      var bridged =
        prev &&
        (function () {
          var x = A.shift(prev, 1);
          while (x < k && ex(x)) x = A.shift(x, 1);
          return x === k;
        })();
      run = bridged ? run + 1 : 1;
      best = Math.max(best, run);
      prev = k;
    });
    return { cur: cur, best: Math.max(best, cur), days: keys.length, todayActive: !!set[today], on: set };
  };
  /* ---- break from ṣalāh (ḥayḍ / nifās) ---- */
  A.isExcused = function (d) {
    var e = S.excused;
    return !!(e && (e.days[d] || (e.on && (e.since ? d >= e.since && d <= A.today() : d === A.today()))));
  };
  A.excusedDay = function () {
    var e = S.excused;
    if (!e.on || !e.since) return 0;
    var n = 1,
      d = e.since,
      t = A.today();
    while (d < t && n < 400) {
      d = A.shift(d, 1);
      n++;
    }
    return n;
  };
  /* The habit is learned from her own cycles (median of the last six); she can set it until there are two.
     The app predicts and prompts. It never starts or ends a break by itself: in the Sunnah a woman stops praying when
     she sees the blood and resumes when she sees purity, so the decision stays hers. */
  function daysBetween(a, b) {
    return Math.round(
      (Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) -
        Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) /
        86400000
    );
  }
  function median(a) {
    if (!a.length) return 0;
    var s = a.slice().sort(function (x, y) {
        return x - y;
      }),
      m = s.length >> 1;
    return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
  }
  A.daysBetween = daysBetween;
  /* the first day after the birth that day d still belongs to: bleeding may stop and return within forty days of it */
  A.birthOf = function (d) {
    var b = (S.excused.nifas || []).filter(function (x) {
      return x.from <= d && daysBetween(x.from, d) < 40;
    })[0];
    return b ? b.from : '';
  };
  A.cycle = function () {
    var e = S.excused,
      cy = (e.cycles || [])
        .filter(function (c) {
          return c.from && c.to;
        })
        .slice(-7),
      hb = e.habit || {};
    var lens = cy
        .map(function (c) {
          return daysBetween(c.from, c.to) + 1;
        })
        .slice(-6),
      gaps = [];
    for (var i = 1; i < cy.length; i++) gaps.push(daysBetween(cy[i - 1].from, cy[i].from));
    gaps = gaps
      .filter(function (g) {
        return g >= 15 && g <= 60;
      })
      .slice(-6);
    var len = lens.length >= 2 ? median(lens) : hb.len || median(lens) || 0,
      gap = gaps.length >= 1 ? median(gaps) : hb.gap || 0;
    var learned = lens.length >= 2 && gaps.length >= 1,
      t = A.today(),
      out = { len: len, gap: gap, learned: learned, count: cy.length };
    var lastStart = e.on ? e.since : cy.length ? cy[cy.length - 1].from : hb.last || null;
    if (gap && lastStart) {
      var next = A.shift(lastStart, gap);
      if (e.on) next = A.shift(e.since, gap);
      out.next = next;
      out.inDays = daysBetween(t, next);
      out.due = !e.on && out.inDays <= 1 && out.inDays >= -7 && e.snooze !== t;
    }
    if (e.on && e.kind === 'nifas') {
      out.day = daysBetween(A.birthOf(e.since) || e.since, t) + 1;
      out.nifas = true;
      out.usualDone = out.day >= 40;
      out.next = null;
      out.due = false;
      return out;
    }
    if (e.on && len) {
      out.day = A.excusedDay();
      out.usualDone = out.day >= len;
      out.long = out.day > len + 5;
    }
    return out;
  };
  A.setExcused = function (on, from) {
    var e = S.excused,
      t = A.today();
    if (on && !e.on) {
      e.on = true;
      e.since = from && from < t ? from : t;
      e.ended = e.ended || {};
      /* days already logged as fasted are not valid fasts on a break */
      for (var d0 = e.since; d0 <= t; d0 = A.shift(d0, 1)) {
        delete S.fasts[d0];
        delete e.ended[d0];
      }
    } else if (!on && e.on) {
      if (e.since > t) t = e.since;
      var d = e.since,
        guard = 0;
      while (d && d <= t && guard++ < 400) {
        e.days[d] = 1;
        d = A.shift(d, 1);
      }
      if (e.kind === 'nifas')
        e.nifas = (e.nifas || [])
          .concat([{ from: e.since, to: t }])
          .slice(-12); /* postpartum is not part of the monthly habit */
      else e.cycles = (e.cycles || []).concat([{ from: e.since, to: t }]).slice(-24);
      e.kind = 'hayd';
      e.on = false;
      e.since = null;
      var now = Date.now();
      e.endedAt = now;
      e.ended = e.ended || {};
      e.ended[t] = now;
    }
    A.save(true);
  };
  /* timestamp when a break ended on civil day d, or 0 if still covered by an active/subsequent break */
  A.breakEndedAt = function (d) {
    var e = S.excused;
    if (!e) return 0;
    if (e.on && e.since && d >= e.since) return 0;
    if (e.ended && e.ended[d]) return e.ended[d];
    if (e.endedAt && A.keyAt(e.endedAt) === d) return e.endedAt;
    return 0;
  };
  /* the day a break ended: it stays a break day for the streak, and prayers from then on are hers; if the break ended
     before Fajr, she can fast that day as well */
  A.breakEndedOn = function (d) {
    return !!A.breakEndedAt(d);
  };
  A.fastExcused = function (d) {
    if (!A.isExcused(d)) return false;
    var endedAt = A.breakEndedAt(d);
    if (!endedAt || !S.loc) return true;
    var t = A.pday(d);
    return !(t && isFinite(t.fajr) && endedAt < t.fajr);
  };
  /* a prayer is excused unless the break ended before its time ran out (the prayer whose time she is in is prayed) */
  A.prayerExcused = function (d, p) {
    if (!A.isExcused(d)) return false;
    var endedAt = A.breakEndedAt(d);
    if (!endedAt || !S.loc) return true;
    var t = A.pday(d),
      i = A.PRAYERS.indexOf(p),
      end = p === 'fajr' ? t.sunrise : i < 4 ? t[A.PRAYERS[i + 1]] : A.pday(A.shift(d, 1)).fajr;
    return !(end > endedAt);
  };
  /* this Ramaḍān, or the last one: its days so far, and those with nothing recorded (a break and "not fasted" are
     records). They are asked about, never counted as missed. */
  A.lastRamadan = function () {
    var k = A.today(),
      h = A.hijri(k),
      e = k,
      guard = 0;
    while (h.m !== 9 && guard++ < 13) {
      e = A.shift(e, -h.d);
      h = A.hijri(e);
    }
    var start = A.shift(e, 1 - h.d),
      on = e === k,
      len = h.d,
      gaps = [],
      kept = 0;
    while (on && len < 30 && A.hijri(A.shift(start, len)).m === 9) len++;
    for (var i = 0; i < h.d; i++) {
      var d = A.shift(start, i);
      if (S.fasts[d] || A.fastExcused(d) || ((S.ramadan && S.ramadan.skip) || {})[d]) kept++;
      else if (d < k && d >= (S.profile.since || '')) gaps.push(d);
    }
    return { on: on, start: start, end: A.shift(start, len - 1), len: len, day: h.d, y: h.y, gaps: gaps, kept: kept };
  };
  /* Ramaḍān days not fasted, minus make-up fasts logged since. A day on a break and a day marked "not fasted" (illness,
     travel, or simply missed) are both made up: brk and skipped say which. */
  A.qadaOwed = function () {
    var missed = 0,
      made = 0,
      brk = 0,
      skipped = 0,
      e = S.excused,
      seen = {},
      sk = (S.ramadan && S.ramadan.skip) || {},
      before = (S.ramadan && S.ramadan.owed) || 0;
    Object.keys(e.days).forEach(function (d) {
      seen[d] = 1;
    });
    if (e.on && e.since) {
      var d = e.since,
        t = A.today(),
        guard = 0;
      while (d <= t && guard++ < 400) {
        seen[d] = 1;
        d = A.shift(d, 1);
      }
    }
    var today = A.today(),
      ev = [];
    Object.keys(seen).forEach(function (d) {
      if (d <= today && A.hijri(d).m === 9 && A.fastExcused(d)) brk++;
    });
    /* fasts owed from years before the app was used, as of the day they were entered */
    for (var b = 0; b < before; b++) ev.push([S.ramadan.owedFrom || '0', 1]);
    Object.keys(seen).forEach(function (d) {
      if (A.hijri(d).m === 9 && d <= today && A.fastExcused(d)) ev.push([d, 1]);
    });
    Object.keys(sk).forEach(function (d) {
      if (sk[d] && !seen[d] && !(S.fasts && S.fasts[d]) && d <= today && A.hijri(d).m === 9) {
        skipped++;
        ev.push([d, 1]);
      }
    });
    Object.keys(S.fasts || {}).forEach(function (d) {
      if (S.fasts[d] === 'qada' && d <= today && A.hijri(d).m !== 9) ev.push([d, -1]);
    });
    /* in date order: a make-up fast answers a day already missed; one kept with nothing owed yet is left aside */
    ev.sort(function (x, y) {
      return x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : y[1] - x[1];
    });
    var open = 0;
    ev.forEach(function (x) {
      if (x[1] > 0) {
        missed++;
        open++;
      } else if (open > 0) {
        made++;
        open--;
      }
    });
    return { missed: missed, made: made, owed: missed - made, brk: brk, skipped: skipped, before: before };
  };
  /* what the phone's reminders need: fasts still to make up, and days of the last Ramaḍān never logged */
  A.fastsLeft = function () {
    var l = A.lastRamadan();
    return { owed: A.qadaOwed().owed, gaps: l.kept ? l.gaps.length : 0 };
  };

  /* asked for several times while one page is drawn: added up once, and forgotten as soon as that is done */
  var sums = null;
  A.totals = function () {
    if (sums && sums.rev === A.rev && sums.of === S.counts) return sums.v;
    sums = { rev: A.rev, of: S.counts, v: addUp() };
    Promise.resolve().then(function () {
      sums = null;
    });
    return sums.v;
  };
  function addUp() {
    var dhikr = 0,
      sessions = Object.keys(S.done).length,
      byDay = {};
    Object.keys(S.counts).forEach(function (k) {
      var n = S.counts[k];
      dhikr += n;
      var d = k.slice(0, 10);
      byDay[d] = (byDay[d] || 0) + n;
    });
    Object.keys(S.archivedCounts || {}).forEach(function (d) {
      var n = S.archivedCounts[d];
      dhikr += n;
      byDay[d] = (byDay[d] || 0) + n;
    });
    Object.keys(S.tasbih.days).forEach(function (d) {
      byDay[d] = (byDay[d] || 0) + S.tasbih.days[d];
    });
    var prayed = 0;
    Object.keys(S.prayed).forEach(function (d) {
      prayed += Object.keys(S.prayed[d]).length;
    });
    var nights = Object.keys(S.nights).filter(function (k) {
      return S.nights[k].pray;
    }).length;
    return {
      dhikr: dhikr + (S.tasbih.total || 0),
      tasbih: S.tasbih.total || 0,
      sessions: sessions,
      byDay: byDay,
      prayed: prayed,
      nights: nights,
      fajrSunnah: Object.keys(S.fajrSunnah).length,
      witr: Object.keys(S.nights).filter(function (k) {
        return S.nights[k].witr;
      }).length,
      duha: Object.keys(S.duha).length,
      fasts: Object.keys(S.fasts || {}).length
    };
  }

  /* Dhikr of the day: deterministic per date, from general remembrance only.
     Time-bound collections (morning-only, evening-only, sleep, night, adhān, everyday situations) are excluded,
     and Ramaḍān duʿāʾs join only during Ramaḍān. */
  A.dailyDhikr = function (key) {
    var pool = [],
      seen = {},
      ram = A.hijri(key).m === 9;
    var add = function (c, it, i) {
      if (seen[it.uid] || it.kind === 'flag' || it.long || !it.en || it.ar.length >= 170 || it.ar.length < 40) return;
      seen[it.uid] = 1;
      pool.push({ c: c, it: it, i: i });
    };
    ['quick', 'salah'].concat(ram ? ['ramadan'] : []).forEach(function (id) {
      var c = COL[id];
      if (c)
        A.items(id, 'fajr').forEach(function (it, i) {
          add(c, it, i);
        });
    });
    /* items shared by morning and evening are not time-bound */
    var ev = {};
    A.items('evening').forEach(function (it) {
      ev[it.uid] = 1;
    });
    A.items('morning').forEach(function (it, i) {
      if (ev[it.uid]) add(COL.morning, it, i);
    });
    var h = 0;
    for (var j = 0; j < key.length; j++) h = (h * 31 + key.charCodeAt(j)) >>> 0;
    return pool[h % pool.length];
  };

  /* ================= achievements ================= */
  /* each says how far along it is (at) and how far it goes (of) */
  A.BADGES = [
    {
      id: 'first-light',
      name: 'First Light',
      d: 'Complete the morning adhkār',
      h: 'dawn',
      ic: 'sunrise',
      of: 1,
      at: function (x) {
        return x.n('morning');
      }
    },
    {
      id: 'dusk',
      name: 'Evening Calm',
      d: 'Complete the evening adhkār',
      h: 'dusk',
      ic: 'sunset',
      of: 1,
      at: function (x) {
        return x.n('evening');
      }
    },
    {
      id: 'five',
      name: 'Five Pillars',
      d: 'After-ṣalāh adhkār for all five prayers in a day',
      h: 'jade',
      ic: 'mat',
      of: 5,
      at: function (x) {
        return x.five;
      }
    },
    {
      id: 'streak7',
      name: 'Steadfast',
      d: 'A 7-day streak',
      h: 'gold',
      ic: 'flame',
      of: 7,
      at: function (x) {
        return x.st.best;
      }
    },
    {
      id: 'streak30',
      name: 'Devoted',
      d: 'A 30-day streak',
      h: 'gold',
      ic: 'flame',
      of: 30,
      at: function (x) {
        return x.st.best;
      }
    },
    {
      id: 'streak100',
      name: 'Unwavering',
      d: 'A 100-day streak',
      h: 'gold',
      ic: 'trophy',
      of: 100,
      at: function (x) {
        return x.st.best;
      }
    },
    {
      id: 'tsb1k',
      name: 'A Thousand',
      d: '1,000 glorifications',
      h: 'teal',
      ic: 'tracker',
      of: 1000,
      at: function (x) {
        return x.tot.dhikr;
      }
    },
    {
      id: 'tsb10k',
      name: 'Ten Thousand',
      d: '10,000 glorifications',
      h: 'teal',
      ic: 'tracker',
      of: 10000,
      at: function (x) {
        return x.tot.dhikr;
      }
    },
    {
      id: 'juz',
      name: 'Twenty Pages',
      d: 'Read 20 pages of the Qurʾān',
      h: 'jade',
      ic: 'quran',
      of: 20,
      at: function (x) {
        return x.pages;
      }
    },
    {
      id: 'khatm',
      name: 'Khatm',
      d: 'Read the Qurʾān from beginning to end',
      h: 'jade',
      ic: 'star',
      of: 1,
      at: function (x) {
        return x.khatm;
      }
    },
    {
      id: 'hifz',
      name: 'In the Heart',
      d: 'Have 20 pages of the Qurʾān by heart',
      h: 'jade',
      ic: 'bookmark',
      of: 20,
      at: function (x) {
        return x.heart;
      }
    },
    {
      id: 'night',
      name: 'Night Riser',
      d: 'Log a night prayer',
      h: 'night',
      ic: 'moon',
      of: 1,
      at: function (x) {
        return x.tot.nights;
      }
    },
    {
      id: 'duha7',
      name: 'Ḍuḥā Keeper',
      d: 'Pray Ḍuḥā on 7 days',
      h: 'goldh',
      ic: 'sun',
      of: 7,
      at: function (x) {
        return x.tot.duha;
      }
    },
    {
      id: 'sleep7',
      name: 'Peaceful Rest',
      d: 'Sleep adhkār 7 times',
      h: 'indigo',
      ic: 'bed',
      of: 7,
      at: function (x) {
        return x.n('sleep');
      }
    },
    {
      id: 'fast7',
      name: 'Patient',
      d: 'Log 7 days of fasting',
      h: 'sand',
      ic: 'fast',
      of: 7,
      at: function (x) {
        return x.tot.fasts;
      }
    },
    {
      id: 'hundred',
      name: 'A Hundred Sittings',
      d: '100 completed sessions',
      h: 'rose',
      ic: 'star',
      of: 100,
      at: function (x) {
        return x.tot.sessions;
      }
    }
  ];
  A.badgeFacts = function () {
    var cnt = {},
      five = {},
      q = S.quran || {},
      past = (q.khatm && q.khatm.past) || [],
      ram = (S.ramadan && S.ramadan.khatm) || {};
    Object.keys(S.done).forEach(function (k) {
      var c = k.slice(11),
        b = c.indexOf('salah-') === 0 ? 'salah' : c;
      cnt[b] = (cnt[b] || 0) + 1;
      if (b === 'salah') five[k.slice(0, 10)] = (five[k.slice(0, 10)] || 0) + 1;
    });
    return {
      st: A.streaks(),
      tot: A.totals(),
      n: function (c) {
        return cnt[c] || 0;
      },
      five: Object.keys(five).reduce(function (m, d) {
        return Math.max(m, five[d]);
      }, 0),
      pages: Object.keys(q.days || {}).reduce(function (n, d) {
        var v = q.days[d];
        return n + (Array.isArray(v) ? v.length : +v || 0);
      }, 0),
      khatm: Math.max(past.length, ram.done | 0),
      heart: Object.keys(q.hifz || {}).filter(function (p) {
        return q.hifz[p] && q.hifz[p][0] >= 2;
      }).length
    };
  };
  A.checkBadges = function () {
    var x = A.badgeFacts(),
      fresh = [];
    A.BADGES.forEach(function (b) {
      if (!S.badges[b.id] && b.at(x) >= b.of) {
        S.badges[b.id] = A.today();
        fresh.push(b);
      }
    });
    if (fresh.length) A.save();
    return fresh;
  };

  /* ================= occasions (Hijri-aware) ================= */
  /* the adhkār session due now: morning from Fajr (or sunrise) until the evening begins at ʿAṣr (or Maghrib) */
  /* a prayer can be logged only once its time has begun and if it was not excused by a break */
  A.canLog = function (day, p) {
    if (day > A.today()) return false;
    if (A.prayerExcused(day, p)) return false;
    if (!S.loc) return true;
    var at = A.pday(day)[p];
    return !isFinite(at) || at <= Date.now(); /* yesterday's ʿishāʾ may still be ahead after midnight */
  };
  A.notYet = function (day, p) {
    A.N.haptic('tick');
    if (A.prayerExcused(day, p)) {
      A.toast('This prayer fell in your excused days');
      return;
    }
    A.toast(P.NAMES[p] + ' begins at ' + A.fmtTxt(A.pday(day)[p]), 'clock');
  };
  /* A positive lead counts back from Fajr. Zero keeps the original start-relative presets. */
  A.thirdWake = function (t, beforeFajr) {
    if (!t || !isFinite(t.lastThird) || !isFinite(t.nextFajr) || t.nextFajr <= t.lastThird) return NaN;
    var night = S.notif.night,
      off = night.off || 0;
    if (beforeFajr == null) beforeFajr = night.beforeFajr;
    if (beforeFajr > 0) return Math.max(t.lastThird, t.nextFajr - beforeFajr * 60000);
    return Math.min(t.lastThird + off * 60000, Math.max(t.lastThird, t.nextFajr - 15 * 60000));
  };
  A.nextThirdWake = function (n, beforeFajr) {
    n = n || A.now();
    if (beforeFajr == null) beforeFajr = S.notif.night.beforeFajr;
    for (var i = 0; i < 2; i++) {
      var t = i ? A.pday(A.shift(n.nightKey, 1)) : n.night,
        at = A.thirdWake(t, beforeFajr);
      if (at > n.now) return { at: at, clamped: t.nextFajr - beforeFajr * 60000 < t.lastThird };
    }
    return null;
  };
  A.thirdWakeText = function (wake) {
    if (!wake) return A.ar() ? 'وقت الاستيقاظ غير متاح' : 'Wake time unavailable';
    return (
      (A.ar() ? 'الاستيقاظ القادم · ' : 'Next wake · ') +
      A.fmtDate(A.keyAt(wake.at), 'short') +
      ' · ' +
      A.fmtTxt(wake.at) +
      (wake.clamped ? (A.ar() ? ' · عند بداية الثلث الأخير' : ' · at the start of the last third') : '')
    );
  };
  A.thirdRange = function (t) {
    return A.fmtTxt(t.lastThird) + ' → ' + A.fmtTxt(t.nextFajr);
  };
  /* adhkār have their times: a quiet word when a collection is opened outside its own */
  A.sessionStarts = function (t) {
    return {
      morning: S.notif.morning.from === 'sunrise' ? t.sunrise : t.fajr,
      evening: S.notif.evening.from === 'maghrib' ? t.maghrib : t.asr
    };
  };
  /* the morning and evening adhkār belong to their times, as a prayer does: from their start (Fajr or sunrise; ʿAṣr or
     Maghrib) until the morning ends at Dhuhr and the evening ninety minutes after ʿIshāʾ. Outside them they can be
     read but not counted, and nothing calls you to them until they open again. One rule, used everywhere. */
  var GATED = { morning: 1, evening: 1 };
  A.adhkarGate = function (cid, at) {
    if (!GATED[cid] || !S.loc) return { open: true };
    var now = at || Date.now(),
      k = at ? A.keyAt(at) : A.today(),
      span = function (day) {
        var t = A.pday(day),
          st = A.sessionStarts(t);
        return cid === 'morning'
          ? { from: st.morning, to: t.dhuhr, name: S.notif.morning.from === 'sunrise' ? 'Sunrise' : 'Fajr' }
          : {
              from: st.evening,
              to: t.isha + 90 * 60000,
              name: S.notif.evening.from === 'maghrib' ? 'Maghrib' : 'ʿAṣr'
            };
      },
      w = span(k);
    if (!isFinite(w.from) || !isFinite(w.to)) return { open: true };
    if (now >= w.from && now < w.to) return { open: true, until: w.to };
    if (now < w.from) {
      if (cid === 'evening') {
        var wy = span(A.shift(k, -1));
        if (isFinite(wy.to) && now < wy.to) return { open: true, until: wy.to };
      }
      return { open: false, at: w.from, name: w.name, tomorrow: false, closed: false };
    }
    var w2 = span(A.shift(k, 1));
    return { open: false, at: w2.from, name: w2.name, tomorrow: true, closed: true };
  };
  /* the day a session is counted for: after midnight, while last evening's window is still open, that evening */
  A.sessionDay = function (cid) {
    var k = A.today();
    if (cid !== 'evening' || !S.loc) return k;
    var y = A.shift(k, -1),
      from = A.sessionStarts(A.pday(k)).evening,
      until = A.pday(y).isha + 90 * 60000,
      now = Date.now();
    return isFinite(from) && isFinite(until) && now < from && now < until ? y : k;
  };
  A.gateText = function (cid, g) {
    g = g || A.adhkarGate(cid);
    if (g.open) return '';
    var what = cid === 'morning' ? 'The morning adhkār' : 'The evening adhkār';
    return (
      (g.closed ? A.T(what + ' have closed for today.') + ' ' : '') +
      A.T(g.tomorrow ? 'They open again tomorrow at' : what + ' open at') +
      ' ' +
      A.T(g.name) +
      (A.ar() ? '، ' : ', ') +
      A.fmtTxt(g.at) +
      '.'
    );
  };
  A.gateShort = function (g) {
    return (g.tomorrow ? A.T('Tomorrow') + ' ' : '') + A.fmtTxt(g.at);
  };
  A.timeNote = function (cid, prayer) {
    if (!S.loc) return '';
    var k = A.today(),
      t = A.pday(k);
    if (cid === 'salah' && prayer && !A.canLog(k, prayer))
      return P.NAMES[prayer] + ' begins at ' + A.fmtTxt(t[prayer]) + '. These are said after the prayer.';
    if (cid === 'morning' || cid === 'evening') return A.gateText(cid);
    return '';
  };
  A.sessionNow = function () {
    if (!S.loc) return null;
    var k = A.today(),
      t = A.pday(k),
      now = Date.now(),
      starts = A.sessionStarts(t);
    /* the morning adhkār end before Dhuhr, as the sun reaches its height; the evening ones begin at ʿAṣr */
    if (now >= starts.morning && now < t.dhuhr) return 'morning';
    if (now >= starts.evening && now < t.isha + 90 * 60000) return 'evening';
    if (now < starts.morning) {
      var yt = A.pday(A.shift(k, -1));
      if (yt && isFinite(yt.isha) && now < yt.isha + 90 * 60000) return 'evening';
    }
    return null;
  };
  A.noFastDay = function (h) {
    return (h.m === 10 && h.d === 1) || (h.m === 12 && h.d >= 10 && h.d <= 13);
  };
  A.beforeRamadan = function (key, h) {
    return h.m === 8 && h.d >= 28 && A.hijri(A.shift(key, 2)).m === 9;
  };
  A.occasion = function (key, evening) {
    var h = A.hijri(key),
      hn = A.hijri(A.shift(key, 1)),
      dw = A.dow(key),
      out = [];
    /* a fast you planned: the evening before, to prepare; on the day, to log it */
    var plan = S.fastPlan || {};
    if (evening && plan[A.shift(key, 1)] && !A.noFastDay(hn) && !S.excused.on && !S.fasts[A.shift(key, 1)])
      out.push({
        h: 'sand',
        ic: 'fast',
        t: 'Tomorrow you plan to fast',
        d: 'Make your intention tonight, and eat suḥūr before Fajr.'
      });
    if (!evening && plan[key] && !A.noFastDay(h) && !A.fastExcused(key) && !S.fasts[key])
      out.push({
        h: 'sand',
        ic: 'fast',
        t: 'Today you planned to fast',
        d: 'May Allah accept it. Tap a day in the calendar to log it.'
      });
    /* after Maghrib the next Islamic day has begun, so tonight's notes come first */
    if (evening) {
      if (hn.m === 9 && hn.d === 1)
        out.push({
          h: 'goldh',
          ic: 'moonstar',
          t: 'Ramaḍān begins tonight',
          d: 'The first tarāwīḥ is tonight and the first fast is tomorrow, if the crescent is confirmed. Ramaḍān Mubārak.'
        });
      else if (hn.m === 10 && hn.d === 1)
        out.push({
          h: 'rose',
          ic: 'star',
          t: 'ʿĪd is tomorrow',
          d: 'The takbīr begins from sunset. Give zakāt al-fiṭr before the ʿĪd prayer.'
        });
      else if (hn.m === 9 && hn.d >= 21 && hn.d % 2 === 1)
        out.push({
          h: 'goldh',
          ic: 'moonstar',
          t: 'Tonight is night ' + hn.d,
          d: 'An odd night of the last ten. Seek Laylat al-Qadr: Allāhumma innaka ʿafuwwun tuḥibbu al-ʿafwa faʿfu ʿannī.'
        });
      else if (hn.m === 9 && hn.d >= 21)
        out.push({
          h: 'indigo',
          ic: 'moonstar',
          t: 'Night ' + hn.d + ' of Ramaḍān',
          d: 'The last ten nights. Keep striving in prayer, Qurʾān and duʿāʾ.'
        });
      if (hn.m === 12 && hn.d === 9)
        out.push({
          h: 'goldh',
          ic: 'sun',
          t: 'Tomorrow is the Day of ʿArafah',
          d: 'Make your intention tonight to fast tomorrow: it expiates two years of sins (Muslim 1162).'
        });
      if (hn.m === 1 && (hn.d === 9 || hn.d === 10))
        out.push({
          h: 'teal',
          ic: 'moon',
          t: hn.d === 10 ? 'Tomorrow is ʿĀshūrāʾ' : 'Tomorrow is Tāsūʿāʾ',
          d: 'Make your intention tonight. Fasting the 10th (with the 9th) expiates the year before (Muslim 1162).'
        });
      if (dw === 4 && !(A.jumuah && A.jumuah().on))
        out.push({
          h: 'jade',
          ic: 'minbar',
          t: 'The night of Jumuʿah',
          d: 'Send abundant ṣalawāt upon the Prophet ﷺ tonight and tomorrow.'
        });
    }
    if (h.m === 9 && !(evening && hn.m === 10 && hn.d === 1))
      out.push({
        h: 'goldh',
        ic: 'moonstar',
        t: 'Ramaḍān · day ' + h.d,
        d: 'The month of the Qurʾān. May Allah accept your fasting and prayers.'
      });
    if (h.m === 12 && h.d === 9)
      out.push({
        h: 'goldh',
        ic: 'sun',
        t: 'The Day of ʿArafah',
        d: 'Fasting it expiates two years of sins (Muslim 1162). Best of duʿāʾ is on this day.'
      });
    else if (h.m === 12 && h.d < 9)
      out.push({
        h: 'goldh',
        ic: 'spark',
        t: 'The first ten of Dhū al-Ḥijjah',
        d: 'No days are dearer to Allah for good deeds. Increase in takbīr, taḥmīd and tahlīl.'
      });
    if ((h.m === 10 && h.d === 1) || (h.m === 12 && h.d === 10))
      out.push({
        h: 'rose',
        ic: 'star',
        t: 'The day of ʿĪd',
        d: 'Taqabbalallāhu minnā wa minkum: may Allah accept from us and from you. The greeting of the Companions.'
      });
    if (h.m === 1 && (h.d === 9 || h.d === 10))
      out.push({
        h: 'teal',
        ic: 'moon',
        t: 'ʿĀshūrāʾ',
        d: 'Fasting the 10th (with the 9th) expiates the year before (Muslim 1162).'
      });
    if (dw === 5 && !(A.jumuah && A.jumuah().on))
      out.push({
        h: 'jade',
        ic: 'minbar',
        t: 'Jumuʿah',
        d: 'Read Sūrat al-Kahf, send abundant ṣalawāt, and seek the hour of response before Maghrib.'
      });
    if (hn.d >= 13 && hn.d <= 15 && hn.m !== 9 && !A.noFastDay(hn))
      out.push({
        h: 'sand',
        ic: 'moon',
        t: 'Tomorrow is a White Day (' + hn.d + ' ' + hn.name + ')',
        d: 'Fasting the 13th, 14th and 15th is like fasting the whole month.'
      });
    else if (
      (dw === 0 || dw === 3) &&
      h.m !== 9 &&
      hn.m !== 9 &&
      !A.noFastDay(hn) &&
      !A.beforeRamadan(A.shift(key, 1), hn)
    )
      out.push({
        h: 'sand',
        ic: 'cal',
        t: 'Tomorrow is ' + (dw === 0 ? 'Monday' : 'Thursday'),
        d: 'Deeds are presented on Mondays and Thursdays, a Sunnah day to fast.'
      });
    return out;
  };

  /* ================= native bridge ================= */
  var B = window.AndroidBridge || null;
  /* the sessions a widget can read and count, and what it was last given */
  var SHELF = ['morning', 'evening', 'sleep'].concat(
      ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(function (p) {
        return 'salah-' + p;
      })
    ),
    shelved = {};
  A.softAccent = () =>
    ({ gold: '#f1d59e', emerald: '#9ee6c6', sapphire: '#b5c9fa', rose: '#f6c1d1', pearl: '#ece8df' })[S.prefs.accent] ||
    '#f1d59e';
  function call(fn) {
    if (!B || typeof B[fn] !== 'function') return undefined;
    try {
      return B[fn].apply(B, Array.prototype.slice.call(arguments, 1));
    } catch (e) {
      return undefined;
    }
  }
  // Legacy bridges return arrays. Newer bridges replay a batch until its
  // receipt and the resulting state have been saved together.
  function receive(key, packet) {
    if (Array.isArray(packet)) return packet;
    if (!packet || typeof packet.id !== 'string' || !packet.id || !Array.isArray(packet.items)) return [];
    if (S.receipts[key] === packet.id) {
      A.flushState();
      return [];
    }
    const items = packet.items;
    items.receipt = packet.id;
    return items;
  }
  function receipt(key, events) {
    if (!events.receipt) return false;
    S.receipts[key] = events.receipt;
    return true;
  }
  A.N = {
    has: !!B,
    call: call,
    haptic: function (k) {
      if (!S.prefs.haptics) return;
      if (B) call('haptic', k);
      else if (navigator.vibrate) {
        try {
          navigator.vibrate(
            k === 'heavy' ? [20, 50, 30] : k === 'success' ? [12, 60, 12, 60, 24] : k === 'click' ? 14 : 7
          );
        } catch (e) {}
      }
    },
    /* out of sight the shell lets the screen go; on coming back it is asked for again, by whoever still wants it */
    keepAwake: function (on) {
      A.N.awake = !!on;
      call('keepAwake', !!on);
    },
    statusBar: function (light) {
      call('setSystemBars', !!light);
    },
    share: function (text) {
      if (B) return call('shareText', text);
      if (navigator.share) return navigator.share({ text: text }).catch(function () {});
      A.copy(text);
    },
    canSave: function () {
      return !B || !!(typeof B.saveImage === 'function' && call('canSaveImage'));
    },
    /* the file itself, and for the phone the same as text, which is how it is handed over; null asks for a smaller one */
    encode: function (cv, quality) {
      return new Promise(function (ok) {
        cv.toBlob(
          function (b) {
            if (!b || b.size < 4000) return ok(null);
            if (!B) return ok({ blob: b });
            var rd = new FileReader();
            rd.onerror = function () {
              ok(null);
            };
            rd.onload = function () {
              ok({ blob: b, text: rd.result.slice(rd.result.indexOf(',') + 1) });
            };
            rd.readAsDataURL(b);
          },
          'image/jpeg',
          quality
        );
      }).catch(function () {
        return null;
      });
    },
    sendImage: function (file, text, save, as) {
      var name = as || 'adhkar-' + Date.now() + '.jpg';
      if (B && save) return !!call('saveImage', file.text, name);
      if (B) {
        call('shareImage', file.text, text || '', name);
        return true;
      }
      if (save) {
        download();
        return true;
      }
      var f = new File([file.blob], name, { type: 'image/jpeg' }),
        payload = { files: [f], text: text };
      if (navigator.share && navigator.canShare && navigator.canShare(payload)) {
        navigator.share(payload).catch(function (err) {
          if (err.name !== 'AbortError') keep();
        });
        return true;
      }
      keep();
      return true;
      /* nowhere to send it: the picture is kept, and its words are copied to go with it */
      function keep() {
        download();
        Promise.resolve(text && A.copy(text)).then(function () {
          A.toast('Picture saved, words copied', 'check');
        });
      }
      function download() {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(file.blob);
        a.download = name;
        a.click();
        setTimeout(function () {
          URL.revokeObjectURL(a.href);
        }, 4000);
      }
    },
    open: function (url) {
      if (B) call('openUrl', url);
      else window.open(url, '_blank', 'noopener');
    },
    alarm: function (h, m, label) {
      return call('setAlarm', h, m, label) === true;
    },
    sync: A.debounce(function () {
      if (!B) return;
      var key = A.today(),
        dd = A.dayDone(key),
        tp = A.trkPhrase ? A.trkPhrase() : null,
        dz = A.dailyDhikr(key),
        prog = {};
      ['morning', 'evening', 'sleep'].forEach(function (id) {
        if (COL[id]) prog[id] = +A.progress(key, id).frac.toFixed(3);
      });
      call(
        'sync',
        JSON.stringify({
          wear: !!S.prefs.wearSync,
          /* the masjid of Today, for the picture on the home screen */
          land: (function () {
            var l = A.land && A.land.now();
            return l ? { dir: l.id, sheet: l.trees, trees: A.grove.rows(l.grove), cord: l.cord, lamp: l.lamp } : null;
          })(),
          name: S.profile.name,
          gender: S.profile.gender || '',
          lang: A.ar && A.ar() ? 'ar' : 'en',
          excused: !!S.excused.on,
          imsak: S.prefs.imsak || 0,
          /* widgets and notices name the place in the app's language */
          loc: S.loc && A.town ? Object.assign({}, S.loc, { name: A.town(S.loc) }) : S.loc,
          calc: S.calc,
          offsets: S.offsets,
          notif: Object.assign({}, S.notif, { enabled: S.profile.onboarded && S.notif.enabled }),
          recite: S.profile.onboarded && A.recite ? A.recite.config() : null,
          widgets: S.prefs.widgets !== false,
          trackPrayers: S.prefs.trackPrayers !== false,
          h24: S.prefs.h24,
          hijriAdj: S.prefs.hijriAdj,
          hijriHold: S.prefs.hijriFrom && S.prefs.hijriAdj < S.prefs.hijriPrev ? S.prefs.hijriFrom : '',
          fitr: !!(S.ramadan.fitr && S.ramadan.fitr[A.hijri(key).y]),
          fasts: A.fastsLeft(),
          today: {
            key: key,
            prayed: S.prayed[key] || {},
            excused: A.PRAYERS.reduce(function (m, p) {
              if (A.prayerExcused(key, p)) m[p] = true;
              return m;
            }, {}),
            morning: dd.morning,
            evening: dd.evening,
            sleep: dd.sleep,
            salah: dd.salah,
            duha: dd.duha,
            /* answered either way: fasted, or marked as not fasted */
            fast: !!(S.fasts[key] || S.ramadan.skip[key])
          },
          /* the last day with a prayer written down: how long the evening's question has gone unanswered */
          logged: A.lastLogged ? A.lastLogged() || S.profile.since || '' : '',
          yesterday: (function () {
            var yk = A.shift(key, -1);
            return {
              key: yk,
              prayed: S.prayed[yk] || {},
              excused: A.PRAYERS.reduce(function (m, p) {
                if (A.prayerExcused(yk, p)) m[p] = true;
                return m;
              }, {})
            };
          })(),
          theme: S.prefs.theme,
          wTheme: S.prefs.wTheme,
          accent: A.softAccent(),
          tasbih: tp && A.trkSync ? A.trkSync() : null,
          prog: prog,
          /* what has been said today of each session, for the widget that reads them */
          cnt: (function () {
            var o = {};
            SHELF.forEach(function (ck) {
              var c = ck.indexOf('salah-') === 0 ? 'salah' : ck,
                m = null;
              A.items(c, c === 'salah' ? ck.slice(6) : null).forEach(function (it) {
                var n = A.cnt(key, ck, it.id);
                if (n) (m = m || (o[ck] = {}))[it.id] = n;
              });
            });
            return o;
          })(),
          fingers: true,
          fastOff: A.fastExcused(key),
          iqama: S.iqama,
          silence: S.profile.onboarded ? S.silence : Object.assign({}, S.silence, { on: false }),
          jumuah: (function () {
            var j = S.jumuah || {},
              f = A.jumuah ? A.jumuah() : {};
            return {
              overlay: j.overlay !== false,
              khutbah: j.khutbah || 0,
              kahf: f.on && f.rec && f.rec.kahf ? f.key : ''
            };
          })(),
          /* a fast being kept today outside Ramaḍān: Maghrib is its ifṭār on the phone and its widgets */
          fastToday:
            (S.fasts[key] || (S.fastPlan || {})[key]) && !A.noFastDay(A.hijri(key)) && !A.fastExcused(key) ? key : '',
          fastPlan: Object.keys(S.fastPlan || {}).filter(function (k) {
            return k > key && !A.noFastDay(A.hijri(k)) && !S.fasts[k];
          }),
          whiteSoon: S.notif.white.on && A.whiteSoon ? A.whiteSoon() : [],
          cycle: (function () {
            if (S.profile.gender !== 'f' || !S.excused.remind) return null;
            var c = A.cycle();
            return {
              next: c.next || '',
              on: !!S.excused.on,
              end: S.excused.on && c.len && S.excused.kind !== 'nifas' ? A.shift(S.excused.since, c.len - 1) : ''
            };
          })(),
          nudge: {
            on: S.profile.onboarded && S.prefs.nudge.on,
            every: S.prefs.nudge.every,
            quietUntil: A.nudgeQuiet ? A.nudgeQuiet() : 0,
            over: S.prefs.nudge.over,
            auto: S.prefs.nudge.auto !== false,
            theme: S.prefs.theme,
            motion: S.prefs.motion && !S.prefs.calm,
            haptics: S.prefs.haptics,
            touch: S.prefs.nudge.touch || 'light',
            dress: A.islandDress ? A.islandDress() : null,
            last: A.nudgeClock ? A.nudgeClock().last : 0,
            turn: A.nudgeClock ? A.nudgeClock().turn : 0,
            phrases: (A.nudgePhrases ? A.nudgePhrases() : []).map(function (t) {
              /* ms: the time one takes at your chosen pace, for the island's round at your pace (as on the computer) */
              return {
                id: t.id,
                ar: t.ar,
                tr: A.showTr() ? t.tr : '',
                en: A.ar() ? '' : t.en || '',
                ms: A.pace ? A.pace.rep(t) : 2000
              };
            })
          },
          journal: {
            nudge: S.journal.nudge,
            dua: (function () {
              var d = A.duaPick && A.duaPick(key);
              return d ? d.text.slice(0, 160) : '';
            })()
          },
          quran: { rings: A.quran && S.loc ? A.quran.rings(35) : [] },
          cards: A.cardRings ? A.cardRings(35) : [],
          /* the words that go with Jumuʿah's own picture */
          friday: A.greetCard && A.cardsOn() ? A.greetCard('jumuah').text() : '',
          dod: dz && {
            ar: dz.it.ar,
            en: dz.it.en,
            src: dz.it.refs && dz.it.refs[0] ? A.T(dz.it.refs[0].l) : '',
            route: '#/r/' + dz.c.id + '/' + dz.i + (dz.c.perPrayer ? '/fajr' : '')
          }
        })
      );
      A.N.shelf();
    }, 400),
    /* the words of the sessions and the days of the calendar, kept beside the widgets so that they read, count and plan
       with the app closed. Each is handed over only when it has changed. */
    // A page turn only changes the reading widget. Leave prayer scheduling,
    // locations, calendar and the watch snapshot alone.
    readingShelf: A.debounce(function () {
      if (!B || typeof B.shelf !== 'function' || window.ADHKAR_DESKTOP || window.ADHKAR_IOS || !A.quran) return;
      const json = JSON.stringify(A.quran.shelf());
      if (shelved.quran === json) return;
      shelved.quran = json;
      call('shelf', 'quran', json);
    }, 650),
    shelf: A.debounce(function () {
      if (!B || typeof B.shelf !== 'function' || window.ADHKAR_DESKTOP || window.ADHKAR_IOS) return;
      var put = function (name, o) {
        var s = JSON.stringify(o);
        if (shelved[name] === s) return;
        shelved[name] = s;
        call('shelf', name, s);
      };
      if (shelved.lang !== (A.ar() ? 'ar' : 'en')) {
        shelved.lang = A.ar() ? 'ar' : 'en';
        var items = {},
          sets = {};
        SHELF.forEach(function (ck) {
          var p = ck.indexOf('salah-') === 0 ? ck.slice(6) : null,
            c = A.col(p ? 'salah' : ck);
          sets[ck] = {
            t: p ? (A.ar() ? 'بعد ' : 'After ') + A.T(P.NAMES[p]) : A.T(c.title),
            i: A.items(c.id, p).map(function (it) {
              items[it.uid] = items[it.uid] || {
                t: A.T(it.title || ''),
                ar: it.ar,
                en: A.ar() ? '' : it.en || '',
                s: it.refs && it.refs[0] ? A.T(it.refs[0].l) : '',
                q: it.quran ? 1 : 0
              };
              return [it.uid, it.id, it.kind === 'open' ? 1 : it.target, it.kind === 'flag' ? 1 : 0];
            })
          };
        });
        put('book', { sets: sets, items: items });
      }
      var from = A.shift(A.today(), -62),
        days = [];
      for (var i = 0; i < 170; i++) {
        var d = A.shift(from, i),
          h = A.hijri(d),
          oc = A.dayOcc ? A.dayOcc(d) : [],
          top = oc[0];
        days.push([
          d,
          h.d,
          h.m,
          h.y,
          top ? A.T(top.t) : '',
          top && !top.minor ? top.h : '',
          (oc.some(function (o) {
            return o.nofast;
          })
            ? 1
            : 0) |
            (oc.some(function (o) {
              return o.fast;
            })
              ? 2
              : 0) |
            (A.fastExcused(d) ? 4 : 0),
          S.fasts[d] || '',
          (S.fastPlan || {})[d] || ''
        ]);
      }
      put('days', { days: days });
      if (A.quran) put('quran', A.quran.shelf());
    }, 900),
    /* what the widgets did with a session or a fast, each held to the rule the app itself keeps */
    shelfEvents: function () {
      var raw = call('takeShelfEvents'),
        ev;
      try {
        ev = JSON.parse(raw || '[]');
      } catch (e) {
        ev = [];
      }
      ev = receive('shelfEvents', ev);
      var changed = 0;
      ev.forEach(function (x) {
        if (!x || !/^\d{4}-\d\d-\d\d$/.test(x.d || '')) return;
        if (x.k === 'cnt') {
          if (SHELF.indexOf(x.ck) < 0 || x.d > A.today()) return;
          var p = x.ck.indexOf('salah-') === 0 ? x.ck.slice(6) : null,
            it = A.items(p ? 'salah' : x.ck, p).filter(function (y) {
              return y.id === x.id;
            })[0],
            n = Math.round(+x.n || 0);
          if (!it || !n) return;
          A.setCnt(x.d, x.ck, it.id, A.clamp(A.cnt(x.d, x.ck, it.id) + n, 0, it.target || 100000));
          changed++;
        } else if (x.k === 'qp') {
          /* a page read from the widget, or from the muṣḥaf in the hand and marked there */
          if (!A.quran || !(x.p >= 1 && x.p <= 604) || x.d > A.today()) return;
          A.quran.log(x.p, x.p, 'read', x.d);
          if (!S.quran.at.p || (Number.isFinite(x.at) && x.at > S.quran.at.t))
            A.quran.at(Math.min(604, x.p + 1), null, x.at);
          changed++;
        } else if (x.k === 'qs' || x.k === 'ql') {
          /* the passages of a prayer, chosen on the widget (qs) or recited in it (ql) */
          if (!A.quran || ['fajr', 'maghrib', 'isha'].indexOf(x.x) < 0 || x.d > A.today()) return;
          if (!Array.isArray(x.set) || !x.set.length || !x.set.every(A.quran.isPassage)) return;
          var lp = S.quran.lead,
            lk = x.x + ':' + lp.len;
          if (x.k === 'qs') lp.plan[lk] = x.set.slice(0, 8);
          else {
            A.quran.led(x.set.slice(0, 8), x.d);
            delete lp.plan[lk];
          }
          changed++;
        } else if (x.k === 'fast') {
          if (x.on && (A.noFastDay(A.hijri(x.d)) || A.fastExcused(x.d))) return;
          var ram = A.isRamadan(x.d),
            plan = (S.fastPlan = S.fastPlan || {});
          if (x.d > A.today()) {
            if (x.on) plan[x.d] = plan[x.d] || (ram ? 'ramadan' : 'sunnah');
            else delete plan[x.d];
          } else if (x.on) {
            S.fasts[x.d] = S.fasts[x.d] || plan[x.d] || (ram ? 'ramadan' : 'sunnah');
            delete plan[x.d];
            if (S.ramadan.skip) delete S.ramadan.skip[x.d];
          } else delete S.fasts[x.d];
          changed++;
        }
      });
      if (receipt('shelfEvents', ev) || changed) A.save(true);
      return changed;
    },
    /* prayers logged from the home-screen widget */
    widgetEvents: function () {
      var raw = call('takeWidgetEvents');
      if (!raw) return 0;
      var ev;
      try {
        ev = JSON.parse(raw);
      } catch (e) {
        return 0;
      }
      ev = receive('wEvents', ev);
      var changed = 0;
      ev.forEach(function (x) {
        /* a fast, from the notice at ifṭār or in the evening */
        if (x && x.p === 'fast' && x.d && x.on) {
          if (x.d > A.today() || A.fastExcused(x.d) || S.fasts[x.d]) return;
          S.fasts[x.d] = A.isRamadan(x.d) ? 'ramadan' : S.fastPlan[x.d] || 'sunnah';
          delete S.fastPlan[x.d];
          delete S.ramadan.skip[x.d];
          changed++;
          return;
        }
        if (!x || !x.d || !x.p || A.PRAYERS.indexOf(x.p) < 0) return;
        if (x.on) {
          if (S.prefs.trackPrayers === false || !A.canLog(x.d, x.p)) return;
          var o = (S.prayed[x.d] = S.prayed[x.d] || {});
          o[x.p] = Date.now();
          A.markPrayedRemoved(x.d, x.p, false);
          changed++;
        } else if (S.prayed[x.d] && S.prayed[x.d][x.p]) {
          delete S.prayed[x.d][x.p];
          A.markPrayedRemoved(x.d, x.p, true);
          if (!Object.keys(S.prayed[x.d]).length) delete S.prayed[x.d];
          changed++;
        }
      });
      if (receipt('wEvents', ev) || changed) A.save(true);
      return changed;
    },
    /* taps, resets and finished rounds from the tracker widget */
    trackerEvents: function () {
      var r = call('takeTrackerEvents'),
        ev;
      try {
        ev = JSON.parse(r || '[]');
      } catch (e) {
        ev = [];
      }
      return receive('tEvents', ev);
    },
    trackerSaved: function (ev) {
      if (receipt('tEvents', ev)) A.save(true);
    },
    pinWidget: function (kind) {
      return call('pinWidget', kind) === true;
    },
    volumeKeys: function (on) {
      call('volumeKeys', !!on);
    },
    audioMeta: function (title, sub) {
      call('audioMeta', title || '', sub || '');
    },
    lanSync: function (url, authTag, json, reqId) {
      return call('lanSync', url || '', authTag || '', json || '', reqId || '');
    },
    liveActivity: function (json) {
      return call('liveActivity', json || '');
    },
    compass: function (on) {
      call(on ? 'startCompass' : 'stopCompass');
    },
    location: function () {
      if (B) {
        call('requestLocation');
        return true;
      }
      return false;
    },
    notifPermission: function () {
      return B
        ? call('requestNotifications')
        : window.Notification && Notification.requestPermission
          ? Notification.requestPermission()
          : null;
    },
    notifState: function () {
      var s = call('notificationState');
      try {
        return s ? JSON.parse(s) : null;
      } catch (e) {
        return null;
      }
    },
    exportFile: function (name, text) {
      /* what is being saved, for the answer that comes when it has been (onExported) */
      A.exporting = name;
      if (B) return call('exportFile', name, text);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      a.download = name;
      a.click();
      A.toast('Saved to your downloads', 'check');
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
      }, 4000);
    },
    importFile: function () {
      if (B) return call('importFile');
      var i = document.createElement('input');
      i.type = 'file';
      i.accept = 'application/json,.json,text/html,.html';
      i.onchange = function () {
        var f = i.files[0];
        if (!f) return;
        var r = new FileReader();
        r.onload = function () {
          window.__native.onImport(r.result);
        };
        r.readAsText(f);
      };
      i.click();
    },
    openSettings: function (which) {
      call('openSettings', which);
    },
    version: function () {
      return call('version') || 'web';
    }
  };
  A.remindersOn = function () {
    if (!A.N.has || !S.notif.enabled) return false;
    var ns = A.N.notifState ? A.N.notifState() : null;
    return !(ns && ns.granted === false);
  };
  A.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText)
      return navigator.clipboard.writeText(text).then(
        function () {
          A.toast && A.toast('Copied');
        },
        function () {}
      );
    var t = document.createElement('textarea');
    t.value = text;
    document.body.appendChild(t);
    t.select();
    try {
      document.execCommand('copy');
      A.toast && A.toast('Copied');
    } catch (e) {}
    t.remove();
  };
  window.__native = window.__native || {};
  if (S.needsRebuild) {
    rebuildDone(S);
    A.save();
  }
})();
