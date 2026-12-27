/* The two opening pages, al-Fātiḥah and the first verses of al-Baqarah, in their illumination: a border of lotus and
   vine under a row of pointed arches, a panel above and below, and the verses in a roundel. Drawn, not pictured, so it
   is as sharp at any size. Units are those of a page 975 wide and 1710 high (mushaf.js). */
(function () {
  'use strict';
  var A = window.A,
    M = A.mushafPage;
  if (!M) return;
  var TILE = 122,
    BAND = 168;
  function rep(n, f) {
    var s = '';
    for (var i = 0; i < n; i++) s += f(i);
    return s;
  }
  function flower(id, petal, core, n, r) {
    return (
      '<g id="' +
      id +
      '">' +
      rep(n, function (i) {
        return (
          '<path class="' +
          petal +
          '" transform="rotate(' +
          (360 / n) * i +
          ')" d="M0 0C' +
          -r * 0.62 +
          ' ' +
          -r * 0.42 +
          ' ' +
          -r * 0.42 +
          ' ' +
          -r +
          ' 0 ' +
          -r +
          'C' +
          r * 0.42 +
          ' ' +
          -r +
          ' ' +
          r * 0.62 +
          ' ' +
          -r * 0.42 +
          ' 0 0Z"/>'
        );
      }) +
      '<circle r="' +
      r * 0.26 +
      '" class="' +
      core +
      '"/></g>'
    );
  }
  var DEFS =
    flower('mo-f1', 'o-pink o-l', 'o-red', 6, 15) +
    flower('mo-f2', 'o-ink', 'o-pink', 6, 8.5) +
    flower('mo-f3', 'o-red o-l', 'o-cream', 8, 27) +
    flower('mo-f4', 'o-rose', 'o-red', 8, 16) +
    /* a lotus, its petals folded one inside another */
    '<g id="mo-lotus"><path class="o-red o-lc" d="M0-58C9-34 34-26 33 2C32 26 14 30 0 48C-14 30-32 26-33 2C-34-26-9-34 0-58Z"/>' +
    '<path class="o-pink o-l" d="M0-34C7-20 22-14 21 4C20 18 9 24 0 34C-9 24-20 18-21 4C-22-14-7-20 0-34Z"/>' +
    '<path class="o-teal o-l" d="M0-20C6-10 13-6 12 6C11 15 6 18 0 25C-6 18-11 15-12 6C-13-6-6-10 0-20Z"/>' +
    '<path class="o-green" d="M0-8C4-2 7 1 6 7C5 12 3 13 0 17C-3 13-5 12-6 7C-7 1-4-2 0-8Z"/><circle cy="38" r="4" class="o-red"/>' +
    '<path class="o-vein" d="M-14-8C-20 4-16 16-7 24M14-8C20 4 16 16 7 24"/></g>' +
    /* a curl of vine with its leaves; a corner of the roundel's square is made of these */
    '<g id="mo-curl"><path class="o-stem" d="M4 150C6 96 20 50 64 34C98 22 128 44 124 74C120 100 90 106 78 88C70 74 82 62 94 68"/>' +
    '<path class="o-stem" d="M20 74C10 54 16 30 36 18M64 34C84 14 116 8 150 6M124 74C146 66 160 44 176 30"/>' +
    '<path class="o-pink o-l" d="M94 68C104 62 112 72 106 82C98 88 86 84 86 76C86 72 90 68 94 68ZM36 18C24 10 14 12 8 22C16 28 28 28 36 18ZM150 6C158-2 170 0 176 8C168 14 156 14 150 6ZM18 118C6 112 0 98 4 86C16 92 22 104 18 118Z"/>' +
    '<path class="o-teal o-l" d="M52 60C44 74 48 90 60 98C68 84 66 70 52 60ZM100 34C110 26 124 28 130 38C120 44 106 44 100 34Z"/><use href="#mo-f2" x="34" y="120"/><use href="#mo-f4" transform="translate(142 96) scale(.8)"/></g>' +
    /* one arch of the border, its foot on the frame */
    '<g id="mo-arch"><path class="o-edge" d="M0 74C8 68 10 58 20 54C32 54 46 34 61 4C76 34 90 54 102 54C112 58 114 68 122 74"/>' +
    '<path class="o-teal" d="M0 168V74C8 68 10 58 20 54C32 54 46 34 61 4C76 34 90 54 102 54C112 58 114 68 122 74V168Z"/><path class="o-vine" d="M0 74C8 68 10 58 20 54C32 54 46 34 61 4C76 34 90 54 102 54C112 58 114 68 122 74"/>' +
    '<path class="o-leafy" d="M0 168V128C14 104 40 112 61 146C82 112 108 104 122 128V168Z"/>' +
    '<path class="o-vine" d="M0 128C14 104 40 112 61 146C82 112 108 104 122 128M0 104C20 92 26 74 20 54M122 104C102 92 96 74 102 54M10 160C24 142 44 150 61 166C78 150 98 142 112 160"/>' +
    '<path class="o-ink" d="M27 104C13 102 7 92 8 78C15 88 22 92 31 92ZM95 104C109 102 115 92 114 78C107 88 100 92 91 92Z"/>' +
    '<use href="#mo-lotus" transform="translate(61 94)"/><use href="#mo-f2" x="22" y="73"/><use href="#mo-f2" x="100" y="73"/>' +
    '<path class="o-sage o-l" d="M61 14C66 24 70 30 61 36C52 30 56 24 61 14Z"/><circle cx="61" cy="26" r="2.600" class="o-red"/>' +
    '<circle cx="30" cy="150" r="4" class="o-pink"/><circle cx="92" cy="150" r="4" class="o-pink"/></g>' +
    '<g id="mo-join"><use href="#mo-f1" y="112"/><path class="o-ink" d="M-1 70V20H1V70Z"/><circle cy="56" r="3" class="o-ink"/><circle cy="40" r="2.200" class="o-ink"/></g>' +
    '<g id="mo-tip"><path class="o-ink" d="M-1 6V-34H1V6Z"/></g>' +
    /* half of a panel; the other half is its mirror */
    '<g id="mo-half"><path class="o-vine" d="M0 60C26 8 62 8 92 60S158 112 190 60S236 20 262 34M0 60C26 112 62 112 92 60S158 8 190 60S236 100 262 86"/>' +
    '<use href="#mo-f3" x="92" y="60"/><use href="#mo-f4" x="190" y="60"/><use href="#mo-f4" transform="translate(24 60) scale(.7)"/>' +
    '<path class="o-pink o-l" d="M128 0C134 14 150 18 160 0ZM128 120C134 106 150 102 160 120ZM46 0C50 10 62 12 68 0ZM46 120C50 110 62 108 68 120Z"/>' +
    '<path class="o-teal o-l" d="M140 60L156 50L172 60L156 70ZM46 60L56 52L66 60L56 68Z"/></g>' +
    '<g id="mo-panel"><rect width="700" height="120" class="o-green"/><use href="#mo-half"/><use href="#mo-half" transform="matrix(-1 0 0 1 700 0)"/>' +
    '<path class="o-teal o-lw" d="M196 60C204 48 214 46 218 34C232 34 238 22 246 12H454C462 22 468 34 482 34C486 46 496 48 504 60C496 72 486 74 482 86C468 86 462 98 454 108H246C238 98 232 86 218 86C214 74 204 72 196 60Z"/>' +
    '<rect x="1.500" y="1.500" width="697" height="117" class="o-bar"/></g>';
  var made = false;
  function defs() {
    if (made) return;
    made = true;
    var d = document.createElement('div');
    d.innerHTML = '<svg class="q-defs" width="0" height="0" aria-hidden="true"><defs>' + DEFS + '</defs></svg>';
    document.body.appendChild(d.firstChild);
  }
  /* the art of the right-hand page, al-Fātiḥah: its spine on the left; al-Baqarah's is its mirror */
  function art() {
    var top = 246,
      foot = 1464,
      right = 846,
      n = 8;
    function row() {
      return (
        rep(n, function (i) {
          return '<use href="#mo-arch" x="' + (i * TILE - 10) + '"/>';
        }) +
        rep(n, function (i) {
          var x = i * TILE - 10;
          return (
            '<use href="#mo-join" x="' +
            x +
            '"/><use href="#mo-tip" x="' +
            (x + 61) +
            '"/><circle cx="' +
            (x + 61) +
            '" cy="-34" r="5.500" class="' +
            (i % 2 ? 'o-red' : 'o-green') +
            '"/>'
          );
        })
      );
    }
    function diamonds(x, y, w, h) {
      var s = '',
        k,
        v = w < h,
        len = v ? h : w,
        m = Math.round(len / 26);
      for (k = 0; k < m; k++) {
        var c = (len / m) * (k + 0.5),
          px = v ? x + w / 2 : x + c,
          py = v ? y + c : y + h / 2;
        s +=
          '<path class="' +
          (k % 2 ? 'o-red' : 'o-teal') +
          '" d="M' +
          px.toFixed(1) +
          ' ' +
          (py - 5.5).toFixed(1) +
          'l5.500 5.500l-5.500 5.500l-5.500-5.500Z"/>';
      }
      return s;
    }
    var CX = 423,
      CY = 855;
    return (
      '<svg class="q-art" viewBox="0 0 975 1710" aria-hidden="true">' +
      '<g transform="translate(0 78)">' +
      row() +
      '</g><g transform="matrix(1 0 0 -1 0 1632)">' +
      row() +
      '</g>' +
      /* the outer edge: the same arches, turned to face the margin */
      '<g transform="translate(' +
      (right + 129) +
      ' ' +
      (top + 12) +
      ') rotate(90) scale(1 .77)">' +
      rep(10, function (i) {
        return '<use href="#mo-arch" x="' + (i * TILE - 6) + '"/>';
      }) +
      rep(11, function (i) {
        return '<use href="#mo-f1" transform="translate(' + (i * TILE - 6) + ' 112)"/>';
      }) +
      '</g>' +
      '<rect y="' +
      top +
      '" width="' +
      right +
      '" height="' +
      (foot - top) +
      '" class="o-pinkf"/><rect y="' +
      (top + 10) +
      '" width="' +
      (right - 10) +
      '" height="' +
      (foot - top - 20) +
      '" class="o-green"/>' +
      diamonds(0, top + 10, right - 10, 24) +
      diamonds(0, foot - 34, right - 10, 24) +
      diamonds(right - 34, top + 34, 24, foot - top - 68) +
      '<rect y="' +
      (top + 34) +
      '" width="' +
      (right - 34) +
      '" height="' +
      (foot - top - 68) +
      '" class="o-pinkf"/><rect y="' +
      (top + 42) +
      '" width="' +
      (right - 42) +
      '" height="' +
      (foot - top - 84) +
      '" class="o-tealf"/><rect x="34" y="' +
      (top + 56) +
      '" width="' +
      (right - 90) +
      '" height="' +
      (foot - top - 112) +
      '" class="o-pinkf"/>' +
      '<rect x="42" y="' +
      (top + 64) +
      '" width="' +
      (right - 106) +
      '" height="' +
      (foot - top - 128) +
      '" class="o-tealf"/>' +
      '<use href="#mo-panel" transform="translate(62 ' +
      (top + 76) +
      ') scale(1.029 1)"/><use href="#mo-panel" transform="translate(62 ' +
      (foot - 196) +
      ') scale(1.029 1)"/><use href="#mo-f3" x="' +
      CX +
      '" y="' +
      (foot - 136) +
      '"/><path class="o-vine" d="M' +
      (CX - 120) +
      ' ' +
      (foot - 136) +
      'q30-34 60 0t60 0t60 0t60 0"/>' +
      '<rect x="62" y="' +
      (top + 208) +
      '" width="720" height="' +
      (foot - top - 416) +
      '" class="o-green"/>' +
      [
        '',
        'matrix(-1 0 0 1 ' + CX * 2 + ' 0)',
        'matrix(1 0 0 -1 0 ' + CY * 2 + ')',
        'matrix(-1 0 0 -1 ' + CX * 2 + ' ' + CY * 2 + ')'
      ]
        .map(function (t) {
          return (
            '<g transform="' +
            t +
            '"><use href="#mo-curl" transform="translate(66 ' +
            (top + 212) +
            ') scale(1.2)"/><use href="#mo-f1" x="' +
            (CX - 60) +
            '" y="' +
            (top + 232) +
            '"/><use href="#mo-f2" x="' +
            (CX - 96) +
            '" y="' +
            (top + 226) +
            '"/><path class="o-vine" d="M' +
            (CX - 120) +
            ' ' +
            (top + 224) +
            'q28 24 60 8M74 ' +
            (CY - 100) +
            'q22-34 6-74"/><use href="#mo-f1" x="84" y="' +
            (CY - 90) +
            '"/><use href="#mo-f2" x="82" y="' +
            (CY - 52) +
            '"/></g>'
          );
        })
        .join('') +
      '<circle cx="' +
      CX +
      '" cy="' +
      CY +
      '" r="352" class="o-tealf"/><circle cx="' +
      CX +
      '" cy="' +
      CY +
      '" r="345" class="o-ink"/><circle cx="' +
      CX +
      '" cy="' +
      CY +
      '" r="336" class="o-rope"/><circle cx="' +
      CX +
      '" cy="' +
      CY +
      '" r="327" class="o-disc"/></svg>'
    );
  }
  M.opening = function (p) {
    defs();
    return '<div class="q-ill' + (p === 2 ? ' flip' : '') + '">' + art() + '</div>';
  };
})();
