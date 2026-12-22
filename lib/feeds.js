'use strict';
const FEEDS = [
  { cat: 'World', src: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
  { cat: 'World', src: 'NYT', url: 'https://rss.nytimes.com/services/xml/rss/nyt/World.xml' },
  { cat: 'World', src: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
  { cat: 'Middle East', src: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/middle_east/rss.xml' },
  { cat: 'India', src: 'BBC News', url: 'https://feeds.bbci.co.uk/news/world/asia/india/rss.xml' },
  { cat: 'Business', src: 'BBC News', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { cat: 'Technology', src: 'BBC News', url: 'https://feeds.bbci.co.uk/news/technology/rss.xml' },
  { cat: 'Sport', src: 'BBC Sport', url: 'https://feeds.bbci.co.uk/sport/rss.xml' },
];
const CATEGORIES = ['World', 'Middle East', 'India', 'Business', 'Technology', 'Sport'];

function decode(s) {
  return String(s || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ').trim();
}
function tag(block, name) {
  const m = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i'));
  return m ? decode(m[1]) : '';
}
function parseRss(xml, feed) {
  const items = [];
  const blocks = String(xml).match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  for (const b of blocks.slice(0, 40)) {
    const title = tag(b, 'title');
    const link = tag(b, 'link');
    if (!title || !link) continue;
    const date = tag(b, 'pubDate') || tag(b, 'dc:date');
    const ts = date ? Date.parse(date) : NaN;
    items.push({
      title, link,
      summary: tag(b, 'description').slice(0, 300),
      source: feed.src, category: feed.cat,
      published: Number.isNaN(ts) ? new Date().toISOString() : new Date(ts).toISOString(),
    });
  }
  return items;
}
let cache = { articles: [], updated: null, errors: [] };
async function refresh() {
  const results = await Promise.allSettled(FEEDS.map(async (f) => {
    const r = await fetch(f.url, { headers: { 'User-Agent': 'WorldNewsLive/1.0' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error(f.src + ' ' + f.cat + ' HTTP ' + r.status);
    return parseRss(await r.text(), f);
  }));
  const seen = new Set(); const articles = []; const errors = [];
  results.forEach((r, i) => {
    if (r.status === 'fulfilled') {
      for (const a of r.value) {
        const key = a.title.toLowerCase();
        if (!seen.has(key)) { seen.add(key); articles.push(a); }
      }
    } else errors.push(FEEDS[i].src + ' ' + FEEDS[i].cat + ': ' + r.reason.message);
  });
  articles.sort((a, b) => Date.parse(b.published) - Date.parse(a.published));
  if (articles.length) cache = { articles, updated: new Date().toISOString(), errors };
  else cache.errors = errors;
  return cache;
}
module.exports = { FEEDS, CATEGORIES, refresh, getCache: () => cache };
