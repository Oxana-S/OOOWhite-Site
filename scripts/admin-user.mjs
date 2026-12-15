#!/usr/bin/env node
// Пользователь админки — из командной строки сервера (остальных добавляют в самой админке).
//   sudo -u ooowhite DATA_DIR=/var/lib/ooowhite node /opt/ooowhite/scripts/admin-user.mjs <логин> [имя]
// Пароль создаётся случайный и печатается один раз. Если логин есть — пароль меняется. Роль — администратор.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const [login, ...nameParts] = process.argv.slice(2);
if (!login) { console.error('usage: admin-user.mjs <login> [name]'); process.exit(1); }
const dir = process.env.DATA_DIR || path.resolve('data');
const file = path.join(dir, 'admin.json');
fs.mkdirSync(dir, { recursive: true });
let db = { items: [], subscribers: [], users: [], blocked: [], log: [], counters: {} };
try { db = { ...db, ...JSON.parse(fs.readFileSync(file, 'utf8')) }; } catch {}
const pw = crypto.randomBytes(9).toString('base64url');
const salt = crypto.randomBytes(16).toString('hex');
const h = `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
const u = db.users.find((x) => x.login === login.toLowerCase());
if (u) u.hash = h; else db.users.push({ login: login.toLowerCase(), name: nameParts.join(' '), hash: h, at: new Date().toISOString(), role: 'admin' });
fs.writeFileSync(file + '.tmp', JSON.stringify(db, null, 1)); fs.renameSync(file + '.tmp', file);
console.log(`Админка: https://ooowhite.ru/admin/   логин: ${login.toLowerCase()}   пароль: ${pw}`);
