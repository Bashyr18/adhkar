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
};
