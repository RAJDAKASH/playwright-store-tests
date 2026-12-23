// A small online store with no dependencies. State is kept per browser session.
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT ?? 4180);
const USER = { email: 'demo@example.com', password: 'demo-pass' };
const DECLINED_CARD = '4000000000000002';
const PRODUCTS = [
  { id: 'mug', name: 'Coffee mug', price: 1250 },
  { id: 'lamp', name: 'Desk lamp', price: 3999 },
  { id: 'notebook', name: 'Notebook', price: 599 },
  { id: 'bag', name: 'Canvas bag', price: 1899 },
];
const FILES = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/store.js': ['store.js', 'text/javascript; charset=utf-8'],
  '/store.css': ['store.css', 'text/css; charset=utf-8'],
};
const sessions = new Map();

function sessionFor(req, res) {
  const id = /(?:^|; )sid=([^;]+)/.exec(req.headers.cookie ?? '')?.[1];
  if (sessions.has(id)) return sessions.get(id);
  const newId = randomUUID();
  const session = { signedIn: false, cart: new Map(), orders: [] };
  sessions.set(newId, session);
  res.setHeader('Set-Cookie', `sid=${newId}; HttpOnly; SameSite=Lax; Path=/`);
  return session;
}

function cartView(session) {
  const items = [...session.cart].map(([id, quantity]) => {
    const product = PRODUCTS.find((p) => p.id === id);
    return { ...product, quantity, subtotal: product.price * quantity };
  });
  return { items, total: items.reduce((sum, item) => sum + item.subtotal, 0) };
}

async function readJson(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  try {
    return JSON.parse(body) ?? {};
  } catch {
    return {};
  }
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const send = (status, body) => {
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  };

  if (req.method === 'GET' && FILES[url.pathname]) {
    const [file, type] = FILES[url.pathname];
    res.setHeader('Content-Type', type);
    return res.end(await readFile(new URL(`public/${file}`, import.meta.url)));
  }

  const session = sessionFor(req, res);
  const route = `${req.method} ${url.pathname}`;

  if (route === 'POST /api/login') {
    const { email, password } = await readJson(req);
    if (email !== USER.email || password !== USER.password) {
      return send(401, { error: 'Email or password is incorrect.' });
    }
    session.signedIn = true;
    return send(200, { email });
  }
  if (!url.pathname.startsWith('/api/')) return send(404, { error: 'Not found' });
  if (!session.signedIn) return send(401, { error: 'Please sign in.' });

  switch (route) {
    case 'GET /api/products': {
      const search = (url.searchParams.get('q') ?? '').trim().toLowerCase();
      return send(200, PRODUCTS.filter((p) => p.name.toLowerCase().includes(search)));
    }
    case 'GET /api/cart':
      return send(200, cartView(session));
    case 'PUT /api/cart': {
      const { id, quantity } = await readJson(req);
      if (!PRODUCTS.some((p) => p.id === id) || !Number.isInteger(quantity) || quantity < 0 || quantity > 9) {
        return send(422, { error: 'Choose a quantity from 0 to 9.' });
      }
      if (quantity === 0) session.cart.delete(id);
      else session.cart.set(id, quantity);
      return send(200, cartView(session));
    }
    case 'GET /api/orders':
      return send(200, session.orders);
    case 'POST /api/orders': {
      const { name, card } = await readJson(req);
      if (session.cart.size === 0) return send(422, { error: 'Your cart is empty.' });
      if (!name?.trim() || !/^\d{16}$/.test(card ?? '')) {
        return send(422, { error: 'Enter your name and a 16-digit card number.' });
      }
      if (card === DECLINED_CARD) return send(402, { error: 'Your card was declined. Try another card.' });
      const order = { number: session.orders.length + 1, total: cartView(session).total };
      session.orders.push(order);
      session.cart.clear();
      return send(201, order);
    }
    default:
      return send(404, { error: 'Not found' });
  }
}

createServer((req, res) => {
  handle(req, res).catch(() => {
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Unexpected error' }));
  });
}).listen(PORT, '127.0.0.1', () => console.log(`Store running at http://127.0.0.1:${PORT}`));
