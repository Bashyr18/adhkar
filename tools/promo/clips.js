/* Films the real app for the launch film (tools/promo/film.html): each clip is the app itself on a controlled clock,
   taken frame by frame at 60 a second, so its own animations, its sky and its counters move exactly as they do in the hand.
     CLIPS=day,reader node tools/cdp.js tools/promo/clips.js build/film7/clips <port>
   SHEET=1 keeps only every 30th frame, for a look. CDP_ORIGIN: the app's index.html (build/web-4k holds larger pictures).
   CLIP_LIST=tools/promo/launch-clips.js films another film's clips. A clip: { fps, tz, at, size, dpr, theme, ar, month, ms, go(p), on: [[ms, js]...], frame: js run before every frame with T (ms) } */
const fs = require('fs');
const path = require('path');
const { sample, notebook } = require('./clip-data');
const LIST = require(process.env.CLIP_LIST ? path.resolve(process.env.CLIP_LIST) : './clip-list');

/* the page's clock, timers, frames and CSS animations all run on one virtual time that only moves when told */
const CLOCK = (at) => `(function(){
  var D=Date,RT=window.setTimeout.bind(window),wall=${at},vt=0,rate=1,seq=1,T={},R=[];
  function F(){return arguments.length?new(Function.prototype.bind.apply(D,[null].concat([].slice.call(arguments)))):new D(Math.floor(wall))}
  F.prototype=D.prototype;F.now=function(){return Math.floor(wall)};F.UTC=D.UTC;F.parse=D.parse;window.Date=F;
  performance.now=function(){return vt};
  window.setTimeout=function(f,d){var a=[].slice.call(arguments,2),i=seq++;T[i]={at:vt+Math.max(0,+d||0),f:f,a:a};return i};
  window.setInterval=function(f,d){var a=[].slice.call(arguments,2),i=seq++;T[i]={at:vt+Math.max(4,+d||0),f:f,a:a,e:Math.max(4,+d||0)};return i};
  window.clearTimeout=window.clearInterval=function(i){delete T[i]};
  window.requestAnimationFrame=function(f){var i=seq++;R.push([i,f]);return i};
  window.cancelAnimationFrame=function(i){R=R.filter(function(r){return r[0]!==i})};
  window.requestIdleCallback=function(f){return setTimeout(function(){f({didTimeout:false,timeRemaining:function(){return 10}})},1)};
  Object.defineProperty(document,'hidden',{configurable:true,get:function(){return false}});
  Object.defineProperty(document,'visibilityState',{configurable:true,get:function(){return 'visible'}});
  document.hasFocus=function(){return true};
  var seen=new WeakMap();
  function anims(){
    (document.getAnimations?document.getAnimations():[]).forEach(function(a){try{
      var s=seen.get(a);if(s==null){s=vt;seen.set(a,s);a.pause()}
      var c=a.effect.getComputedTiming(),t=vt-s;
      if(c.endTime!==Infinity&&t>=c.endTime){if(a.playState!=='finished')a.finish()}else{if(a.playState!=='paused')a.pause();a.currentTime=t}
    }catch(e){}});
  }
  function err(e){window.__err=String(e&&e.stack||e)}
  window.__adv=function(dt){
    vt+=dt;wall+=dt*rate;
    for(var g=0;g<400;g++){var best=0;for(var i in T)if(T[i].at<=vt&&(!best||T[i].at<T[best].at))best=i;if(!best)break;
      var q=T[best];if(q.e)q.at+=q.e;else delete T[best];try{typeof q.f==='function'?q.f.apply(window,q.a):0}catch(e){err(e)}}
    var r=R;R=[];r.forEach(function(x){try{x[1](vt)}catch(e){err(e)}});anims();return vt};
  window.__beat=function(){for(var i in T)if(T[i].e===1000)try{T[i].f()}catch(e){err(e)}};
  window.__rate=function(r){rate=r};window.__wall=function(w){wall=w};
  window.__skip=function(){document.getAnimations().forEach(function(a){try{var c=a.effect.getComputedTiming();if(c.endTime!==Infinity)a.finish()}catch(e){}})};
  window.__ready=function(){var late=new Promise(function(k){RT(k,400)});return Promise.all([].filter.call(document.images,function(i){var b=i.getBoundingClientRect();return b.bottom>-50&&b.top<innerHeight+50&&b.width}).map(function(i){return Promise.race([i.decode().catch(function(){}),late])}))};
  /* a fingertip: a soft disc that lands, presses the control beneath it, and leaves */
  window.__tap=function(sel,o){o=o||{};var e=typeof sel==='string'?document.querySelector(sel):sel;if(!e)return err('no '+sel);
    var b=e.getBoundingClientRect(),x=b.left+b.width*(o.x==null?.5:o.x),y=b.top+b.height*(o.y==null?.5:o.y),d=document.createElement('i');
    d.className='__tp';d.style.cssText='left:'+x+'px;top:'+y+'px';document.documentElement.appendChild(d);
    setTimeout(function(){if(!o.dry){var c={bubbles:true,cancelable:true,clientX:x,clientY:y,pointerId:1,isPrimary:true,pointerType:'touch',button:0};
      e.dispatchEvent(new PointerEvent('pointerdown',c));e.dispatchEvent(new PointerEvent('pointerup',c));e.click()}},130);
    setTimeout(function(){d.remove()},620)};
  window.__ease=function(t,a,b){var x=Math.max(0,Math.min(1,(t-a)/(b-a)));return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
  window.ADHKAR_WEB_AUDIO=true;
  window.Audio=function(){this.paused=true};window.Audio.prototype={play:function(){this.paused=false;return Promise.resolve()},pause:function(){this.paused=true},addEventListener:function(){},removeEventListener:function(){}};
})();`;

const DRESS = `(function(){var s=document.createElement('style');s.textContent=
 'html{scroll-behavior:auto!important}::-webkit-scrollbar{display:none}'+
 '.__tp{position:fixed;z-index:99999;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(255,255,255,.62) 0 34%,rgba(255,255,255,.28) 60%,rgba(255,255,255,0) 72%);box-shadow:0 0 0 1.5px rgba(255,255,255,.55),0 6px 22px rgba(0,0,0,.35);animation:__tp .6s cubic-bezier(.2,.8,.3,1) both}'+
 '@keyframes __tp{0%{opacity:0;transform:scale(1.7)}22%{opacity:1;transform:scale(.82)}45%{opacity:1;transform:scale(.95)}100%{opacity:0;transform:scale(1.6)}}'+
 '.kf-top{padding-top:38px!important}#__sb{position:fixed;z-index:99998;left:0;right:0;top:0;height:32px;display:flex;justify-content:space-between;align-items:center;padding:3px 22px 0;font:700 12.5px Quicksand;color:#fff;pointer-events:none}'+
 '#__sb span{display:flex;align-items:center;gap:5px}#__sb svg{height:11px;width:auto;margin:0}[data-theme=light] #__sb{color:#2b2418}'+
 '#__sb i{position:absolute;left:50%;top:9px;width:16px;height:16px;margin-left:-8px;border-radius:50%;background:#000;box-shadow:inset 0 0 0 3px #0b0c10,inset 0 0 0 5px #1c2233}';
 document.documentElement.appendChild(s)})();`;
const BAR = `(function(){var b=document.createElement('div');b.id='__sb';b.innerHTML='<b></b><i></i><span><svg viewBox="0 0 16 12" fill="currentColor"><path d="M8 11.500 0.600 3.200a11 11 0 0 1 14.800 0z"/></svg><svg viewBox="0 0 24 12"><rect x=".6" y=".6" width="20" height="10.800" rx="3" fill="none" stroke="currentColor" stroke-opacity=".5" stroke-width="1.200"/><rect x="2.400" y="2.400" width="14" height="7.200" rx="1.600" fill="currentColor"/><rect x="21.600" y="4" width="1.800" height="4" rx=".9" fill="currentColor" opacity=".5"/></svg></span>';
 document.documentElement.appendChild(b);document.documentElement.style.setProperty('--sat','32px');
 window.__sb=function(){var n=new Date(),h=n.getHours(),m=n.getMinutes();h=h%12||12;b.firstChild.textContent=h+':'+(m<10?'0':'')+m;document.documentElement.style.setProperty('--sat','32px')}})();`;

module.exports = async (page) => {
  const OUT = process.argv[3];
  const SHEET = !!process.env.SHEET;
  const want = (process.env.CLIPS || Object.keys(LIST).join(',')).split(',');
  const adv = async (ms) => {
    for (let t = 0; t < ms; t += 160) await page.eval(`(function(){for(var i=0;i<10;i++)__adv(16);return 1})()`);
    await page.eval('__ready().then(function(){return 1})');
  };
  for (const name of want) {
    const c = LIST[name];
    const dir = path.join(OUT, name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const at = new Date(c.at || '2026-12-15T06:20:00').getTime();
    const [w, h] = c.size || [360, 780];
    const src =
      'if(/^(file|http)/.test(location.protocol)){' +
      CLOCK(at) +
      `localStorage.clear();localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(c.data ? c.data(at) : sample(at, c)))});}`;
    const { result } = await page.send('Page.addScriptToEvaluateOnNewDocument', { source: src });
    await page.size(w, h, c.dpr || 3);
    await page.send('Emulation.setTimezoneOverride', { timezoneId: c.tz || '' });
    await page.send('Emulation.setTouchEmulationEnabled', { enabled: !c.desk, maxTouchPoints: c.desk ? 1 : 5 });
    if (c.alpha) await page.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
    await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?' + (c.desk ? 'desk&' : '') + 'clip=' + name });
    for (let i = 0; i < 80; i++) {
      await page.wait(150);
      if (await page.eval('!!(window.A&&A.S&&window.__adv&&document.readyState==="complete")').catch(() => false))
        break;
    }
    await page.eval('document.fonts.ready.then(function(){return 1})');
    await page.eval(DRESS + (c.desk || c.nobar ? 'window.__sb=function(){};' : BAR) + '1');
    await adv(1600);
    if (c.go) await c.go({ ...page, adv, notebook: (tab) => notebook(page, adv, tab, at) });
    if (!c.enter) await page.eval('__skip();1');
    /* one part of the screen, alone and cut out: { part: selector, pad: css px round it, less: what to leave out }; { data(at) } gives it another person's use */
    let clip = c.whole ? { x: 0, y: 0, width: w, height: h, scale: 1, round: 0 } : undefined;
    /* a part that is still on its way is waited for */
    for (
      let i = 0;
      c.part && i < 60 && !(await page.eval(`!!document.querySelector(${JSON.stringify(c.part)})`));
      i++
    ) {
      await page.wait(150);
      await adv(160);
    }
    if (c.part)
      clip = JSON.parse(
        await page.eval(`(function(){var q=${JSON.stringify(c.part)},e=document.querySelector(q),s=document.createElement('style'),p=${c.pad || 0};
          s.textContent='html,body{background:transparent!important}body *:not('+q+'):not('+q+' *){visibility:hidden!important}'+q+'{visibility:visible!important}${c.less ? c.less + '{display:none!important}' : ''}';document.head.appendChild(s);
          e.scrollIntoView({block:'center'});var r=e.getBoundingClientRect();
          return JSON.stringify({x:r.left+scrollX-p,y:r.top+scrollY-p,width:r.width+2*p,height:r.height+2*p,scale:1,round:parseFloat(getComputedStyle(e).borderTopLeftRadius)||0})})()`)
      );
    /* how large it is in the app and how round its corners are, for whoever lays it on a picture */
    if (clip) {
      fs.writeFileSync(path.join(dir, 'part.json'), JSON.stringify({ ...clip, pad: c.pad || 0, fps: c.fps || 60 }));
      delete clip.round;
    }
    if (c.rate) await page.eval(`__rate(${c.rate});1`);
    const FPS = c.fps || 60,
      N = Math.round((c.ms / 1000) * FPS);
    const on = (c.on || []).map((o) => [...o]);
    const t0 = Date.now();
    for (let f = 0; f < N; f++) {
      const T = (f * 1000) / FPS;
      let js = '';
      while (on.length && on[0][0] <= T) js += on.shift()[1] + ';';
      await page.eval(
        `(function(T){${js}${c.frame || ''};__adv(${1000 / FPS});${c.after || ''};__sb();return 1})(${T})`
      );
      if (SHEET && f % 30) continue;
      await page.eval('__ready().then(function(){return 1})');
      if (c.whole) clip.y = await page.eval('scrollY');
      const r = await page.send(
        'Page.captureScreenshot',
        c.alpha ? { format: 'png', optimizeForSpeed: true, clip } : { format: 'jpeg', quality: 94 }
      );
      fs.writeFileSync(
        path.join(dir, String(f).padStart(4, '0') + (c.alpha ? '.png' : '.jpg')),
        Buffer.from(r.result.data, 'base64')
      );
    }
    if (c.alpha) await page.send('Emulation.setDefaultBackgroundColorOverride', {});
    const e = await page.eval('window.__err||""');
    console.log(name, N, 'frames', Math.round((Date.now() - t0) / 1000) + 's', e ? 'ERR ' + e.slice(0, 300) : '');
    await page.send('Page.removeScriptToEvaluateOnNewDocument', { identifier: result.identifier });
  }
};
