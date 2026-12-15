// Выгрузка в Excel (CSV с разделителем «;» — открывается в Excel без настройки)
import type { APIRoute } from 'astro';
import A from '../../data/admin.json';
import { csv, day, filterItems, fmt, readFilter } from '../../lib/admin';
import { load, logAction } from '../../lib/store';
export const prerender = false;
export const GET: APIRoute = ({ url, locals }) => {
  const type = url.searchParams.get('type');
  const K = A.kinds as Record<string, string>, S = A.statuses as Record<string, string>;
  const users = Object.fromEntries(load().users.map((u) => [u.login, u.name || u.login]));
  let body = '', name = '';
  if (type === 'subscribers') {
    body = csv(A.csv.subscribers, load().subscribers.map((s) => [s.email, fmt(s.at), s.active ? A.subscribers.active : A.subscribers.off]));
    name = 'podpischiki';
  } else {
    body = csv(A.csv.items, filterItems(readFilter(url)).map((x) => [fmt(x.at), K[x.kind], S[x.status], users[x.owner] || '', x.name, x.company, x.contact, x.track, x.message, x.page]));
    name = 'obrashcheniya';
  }
  logAction(locals.user, 'export', type || 'items');
  return new Response(body, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${name}-${day(new Date().toISOString())}.csv"` } });
};
