/* Wallpapers and the masjid's door, as a person uses them.
   CDP_PROFILE=dir CDP_ORIGIN=http://localhost:PORT/index.html node tools/cdp.js tools/studio-check.js OUT PORT
   Every picture opens as it was made, with its size and its buttons; the switch opens the choosing and gives the original
   back; what is saved is what is seen, never larger than its source; two taps at the masjid's door offer the masjids. */
'use strict';
module.exports = async (p) => {
  const ok = (c, m) => {
    if (!c) throw new Error(m);
  };
  const seed = (lang) =>
    p.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Bashir',onboarded:true,since:'2026-01-01'},prefs:{lang:'${lang}',theme:'dark',greet:false},hints:{today:1,counting:1,reader:1,greet:new Date().toLocaleDateString('en-CA')},loc:{lat:51.5,lng:-0.12,name:'London',cc:'GB',tz:'Europe/London'}}))`
    });
  const mouse = (type, x, y) =>
    p.send('Input.dispatchMouseEvent', {
      type,
      x,
      y,
      button: 'left',
      buttons: type === 'mouseMoved' ? 1 : 0,
      clickCount: 1
    });
  const click = async (x, y) => {
    await mouse('mousePressed', x, y);
    await mouse('mouseReleased', x, y);
  };
  const J = async (s) => JSON.parse(await p.eval(`JSON.stringify(${s})`));
  for (const [lang, w, h] of [
    ['en', 390, 844],
    ['ar', 320, 640],
    ['en', 1360, 850],
    ['ar', 820, 1180]
  ]) {
    const at = lang + ' ' + w + ': ';
    await seed(lang);
    await p.size(w, h, 1);
    await p.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?' + lang + w + '#/' });
    await p.wait(1900);
    /* on a Friday its card stands above the sky, and the door may be below the fold */
    await p.eval("document.querySelector('.sk-scene:not(.was) .sk-stone').scrollIntoView({block:'center'});1");
    await p.wait(200);
    const r = await J(
      "(r=>[r.left,r.top,r.width,r.height])(document.querySelector('.sk-scene:not(.was) .sk-stone').getBoundingClientRect())"
    );
    const x = r[0] + r[2] / 2,
      y = r[1] + r[3] * 0.8,
      lands = () => p.eval("document.querySelectorAll('.sheet .lands').length");
    await click(x, y);
    await p.wait(500);
    ok(!(await lands()), at + 'one tap asks nothing');
    await click(x, y);
    await p.wait(60);
    await click(x + 2, y + 2);
    await p.wait(450);
    for (let i = 0; i < 10 && !(await lands()); i++) await p.wait(200);
    ok((await lands()) === 1, at + 'two taps at the door offer the masjids');
    await p.eval("A.handleBack();location.hash='#/wallpapers';1");
    await p.wait(800);
    await p.eval("document.querySelectorAll('.wl-c')[4].click();1");
    await p.wait(700);
    const now = () =>
      J(
        "{on:document.querySelector('.wv-own').getAttribute('aria-checked'),pane:!document.querySelector('.we').hidden,cv:document.querySelectorAll('.wv-t canvas.in').length,px:document.querySelector('.wv-px').textContent,save:!!document.querySelector('[data-w=\"save\"]'),wide:document.documentElement.scrollWidth-innerWidth}"
      );
    let s = await now();
    const first = s.px;
    ok(
      s.on === 'false' && !s.pane && !s.cv && s.save && s.wide <= 0,
      at + 'it opens as it was made ' + JSON.stringify(s)
    );
    await p.eval("document.querySelector('.wv-own').click();1");
    await p.wait(500);
    s = await now();
    ok(s.on === 'true' && s.pane && s.cv === 1, at + 'the switch opens the choosing');
    await p.eval(
      '(()=>{const i=document.querySelector(\'[data-r="z"]\');i.value=60;i.dispatchEvent(new Event(\'input\',{bubbles:true}));document.querySelector(\'[data-e="tone"][data-v="warm"]\').click();document.querySelector(\'[data-e="words"][data-v="subhanallah"]\').click()})();1'
    );
    await p.wait(300);
    const seen = (await now()).px;
    ok(seen !== first, at + 'its size is told truly');
    if (w === 390) {
      const made = await p.eval(
        "(async()=>{let f=null;const was=A.N.sendImage;A.N.sendImage=(o,t,s,n)=>{f=o;return true};document.querySelector('[data-w=\"save\"]').click();for(let i=0;i<150&&!f;i++)await new Promise(r=>setTimeout(r,200));A.N.sendImage=was;const im=f&&await createImageBitmap(f.blob);return im?im.width+' × '+im.height:'none'})()"
      );
      ok(made === seen, at + 'what is saved is what is told: ' + made + ', ' + seen);
    }
    /* the words go where a finger takes them, and can be made larger and written in another hand */
    const sum = (x, y, ww, hh) =>
        p.eval(
          `(()=>{const c=document.querySelector('.wv-t canvas'),d=c.getContext('2d').getImageData(Math.round(c.width*${x}),Math.round(c.height*${y}),Math.round(c.width*${ww}),Math.round(c.height*${hh})).data;let n=0;for(let i=0;i<d.length;i+=4)n+=d[i]*3+d[i+1]*5+d[i+2]*7;return n})()`
        ),
      tap = (e, v) =>
        p.eval(`document.querySelector('[data-e="${e}"]${v === undefined ? '' : `[data-v="${v}"]`}').click();1`);
    await tap('tab', 'words');
    await p.wait(450);
    const c0 = await J(
        "(r=>[r.left,r.top,r.width,r.height])(document.querySelector('.wv-t canvas').getBoundingClientRect())"
      ),
      low0 = await sum(0.1, 0.45, 0.8, 0.06),
      cx = c0[0] + c0[2] / 2,
      cy = c0[1] + c0[3] * 0.37;
    await mouse('mousePressed', cx, cy);
    for (let i = 1; i <= 8; i++) await mouse('mouseMoved', cx, cy + (c0[3] * 0.11 * i) / 8);
    await mouse('mouseReleased', cx, cy + c0[3] * 0.11);
    await p.wait(250);
    ok((await sum(0.1, 0.45, 0.8, 0.06)) !== low0, at + 'the words go with the finger');
    for (const hand of ['ruqaa', 'kufi', 'nastaliq', 'kano', 'thuluth']) {
      const was = await sum(0.05, 0.4, 0.9, 0.16);
      await tap('hand', hand);
      for (let i = 0; i < 20 && (await sum(0.05, 0.4, 0.9, 0.16)) === was; i++) await p.wait(100);
      ok((await sum(0.05, 0.4, 0.9, 0.16)) !== was, at + 'written in ' + hand);
    }
    await p.eval('A.handleBack();1');
    await p.wait(400);
    s = await now();
    ok(s.on === 'false' && !s.pane && !s.cv && s.px === first, at + 'the switch gives the original back');
    await p.eval("document.querySelector('.wv-own').click();1");
    await p.wait(400);
    ok((await now()).px === seen, at + 'and what was chosen waits for it');
    await p.eval('A.handleBack();A.handleBack();1');
    await p.wait(500);
    /* any masjid can stand where one stands, and its lights go down and up */
    await p.eval(
      `[...document.querySelectorAll('.wl-c')].find((b) => /\\/fajr-/.test(b.querySelector('img').src)).click();1`
    );
    await p.wait(700);
    await p.eval("document.querySelector('.wv-own').click();1");
    await p.wait(700);
    ok(
      (await p.eval("document.querySelectorAll('[data-e=land]').length")) === 15,
      at + 'fifteen masjids to choose from'
    );
    const box = [0.25, 0.4, 0.5, 0.25],
      turned = async (what, f) => {
        const was = await sum(...box);
        await f();
        for (let i = 0; i < 30 && (await sum(...box)) === was; i++) await p.wait(100);
        const is = await sum(...box);
        ok(is !== was, at + what);
        return is - was;
      },
      lights = (v) => () =>
        p.eval(
          `(()=>{const i=document.querySelector('[data-r="lamps"]');i.value=${v};i.dispatchEvent(new Event('input',{bubbles:true}))})();1`
        );
    await turned('another masjid takes its place', () => tap('land', 'khorasan'));
    ok((await turned('its lights go out', lights(0))) < 0, at + 'and it is darker for it');
    ok((await turned('its lights come back', lights(100))) > 0, at + 'and brighter');
    await turned('the first returns', () => tap('reset'));
    ok(!(await p.eval("document.querySelector('.sheet.wallv').classList.contains('changed')")), at + 'as it was made');
  }
  console.log('Wallpapers and the masjid’s door: passed');
};
