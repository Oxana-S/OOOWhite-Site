// Общие функции страниц админки
import type { Item } from './store';
import { load } from './store';

const TZ = 'Europe/Moscow';
export const fmt = (iso: string) => new Date(iso).toLocaleString('ru-RU', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export const day = (iso: string) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: TZ });

export type Filter = { view: string; kind: string; status: string; q: string; from: string; to: string };
export function readFilter(u: URL): Filter {
  const g = (k: string) => (u.searchParams.get(k) || '').trim();
  return { view: g('view'), kind: g('kind'), status: g('status'), q: g('q'), from: g('from'), to: g('to') };
}
export function filterItems(f: Filter): Item[] {
  const q = f.q.toLowerCase();
  return load().items.filter((it) => {
    if (f.view === 'spam' ? it.kind !== 'spam' : it.kind === 'spam') return false;
    if (f.kind && it.kind !== f.kind) return false;
    if (f.status && it.status !== f.status) return false;
    if (f.from && day(it.at) < f.from) return false;
    if (f.to && day(it.at) > f.to) return false;
    if (q && ![it.name, it.company, it.contact, it.message, it.track].join(' ').toLowerCase().includes(q)) return false;
    return true;
  });
}
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
export const phoneHref = (s: string) => { const d = s.replace(/[^\d+]/g, ''); return d.replace(/\D/g, '').length >= 10 ? `tel:${d}` : ''; };

/** CSV для Excel: точка с запятой, BOM, кавычки */
export function csv(head: string[], rows: string[][]) {
  const q = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '﻿' + [head, ...rows].map((r) => r.map(q).join(';')).join('\r\n');
}
export const qs = (f: Partial<Filter>) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
