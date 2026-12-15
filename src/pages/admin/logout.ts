import type { APIRoute } from 'astro';
import { cookieName } from '../../lib/auth';
import { logAction } from '../../lib/store';
export const prerender = false;
export const GET: APIRoute = ({ cookies, redirect, locals }) => {
  if (locals.user) logAction(locals.user, 'logout');
  cookies.delete(cookieName, { path: '/admin' });
  return redirect('/admin/login/');
};
