// Доступ к /admin — только после входа; формы админки проверяют токен
import { defineMiddleware } from 'astro:middleware';
import { cookieName, csrf, readSession } from './lib/auth';
import { isAdmin } from './lib/store';
import A from './data/admin.json';

// разделы только для администратора
const ADMIN_ONLY = ['/admin/users', '/admin/log'];

export const onRequest = defineMiddleware(async (ctx, next) => {
  const p = ctx.url.pathname;
  if (!p.startsWith('/admin') || ctx.isPrerendered) return next();
  const raw = ctx.cookies.get(cookieName)?.value;
  const user = readSession(raw);
  ctx.locals.user = user || '';
  ctx.locals.csrf = raw && user ? csrf(raw) : '';
  if (p.startsWith('/admin/login')) return next();
  if (!user) return ctx.redirect('/admin/login/');
  if (ADMIN_ONLY.some((x) => p.startsWith(x)) && !isAdmin(user)) return new Response(A.forbidden, { status: 403, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  if (ctx.request.method === 'POST') {
    const f = await ctx.request.clone().formData().catch(() => null);
    if (!f || f.get('csrf') !== ctx.locals.csrf) return new Response('Форма устарела. Обновите страницу.', { status: 403 });
  }
  const res = await next();
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  return res;
});
