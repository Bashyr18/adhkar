/* Adhkār for Windows: runs before the page's own scripts (added by windows/app/src/web.rs). It gives the page the same bridge the Android app gives
   it, so the record, the recitations and every screen behave as on the phone, and it marks the page as running on a
   computer, which switches on web/js/desk.js. */
(function () {
  'use strict';
  /* the app's own page only, never a frame inside it */
  if (location.origin !== 'https://adhkar.example' || window.top !== window) return;
  if (!(window.chrome && chrome.webview)) return;
  window.ADHKAR_DESKTOP = true;
  /* the document may not exist yet at this point */
  var mark = function () {
    document.documentElement.classList.add('is-desk');
  };
  if (document.documentElement) mark();
  else document.addEventListener('readystatechange', mark, { once: true });
  /* every call goes to the program (windows/app/src/bridge.rs) as one small request and waits for its answer, as the
     phone's does */
  /* calls whose answer the page never uses go without waiting, so the page never pauses for them (a save, the title
     bar's colours, the reminders handed over); the rest wait for their answer, as the phone's do. Answers that cannot
     change while the app runs are kept after the first ask. */
  var NOWAIT = {
    saveState: 1,
    titleBar: 1,
    keepAwake: 1,
    keyboard: 1,
    island: 1,
    setCanBack: 1,
    setSystemBars: 1,
    volumeKeys: 1,
    audioHold: 1,
    audioSession: 1,
    audioMeta: 1,
    mediaFloat: 1,
    mediaWave: 1,
    notebookBio: 1,
    deskGeocode: 1,
    openLocationSettings: 1,
    lanSync: 1,
    syncStop: 1,
    haptic: 1,
    sync: 1,
    deskSchedule: 1,
    deskNudge: 1,
    deskNudgeArt: 1,
    deskNudgeNow: 1,
    deskNext: 1,
    deskPill: 1,
    startCompass: 1,
    stopCompass: 1
  };
  var KEEP = { version: 1, updateCan: 1, overlayOk: 1, dndOk: 1, batteryOk: 1 },
    kept = {},
    seq = 0;
  function call(fn, args, mustWait) {
    if (KEEP[fn] && fn in kept) return kept[fn];
    args = args || [];
    /* saves carry a number, so an earlier one that arrives late never overwrites a later one */
    if (fn === 'saveState') args = [args[0], ++seq];
    try {
      var wait = mustWait || !NOWAIT[fn],
        x = new XMLHttpRequest();
      x.open('POST', '/__bridge/' + fn, !wait);
      x.setRequestHeader('X-Adhkar', '1');
      x.setRequestHeader('Content-Type', 'application/json');
      x.send(JSON.stringify(args));
      if (!wait) return undefined;
      if (x.status !== 200) return undefined;
      var o = JSON.parse(x.responseText),
        r = 'r' in o ? o.r : undefined;
      if (KEEP[fn]) kept[fn] = r;
      return r;
    } catch (e) {
      console.warn('bridge ' + fn, e);
      return undefined;
    }
  }
  /* the program is about to close: the record goes over now, and waits to be received */
  window.__adhkarFlush = function () {
    try {
      if (window.A && A.S) call('saveState', [JSON.stringify(A.S)], true);
    } catch (e) {}
    return 1;
  };
  var nat = function () {
    return window.__native || {};
  };

  var names = [
    'setCanBack',
    'audioHave',
    'audioUsage',
    'audioDownload',
    'audioCancel',
    'audioDeleteAll',
    'overlayOk',
    'openOverlay',
    'openOverlayNote',
    'takeNudgeTally',
    'dndOk',
    'openDndAccess',
    'batteryOk',
    'openBattery',
    'keyboard',
    'ready',
    'saveState',
    'loadState',
    'version',
    'systemDark',
    'haptic',
    'keepAwake',
    'island',
    'setSystemBars',
    'shareText',
    'shareImage',
    'canSaveImage',
    'saveImage',
    'wallCan',
    'wallSetDesk',
    'wallSet',
    'wallSave',
    'wallMine',
    'canKeepCopy',
    'keepCopy',
    'cardHas',
    'cardSave',
    'reciteStart',
    'reciteCmd',
    'reciteState',
    'reciteReading',
    'reciteSay',
    'openUrl',
    'setAlarm',
    'sync',
    'takeTrackerEvents',
    'takeWidgetEvents',
    'pinWidget',
    'volumeKeys',
    'audioHold',
    'audioSession',
    'audioMeta',
    'mediaFloat',
    'notebookBioType',
    'notebookBio',
    'lanSync',
    'liveActivity',
    'startCompass',
    'stopCompass',
    'locateQuiet',
    'requestLocation',
    'requestNotifications',
    'notificationState',
    'testReminder',
    'exportFile',
    'importFile',
    'printPage',
    'openSettings',
    'updateCan',
    'updateCheck',
    'weather',
    'updateGet'
  ];
  /* what only a computer can do (web/js/desk.js, print.js) */
  var desk = [
    'deskInfo',
    'deskSet',
    'deskZoom',
    'titleBar',
    'deskSchedule',
    'deskNudge',
    'deskNudgeArt',
    'deskNudgeNow',
    'deskNext',
    'deskPill',
    'mediaWave',
    'deskGeocode',
    'openLocationSettings',
    'openFolder',
    'backup',
    'install',
    'quit',
    'savePdf',
    'syncStart',
    'syncAck',
    'syncStop',
    'reveal',
    'openPdf'
  ];
  var B = {},
    D = {};
  // There are no home-screen widgets to keep the sessions for.
  B.shelf = function () {};
  B.takeShelfEvents = function () {
    return '[]';
  };
  names.concat(desk).forEach(function (n) {
    D[n] = B[n] = function () {
      return call(n, Array.prototype.slice.call(arguments));
    };
  });

  /* ---------- recitations: played here, from the files the computer downloaded (served under /rec/) ----------
     WebView2 does not pass an <audio> element's requests through the app's own file server (they would go out to a
     host that does not exist and fail with "no supported source"), but it does pass fetch(). So each file is fetched,
     held in memory as a blob, and played from there. The last few stay ready, and the next verse is fetched while
     the current one plays, so a recitation runs on without gaps. */
  var blobs = {},
    order = [];
  var media = (window.DeskMedia = function (path) {
    if (blobs[path]) return Promise.resolve(blobs[path]);
    return fetch(path)
      .then(function (r) {
        if (!r.ok) throw new Error(r.status);
        return r.blob();
      })
      .then(function (b) {
        if (blobs[path]) return blobs[path];
        blobs[path] = URL.createObjectURL(b);
        order.push(path);
        while (order.length > 12) {
          var old = order.shift();
          URL.revokeObjectURL(blobs[old]);
          delete blobs[old];
        }
        return blobs[path];
      });
  });
  window.DeskMediaClear = function () {
    while (order.length) {
      var old = order.shift();
      if (blobs[old]) URL.revokeObjectURL(blobs[old]);
      delete blobs[old];
    }
    blobs = {};
  };
  var Q = { list: [], i: 0, el: null, rate: 1, t: 0, gen: 0, held: false, ctx: null, ana: null, src: null, buf: null };
  function setMsState(st) {
    try {
      if (navigator.mediaSession) navigator.mediaSession.playbackState = st;
    } catch (e) {}
  }
  function attachWave(a) {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!Q.ctx) {
        Q.ctx = new AC();
        Q.ana = Q.ctx.createAnalyser();
        Q.ana.fftSize = 64;
        Q.ana.smoothingTimeConstant = 0.62;
        Q.ana.connect(Q.ctx.destination);
        Q.buf = new Uint8Array(Q.ana.frequencyBinCount);
      }
      if (Q.src) {
        try {
          Q.src.disconnect();
        } catch (e) {}
        Q.src = null;
      }
      Q.src = Q.ctx.createMediaElementSource(a);
      Q.src.connect(Q.ana);
      if (Q.ctx.state === 'suspended') Q.ctx.resume().catch(function () {});
    } catch (e) {}
  }
  function pauseWave() {
    try {
      if (Q.ctx && Q.ctx.state === 'running') Q.ctx.suspend().catch(function () {});
    } catch (e) {}
  }
  function sampleWave() {
    if (!Q.ana || !Q.buf || !Q.el || Q.el.paused || Q.held) return;
    if (!document.hidden && document.hasFocus()) return;
    try {
      if (Q.ctx && Q.ctx.state === 'suspended') Q.ctx.resume().catch(function () {});
      Q.ana.getByteFrequencyData(Q.buf);
      var out = [];
      for (var i = 0; i < 9; i++) {
        var b0 = 1 + i * 2,
          v = ((Q.buf[b0] || 0) + (Q.buf[b0 + 1] || 0)) / 510;
        out.push(+Math.min(1, v * 1.45).toFixed(3));
      }
      D.mediaWave(out);
    } catch (e) {}
  }
  function stopEl() {
    Q.gen++;
    Q.wait = false;
    clearInterval(Q.t);
    if (Q.src) {
      try {
        Q.src.disconnect();
      } catch (e) {}
      Q.src = null;
    }
    pauseWave();
    if (Q.el) {
      Q.el.onended = Q.el.onerror = null;
      try {
        Q.el.pause();
      } catch (e) {}
      Q.el = null;
    }
    setMsState('none');
  }
  /* "h1.mp3@6430-12800": only that part of the recording is the dhikr (audio.js); 0 at the end is the end of the file */
  function part(name) {
    var m = /^([^@]+)@(\d+)-(\d+)$/.exec(name);
    return m ? { n: m[1], from: m[2] / 1000, to: m[3] / 1000 } : { n: name, from: 0, to: 0 };
  }
  function next() {
    stopEl();
    if (Q.i >= Q.list.length) {
      setMsState('none');
      if (nat().onAudioEnd) nat().onAudioEnd(Q.session || 0);
      return;
    }
    var gen = Q.gen,
      fail = function () {
        if (gen !== Q.gen) return;
        stopEl();
        if (nat().onAudioError) nat().onAudioError('Playback failed', Q.session || 0);
        else if (nat().onAudioEnd) nat().onAudioEnd(Q.session || 0);
      };
    var cut = part(Q.list[Q.i]);
    Q.wait = true;
    media('/rec/' + cut.n).then(function (url) {
      if (gen !== Q.gen) return;
      Q.wait = false;
      var a = (Q.el = new Audio(url));
      a.playbackRate = Q.rate;
      a.cut = cut;
      attachWave(a);
      if (cut.from) a.currentTime = cut.from;
      a.onended = function () {
        if (a !== Q.el || gen !== Q.gen) return;
        Q.i++;
        next();
      };
      a.onerror = fail;
      if (!Q.held) {
        a.play().then(function () {
          if (gen === Q.gen) setMsState('playing');
        }, fail);
      }
      if (Q.i + 1 < Q.list.length) media('/rec/' + part(Q.list[Q.i + 1]).n).catch(function () {});
      if (!Q.held) startTick();
    }, fail);
  }
  function startTick() {
    clearInterval(Q.t);
    var said = 0;
    Q.t = setInterval(function () {
      var a = Q.el;
      if (!a || !a.duration) return;
      if (a.cut.to && a.currentTime >= a.cut.to) return a.onended();
      if (said % 2 === 0) sampleWave();
      if (said++ % 4 || !nat().onAudioPos) return;
      var from = a.cut.from;
      nat().onAudioPos(
        Q.i,
        Q.list.length,
        Math.max(0, a.currentTime - from) * 1000,
        ((a.cut.to || a.duration) - from) * 1000,
        !a.paused,
        Q.session || 0
      );
    }, 50);
  }
  B.audioPlay = function (json, rate) {
    try {
      const request = JSON.parse(json || '[]');
      Q.list = Array.isArray(request) ? request : request.files;
      Q.session = request.session || 0;
    } catch (e) {
      Q.list = [];
    }
    Q.i = 0;
    Q.held = false;
    Q.rate = Math.max(0.5, Math.min(2, +rate || 1));
    if (Q.list.length) next();
  };
  /* more to follow what is playing, without a pause between */
  B.audioMore = function (json) {
    if (!Q.el && !Q.wait) return;
    try {
      Q.list = Q.list.concat(JSON.parse(json || '[]'));
    } catch (e) {}
    if (Q.i + 1 < Q.list.length) media('/rec/' + part(Q.list[Q.i + 1]).n).catch(function () {});
  };
  B.audioPause = function () {
    Q.held = true;
    clearInterval(Q.t);
    Q.t = 0;
    if (Q.el) Q.el.pause();
    pauseWave();
    setMsState('paused');
  };
  B.audioResume = function () {
    Q.held = false;
    if (Q.el) {
      if (Q.ctx && Q.ctx.state === 'suspended') Q.ctx.resume().catch(function () {});
      Q.el.play().then(
        function () {
          setMsState('playing');
        },
        function () {}
      );
      startTick();
    }
  };
  B.audioRate = function (r) {
    Q.rate = Math.max(0.5, Math.min(2, +r || 1));
    if (Q.el) Q.el.playbackRate = Q.rate;
  };
  B.audioStop = function () {
    stopEl();
  };
  B.audioMeta = function (title, sub) {
    try {
      if (navigator.mediaSession) {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: title || 'Adhkār',
          artist: sub || 'Adhkār'
        });
        var bind = function (act, cmd) {
          try {
            navigator.mediaSession.setActionHandler(act, function () {
              if (nat().onMediaCmd) nat().onMediaCmd(cmd);
            });
          } catch (e) {}
        };
        bind('play', 'play');
        bind('pause', 'pause');
        bind('nexttrack', 'next');
        bind('previoustrack', 'prev');
        bind('stop', 'stop');
      }
    } catch (e) {}
  };
  /* the takbīr of the adhān from Masjid an-Nabawī, as the phone plays it */
  var adhan = null;
  B.previewAdhan = function () {
    if (adhan) {
      adhan.pause();
      adhan = null;
      return false;
    }
    var me = (adhan = {
      el: null,
      pause: function () {
        me.off = true;
        if (me.el) me.el.pause();
      }
    });
    var done = function () {
      if (adhan === me) adhan = null;
      if (nat().onAdhanEnd) nat().onAdhanEnd();
    };
    media('/audio/adhan_takbir.ogg').then(function (url) {
      if (me.off || adhan !== me) return;
      var a = (me.el = new Audio(url));
      a.onended = a.onerror = done;
      a.play().catch(done);
    }, done);
    return true;
  };
  window.AndroidBridge = B;
  window.DeskBridge = D;
  window.DeskAudio = { stop: stopEl };

  /* a backup file dropped anywhere on the window */
  function over(e) {
    if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      document.documentElement.classList.add('dropping');
    }
  }
  addEventListener('dragenter', over);
  addEventListener('dragover', over);
  addEventListener('dragleave', function (e) {
    if (!e.relatedTarget) document.documentElement.classList.remove('dropping');
  });
  addEventListener('drop', function (e) {
    document.documentElement.classList.remove('dropping');
    if (!e.dataTransfer || !e.dataTransfer.files || !e.dataTransfer.files.length) return;
    e.preventDefault();
    chrome.webview.postMessageWithAdditionalObjects('drop', e.dataTransfer.files);
  });
})();
