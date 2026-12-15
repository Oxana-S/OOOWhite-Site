import type { APIRoute } from 'astro';
import site from '../../data/site.json';
import { clean, mail, save, tooMany } from '../../lib/inbox';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return new Response('bad', { status: 400 }); }
  if (clean(b.website)) return new Response('ok'); // ловушка для ботов
  if (b.consent !== 'on') return new Response('consent', { status: 400 });
  const kind = b.kind === 'school' ? 'school' : 'request';
  const rec = {
    kind, name: clean(b.name, 200), company: clean(b.company, 200), contact: clean(b.contact, 200),
    track: clean(b.track, 200), message: clean(b.message), page: clean(b.page, 200),
  };
  if (!rec.name || !rec.contact) return new Response('required', { status: 400 });
  if (tooMany(clientAddress || 'x')) return new Response('slow down', { status: 429 });
  save('requests.jsonl', rec);
  const F = site.forms[kind];
  const lines: [string, string][] = F.fields
    .map((f) => [f.label, rec[f.name as keyof typeof rec] || ''] as [string, string])
    .filter(([, v]) => v);
  lines.push([site.mail.pageLabel, rec.page]);
  try { await mail(F.subject, lines); }
  catch (e) { console.error('mail error', e); }
  return new Response('ok');
};
