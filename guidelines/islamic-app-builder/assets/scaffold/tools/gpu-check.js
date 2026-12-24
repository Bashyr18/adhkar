/* A phone short of memory takes the graphics card back. The browser paints a canvas that lost it white, so this takes it
   away on purpose, in the rain, and asks that the sky card comes back as it was, trees and rain and all.
     CDP_GPU=1 CDP_ORIGIN=http://localhost:PORT/build/ci-bundle/index.html node tools/cdp.js tools/gpu-check.js build <port> */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const DRESS = (code, wind) => `(function(){A.S.profile.onboarded=true;var S=A.S,W=A.wx;
  S.loc={lat:41.01,lng:28.98,name:'Istanbul',city:'Istanbul',country:'Türkiye',cc:'TR',src:'city',tz:'Europe/Istanbul'};
  S.prefs.weather=true;S.prefs.wxSky='real';S.hints.wx=1;
  window.AndroidBridge={weather:function(){}};W.refresh(true);delete window.AndroidBridge;
  var n=Math.floor(Date.now()/1000),h=[4,3,5,4,6,5];
  __native.onWeather(JSON.stringify({current:{time:n,weather_code:${code},cloud_cover:100,temperature_2m:9,wind_speed_10m:${wind},wind_direction_10m:250,precipitation:3},hourly:{time:h.map(function(_,i){return n-(6-i)*3600}),precipitation:h}}));
  location.hash='#/';A.rerender();return 1})()`;
/* the greatest change in any of 8 by 8 parts of the sky card: a white canvas or a missing tree changes its part a lot,
   falling rain very little. Pictures are compared, since reading a canvas would change how the browser keeps it */
const APART = `(async function(a,b){
  var px=await Promise.all([a,b].map(async function(d){var i=new Image();i.src='data:image/png;base64,'+d;await i.decode();
    var c=document.createElement('canvas');c.width=c.height=160;var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0,160,160);return x.getImageData(0,0,160,160).data}));
  var s=new Float64Array(64);for(var i=0;i<25600;i++){var k=(i/160/20|0)*8+(i%160/20|0);for(var c=0;c<3;c++)s[k]+=Math.abs(px[0][i*4+c]-px[1][i*4+c])/1200}
  return Math.round(Math.max.apply(0,s))})`;

module.exports = async (page) => {
  const port = process.argv[4];
  const shot = async () => {
    const clip = { x: 18, y: 78, width: 354, height: 384, scale: 1 };
    return (await page.send('Page.captureScreenshot', { format: 'png', clip })).result.data;
  };
  const apart = async (a, b) => +(await page.eval(APART + '(' + JSON.stringify(a) + ',' + JSON.stringify(b) + ')'));
  await page.size(390, 844, 2);
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN });
  await page.wait(2200);
  for (const [name, code, wind] of [['rain', 63, 24]]) {
    await page.eval(DRESS(code, wind));
    await page.wait(3000);
    const before = await shot();
    const v = await (await fetch('http://127.0.0.1:' + port + '/json/version')).json(),
      ws = new WebSocket(v.webSocketDebuggerUrl);
    await new Promise((r) => (ws.onopen = r));
    ws.send(JSON.stringify({ id: 1, method: 'Browser.crashGpuProcess' }));
    await page.wait(400);
    const hurt = await apart(before, await shot());
    const t0 = Date.now();
    let left, last;
    do {
      await page.wait(900);
      last = await shot();
      left = await apart(before, last);
    } while (left > 14 && Date.now() - t0 < 12000);
    ws.close();
    if (process.env.KEEP)
      [before, last].forEach((d, i) => fs.writeFileSync('build/gpu-' + name + i + '.png', Buffer.from(d, 'base64')));
    console.log(name, { hurt, left, ms: Date.now() - t0 });
    assert.ok(left <= 14, name + ': the sky did not come back');
  }
  console.log('ok: the sky recovers when the graphics card is lost');
};
