/* Android's copies of the app's own icons, so a notice, a shortcut or the quick tile carries the same mark as the page
   it opens. The drawings live once, in web/js/core.js. Run after changing one: node tools/android_icons.js */
const fs = require('fs'),
  path = require('path');
const root = path.join(__dirname, '..'),
  out = path.join(root, 'android/res/drawable');
const src = fs.readFileSync(path.join(root, 'web/js/core.js'), 'utf8');
const { IC, FILL } = new Function(
  src.slice(src.indexOf('var IC = {'), src.indexOf("/* an icon's stroke")) + ';return { IC, FILL };'
)();
const attr = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const vector = (size, box, body) =>
  `<?xml version="1.0" encoding="utf-8"?>\n<!-- Written by tools/android_icons.js from web/js/core.js -->\n<vector ${attr}\n    android:width="${size}dp" android:height="${size}dp" android:viewportWidth="${box}" android:viewportHeight="${box}">\n${body}</vector>\n`;
const glyph = (n, color, w) => {
  const d = IC[n],
    f = FILL[n] === 1 ? d : FILL[n];
  return (
    (f ? `    <path android:fillColor="${color}" android:fillAlpha="0.22" android:pathData="${f}" />\n` : '') +
    `    <path android:strokeColor="${color}" android:strokeWidth="${w}" android:strokeLineCap="round" android:strokeLineJoin="round"\n        android:pathData="${d}" />\n`
  );
};
const write = (name, xml) => fs.writeFileSync(path.join(out, name + '.xml'), xml);
/* on a night disc: shortcuts, and the mark beside a notice */
const disc = (n) =>
  vector(
    48,
    48,
    '    <path android:fillColor="#FF10131C" android:pathData="M24,0a24,24 0 1,0 0.01,0z" />\n    <group android:translateX="12" android:translateY="12">\n' +
      glyph(n, '#FFE8C88A', 1.7) +
      '    </group>\n'
  );
const DISC = {
  ic_sc_morning: 'sunrise',
  ic_sc_evening: 'sunset',
  ic_sc_tasbih: 'tracker',
  ic_sc_qibla: 'qibla',
  ic_n_sleep: 'bed',
  ic_n_sun: 'sun',
  ic_n_night: 'moonstar',
  ic_n_dua: 'hands',
  ic_n_fast: 'fast',
  ic_n_dates: 'dates',
  ic_n_give: 'give',
  ic_n_quran: 'quran',
  ic_n_minbar: 'minbar',
  ic_n_hour: 'hourglass',
  ic_n_wudu: 'wudu'
};
for (const k in DISC) write(k, disc(DISC[k]));
write('ic_tile', vector(24, 24, glyph('tracker', '#FFFFFFFF', 1.8)));
write('ic_nudge_tracker', vector(24, 24, glyph('tracker', '#FFFFFFFF', 1.8)));
write('ic_prayer_mosque', vector(20, 24, glyph('mosque', '@color/prayer_pill_accent', 1.6)));
console.log(Object.keys(DISC).length + 3 + ' drawables');
