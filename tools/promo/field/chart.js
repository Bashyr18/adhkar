/* Reads the app's own chart for The Field, and photographs it.
     CDP_ORIGIN=http://localhost:8951/index.html node tools/cdp.js tools/promo/field/chart.js build/field <port>
   Writes chart.png (the phone's screen) and chart.json: 126 levels, 0 to 4, day by day, and where each square stands. */
const fs = require('fs'),
  path = require('path'),
  { season } = require('./season');
module.exports = async (page) => {
  const OUT = process.argv[3],
    end = new Date('2027-05-01T05:52:00+01:00');
  await page.size(412, 915, 4);
  await page.send('Emulation.setTimezoneOverride', { timezoneId: 'Africa/Casablanca' });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(function(){var D=Date,t0=performance.now(),w=${+end};function F(){return arguments.length?new(Function.prototype.bind.apply(D,[null].concat([].slice.call(arguments)))):new D(w)}F.prototype=D.prototype;F.now=function(){return w};F.UTC=D.UTC;F.parse=D.parse;window.Date=F;
      localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(season(end)))})})()`
  });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '#/insights' });
  await page.wait(3500);
  await page.eval(`(()=>{const e=document.getElementById('heat').getBoundingClientRect();scrollTo(0,e.top+scrollY-innerHeight*.5+e.height/2);document.querySelectorAll('.toast').forEach(x=>x.remove())})()`);
  await page.wait(900);
  const got = await page.eval(`JSON.stringify({w:innerWidth,h:innerHeight,cells:[...document.querySelectorAll('#heat i')].map(i=>{const b=i.getBoundingClientRect();return [i.className,+b.left.toFixed(2),+b.top.toFixed(2),+b.width.toFixed(2),+b.height.toFixed(2),i.dataset.d]})})`);
  const c = JSON.parse(got);
  const levels = c.cells.map((x) => (/l(\d)/.exec(x[0]) ? +RegExp.$1 : -1));
  fs.writeFileSync(path.join(OUT, 'chart.json'), JSON.stringify({ w: c.w, h: c.h, levels, first: c.cells[0], last: c.cells[125] }));
  console.log(levels.join(''), JSON.stringify([c.cells[0], c.cells[7], c.cells[125]]));
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, 'chart.png'), Buffer.from((shot.result || shot).data, 'base64'));
};
