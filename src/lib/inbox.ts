// Письма с сайта (если настроен SMTP) и ограничение частоты запросов
import nodemailer from 'nodemailer';

const hits = new Map<string, number[]>();

export function tooMany(ip: string, limit = 5, windowMs = 10 * 60 * 1000): boolean {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  return list.length > limit;
}

export const smtpReady = () => { const { SMTP_HOST, SMTP_USER, SMTP_PASS } = process.env; return !!(SMTP_HOST && SMTP_USER && SMTP_PASS); };
function transport() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  return nodemailer.createTransport({ host: SMTP_HOST, port: Number(SMTP_PORT || 465), secure: Number(SMTP_PORT || 465) === 465, auth: { user: SMTP_USER, pass: SMTP_PASS } });
}
/** уведомление команде */
export async function mail(subject: string, lines: [string, string][]) {
  if (!smtpReady() || !process.env.MAIL_TO) return false;
  const text = lines.map(([k, v]) => `${k}: ${v}`).join('\n');
  await transport().sendMail({ from: process.env.SMTP_USER, to: process.env.MAIL_TO, subject, text });
  return true;
}
/** ответ клиенту из админки */
export async function reply(to: string, subject: string, text: string) {
  if (!smtpReady()) throw new Error('smtp');
  await transport().sendMail({ from: process.env.SMTP_USER, to, replyTo: process.env.MAIL_TO || process.env.SMTP_USER, subject, text });
}

export const clean = (v: unknown, max = 2000) => String(v ?? '').trim().slice(0, max);
