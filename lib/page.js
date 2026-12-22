'use strict';
const { CATEGORIES } = require('./feeds');
function esc(s) { return String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function homePage() {
  const tabs = ['All'].concat(CATEGORIES).map((c, i) =>
    '<button class="tab' + (i === 0 ? ' on' : '') + '" data-cat="' + esc(c) + '">' + esc(c) + '</button>').join('');
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>World News Live — Breaking World News, Updated Every Minute</title>
<meta name="description" content="World News Live: breaking world, Middle East, India, business, technology and sport news, updated every minute from trusted sources.">
<meta name="google-site-verification" content="aEF4BrgxP8iwykulvInmCtqydH-m3llejQmC_cImIrk">
<meta name="robots" content="index,follow">
<meta property="og:title" content="World News Live"><meta property="og:type" content="website">
<meta property="og:description" content="Breaking world news, updated every minute.">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"NewsMediaOrganization","name":"World News Live"}</script>
<style>
body{margin:0;font-family:Georgia,serif;background:#0f0f12;color:#f2f2f2}
header{text-align:center;padding:28px 16px 10px}h1{font-size:clamp(34px,7vw,64px);margin:6px 0}
.tag{font-style:italic;color:#bbb}.live{background:#d92323;color:#fff;border-radius:6px;padding:4px 10px;font-family:Arial;font-weight:bold}
.bar{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:14px}
.tab,.bar input{background:#1c1c22;color:#eee;border:1px solid #444;border-radius:8px;padding:9px 14px;font-size:15px}
.tab.on{background:#fff;color:#111}
.ticker{background:#d92323;color:#fff;overflow:hidden;white-space:nowrap;font-family:Arial;padding:8px 0}
.ticker span{display:inline-block;padding-left:100%;animation:tick 60s linear infinite}
@keyframes tick{to{transform:translateX(-100%)}}
main{max-width:900px;margin:auto;padding:16px}
.card{border:1px solid #333;border-radius:12px;padding:16px;margin:12px 0;background:#16161c}
.card a{color:#fff;text-decoration:none}.card h2{margin:4px 0;font-size:22px}
.meta{color:#e33;font-family:Arial;font-size:12px;text-transform:uppercase;letter-spacing:1px}
.sum{color:#ccc}footer{text-align:center;color:#888;padding:24px;font-family:Arial;font-size:13px}
footer a{color:#aaa}
</style></head><body>
<header><div id="date"></div><h1>World News Live</h1>
<p class="tag">Breaking world news, updated every minute</p>
<p><span class="live">● LIVE</span> <span id="updated"></span></p></header>
<div class="ticker"><span id="ticker">Loading latest headlines…</span></div>
<nav class="bar">${tabs}<input id="q" type="search" placeholder="Search news"></nav>
<main id="news"><p>Loading real news…</p></main>
<footer>World News Live · Sources: BBC News, Al Jazeera, NYT · <a href="/admin">Admin</a></footer>
<script>
let cat='All';
const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('date').textContent=new Date().toDateString().toUpperCase();
async function load(){
  const q=document.getElementById('q').value.trim();
  const r=await fetch('/api/news?cat='+encodeURIComponent(cat)+'&q='+encodeURIComponent(q));
  const d=await r.json();
  document.getElementById('updated').textContent=d.updated?('Updated '+new Date(d.updated).toLocaleTimeString()):'';
  document.getElementById('ticker').textContent=d.articles.slice(0,12).map(a=>a.title).join('   •   ');
  document.getElementById('news').innerHTML=d.articles.length?d.articles.map(a=>
    '<article class="card"><div class="meta">'+esc(a.category)+' · '+esc(a.source)+' · '+new Date(a.published).toLocaleString()+'</div>'+
    '<h2><a href="'+esc(a.link)+'" target="_blank" rel="noopener">'+esc(a.title)+'</a></h2>'+
    (a.summary?'<p class="sum">'+esc(a.summary)+'</p>':'')+'</article>').join('')
    :'<p>No news found.</p>';
}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{document.querySelectorAll('.tab').forEach(x=>x.classList.remove('on'));b.classList.add('on');cat=b.dataset.cat;load();});
document.getElementById('q').addEventListener('input',load);
load();setInterval(load,60000);
</script></body></html>`;
}

function adminPage(store, cache, loggedIn, msg) {
  const head = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta name="google-site-verification" content="aEF4BrgxP8iwykulvInmCtqydH-m3llejQmC_cImIrk">' +
    '<meta name="robots" content="noindex"><title>Admin — World News Live</title>' +
    '<style>body{font-family:Arial;background:#0f0f12;color:#eee;max-width:700px;margin:auto;padding:24px}' +
    'input,textarea,select{width:100%;padding:10px;margin:6px 0 14px;border-radius:8px;border:1px solid #444;background:#1c1c22;color:#eee;box-sizing:border-box}' +
    'button{background:#d92323;color:#fff;border:0;border-radius:8px;padding:11px 18px;font-weight:bold;cursor:pointer}' +
    '.card{border:1px solid #333;border-radius:12px;padding:16px;margin:14px 0}a{color:#9cf}</style></head><body>' +
    '<h1>World News Live — Admin</h1>' + (msg ? '<p>' + esc(msg) + '</p>' : '');
  if (!store.hasAdmin()) {
    return head + '<div class="card"><h2>Set your login &amp; password</h2>' +
      '<form method="post" action="/admin/setup"><label>Login ID<input name="username" required></label>' +
      '<label>Password (min 8 characters)<input name="password" type="password" minlength="8" required></label>' +
      '<button>Set my login &amp; password</button></form></div></body></html>';
  }
  if (!loggedIn) {
    return head + '<div class="card"><h2>Admin login</h2>' +
      '<form method="post" action="/admin/login"><label>Login ID<input name="username" required></label>' +
      '<label>Password<input name="password" type="password" required></label>' +
      '<button>Log in</button></form></div><p><a href="/">← Back to news</a></p></body></html>';
  }
  const days = Object.entries(store.data.viewsByDay).sort().slice(-7)
    .map(([d, n]) => esc(d) + ': ' + n).join('<br>') || 'No views yet';
  const cats = CATEGORIES.map((c) => '<option>' + esc(c) + '</option>').join('');
  return head +
    '<div class="card"><h2>📊 Analytics</h2><p>Total views: <b>' + store.data.views + '</b></p><p>' + days + '</p>' +
    '<p>Articles loaded: ' + cache.articles.length + '<br>Last updated: ' + esc(cache.updated || 'never') +
    (cache.errors.length ? '<br>Feed errors: ' + esc(cache.errors.join('; ')) : '<br>All feeds OK') + '</p></div>' +
    '<div class="card"><h2>Publish your own news</h2><form method="post" action="/admin/article">' +
    '<label>Headline<input name="title" required></label><label>Summary<textarea name="summary"></textarea></label>' +
    '<label>Category<select name="category">' + cats + '</select></label>' +
    '<label>Link (optional)<input name="link" placeholder="https://"></label><button>Publish</button></form></div>' +
    '<form method="post" action="/admin/logout"><button>🔒 Lock / Log out</button></form>' +
    '<p><a href="/">← Back to news</a></p></body></html>';
}
module.exports = { homePage, adminPage, esc };
