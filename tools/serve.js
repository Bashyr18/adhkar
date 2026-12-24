/* A local server for the app's pages while they are photographed or filmed: from a file, the browser will not let a page
   read its own pictures back, and the trees keep no season and the snow no ground.
     node tools/serve.js [folder] [port]        (web, 5178), on this computer only */
const http = require('http'),
  fs = require('fs'),
  path = require('path');
const TYPE = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json',
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg'
};
module.exports = (folder, port) =>
  new Promise((ok, no) => {
    const root = path.resolve(folder),
      s = http.createServer((q, r) => {
        const f = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'));
        if (f !== root && !f.startsWith(root + path.sep)) return r.writeHead(403).end();
        fs.stat(f, (e, st) => {
          if (e || !st.isFile()) return r.writeHead(404).end();
          r.writeHead(200, {
            'Content-Type': TYPE[path.extname(f).slice(1)] || 'application/octet-stream',
            'Content-Length': st.size,
            'Cache-Control': 'no-cache'
          });
          fs.createReadStream(f).pipe(r);
        });
      });
    s.on('error', no);
    s.listen(port, '127.0.0.1', () => ok(s));
  });
if (require.main === module) {
  const [dir, port] = [process.argv[2] || path.join(__dirname, '..', 'web'), +process.argv[3] || 5178];
  module.exports(dir, port).then(() => console.log('http://localhost:' + port + '/'));
}
