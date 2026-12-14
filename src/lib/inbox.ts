// Приём заявок и подписок: запись в файл + письмо на почту (если настроен SMTP)
import fs from 'node:fs';
import path from 'node:path';
import nodemailer from 'nodemailer';

const DATA_DIR = process.env.DATA_DIR || path.resolve('data');
const hits = new Map<string, number[]>();

export function tooMany(ip: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > limit;
}

export function save(file: string, record: Record<string, unknown>) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.appendFileSync(path.join(DATA_DIR, file), JSON.stringify({ at: new Date().toISOString(), ...record }) + '\n');
}

export async function mail(subject: string, lines: [string, string][]) {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_TO } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS || !MAIL_TO) return false;
  const t = nodemailer.createTransport({
    host: SMTP_HOST, port: Number(SMTP_PORT || 465), secure: Number(SMTP_PORT || 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });
  const text = lines.map(([k, v]) => `${k}: ${v}`).join('\n');
  await t.sendMail({ from: SMTP_USER, to: MAIL_TO, subject, text });
  return true;
}

export const clean = (v: unknown, max = 2000) => String(v ?? '').trim().slice(0, max);
