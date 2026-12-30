/* Boot after every module has registered its views and actions. */
(function () {
  'use strict';
  function needsDesk() {
    return !!(
      window.ADHKAR_DESKTOP ||
      window.innerWidth >= 760 ||
      /[?&]desk(=|&|$)/.test(location.search) ||
      location.hash.indexOf('#/desk/') === 0
    );
  }
  function loadDeskAndPrint() {
    var list = [
      A.loadChunk('desk', function () {
        return !!window.Desk;
      })
    ];
    if (window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS.print)
      list.push(
        A.loadChunk('print', function () {
          return !!(window.A && A.print);
        })
      );
    return Promise.all(list);
  }
  function watchWide() {
    if (!window.ADHKAR_CHUNKS || !window.ADHKAR_CHUNKS.desk || !window.matchMedia) return;
    var mq = window.matchMedia('(min-width: 760px)');
    var onWide = function (e) {
      if (e.matches && !window.Desk && window.A && A.loadChunk) {
        loadDeskAndPrint().then(
          function () {
            if (A.render) A.render({ keep: true, preserveSheets: true });
          },
          function () {
            /* retain the working narrow layout */
          }
        );
      }
    };
    if (mq.addEventListener) mq.addEventListener('change', onWide);
    else if (mq.addListener) mq.addListener(onWide);
  }
  function go() {
    var bootNow = function () {
      window.A.boot();
      watchWide();
      setTimeout(window.A.audio.unpack, 4000);
      setTimeout(window.A.cardPictures, 9000);
      setTimeout(window.A.keepCopy, 15000);
    };
    if (window.ADHKAR_CHUNKS && window.ADHKAR_CHUNKS.desk && needsDesk() && window.A && A.loadChunk) {
      loadDeskAndPrint().then(bootNow, bootNow);
    } else bootNow();
  }
  if (document.fonts && document.fonts.ready) {
    var done = false,
      once = function () {
        if (!done) {
          done = true;
          go();
        }
      };
    document.fonts.ready.then(once);
    setTimeout(once, 120);
  } else go();
})();
