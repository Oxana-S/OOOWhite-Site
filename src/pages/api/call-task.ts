// Задача из разговора с ИИ-администратором: сюда её присылает Доброслов (заголовок Authorization: Bearer CALL_TASK_TOKEN).
// Тело JSON: { name, contact, company?, message }
import type { APIRoute } from 'astro';
import site from '../../data/site.json';
import { clean, mail } from '../../lib/inbox';
import { addItem } from '../../lib/store';

export const prerender = false;

export const POST: APIRoute = async ({ request }) => {
  const token = process.env.CALL_TASK_TOKEN;
  if (!token || request.headers.get('authorization') !== `Bearer ${token}`) return new Response('forbidden', { status: 403 });
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return new Response('bad', { status: 400 }); }
  const it = addItem('call', { ...b, page: '/kontakty/' });
  try { await mail(site.mail.callSubject, [['Имя', it.name], ['Контакт', it.contact], ['Задача', it.message || '—'], ['Админка', `${site.site.url}/admin/${it.id}/`]]); } catch (e) { console.error('mail error', e); }
  return Response.json({ ok: true, id: it.id });
};
