/* What the app must keep time with, read from the flight itself: when each of the 33 is counted, when each letter is typed, and
   which way the camera looks. The plain lies 16 degrees off north in the film, so that at rest we face the qibla of Fez.
     CDP_ORIGIN=- node tools/cdp.js tools/promo/field/clock.js build/field <port>     writes clock.json */
const fs = require('fs'),
  path = require('path');
module.exports = async (page) => {
  await page.send('Page.navigate', {
    url: 'file:///' + path.join(__dirname, '../world/index.html').replace(/\\/g, '/')
  });
  await page.wait(2500);
  const j = await page.eval(`JSON.stringify({counts:COUNTS,typed:TYPED.map(([t,w])=>[ASK+t,w]),ask:ASK,off:OFF,
    way:Array.from({length:300},(_,i)=>{const c=SHOT.film(63+i/30).cam;return Math.round(((Math.atan2(c.to[0]-c.at[0],c.at[2]-c.to[2])*180/Math.PI+16+720)%360)*100)/100})})`);
  fs.writeFileSync(path.join(process.argv[3], 'clock.json'), j);
  console.log(j.slice(0, 700), j.slice(-200));
};
