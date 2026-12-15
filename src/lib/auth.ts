// Вход в админку: пароли — scrypt, сессия — подписанная кука (секрет в DATA_DIR/secret.key)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DATA_DIR, load } from './store';

const COOKIE = 'uait_admin';
const DAYS = 14;

function secret() {
  const f = path.join(DATA_DIR, 'secret.key');
  try { return fs.readFileSync(f, 'utf8'); } catch {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const k = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(f, k, { mode: 0o600 }); return k;
  }
}
export function hash(pw: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pw, salt, 32).toString('hex')}`;
}
export function check(pw: string, h: string) {
  const [salt, key] = h.split(':'); if (!salt || !key) return false;
  const a = crypto.scryptSync(pw, salt, 32); const b = Buffer.from(key, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
const sign = (v: string) => crypto.createHmac('sha256', secret()).update(v).digest('hex');

export function makeSession(login: string) {
  const v = `${login}|${Date.now() + DAYS * 864e5}`;
  return `${Buffer.from(v).toString('base64url')}.${sign(v)}`;
}
export function readSession(cookie?: string): string | null {
  if (!cookie) return null;
  const [b, sig] = cookie.split('.'); if (!b || !sig) return null;
  const v = Buffer.from(b, 'base64url').toString();
  const good = sign(v);
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null;
  const [login, exp] = v.split('|');
  if (Date.now() > Number(exp)) return null;
  return load().users.find((u) => u.login === login) ? login : null;
}
/** защита форм от подделки: токен из сессии */
export const csrf = (cookie: string) => sign('csrf:' + cookie).slice(0, 32);
export const cookieName = COOKIE;
export const cookieOpts = (secure: boolean) => ({ path: '/admin', httpOnly: true, sameSite: 'strict' as const, secure, maxAge: DAYS * 86400 });
