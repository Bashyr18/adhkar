/* Photographs the app's own search for The Field, a letter at a time:
     CDP_ORIGIN=http://localhost:8951/index.html node tools/cdp.js tools/promo/field/typed.js build/field <port>
   Writes typed/NN.png, the head of the search page at 4 pixels to one, and typed.json: what was typed and what the app says it found. */
const fs = require('fs'),
  path = require('path'),
  { season } = require('./season');
const ASK = 'hearts find comfort';
module.exports = async (page) => {
  const OUT = path.join(process.argv[3], 'typed'),
    end = new Date('2027-05-01T05:52:00+01:00');
  fs.mkdirSync(OUT, { recursive: true });
  await page.size(412, 915, 4);
  await page.send('Page.addScriptToEvaluateOnNewDocument', {
    source: `localStorage.setItem('adhkar.v10',${JSON.stringify(JSON.stringify(season(end)))})`
  });
  await page.send('Page.navigate', { url: process.env.CDP_ORIGIN + '#/search' });
  await page.wait(3000);
  const list = [];
  for (let i = 0; i <= ASK.length; i++) {
    const q = ASK.slice(0, i);
    await page.eval(
      `(()=>{const i=document.querySelector('input[type=search],.sr-in input,input');i.focus();i.value=${JSON.stringify(q)};i.dispatchEvent(new Event('input',{bubbles:true}))})()`
    );
    await page.wait(i < 2 ? 1500 : 650);
    const says = await page.eval(
      `JSON.stringify([...document.querySelectorAll('.sr-chips .chip')].map(b=>b.textContent.trim()))`
    );
    /* where the field and the Qurʾān's own count stand, to be cut out for the film */
    const at = await page.eval(
      `JSON.stringify([document.querySelector('.sr-chips .chip[data-f=verse]'),(()=>{let e=document.querySelector('input[type=search],.sr-in input,input');while(e&&parseFloat(getComputedStyle(e).borderRadius)<12)e=e.parentElement;return e})()].map(e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.width,b.height]}))`
    );
    list.push({ q, says: JSON.parse(says), at: JSON.parse(at) });
    const shot = await page.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(
      path.join(OUT, String(i).padStart(2, '0') + '.png'),
      Buffer.from((shot.result || shot).data, 'base64')
    );
    console.log(q, says);
  }
  fs.writeFileSync(path.join(OUT, '../typed.json'), JSON.stringify(list));
};
