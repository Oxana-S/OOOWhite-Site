import type { APIRoute } from 'astro';
import site from '../../data/site.json';
import { clean, mail, tooMany } from '../../lib/inbox';
import { isBlocked, subscribe } from '../../lib/store';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return new Response('bad', { status: 400 }); }
  const ip = request.headers.get('x-real-ip') || clientAddress || '';
  if (clean(b.website) || isBlocked(ip)) return new Response('ok');
  if (b.consent !== 'on') return new Response('consent', { status: 400 });
  const email = clean(b.email, 200).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return new Response('email', { status: 400 });
  if (tooMany(ip || 'x')) return new Response('slow down', { status: 429 });
  subscribe(email);
  try { await mail(site.mail.subscribeSubject, [[site.mail.emailLabel, email]]); } catch (e) { console.error('mail error', e); }
  return new Response('ok');
};
