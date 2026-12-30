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
  await page.size(1392, 870, 2);
  await page.send('Emulation.setTimezoneOverride', { timezoneId: 'Africa/Casablanca' });
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `(()=>{const D=Date,o=${end.getTime()}-D.now();class E extends D{constructor(...a){a.length?super(...a):super(D.now()+o)}static now(){return D.now()+o}}window.Date=E;localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(mine))})})()`
  });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '?desk#/' });
  await page.wait(5000);
  const shot = await page.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(process.argv[3], 'laptop.png'), Buffer.from((shot.result || shot).data, 'base64'));
};
