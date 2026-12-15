import type { APIRoute } from 'astro';
import site from '../../data/site.json';
import { clean, mail, tooMany } from '../../lib/inbox';
import { addItem, isBlocked } from '../../lib/store';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return new Response('bad', { status: 400 }); }
  const ip = request.headers.get('x-real-ip') || clientAddress || '';
  const kind = b.kind === 'school' ? 'school' : 'request';
  const rec = { ...b, ip, page: clean(b.page, 200) };
  if (clean(b.website)) { addItem('spam', { ...rec, track: kind }); return new Response('ok'); } // ловушка для ботов → в «Спам»
  if (isBlocked(ip)) return new Response('ok');
  if (b.consent !== 'on') return new Response('consent', { status: 400 });
  if (!clean(b.name) || !clean(b.contact)) return new Response('required', { status: 400 });
  if (tooMany(ip || 'x')) return new Response('slow down', { status: 429 });
  const it = addItem(kind, rec);
  const F = site.forms[kind];
  const lines: [string, string][] = F.fields
    .map((f) => [f.label, it[f.name as 'name'] || ''] as [string, string])
    .filter(([, v]) => v);
  lines.push([site.mail.pageLabel, it.page], ['Админка', `${site.site.url}/admin/${it.id}/`]);
  try { await mail(F.subject, lines); } catch (e) { console.error('mail error', e); }
  return new Response('ok');
};
