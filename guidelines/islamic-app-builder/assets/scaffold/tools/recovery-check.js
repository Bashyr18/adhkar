// Disposable browser profile only. Force one missing resource and one non-registering script.
const assert = require('node:assert/strict');
module.exports = async function (p) {
  assert.ok(!process.env.CDP_ATTACH && process.env.CDP_PROFILE && /^file:.*index.html$/.test(process.env.CDP_ORIGIN));
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10', JSON.stringify({v:10,profile:{name:'Test',onboarded:true}}));`
  });
  await p.open();
  const ev = p.eval;
  const wait = async (condition) => {
    for (let i = 0; i < 65; i++) {
      if (await ev(condition)) return;
      await new Promise((r) => setTimeout(r, 60));
    }
    assert.fail(condition);
  };
  await wait('!!(window.A && A.go && window.ADHKAR_CHUNKS)');
  await ev(`window.attempts=0;
    const original=document.head.appendChild.bind(document.head);
    document.head.appendChild=function(el) {
      if(el.src && el.src.includes('chunk-notebook') && ++attempts<=2) {
        setTimeout(()=>attempts===1?el.onerror():el.onload(),10);
        return el;
      }
      return original(el);
    }; A.go('#/notebook');true`);
  for (let i = 1; i <= 2; i++) {
    await wait("!!document.querySelector('.sheet:not(.out) [data-retry-view]')");
    assert.equal(await ev('attempts'), i);
    await ev("document.querySelector('.sheet:not(.out) [data-retry-view]').click();true");
  }
  await wait("typeof A.V.notebook==='function' && !document.querySelector('.sheet:not(.out) [data-retry-view]')");
  assert.equal(await ev('attempts'), 3);
  // Rapid navigation across deferred routes must land cleanly on the final target without stale paint.
  await ev(`A.go('#/learn'); A.go('#/insights'); A.go('#/kahf'); true`);
  await wait("A.route().name==='kahf' && typeof A.V.kahf==='function' && !!window.KAHF");
  assert.equal(await ev('A.route().name'), 'kahf');
  console.log('Missing script, missing registration, explicit retry and rapid deferred navigation passed');
};
