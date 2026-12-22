'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const FILE = path.join(__dirname, '..', 'data.json');
let data = { admin: null, views: 0, viewsByDay: {}, articles: [] };
try { data = Object.assign(data, JSON.parse(fs.readFileSync(FILE, 'utf8'))); } catch (e) { /* first run */ }
function save() { try { fs.writeFileSync(FILE, JSON.stringify(data, null, 2)); } catch (e) { console.error('save failed', e.message); } }
function hash(password, salt) { return crypto.scryptSync(password, salt, 64).toString('hex'); }
function setAdmin(username, password) {
  const salt = crypto.randomBytes(16).toString('hex');
  data.admin = { username, salt, hash: hash(password, salt) };
  save();
}
function checkAdmin(username, password) {
  if (!data.admin || data.admin.username !== username) return false;
  const a = Buffer.from(hash(password, data.admin.salt));
  const b = Buffer.from(data.admin.hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function countView() {
  data.views += 1;
  const day = new Date().toISOString().slice(0, 10);
  data.viewsByDay[day] = (data.viewsByDay[day] || 0) + 1;
  save();
}
module.exports = {
  get data() { return data; },
  save, setAdmin, checkAdmin, countView,
  hasAdmin: () => !!data.admin,
};
