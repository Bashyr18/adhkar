/* Windows/Desktop regression check:
   1) Morphing sticky header on scroll (main tabs, cover pages, sub-pages, Print & PDF, This computer)
   2) Zero rail/back/title/chip collision and zero horizontal overflow in EN & AR, Dark & Light
   3) Ctrl+1..7 shortcuts (including Ctrl+3 Qurʾān and Ctrl+7 You), Alt+Left back navigation
   4) Print & PDF single-scale preview (no zoom+transform double-scaling)
   Run:
     CDP_ORIGIN="file:///.../web/index.html?desk" node tools/cdp.js tools/desk-header-check.js build/desk-verify
*/
const assert = require('assert'),
  fs = require('fs'),
  path = require('path');

const CHECK_ROUTES = [
  ['today', '#/'],
  ['adhkar', '#/adhkar'],
  ['quran', '#/quran'],
  ['tracker', '#/tracker'],
  ['salah', '#/salah'],
  ['profile', '#/profile'],
  ['morning', '#/c/morning'],
  ['settings', '#/settings/appearance'],
  ['print', '#/desk/print'],
  ['pc', '#/desk/pc']
];

module.exports = async (page) => {
  const out = process.argv[3] || 'build/desk-verify';
  fs.mkdirSync(out, { recursive: true });
  const ev = (expr) => page.eval(expr);
  const frame = () => ev('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))');
  const scroll = async (y) => {
    await ev(`window.scrollTo(0,${y});1`);
    await page.wait(120);
    await frame();
  };

  for (const cfg of [
    { lang: 'en', theme: 'dark', w: 1333, h: 790 },
    { lang: 'ar', theme: 'light', w: 1333, h: 790 },
    { lang: 'en', theme: 'dark', w: 960, h: 720 }
  ]) {
    const ar = cfg.lang === 'ar';
    await page.send('Page.addScriptToEvaluateOnNewDocument', {
      source: `try{localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Bashir',onboarded:true,since:'2026-10-01'},loc:{lat:6.52,lng:3.38,name:'Lagos',city:'Lagos',country:'Nigeria',src:'city',tz:1},prefs:{theme:'${cfg.theme}',lang:${ar ? "'ar'" : 'null'},motion:false},hints:{counting:1,tracker:1,reader:1,today:1,'pace-tap':1,fingers:1}}))}catch(e){}`
    });
    await page.size(cfg.w, cfg.h, 1);
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
    await page.wait(2200);

    for (const [slug, hash] of CHECK_ROUTES) {
      const errBefore = page.errs.length;
      await ev(`location.hash=${JSON.stringify(hash)};1`);
      await page.wait(500);
      await frame();

      const topState = JSON.parse(
        await ev(`(function(){
          var v=document.querySelector('#app > .view');
          var hdr=v && v.querySelector(':scope > .top, :scope > .cap-summary');
          var maxY=Math.max(0, document.documentElement.scrollHeight - innerHeight);
          return JSON.stringify({
            cap: v ? v.dataset.cap : null,
            compact: v ? v.classList.contains('compact') : false,
            hasHdr: !!hdr,
            maxY: maxY,
            overflow: document.documentElement.scrollWidth - innerWidth
          });
        })()`)
      );
      assert.ok(topState.cap, `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: missing data-cap`);
      assert.ok(!topState.compact, `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: should not start compact at y=0`);
      assert.ok(
        topState.overflow <= 1,
        `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: horizontal overflow ${topState.overflow} at y=0`
      );

      /* Scroll down to verify header morphs cleanly when the page can scroll */
      const targetY = Math.min(420, Math.max(0, topState.maxY));
      /* a collection's cover folds only once it has passed (176); a morning page may be too short for that */
      const cover = await ev(`!!document.querySelector('#app > .view > .cap-summary, #app > .view > .cover')`);
      if (targetY >= (cover ? 200 : 120)) {
        await scroll(targetY);
        const foldState = JSON.parse(
          await ev(`(function(){
            var v=document.querySelector('#app > .view');
            var rail=document.querySelector('#rail');
            var hdr=v && (v.querySelector(':scope > .top') || v.querySelector(':scope > .cap-summary'));
            var h1=hdr && hdr.querySelector('h1, .cap-name');
            var back=v && v.querySelector(':scope > .back');
            var chips=v && v.querySelector(':scope > .trk-chips');
            var hr=hdr ? hdr.getBoundingClientRect() : null;
            var rr=rail ? rail.getBoundingClientRect() : null;
            var br=back ? back.getBoundingClientRect() : null;
            var h1r=h1 ? h1.getBoundingClientRect() : null;
            var cr=chips ? chips.getBoundingClientRect() : null;
            var rtl=document.documentElement.dir==='rtl';
            var backOverlap=false;
            if (br && h1r && br.width && h1r.width) {
              backOverlap = rtl ? (h1r.right > br.left + 1) : (br.right > h1r.left + 1);
            }
            var railOverlap=false;
            if (hr && rr && rr.width) {
              railOverlap = rtl ? (hr.right > rr.left + 1) : (hr.left < rr.right - 1);
            }
            var chipsOverlap=!!(cr && hr && cr.top < hr.bottom - 1);
            return JSON.stringify({
              compact: v ? v.classList.contains('compact') : false,
              y: Math.round(scrollY),
              top: hr ? Math.round(hr.top) : -999,
              h: hr ? Math.round(hr.height) : 0,
              overflow: document.documentElement.scrollWidth - innerWidth,
              backOverlap: backOverlap,
              railOverlap: railOverlap,
              chipsOverlap: chipsOverlap,
              hasTopBtn: !!(v && v.querySelector('.cap-top-btn'))
            });
          })()`)
        );
        assert.ok(
          foldState.compact,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: did not morph into .compact at y=${foldState.y}`
        );
        assert.ok(
          foldState.top >= -1 && foldState.top <= 3,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: sticky top=${foldState.top}`
        );
        assert.ok(
          foldState.h >= 46 && foldState.h <= 62,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: compact height=${foldState.h}`
        );
        assert.ok(
          foldState.overflow <= 1,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: compact overflow=${foldState.overflow}`
        );
        assert.ok(
          !foldState.backOverlap,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: .back overlaps title in compact bar`
        );
        assert.ok(!foldState.railOverlap, `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: compact header overlaps #rail`);
        assert.ok(
          !foldState.chipsOverlap,
          `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: .trk-chips overlaps compact header`
        );

        if (cfg.w === 1333 && ['today', 'tracker', 'profile', 'morning', 'print'].indexOf(slug) >= 0) {
          const shot = await page.send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(
            path.join(out, `${cfg.lang}-${cfg.theme}-${slug}-scrolled.png`),
            Buffer.from(shot.result.data, 'base64')
          );
        }

        /* Back-to-top button unfolds header back cleanly */
        if (foldState.hasTopBtn) {
          await ev(`document.querySelector('#app > .view .cap-top-btn').click();1`);
          await page.wait(150);
          await frame();
          const backUp = JSON.parse(
            await ev(
              `JSON.stringify({y:Math.round(scrollY),compact:document.querySelector('#app > .view').classList.contains('compact')})`
            )
          );
          assert.equal(backUp.y, 0, `${cfg.lang} ${slug}: Back-to-top did not reach y=0`);
          assert.ok(!backUp.compact, `${cfg.lang} ${slug}: did not unfold after Back-to-top`);
        }
      }

      /* Print preview single-scaling check */
      if (slug === 'print') {
        const pp = JSON.parse(
          await ev(`(function(){
            var w=document.querySelector('#dk-preview .dk-paper-wrap');
            if(!w) return JSON.stringify({ok:false});
            var cs=getComputedStyle(w);
            return JSON.stringify({ok:true,transform:cs.transform,zoom:parseFloat(w.style.zoom||cs.zoom||'1')});
          })()`)
        );
        assert.ok(pp.ok, 'print preview missing');
        assert.equal(pp.transform, 'none', `print preview still uses transform: ${pp.transform}`);
        assert.ok(pp.zoom >= 0.45 && pp.zoom <= 1.15, `print preview zoom out of range: ${pp.zoom}`);
        if (cfg.w === 1333) {
          const shot = await page.send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(
            path.join(out, `${cfg.lang}-${cfg.theme}-print-top.png`),
            Buffer.from(shot.result.data, 'base64')
          );
        }
      }

      assert.deepEqual(page.errs.slice(errBefore), [], `${cfg.lang} ${cfg.theme} ${cfg.w} ${slug}: script errors`);
    }

    /* Keyboard shortcuts: Ctrl+3 (Qurʾān), Ctrl+7 (You), Alt+ArrowLeft (Back), Desk.keys() */
    if (cfg.lang === 'en' && cfg.w === 1333) {
      await ev(
        `document.dispatchEvent(new KeyboardEvent('keydown',{key:'3',ctrlKey:true,bubbles:true,cancelable:true}));1`
      );
      await page.wait(300);
      assert.equal(await ev(`location.hash`), '#/quran', 'Ctrl+3 did not open Qurʾān');

      await ev(
        `document.dispatchEvent(new KeyboardEvent('keydown',{key:'7',ctrlKey:true,bubbles:true,cancelable:true}));1`
      );
      await page.wait(300);
      assert.equal(await ev(`location.hash`), '#/profile', 'Ctrl+7 did not open You');

      await ev(
        `document.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',altKey:true,bubbles:true,cancelable:true}));1`
      );
      await page.wait(300);
      assert.equal(await ev(`location.hash`), '#/quran', 'Alt+ArrowLeft did not go back');

      await ev(`Desk.keys();1`);
      await page.wait(200);
      const keysTxt = await ev(`(document.querySelector('.sheet .dk-keys')||{}).textContent||''`);
      assert.ok(
        keysTxt.indexOf('Qurʾān') >= 0 && keysTxt.indexOf('7') >= 0 && keysTxt.indexOf('meaning') >= 0,
        `Desk.keys missing Ctrl 1..7 / Qurʾān reader shortcuts: ${keysTxt}`
      );
      await ev(`A.closeSheets();1`);

      /* Verify sleek pill Day/Night toggle in rail footer */
      const swBefore = await ev(`document.documentElement.dataset.theme`);
      await ev(`document.querySelector('#rail .rl-theme-sw').click();1`);
      await page.wait(220);
      const swAfter = await ev(`document.documentElement.dataset.theme`);
      assert.notEqual(swAfter, swBefore, 'Rail theme pill switch did not toggle theme');
      const shotLightToggle = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, 'en-light-toggle.png'), Buffer.from(shotLightToggle.result.data, 'base64'));
      await ev(`document.querySelector('#rail .rl-theme-sw').click();1`);
      await page.wait(220);

      /* Verify subtle Change reciter cue in Recitation sheet */
      await ev(`location.hash='#/q/2';1`);
      await page.wait(700);
      await ev(`A.acts['q-voice']();1`);
      await page.wait(250);
      const chgTxt = await ev(`(document.querySelector('.q-rs-head .qp-chg')||{}).textContent||''`);
      assert.equal(chgTxt, 'Change', `Missing subtle reciter change cue: ${chgTxt}`);
      const shotRecCue = await page.send('Page.captureScreenshot', { format: 'png' });
      fs.writeFileSync(path.join(out, 'en-dark-reciter-cue.png'), Buffer.from(shotRecCue.result.data, 'base64'));
      await ev(`A.closeSheets();1`);
    }

    await page.send('Page.navigate', { url: 'about:blank' });
  }

  console.log('Desktop morphing header, shortcuts, and Print preview checks passed');
};
