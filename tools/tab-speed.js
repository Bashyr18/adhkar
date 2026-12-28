// Local CDP comparison. First rAF after the right view mounts, then a task after that frame.
const assert = require('node:assert/strict');
module.exports = async (p) => {
  assert.ok(process.env.CDP_PROFILE && !process.env.CDP_ATTACH && process.env.CDP_ORIGIN.startsWith('file:'));
  await p.size(390, 844, 2);
  await p.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',JSON.stringify({v:10,profile:{name:'Test',onboarded:true},loc:{lat:6.52,lng:3.38,name:'Lagos',tz:1},prefs:{motion:true,theme:'dark',lang:'en'},hints:{today:1,tracker:1}}))`
  });
  await p.open();
  await p.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.SLOWDOWN || 4) });
  const result = await p.eval(`(async()=>{
const samples=[];
let start,cost,delay,build;
const fn=A.render;
A.render=function(...args){let t=performance.now();delay=t-start;const v=fn.apply(this,args);cost=performance.now()-t;return v};
for(let run=0;run<7;run++){
 for(const key of ['adhkar','quran','tracker','salah','today']){
 const a=document.querySelector('#nav [data-tab='+key+']');
 const old=A.V[key];build=0;
 if(old)A.V[key]=function(...args){let t=performance.now();const v=old.apply(this,args);build=performance.now()-t;return v};
 start=performance.now();a.click();
 await new Promise((ok,no)=>requestAnimationFrame(function check(){if(performance.now()-start>5000)return no(Error(key));if(A.cur().key!==key+'/')return requestAnimationFrame(check);const frame=performance.now()-start;setTimeout(()=>{samples.push({key,run,delay,cost,build,frame,total:performance.now()-start});ok()},0)}));
 if(old)A.V[key]=old;
 await new Promise(ok=>setTimeout(ok,85));
 }
}
return samples})()`);
  for (const k of ['adhkar', 'quran', 'tracker', 'salah', 'today', 'all']) {
    const rows = result.filter((x) => x.run > 0 && (k === 'all' || x.key === k));
    const stat = (field, q = 0.5) =>
      Math.round(rows.map((x) => x[field]).sort((a, b) => a - b)[Math.floor(rows.length * q)] * 10) / 10;
    console.log(
      k,
      'first',
      Math.round(result.find((x) => x.key === k)?.total || 0),
      'delay',
      stat('delay'),
      'render',
      stat('cost'),
      'build',
      stat('build'),
      'frame',
      stat('frame'),
      'total',
      stat('total'),
      'p90',
      stat('total', 0.9)
    );
  }
};
