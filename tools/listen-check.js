// The recitation of the Qurʾān against a player that behaves as a phone's does: files arrive late, some fail, and the place is
// told every so often. At every telling the verse lit must be the verse heard. Run through tools/cdp.js, origin web/index.html.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `window.WRONG=[];console.error=function(e){WRONG.push(String(e&&e.stack||e))};localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true},quran:{hint:1}}));`
  });
  await p.open();
  const ev = p.eval;
  const wait = async (condition, ms) => {
    for (let i = 0; i < (ms || 9000) / 50; i++) {
      if (await ev(condition)) return;
      await new Promise((r) => setTimeout(r, 50));
    }
    assert.fail(condition + ' ' + (await ev('JSON.stringify([T.heard.slice(-5),T.bad.slice(0,5),location.hash])')));
  };
  await wait('!!(window.A && A.go && A.V)');
  await ev(`(function(){
    var T = window.T = { have: {}, fail: {}, heard: [], bad: [], q: [], i: 0, ms: 0, on: false, asked: [], clock: 0, step: 60 };
    T.verse = function (cue, ms) {
      var m = /^q(\\d{3})(\\d{3})(\\d{3})?([a-z][a-z0-9]{2})?\\.mp3(?:@(\\d+)-(\\d+))?$/.exec(cue);
      if (!m) throw new Error(cue);
      if (!m[3]) return [+m[1], +m[2]];
      /* read apart from the app's own reading of the same table */
      var ABC = ''; for (var c = 35; c < 182; c++) if (c !== 39 && c !== 92 && (c < 127 || c > 160)) ABC += String.fromCharCode(c);
      var t = QURAN_CUTS[m[4]].c[m[1] - 1], at = [], sum = 0;
      for (var i = 0; i < t.length; i += 2) at.push((sum += ABC.indexOf(t[i]) * 90 + ABC.indexOf(t[i + 1])) * 25);
      var now = at[m[2] - 1] + (+m[5] || 0) + ms, a = +m[2];
      while (a < +m[3] && at[a] <= now) a++;
      return [+m[1], a, Math.abs(now - at[a - 1]) < 120 || Math.abs(now - at[a]) < 120];
    };
    T.long = function (cue) {
      var m = /@(\\d+)-(\\d+)$/.exec(cue), w = /^q(\\d{3})(\\d{3})(\\d{3})([a-z][a-z0-9]{2})/.exec(cue);
      if (m && +m[2]) return m[2] - m[1];
      if (!w) return 400;
      var x = /#(\\d+)-(\\d+)/.exec(T.url[cue.split('@')[0]]), br = QURAN_CUTS[w[4]].h[w[1] - 1][1];
      return (x[2] - x[1]) * 8 / br - (m ? +m[1] : 0);
    };
    T.url = {};
    function tell() {
      var n = window.__native, cue = T.q[T.i];
      n.onAudioPos(T.i, T.q.length, T.ms, T.long(cue), T.on);
      var v = T.verse(cue, T.ms), lit = document.querySelector('.qr-track .on'), key = v[0] + ':' + v[1];
      if (T.heard[T.heard.length - 1] !== key) T.heard.push(key);
      var page = A.quran.pageOf(v[0], v[1]);
      if (v[2] || (v[0] === 1 && v[1] === 1) || !document.querySelector('.q-pg:not(.q-wait)[data-p="' + page + '"]')) return;
      var got = lit ? lit.dataset.s + ':' + lit.dataset.a : '';
      if (got !== key && T.clock - T.from > 3) T.bad.push([key, got, cue, T.ms]);
    }
    setInterval(function () {
      T.clock++;
      if (!T.on || !T.q.length) return;
      T.ms += /^q\\d{9}/.test(T.q[T.i]) ? T.step * 40 : T.step;
      if (T.ms >= T.long(T.q[T.i])) {
        T.i++; T.ms = 0;
        if (T.i >= T.q.length) { T.on = false; T.q = []; window.__native.onAudioEnd(); return; }
      }
      tell();
    }, 20);
    window.AndroidBridge={mediaFloat(){}};
    T.remote=[];
    var call = A.N.call.bind(A.N);
    A.N.has = true;
    A.N.call = function (name, x, y) {
      if(name==='mediaFloat'){T.remote.push(Array.from(arguments).slice(1));return;}
      if(name==='overlayOk')return true;
      if (name === 'audioHave') return JSON.stringify(JSON.parse(x).filter(function (n) { return T.have[n]; }));
      if (name === 'audioDownload') {
        var l = JSON.parse(x), ok = 0;
        l.forEach(function (f, i) {
          T.asked.push(f.n); T.url[f.n] = f.u;
          setTimeout(function () {
            if (T.fail[f.n]) T.fail[f.n]--; else { T.have[f.n] = 1; ok++; }
            if (i === l.length - 1) window.__native.onAudio(JSON.stringify({ tag: y, state: ok === l.length ? 'done' : ok ? 'partial' : 'error', done: ok, total: l.length }));
          }, 60 * (i + 1));
        });
        return;
      }
      if (name === 'audioPlay') { const request=JSON.parse(x); T.q = (request.files||request).filter(function (n) { return T.have[n.split('@')[0]]; }); T.i = T.ms = 0; T.on = true; T.from = T.clock; T.plays = (T.plays || 0) + 1; return; }
      if (name === 'audioMore') { if (T.q.length) T.q = T.q.concat(JSON.parse(x)); return; }
      if (name === 'audioPause') { T.on = false; return; }
      if (name === 'audioResume') { T.on = T.q.length > 0; return; }
      if (name === 'audioStop') { T.on = false; T.q = []; return; }
      if (name === 'audioSession') { T.session = x; return; }
      if (/^audio/.test(name)) return;
      return call.apply(null, arguments);
    };
    T.at = function () { return +document.querySelector('.qr').dataset.p; };
    T.clean = function () { T.heard = []; T.bad = []; T.asked = []; T.plays = 0; };
    return true;
  })()`);
  const act = (name, data) =>
    ev(`A.acts['${name}']({dataset:${JSON.stringify(data || {})},parentNode:{children:[]}});true`);
  const run = (upTo) => wait(`T.heard.indexOf('${upTo}')>=0`, 30000);
  const right = async (what, list) => {
    assert.deepEqual(JSON.parse(await ev('JSON.stringify(T.bad)')), [], what + ': the verse lit is the verse heard');
    const heard = JSON.parse(await ev('JSON.stringify(T.heard)'));
    if (list) assert.deepEqual(heard.slice(0, list.length), list, what + ': every verse in its order');
    return heard;
  };
  const kahf = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => '18:' + (a + i));

  /* verse by verse, one recording failing twice before it comes */
  await ev(`A.S.jumuah.kahf.rec='afs';A.S.jumuah.kahf.rep=1;T.fail['q018007.mp3']=1;A.go('#/q/293');true`);
  await wait('!!document.querySelector(\'.q-pg:not(.q-wait)[data-p="293"]\')');
  await ev("A.S.quran.till='on';A.acts['q-from']({dataset:{s:18,n:1}});true");
  assert.ok(
    await ev('T.remote.length > 0 && T.remote.at(-1)[0] === true'),
    'floating outside activates when permitted'
  );
  await ev("A.S.prefs.accent='emerald';A.dress();A.acts['q-float']({dataset:{v:'1'}});true");
  assert.ok(
    await ev(
      "getComputedStyle(document.querySelector('.qp-play')).backgroundImage.includes('79, 191, 150') || getComputedStyle(document.querySelector('.qp-play')).backgroundImage.includes('24, 122, 86')"
    ),
    'player follows emerald accent'
  );
  assert.deepEqual(await ev('T.remote.at(-1).slice(0,3)'), [true, true, '#9ee6c6']);
  await ev("A.kahfMedia('pause');true");
  assert.deepEqual(await ev('T.remote.at(-1).slice(0,2)'), [true, false]);
  await ev("A.kahfMedia('play');A.acts['q-float']({dataset:{v:'0'}});true");
  assert.equal(await ev('T.remote.at(-1)[0]'), false);
  await run('18:18');
  await right('verse by verse', ['1:1', ...kahf(1, 18)]);
  assert.ok((await ev('T.at()')) >= 294, 'the page turns with the reciter');

  /* someone who turns to another page is left there */
  await ev('T.clean();A.quran.go(300);true');
  await run('18:29');
  assert.equal(await ev('T.at()'), 300, 'a reader elsewhere is not pulled back');
  await act('q-stop');
  assert.equal(await ev('T.on||!!T.q.length||!document.querySelector(".qr-au").hidden'), false);

  /* a reciter kept as whole sūrahs: one file a page, and the place found inside it */
  await ev("T.clean();A.S.jumuah.kahf.rec='sfi';A.quran.go(295);A.acts['q-from']({dataset:{s:18,n:20}});true");
  await run('18:40');
  await right('whole sūrahs', kahf(20, 40));
  assert.ok((await ev('T.asked.length')) <= 5, 'a page is one file');
  assert.equal(await ev('T.plays'), 1, 'and the pages run on without a new start');

  /* from the middle of a page, each verse twice, pause, resume, next, stop */
  await act('q-stop');
  await ev("T.clean();A.S.jumuah.kahf.rep=2;A.acts['q-from']({dataset:{s:18,n:45}});true");
  await run('18:46');
  await right('twice each', kahf(45, 46));
  await act('q-listen');
  assert.equal(await ev('T.on'), false, 'paused');
  const starts = await ev('T.plays');
  await ev(
    "A.acts['q-voice']();Array.from(document.querySelectorAll('[data-a=q-rep]')).find(x=>x.dataset.v==='2').click();A.closeSheets();true"
  );
  assert.equal(await ev('T.plays'), starts, 'changing repeat while paused must not restart the player');
  assert.equal(await ev('T.on'), false);
  const still = await ev('T.heard.length');
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(await ev('T.heard.length'), still);
  await act('q-listen');
  await ev('T.clean()');
  await act('q-step', { d: 1 });
  await run('18:48');
  await right('next');
  await act('q-stop');

  /* infinite verse loop: repeats the same verse without advancing until stepped or changed */
  await ev(
    "T.clean();A.S.jumuah.kahf.rec='afs';A.S.jumuah.kahf.rep=-1;A.S.jumuah.kahf.loopRep=0;A.acts['q-from']({dataset:{s:18,n:45}});true"
  );
  await wait('T.i >= 4', 12000);
  assert.deepEqual(await ev('T.heard'), ['18:45'], 'infinite loop keeps reciting the same verse');
  assert.ok(await ev("document.querySelector('.qr-au small').textContent.includes('∞')"), 'loop badge shown');
  await act('q-step', { d: 1 });
  await wait("T.heard.includes('18:46') && T.i >= 3", 12000);
  assert.deepEqual(
    await ev('T.heard'),
    ['18:45', '18:46'],
    'stepping in infinite loop moves to and loops the next verse'
  );
  /* multi-verse infinite loop: choose 3 verses and loop them infinitely */
  await ev(
    "T.clean();A.S.jumuah.kahf.rep=1;A.S.jumuah.kahf.loopN=3;A.S.jumuah.kahf.loopRep=-1;A.acts['q-from']({dataset:{s:18,n:45}});true"
  );
  await wait('T.i >= 6', 14000);
  assert.deepEqual(
    await ev('T.heard.slice(0, 6)'),
    ['18:45', '18:46', '18:47', '18:45', '18:46', '18:47'],
    'multi-verse infinite loop repeats the chosen 3 verses in order'
  );
  await ev('A.S.jumuah.kahf.rep=1;A.S.jumuah.kahf.loopRep=0;A.S.jumuah.kahf.loopN=1;true');
  await act('q-stop');

  /* to the end of the sūrah and no further; and no connection at all */
  await ev(
    "T.clean();A.S.jumuah.kahf.rep=1;A.S.quran.till='sura';A.S.jumuah.kahf.rec='hus';A.quran.go(604);A.acts['q-from']({dataset:{s:113,n:1}});true"
  );
  await run('113:5');
  await wait("document.querySelector('.qr-au').hidden");
  const end = await right('one sūrah', ['1:1', '113:1', '113:2', '113:3', '113:4', '113:5']);
  assert.equal(end.length, 6);
  await ev(
    "T.clean();T.fail=new Proxy({},{get:function(){return 1},set:function(){return true}});A.acts['q-from']({dataset:{s:112,n:1}});true"
  );
  await wait("document.querySelector('.qr-au').hidden && document.querySelector('#toast').classList.contains('on')");
  /* The voice outlives its page: it goes on elsewhere in a bar of its own, and is found again where it is */
  await ev(
    "T.fail={};T.clean();A.S.quran.till='on';A.S.jumuah.kahf.rec='afs';A.quran.go(294);A.acts['q-from']({dataset:{s:18,n:20}});true"
  );
  await run('18:21');
  assert.equal(await ev('T.session'), true, 'the phone keeps it going with the screen off');
  await ev("A.go('#/quran');true");
  await wait("location.hash==='#/quran'&&!!document.querySelector('.qp-out')");
  await run('18:24');
  await ev("A.go('#/salah');true");
  await run('18:30');
  await wait("document.querySelector('.qp-out small').textContent.indexOf(T.heard[T.heard.length-1])>0");
  const bar = (c) => ev(`document.querySelector('.qp-out ${c}').click();true`);
  await bar('.qp-play');
  assert.equal(await ev('T.on'), false, 'paused from the bar');
  await ev("window.__native.onMediaCmd('play');true");
  assert.equal(await ev('T.on'), true, 'and set going from the lock screen');
  await ev("window.__native.onAudioState('paused');T.on=false;true");
  await wait("!document.querySelector('.qp-out').classList.contains('live')");
  await bar('.qp-play');
  await ev('T.clean()');
  await act('q-step', { d: 1 });
  await wait('T.heard.length>0');
  const now = await ev('T.heard[0]');
  await ev("document.querySelector('.qp-out .qp-at').click();true");
  await wait("!!document.querySelector('.qr')&&!document.querySelector('.qp-out')");
  await wait(
    "(document.querySelector('.qr-track .on')||{dataset:{}}).dataset.a===T.heard[T.heard.length-1].split(':')[1]"
  );
  await right('found again', [now]);

  /* dragged, it stays where it is put, on every page and after a restart, and the drag is not a press */
  await ev("A.go('#/quran');true");
  await wait("!!document.querySelector('.qp-out')");
  const box = async () =>
    JSON.parse(
      await ev(
        "var b=document.querySelector('.qp-out .qp-play').getBoundingClientRect();JSON.stringify([b.x+b.width/2,b.y+b.height/2])"
      )
    );
  const [x, y] = await box();
  const mouse = (type, x, y) =>
    p.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: 1, clickCount: 1 });
  await mouse('mousePressed', x, y);
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', x + i * 10, y - i * 50);
  await mouse('mouseReleased', x + 60, y - 300);
  await new Promise((r) => setTimeout(r, 450));
  const put = await box();
  assert.ok(Math.abs(put[0] - x - 60) < 24 && Math.abs(put[1] - y + 300) < 14, 'it is where it was put ' + [x, y, put]);
  assert.equal(await ev('T.on'), true, 'and still reciting');
  await ev("A.go('#/salah');true");
  await new Promise((r) => setTimeout(r, 300));
  assert.ok(Math.abs((await box())[1] - put[1]) < 4, 'on the next page as well');

  /* the adhkār are not said over it */
  await wait("!!document.querySelector('.qp-out')");
  await ev("A.go('#/r/morning/0');true");
  await wait('!T.on');
  await ev("A.go('#/quran');true");
  await wait("!!document.querySelector('.qp-out:not(.live)')");

  /* stopped, and begun again on that page: on from the same verse */
  await ev("T.last=T.heard[T.heard.length-1];document.querySelector('.qp-out .qp-x').click();true");
  assert.equal(
    await ev("T.on||T.session||!!document.querySelector('.qp-out')"),
    false,
    'stopped, and the phone let go'
  );
  await ev("T.clean();var v=T.last.split(':');A.go('#/q/'+A.quran.pageOf(+v[0],+v[1]));true");
  await wait("!!document.querySelector('.q-pg:not(.q-wait)')");
  await act('q-listen');
  await wait('T.heard.length>0');
  assert.equal(await ev('T.heard[0]===T.last'), true, 'on from where it was stopped');

  /* a time asked for: it rests between two verses */
  await act('q-sleep', { v: 15 });
  await ev('T.now=Date.now;Date.now=function(){return T.now()+16*6e4};true');
  await wait('!T.on');
  assert.equal(await ev('A.quran.sounding()&&T.q.length>0'), true, 'paused, not lost');
  await ev('Date.now=T.now;true');
  await act('q-stop');
  for (const page of [1, 2]) {
    await ev("A.go('#/quran');true");
    await wait("!document.querySelector('.qr-track')");
    await ev(`T.clean(); A.S.jumuah.kahf.rec='afs'; A.go('#/q/${page}');true`);
    await wait(`!!document.querySelector('.q-open[data-p="${page}"] .q-box')`);
    await ev(`A.acts['q-from']({dataset:{s:${page},n:1}});true`);
    await wait(`!!document.querySelector('.q-open[data-p="${page}"] .q-box.on')`);
    assert.ok(
      await ev(`Array.from(document.querySelectorAll('.q-open[data-p="${page}"] .q-box.on')).some(el=>{
      const box=el.getBoundingClientRect(),style=getComputedStyle(el);
      return style.position==='absolute'&&style.backgroundColor!=='rgba(0, 0, 0, 0)'&&box.width>0&&box.height>0;
    })`),
      'opening page highlight ' + page
    );
    await act('q-stop');
  }
  /* in a lesson the verse being learnt is heard over and over, and no other; said from memory, it is quiet */
  await ev("A.go('#/quran');true");
  await wait("!document.querySelector('.qr-track')");
  await ev(
    `T.clean();T.heard=[];A.S.quran.hz.now={set:[[18,1,4]],i:2,c:0,n:5,t:1};A.S.quran.hz.on=true;A.S.quran.hz.echo=false;A.S.hints.hzlook=1;A.go('#/q/293/learn');true`
  );
  await wait("!!document.querySelector('.qr.hz .q-w:not(.hzd)')");
  await act('hz-listen');
  await wait('T.on&&T.q.length>4');
  await wait('T.i>3');
  assert.equal(await ev('[...new Set(T.heard)].join()'), '18:2', 'only the verse of the lesson is heard');
  for (let i = 0; i < 5; i++) await act('hz-count');
  await wait('!T.on');
  assert.equal(await ev('A.quran.sounding()'), false, 'it is quiet when it is said from memory');
  await act('hz-listen');
  await wait('T.on');
  await ev("A.go('#/quran');true");
  await wait('!T.on');
  /* "Repeat after": heard once, then a silence of its own length for the reader, which is counted; then heard again */
  await ev(
    `T.clean();T.heard=[];A.S.quran.hz.now={set:[[18,1,4]],i:2,c:0,n:5,t:2};A.S.quran.hz.echo=true;A.go('#/q/293/learn');true`
  );
  await wait("!!document.querySelector('.qr.hz .q-w:not(.hzd)')");
  await act('hz-listen');
  await wait("!!document.querySelector('.qr.turn')");
  assert.equal(await ev('T.on'), false, 'the reciter is quiet while it is the reader’s turn');
  await wait('A.S.quran.hz.now.c>=2');
  assert.equal(await ev('[...new Set(T.heard)].join()'), '18:2', 'the same verse comes back after the reader');
  await wait('A.S.quran.hz.now.i===3&&!T.on');
  assert.equal(await ev('WRONG.join()'), '', 'nothing went wrong on the way');
  console.log('Recitation: the verse lit is the verse heard, through late, failed and missing recordings');
};
