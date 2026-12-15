// Хранилище админки: обращения, подписчики, пользователи, блокировки, журнал.
// Файлы JSON в DATA_DIR, запись атомарная (временный файл + переименование). Сайт небольшой — базы данных не нужно.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const DATA_DIR = process.env.DATA_DIR || path.resolve('data');

export type Event = { at: string; by: string; type: string; text?: string };
export type Item = {
  id: string; at: string; kind: 'request' | 'school' | 'call' | 'spam'; was?: string;
  status: 'new' | 'work' | 'answered' | 'closed'; owner: string;
  name: string; company: string; contact: string; track: string; message: string; page: string; ip: string;
  events: Event[];
};
export type Subscriber = { email: string; at: string; active: boolean };
export type User = { login: string; name: string; hash: string; at: string; role?: 'admin' | 'manager' };
/** роль пользователя; у старых записей без роли — администратор */
export const roleOf = (u?: User) => (u?.role === 'manager' ? 'manager' : 'admin');
export const isAdmin = (login: string) => roleOf(load().users.find((u) => u.login === login)) === 'admin';
type Db = { items: Item[]; subscribers: Subscriber[]; users: User[]; blocked: string[]; log: Event[]; counters: Record<string, Record<string, number>> };

const FILE = () => path.join(DATA_DIR, 'admin.json');
let db: Db | null = null;
let seen = 0; // время изменения файла при последнем чтении — если файл поменяли снаружи (scripts/admin-user.mjs), перечитываем
const mtime = () => { try { return fs.statSync(FILE()).mtimeMs; } catch { return 0; } };

function empty(): Db { return { items: [], subscribers: [], users: [], blocked: [], log: [], counters: {} }; }

// перенос старых записей (requests.jsonl, subscribers.jsonl) при первом запуске
function migrate(d: Db) {
  const read = (f: string) => { try { return fs.readFileSync(path.join(DATA_DIR, f), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); } catch { return []; } };
  for (const r of read('requests.jsonl')) d.items.push(newItem(r.kind === 'school' ? 'school' : 'request', r, r.at));
  for (const s of read('subscribers.jsonl')) if (!d.subscribers.find((x) => x.email === s.email)) d.subscribers.push({ email: s.email, at: s.at, active: true });
}

export function load(): Db {
  if (db && mtime() === seen) return db;
  try { db = { ...empty(), ...JSON.parse(fs.readFileSync(FILE(), 'utf8')) }; seen = mtime(); }
  catch { db = empty(); migrate(db); save(); }
  return db!;
}

export function save() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = FILE() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(db, null, 1));
  fs.renameSync(tmp, FILE());
  seen = mtime();
}

const s = (v: unknown, max = 2000) => String(v ?? '').trim().slice(0, max);

function newItem(kind: Item['kind'], r: Record<string, unknown>, at?: string): Item {
  const when = (at as string) || new Date().toISOString();
  return {
    id: crypto.randomBytes(5).toString('hex'), at: when, kind, status: 'new', owner: '',
    name: s(r.name, 200), company: s(r.company, 200), contact: s(r.contact, 200), track: s(r.track, 200),
    message: s(r.message, 5000), page: s(r.page, 200), ip: s(r.ip, 64),
    events: [{ at: when, by: '', type: 'created' }],
  };
}

export function addItem(kind: Item['kind'], r: Record<string, unknown>) {
  const d = load(); const it = newItem(kind, r); d.items.unshift(it); save(); return it;
}
export function getItem(id: string) { return load().items.find((x) => x.id === id); }
export function event(it: Item, by: string, type: string, text = '') {
  const e = { at: new Date().toISOString(), by, type, text };
  it.events.push(e); logAction(by, type, `${it.id}${text ? ' · ' + text : ''}`, false); save();
}
export function logAction(by: string, type: string, text = '', write = true) {
  const d = load(); d.log.unshift({ at: new Date().toISOString(), by, type, text }); d.log = d.log.slice(0, 5000); if (write) save();
}

export function subscribe(email: string) {
  const d = load(); const x = d.subscribers.find((v) => v.email === email);
  if (x) x.active = true; else d.subscribers.unshift({ email, at: new Date().toISOString(), active: true });
  save();
}

export const isBlocked = (ip: string) => !!ip && load().blocked.includes(ip);
export function setBlocked(ip: string, on: boolean) {
  const d = load(); d.blocked = d.blocked.filter((x) => x !== ip); if (on && ip) d.blocked.push(ip); save();
}

/** счётчики по дням: count('say') */
export function count(name: string) {
  const d = load(); const day = new Date().toISOString().slice(0, 10);
  d.counters[name] = d.counters[name] || {}; d.counters[name][day] = (d.counters[name][day] || 0) + 1; save();
}
