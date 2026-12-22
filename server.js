'use strict';
const http = require('http');
const crypto = require('crypto');
const feeds = require('./lib/feeds');
const store = require('./lib/store');
const { homePage, adminPage } = require('./lib/page');

const PORT = process.env.PORT || 3000;
const sessions = new Set();

function send(res, code, body, type) {
  res.writeHead(code, { 'Content-Type': type || 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function redirect(res, to, cookie) {
  const h = { Location: to };
  if (cookie) h['Set-Cookie'] = cookie;
  res.writeHead(302, h); res.end();
}
function body(req) {
  return new Promise((resolve) => {
    let d = '';
    req.on('data', (c) => { d += c; if (d.length > 100000) req.destroy(); });
    req.on('end', () => resolve(Object.fromEntries(new URLSearchParams(d))));
  });
}
function loggedIn(req) {
  const m = String(req.headers.cookie || '').match(/wnl_session=([a-f0-9]+)/);
  return !!(m && sessions.has(m[1]));
}
function newSession(res, to) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.add(token);
  redirect(res, to, 'wnl_session=' + token + '; HttpOnly; Path=/; Max-Age=28800; SameSite=Lax');
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const p = url.pathname;
    if (p === '/healthz') {
      const c = feeds.getCache();
      return send(res, 200, JSON.stringify({ ok: true, articles: c.articles.length, updated: c.updated, errors: c.errors }), 'application/json');
    }
    if (p === '/robots.txt') return send(res, 200, 'User-agent: *\nAllow: /\nDisallow: /admin\n', 'text/plain');
    if (p === '/sitemap.xml') {
      const host = req.headers.host || 'localhost';
      return send(res, 200, '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://' + host + '/</loc></url></urlset>', 'application/xml');
    }
    if (p === '/api/news') {
      const cat = url.searchParams.get('cat') || 'All';
      const q = (url.searchParams.get('q') || '').toLowerCase();
      let articles = store.data.articles.concat(feeds.getCache().articles);
      if (cat !== 'All') articles = articles.filter((a) => a.category === cat);
      if (q) articles = articles.filter((a) => (a.title + ' ' + a.summary).toLowerCase().includes(q));
      return send(res, 200, JSON.stringify({ updated: feeds.getCache().updated, articles: articles.slice(0, 100) }), 'application/json');
    }
    if (p === '/' && req.method === 'GET') { store.countView(); return send(res, 200, homePage()); }
    if (p === '/admin' && req.method === 'GET') return send(res, 200, adminPage(store, feeds.getCache(), loggedIn(req), url.searchParams.get('msg') || ''));
    if (p === '/admin/setup' && req.method === 'POST') {
      const f = await body(req);
      if (store.hasAdmin()) return redirect(res, '/admin');
      if (!f.username || !f.password || f.password.length < 8) return redirect(res, '/admin?msg=' + encodeURIComponent('Password must be at least 8 characters'));
      store.setAdmin(f.username.trim(), f.password);
      return newSession(res, '/admin');
    }
    if (p === '/admin/login' && req.method === 'POST') {
      const f = await body(req);
      if (store.checkAdmin((f.username || '').trim(), f.password || '')) return newSession(res, '/admin');
      return redirect(res, '/admin?msg=' + encodeURIComponent('Wrong login ID or password'));
    }
    if (p === '/admin/logout' && req.method === 'POST') {
      const m = String(req.headers.cookie || '').match(/wnl_session=([a-f0-9]+)/);
      if (m) sessions.delete(m[1]);
      return redirect(res, '/', 'wnl_session=; HttpOnly; Path=/; Max-Age=0');
    }
    if (p === '/admin/article' && req.method === 'POST') {
      if (!loggedIn(req)) return redirect(res, '/admin');
      const f = await body(req);
      if (f.title) {
        store.data.articles.unshift({
          title: f.title, summary: f.summary || '', category: f.category || 'World',
          source: 'World News Live', link: f.link || '/', published: new Date().toISOString(),
        });
        store.save();
      }
      return redirect(res, '/admin?msg=' + encodeURIComponent('Published'));
    }
    return send(res, 404, 'Not found', 'text/plain');
  } catch (e) {
    console.error(e);
    return send(res, 500, 'Server error', 'text/plain');
  }
});

feeds.refresh().then((c) => console.log('News loaded:', c.articles.length, 'articles')).catch((e) => console.error(e));
setInterval(() => feeds.refresh().catch((e) => console.error(e)), 60000);
server.listen(PORT, () => console.log('World News Live running on port ' + PORT));
