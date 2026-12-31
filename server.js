'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const PORT = Number(process.env.PORT) || 8080;
const ROOT = __dirname;
const MODERN = path.join(ROOT, 'modern');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.txt': 'text/plain; charset=utf-8'
};

function safeResolve(base, relPath) {
  const cleaned = decodeURIComponent(relPath.split('?')[0]).replace(/^\/+/, '');
  const resolved = path.resolve(base, cleaned);
  if (!resolved.startsWith(base + path.sep) && resolved !== base) return null;
  return resolved;
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  let urlPath = '/';
  try {
    urlPath = new URL(req.url, 'http://localhost').pathname;
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Block hidden dotfiles & server internals
  if (/\/\./.test(urlPath) || urlPath === '/server.js' || urlPath === '/package.json' || urlPath === '/firestore.rules' || urlPath === '/firebase-blueprint.json' || urlPath === '/firebase-applet-config.json') {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  // Route root '/' to promoted root index.html, '/legacy' to original bookshelf backup
  let candidates = [];
  if (urlPath === '/' || urlPath === '/index.html') {
    candidates = [path.join(ROOT, 'index.html')];
  } else if (urlPath === '/modern' || urlPath === '/modern/') {
    candidates = [path.join(MODERN, 'index.html')];
  } else if (urlPath === '/legacy' || urlPath === '/legacy/') {
    candidates = [path.join(ROOT, 'backup', 'index-bookshelf-backup.html')];
  } else {
    const inModern = safeResolve(MODERN, urlPath);
    const inRoot = safeResolve(ROOT, urlPath);
    if (inRoot) candidates.push(inRoot);
    if (inModern) candidates.push(inModern);
  }

  let target = null;
  for (const cand of candidates) {
    try {
      const stat = fs.statSync(cand);
      if (stat.isFile()) {
        target = cand;
        break;
      }
      if (stat.isDirectory()) {
        const idx = path.join(cand, 'index.html');
        if (fs.existsSync(idx) && fs.statSync(idx).isFile()) {
          target = idx;
          break;
        }
      }
    } catch { /* try next */ }
  }

  if (!target) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Not Found');
    return;
  }

  const ext = path.extname(target).toLowerCase();
  const contentType = MIME[ext] || 'application/octet-stream';
  const headers = {
    'Content-Type': contentType,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': ext === '.html' || ext === '.js' && target.endsWith('sw.js')
      ? 'no-cache'
      : 'public, max-age=300'
  };

  res.writeHead(200, headers);
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(target).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`BILAS ACADEMY server listening on port ${PORT}`);
});
