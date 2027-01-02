/* Cross-platform bridge contract verifier (v2):
   1. Every Android @JavascriptInterface method exists in Windows (bridge.rs / windows/shim.js) and iOS (BridgeHandler.swift / ios/shim.js).
   2. Every page call across ALL web/js/*.js (A.N.call, AndroidBridge.*, DeskBridge.*, B.* in desk/print) has a home.
   3. Every reverse native callback (window.__native.<cb>) emitted by Android Java, Windows Rust, or iOS Swift is handled by web/js or shims.
   4. Security invariant: lockNotebook is triggered on background/minimize on Android, Windows, and iOS.
   5. Every reciter on offer is on the list of addresses each platform may fetch from, or it would stay silent there.
   Run: node tools/bridge-check.js */
'use strict';
const fs = require('fs'),
  path = require('path');
const R = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(R, p), 'utf8');
const listDir = (dir, ext) =>
  fs
    .readdirSync(path.join(R, dir))
    .filter((f) => f.endsWith(ext))
    .map((f) => path.join(dir, f));

const java = read('android/src/com/adhkar/app/MainActivity.java');
const rs = read('windows/app/src/bridge.rs');
const shim = read('windows/shim.js');
const swift = read('ios/Adhkar/Sources/BridgeHandler.swift');
const iosShim = read('ios/shim.js');

const android = [
  ...new Set([...java.matchAll(/@JavascriptInterface\s+public\s+\S+\s+(\w+)\s*\(([^)]*)\)/g)].map((m) => m[1]))
];
const androidSet = new Set(android);

/* the names bridge.rs answers: each arm of its match, `"a" | "b" => ...` */
const answered = new Set();
for (const m of rs.matchAll(/^\s*((?:"\w+"\s*\|\s*)*"\w+")\s*=>/gm))
  for (const n of m[1].matchAll(/"(\w+)"/g)) answered.add(n[1]);

/* the names BridgeHandler.swift answers: each `case "a", "b":` arm */
const iosAnswered = new Set();
for (const m of swift.matchAll(/^\s*case\s+((?:"\w+"\s*,\s*)*"\w+")\s*:/gm))
  for (const n of m[1].matchAll(/"(\w+)"/g)) iosAnswered.add(n[1]);

const list = (src, name) =>
  new Set(
    [...(src.match(new RegExp('var ' + name + ' = \\[([\\s\\S]*?)\\];')) || ['', ''])[1].matchAll(/'(\w+)'/g)].map(
      (m) => m[1]
    )
  );
const forwarded = list(shim, 'names'),
  desk = list(shim, 'desk'),
  iosForwarded = list(iosShim, 'names');
const inShim = new Set([...shim.matchAll(/B\.(\w+)\s*=\s*function/g)].map((m) => m[1]));
const bad = [];

android.forEach((n) => {
  if (!inShim.has(n)) {
    if (!answered.has(n)) bad.push(n + ': not answered in bridge.rs');
    else if (!forwarded.has(n)) bad.push(n + ': not forwarded by windows/shim.js');
  }
  if (!iosAnswered.has(n)) bad.push(n + ': not answered in BridgeHandler.swift');
  else if (!iosForwarded.has(n)) bad.push(n + ': not forwarded by ios/shim.js');
});
forwarded.forEach((n) => {
  if (!answered.has(n) && !inShim.has(n)) bad.push(n + ': forwarded by windows/shim.js but not answered in bridge.rs');
});
iosForwarded.forEach((n) => {
  if (!iosAnswered.has(n)) bad.push(n + ': forwarded by ios/shim.js but not answered in BridgeHandler.swift');
});

/* Scan ALL web/js/*.js for bridge calls */
const webFiles = listDir('web/js', '.js');
const allWeb = webFiles.map(read).join('\n');
const webBridgeCalls = new Set();
for (const m of allWeb.matchAll(/\bA\.N\.call\(\s*['"](\w+)['"]/g)) webBridgeCalls.add(m[1]);
for (const m of allWeb.matchAll(/\bAndroidBridge\.(\w+)\s*\(/g)) webBridgeCalls.add(m[1]);
webBridgeCalls.forEach((n) => {
  if (!androidSet.has(n)) bad.push(n + ': called via A.N.call/AndroidBridge in web/js but missing on Android');
});

/* Computer-only calls across web/js */
const deskCalls = new Set();
for (const m of allWeb.matchAll(/\bDeskBridge\.(\w+)\s*\(/g)) deskCalls.add(m[1]);
const deskPage = ['web/js/desk.js', 'web/js/print.js'].map(read).join('\n');
for (const m of deskPage.matchAll(/\bB\.(\w+)\s*\(/g)) deskCalls.add(m[1]);
deskCalls.forEach((n) => {
  if (!desk.has(n) && !forwarded.has(n) && !inShim.has(n))
    bad.push(n + ': called by desktop page but not forwarded by windows/shim.js');
  else if (!answered.has(n) && !inShim.has(n)) bad.push(n + ': called by desktop page but not answered in bridge.rs');
});

/* Reverse native callbacks: every __native.<name> emitted by Android, Windows or iOS must have a web/shim handler */
const webAndShims = allWeb + '\n' + shim + '\n' + iosShim;
const handledCallbacks = new Set();
for (const m of webAndShims.matchAll(/\b__native\.(\w+)\s*=/g)) handledCallbacks.add(m[1]);
for (const m of webAndShims.matchAll(/\bnat\.(\w+)\s*=/g)) handledCallbacks.add(m[1]);
for (const m of webAndShims.matchAll(/\bover\(\s*['"](\w+)['"]/g)) handledCallbacks.add(m[1]);

const nativeSources = [
  ...listDir('android/src/com/adhkar/app', '.java'),
  ...listDir('windows/app/src', '.rs'),
  ...listDir('ios/Adhkar/Sources', '.swift')
];
const emittedCallbacks = new Set();
nativeSources.forEach((file) => {
  const src = read(file);
  for (const m of src.matchAll(/__native\.(\w+)\s*\(/g)) emittedCallbacks.add(m[1]);
});
emittedCallbacks.forEach((cb) => {
  if (!handledCallbacks.has(cb)) bad.push('__native.' + cb + ': emitted natively but never handled in web/js or shims');
});

/* Security invariant: notebook auto-lock on background/minimize across all three platforms */
const winMain = read('windows/app/src/main.rs');
const iosVC = read('ios/Adhkar/Sources/MainViewController.swift');
if (!java.includes('__native.lockNotebook')) bad.push('Android MainActivity does not invoke __native.lockNotebook');
if (!winMain.includes('__native.lockNotebook')) bad.push('Windows main.rs does not invoke __native.lockNotebook');
if (!iosVC.includes('__native.lockNotebook')) bad.push('iOS MainViewController does not invoke __native.lockNotebook');

/* the reciters: a folder of verses, or a folder of whole sūrahs */
const friday = read('web/js/v-friday.js');
const reciters = [
  ...friday
    .slice(friday.indexOf('RECITERS = ['), friday.indexOf('\n  ];', friday.indexOf('RECITERS = [')))
    .matchAll(/^\s+\['(\w+)', '([^']*)'/gm)
];
const cuts = Object.fromEntries(
  [...read('web/js/quran-cuts.js').matchAll(/"(\w+)":\{"d":"([^"]+)"/g)].map((m) => [m[1], m[2]])
);
const mayFetch = {
  Android: read('android/src/com/adhkar/app/Audio.java'),
  Windows: read('windows/app/src/store.rs'),
  iOS: read('ios/Adhkar/Sources/AudioManager.swift')
};
if (reciters.length < 41) bad.push('the list of reciters could not be read');
for (const [, id, dir] of reciters) {
  const at = cuts[id]
    ? 'https://cdn.mp3quran.net/audio/' + cuts[id] + '/'
    : dir && 'https://everyayah.com/data/' + dir + '/';
  if (!at) bad.push('reciter ' + id + ': no recording');
  else
    for (const k in mayFetch)
      if (!mayFetch[k].includes('"' + at + '"')) bad.push('reciter ' + id + ': ' + k + ' may not fetch ' + at);
}

console.log(
  'bridge: ' +
    android.length +
    ' Android methods, ' +
    deskCalls.size +
    ' computer calls, ' +
    emittedCallbacks.size +
    ' native callbacks; all checked across Android, Windows and iOS'
);
if (bad.length) {
  console.log('MISSING:\n  ' + bad.join('\n  '));
  process.exit(1);
}
console.log('ok: every page call and native callback has a home on Android, Windows and iOS');
