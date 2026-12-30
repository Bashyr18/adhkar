/* The app on a laptop, on the same morning as the phone, for the table at the end of The Field:
     CDP_ORIGIN=http://localhost:8951/index.html node tools/cdp.js tools/promo/field/laptop.js build/field <port> */
const fs = require('fs'),
  path = require('path'),
  { season } = require('./season');
module.exports = async (page) => {
  const end = new Date('2027-05-01T05:52:00Z'),
    mine = season(end),
    day = '2027-05-01';
  /* it is early: only Fajr has been prayed, and only the morning's words said. No name is shown */
  mine.profile.name = '';
  mine.prayed[day] = { fajr: 1 };
  Object.keys(mine.done).forEach((k) => k.startsWith(day) && !/morning|salah-fajr/.test(k) && delete mine.done[k]);
  await page.size(1600, 1000, 2);
  await page.send('Emulation.setTimezoneOverride', { timezoneId: 'Africa/Casablanca' });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const D=Date,o=${end.getTime()}-D.now();class E extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}window.Date=E;localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(mine))})})()`
  });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?desk#/' });
  await page.wait(5000);
  /* a hadith is shown whole or not at all: on to the next reminder until the card stands complete on the screen */
  const fits = () =>
    page.eval(
      `(()=>{const c=document.querySelector('.rem-card');if(!c)return 'none';const r=c.getBoundingClientRect();return r.bottom<=innerHeight-8?'':Math.round(r.top)+'-'+Math.round(r.bottom)+' '+c.querySelector('.rem-title').textContent})()`
    );
  for (let i = 0, no; (no = await fits()); i++) {
    console.log(no);
    if (no === 'none' || i > 60) throw Error('no reminder fits');
    await page.eval(`document.querySelector('.rem-card [data-a="rem-next"]').click()`);
    await page.wait(250);
  }
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(process.argv[3], 'laptop.png'), Buffer.from((shot.result || shot).data, 'base64'));
};
