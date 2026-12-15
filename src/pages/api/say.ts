// «Своя фраза»: текст посетителя → Golosar TTS → звук. До 120 знаков, не больше 5 озвучек за 10 минут с адреса.
import type { APIRoute } from 'astro';
import site from '../../data/site.json';
import { clean, tooMany } from '../../lib/inbox';
import { count } from '../../lib/store';

export const prerender = false;

export const POST: APIRoute = async ({ request, clientAddress }) => {
  let b: Record<string, unknown>;
  try { b = await request.json(); } catch { return new Response('bad', { status: 400 }); }
  const text = clean(b.text, site.home.hero.own.max);
  if (!text) return new Response('empty', { status: 400 });
  if (tooMany('say:' + (clientAddress || 'x'))) return new Response('slow down', { status: 429 });
  const v = site.home.hero.voices.find((x) => x.code === b.voice) || site.home.hero.voices[0];
  const url = process.env.GOLOSAR_API_URL || 'https://golosar.tech/api/demo-tts';
  const key = process.env.GOLOSAR_API_KEY;
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: `Bearer ${key}` } : {}) },
      body: JSON.stringify({ text, voice: v.tts, locale: site.tts.locale }),
      signal: AbortSignal.timeout(60000),
    });
    if (!r.ok) return new Response('tts', { status: 502 });
    count('say');
    return new Response(await r.arrayBuffer(), { headers: { 'Content-Type': r.headers.get('content-type') || 'audio/wav', 'Cache-Control': 'no-store' } });
  } catch (e) {
    console.error('tts error', e);
    return new Response('tts', { status: 502 });
  }
};
