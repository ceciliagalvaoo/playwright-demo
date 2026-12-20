'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT || 3000);
const DELAY = Number(process.env.API_DELAY ?? 700);          // artificial latency of /api/products, in ms
const PUBLIC = path.join(__dirname, 'public');

const PRODUCTS = [
  { id: 1, title: 'Clean Code',               author: 'Robert C. Martin',  price: 34.9,  stock: 12, category: 'software' },
  { id: 2, title: 'The Pragmatic Programmer', author: 'Hunt & Thomas',     price: 39.5,  stock: 7,  category: 'software' },
  { id: 3, title: 'Refactoring',              author: 'Martin Fowler',     price: 44.0,  stock: 0,  category: 'software' },
  { id: 4, title: 'Dune',                     author: 'Frank Herbert',     price: 12.99, stock: 25, category: 'fiction' },
  { id: 5, title: 'The Hobbit',               author: 'J.R.R. Tolkien',    price: 9.5,   stock: 18, category: 'fiction' },
  { id: 6, title: 'Sapiens',                  author: 'Yuval Noah Harari', price: 18.75, stock: 4,  category: 'history' },
];
const USER = { email: 'student@example.com', password: 'Playwright1!' };
const sessions = new Set();
const orders = [];

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve) => {
    let data = '';
    req.on('data', (chunk) => { data += chunk; });
    req.on('end', () => { try { resolve(JSON.parse(data || '{}')); } catch { resolve({}); } });
  });
}

function sessionOf(req) {
  const match = /(?:^|;\s*)session=([^;]+)/.exec(req.headers.cookie || '');
  return match && sessions.has(match[1]) ? match[1] : null;
}

async function handleApi(req, res, url) {
  switch (`${req.method} ${url.pathname}`) {
    case 'GET /api/products':
      return setTimeout(() => send(res, 200, PRODUCTS), DELAY);

    case 'POST /api/login': {
      const { email, password } = await readBody(req);
      if (email !== USER.email || password !== USER.password) {
        return send(res, 401, { error: 'Invalid email or password' });
      }
      const id = crypto.randomUUID();
      sessions.add(id);
      return send(res, 200, { email }, { 'Set-Cookie': `session=${id}; Path=/; HttpOnly; SameSite=Lax` });
    }

    case 'POST /api/logout': {
      const id = sessionOf(req);
      if (id) sessions.delete(id);
      return send(res, 200, { ok: true }, { 'Set-Cookie': 'session=; Path=/; Max-Age=0' });
    }

    case 'GET /api/me':
      return send(res, 200, { email: sessionOf(req) ? USER.email : null });

    case 'POST /api/orders': {
      const body = await readBody(req);
      if (!sessionOf(req)) return send(res, 401, { error: 'Please sign in' });
      if (!body.name || !body.email || !body.address || !Array.isArray(body.items) || body.items.length === 0) {
        return send(res, 400, { error: 'Invalid order' });
      }
      const order = { orderNumber: `ORD-${1001 + orders.length}`, ...body };
      orders.push(order);
      return send(res, 201, { orderNumber: order.orderNumber });
    }

    case 'GET /api/orders':
      return sessionOf(req) ? send(res, 200, orders) : send(res, 401, { error: 'Please sign in' });

    default:
      return send(res, 404, { error: 'Not found' });
  }
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8' };

function serveStatic(res, pathname) {
  const file = path.normalize(path.join(PUBLIC, pathname === '/' ? 'index.html' : pathname));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(data);
  });
}

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) return handleApi(req, res, url);
  serveStatic(res, url.pathname);
}).listen(PORT, () => console.log(`Tiny Bookshop on http://localhost:${PORT}`));
