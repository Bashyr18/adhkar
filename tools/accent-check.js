// Use with tools/cdp.js and a disposable local profile.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(process.env.CDP_PROFILE && !process.env.CDP_ATTACH && process.env.CDP_ORIGIN.startsWith('file:'));
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true},loc:{lat:6.52,lng:3.38,name:'Lagos',tz:1},prefs:{motion:false},hints:{today:1}}))`
  });
  await p.size(320, 704, 2);
  await p.open();
  for (const [w, lang, theme] of [
    [320, 'en', 'dark'],
    [390, 'ar', 'light'],
    [1320, 'en', 'light']
  ]) {
    await p.size(w, 820, 1);
    await p.eval(`A.S.prefs.lang='${lang}';A.S.prefs.theme='${theme}';A.applyLang();A.applyTheme();A.rerender();true`);
    await p.wait(480);
    const checks = await p.eval(`(()=>{
const prev=A.wx.now;A.wx.now=()=>({kind:'rain'});const html=A.wx.rainCard();A.wx.now=prev;
const root=document.createElement('div');root.innerHTML=html;const note=root.querySelector('.rain-note')?.textContent;
const styles=['gold','emerald','rose','pearl','sapphire'].map(acc=>{
A.S.prefs.accent=acc;A.dress();
const read=(s,k)=>{const e=document.querySelector(s);return e?getComputedStyle(e)[k]:null};
return [read('.sky .meta .loc svg','color'),read('.sky .next .lbl','color'),read('.sky .times .cur','color'),read('.me-btn .avatar stop','stopColor')]});
return {styles,note}})()`);
    console.log(w, checks.note, checks.styles[4]);
    assert.ok(checks.note);
    for (let i = 0; i < (w > 1000 ? 3 : 4); i++)
      assert.equal(new Set(checks.styles.map((x) => x[i])).size, 5, 'accent element ' + i);
    await p.shot('hero' + w);
    if (w < 1000) {
      await p.eval("document.querySelector('.me-btn').click();true");
      await p.wait(220);
      assert.ok(
        await p.eval(
          "getComputedStyle(document.querySelector('.drop .avatar stop')).stopColor===getComputedStyle(document.querySelector('.me-btn .avatar stop')).stopColor"
        )
      );
      await p.eval('A.handleBack();true');
    }
  }

  for (const [w, lang, theme] of [
    [320, 'en', 'light'],
    [390, 'ar', 'dark'],
    [1320, 'en', 'dark'],
    [760, 'ar', 'light']
  ]) {
    await p.size(w, 820, 1);
    await p.eval(
      `A.S.prefs.lang='${lang}';A.S.prefs.theme='${theme}';A.S.prefs.accent='rose';A.applyLang();A.applyTheme();A.dress();A.go('#/q/434');true`
    );
    await p.wait(900);
    const ra = await p.eval(`(()=>{
      const d=getComputedStyle(document.querySelector('.qr-done'));
      const juz=getComputedStyle(document.querySelector('.qr-juz')).color;
      const chev=getComputedStyle(document.querySelector('.qr-chev')).color;
      return {doneBg: d.backgroundColor, doneImg: d.backgroundImage, juz, chev};
    })()`);
    assert.ok(
      ra.juz === ra.chev &&
        (ra.doneBg === ra.juz || ra.doneImg.includes(ra.juz)) &&
        ra.juz !== 'rgb(213, 166, 72)' &&
        ra.juz !== 'rgba(0, 0, 0, 0)',
      'reader accent ' + w + ' ' + JSON.stringify(ra)
    );
    await p.shot('reader' + w);
    await p.eval("A.go('#/quran/known');true");
    await p.wait(650);
    await p.eval("document.querySelector('[data-a=q-by][data-v=sura]').click();true");
    await p.wait(300);
    assert.ok(
      await p.eval(`(()=>{
      const tile=document.querySelector('.q-c'), other=tile.nextElementSibling;
      tile.click();
      const marked=tile.isConnected&&tile.classList.contains('l3')&&other.isConnected;
      tile.click();
      return marked&&tile.classList.contains('l0')&&document.querySelectorAll('.q-c').length===114&&document.documentElement.scrollWidth<=innerWidth;
    })()`),
      'mark and undo ' + w
    );
    await p.shot('known' + w);
  }
};
