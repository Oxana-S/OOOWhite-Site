#!/usr/bin/env python3
"""Записи сайта из Golosar TTS — одной командой.

  python3 scripts/audio.py            # сделать недостающие записи
  python3 scripts/audio.py --force    # переделать все
  python3 scripts/audio.py --only hero

Что делает:
  1. Озвучивает заголовок главной тремя голосами (src/data/site.json → home.hero) и кладёт mp3 в public/audio/hero/.
     Блоки home.duel и home.tech озвучиваются, только если они есть в site.json.
  2. Для заголовка считает время начала каждого слова (Whisper) → data-timings.
  3. Записывает пути, тайминги и длительности обратно в site.json.
Ударение в тексте (у`чим) передаётся в Golosar TTS знаком U+0301.
Если модель произносит слово неверно, текст для озвучки задаётся отдельно, а на сайте остаётся правильное написание:
  заголовок — home.hero.ttsText (например, «машыны», чтобы не звучало «мащины»),
  строка «Что мы умеем» — поле say у строки.
Адрес озвучки: GOLOSAR_TTS_URL (по умолчанию — открытая демо-озвучка golosar.tech).
Нужно: ffmpeg, pip install faster-whisper.
"""
import json, os, subprocess, sys, time, urllib.request
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(ROOT, 'src/data/site.json')
PUB = os.path.join(ROOT, 'public')
URL = os.environ.get('GOLOSAR_TTS_URL', 'https://golosar.tech/api/demo-tts')
FORCE = '--force' in sys.argv
ONLY = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None

def tts_text(s): return s.replace('`', '́').replace('‑', '-')

def tts(text, voice, out_wav):
    body = json.dumps({'text': text, 'voice': voice, 'locale': 'ru'}).encode()
    for k in range(6):
        try:
            req = urllib.request.Request(URL, body, {'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=90) as r: data = r.read()
            if len(data) > 1000: open(out_wav, 'wb').write(data); return
        except Exception as e: print('  повтор', k + 1, e)
        time.sleep(4 + 4 * k)
    raise SystemExit('Golosar TTS не ответил: ' + text)

def to_mp3(wavs, out):
    if len(wavs) == 1: args = ['-i', wavs[0]]
    else:  # два голоса подряд с паузой 0,4 с
        args = sum([['-i', w] for w in wavs], []) + ['-filter_complex', f"[0]apad=pad_dur=0.4[a];[a][1]concat=n=2:v=0:a=1"]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *args, '-ac', '1', '-ar', '24000', '-b:a', '96k', out], check=True)

def dur(p): return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout)

_model = None
def timings(mp3, words):
    """начало каждого слова заголовка (слова — через пробел, как <span class="w">)"""
    global _model
    from faster_whisper import WhisperModel
    _model = _model or WhisperModel('small', device='cpu', compute_type='int8')
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp3, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout
    segs, _ = _model.transcribe(np.frombuffer(raw, np.int16).astype(np.float32) / 32768, language='ru', word_timestamps=True)
    norm = lambda s: ''.join(ch for ch in s.lower().replace('ё', 'е') if ch.isalpha())
    heard = [(w.start, norm(w.word)) for s in segs for w in s.words]
    # склеиваем распознанные куски по буквам и ищем начало каждого слова заголовка
    starts, pos = [], 0
    letters = ''.join(h for _, h in heard)
    idx = []
    for t, h in heard: idx += [t] * len(h)
    for w in words:
        n = norm(w)
        if not n: starts.append(None); continue
        k = letters.find(n[:3], pos)
        if k < 0: k = pos
        starts.append(round(float(idx[min(k, len(idx) - 1)]), 2)); pos = k + len(n)
    # знак без букв (тире) — время следующего слова
    for i in range(len(starts) - 1, -1, -1):
        if starts[i] is None: starts[i] = starts[i + 1] if i + 1 < len(starts) else starts[i - 1]
    return starts

S = json.load(open(SITE)); H = S['home']; tmp = '/tmp/uait-audio'; os.makedirs(tmp, exist_ok=True)
jobs = []  # (группа, объект, текст, голоса, файл)
if ONLY in (None, 'hero'):
    for i, v in enumerate(H['hero']['voices']):
        jobs.append(('hero', v, H['hero'].get('ttsText', H['hero']['title']), [v['tts']], f'audio/hero/{v["code"]}.mp3'))
if ONLY in (None, 'stress') and 'duel' in H:
    for p in H['duel']['pairs']:
        for j, s in enumerate(p['sides']):
            jobs.append(('stress', s, f"{s['ctx']} {s['word']}.", [H['duel']['tts']], f"audio/stress/{p['key']}{j + 1}.mp3"))
if ONLY in (None, 'tech') and 'tech' in H:
    for i, t in enumerate(H['tech']['items']):
        vs = t['tts'] if isinstance(t['tts'], list) else [t['tts']]
        text = t.get('say') or (f"{t['title']}. {t['text']}." if len(vs) == 1 else t['title'] + '.')
        jobs.append(('tech', t, text, vs, f'audio/tech/{i + 1:02d}.mp3'))

for g, obj, text, voices, rel in jobs:
    out = os.path.join(PUB, rel); os.makedirs(os.path.dirname(out), exist_ok=True)
    if FORCE or not os.path.exists(out):
        print('озвучка', rel, '—', text.replace('`', ''))
        wavs = []
        for k, v in enumerate(voices):
            w = f'{tmp}/{os.path.basename(rel)}.{k}.wav'; tts(tts_text(text), v, w); wavs.append(w); time.sleep(2)
        to_mp3(wavs, out)
    obj['src'] = '/' + rel
    if g == 'hero' and (FORCE or not obj.get('timings')):
        obj['timings'] = timings(out, H['hero']['title'].split(' '))
        print('  тайминги', obj['timings'])
    if g == 'hero': obj['dur'] = round(dur(out), 2)

for s in H['core']['samples']:
    f = os.path.join(PUB, s['src'].lstrip('/'))
    if os.path.exists(f): s['dur'] = round(dur(f))

json.dump(S, open(SITE, 'w'), ensure_ascii=False, indent=2); open(SITE, 'a').write('\n')
print('готово: site.json обновлён')
