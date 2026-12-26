const { createServer } = require('node:http');
const { createReadStream } = require('node:fs');
const { stat } = require('node:fs/promises');
const { join } = require('node:path');
const search = require('./api/search.js');

const host = '127.0.0.1';
const port = Number(process.env.PORT || 3000);
const pages = new Map([
  ['/index.html', 'text/html; charset=utf-8'],
  ['/research.html', 'text/html; charset=utf-8'],
  ['/Credits.txt', 'text/plain; charset=utf-8'],
  ['/cover.png', 'image/png'],
]);

const server = createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url, 'http://localhost');
    if (pathname === '/api/search') {
      res.status = code => { res.statusCode = code; return res; };
      res.json = data => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(data));
      };
      return await search(req, res);
    }

    if (!['GET', 'HEAD'].includes(req.method)) {
      return res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    }

    const path = pathname === '/' ? '/index.html' : pathname;
    const type = /^\/audio\/[a-z0-9_-]+\.mp3$/i.test(path) ? 'audio/mpeg' : pages.get(path);
    if (!type) return res.writeHead(404).end();

    const file = join(__dirname, path);
    const { size } = await stat(file);
    res.writeHead(200, {
      'Content-Type': type,
      'Content-Length': size,
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
    });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).on('error', () => res.destroy()).pipe(res);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});

server.listen(port, host, () => {
  console.log(`Wingbeat running at http://${host}:${server.address().port}`);
});
