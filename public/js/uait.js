/* =========================================================
   ООО «УАЙТ» — поведение страниц (дизайн v4)
   Всё подключается через data-атрибуты в вёрстке, текстов здесь нет.
   Звук: если у элемента есть data-src — играет запись (волна по
   настоящему звуку через Web Audio). Если data-src пустой — в макете
   говорит голос браузера (только для показа дизайна).
   ========================================================= */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ICON_PLAY = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 2.5v11l9-5.5z"/></svg>';
  var ICON_PAUSE = '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>';

  /* ---------- волны: полосы рисуются один раз по зерну ---------- */
  function seeded(seed) { var x = seed * 9301 + 49297; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  $$('[data-bars]').forEach(function (el) {
    var n = +el.dataset.bars, rnd = seeded(+(el.dataset.seed || 1)), min = +(el.dataset.min || 5), max = +(el.dataset.max || 32), html = '';
    for (var i = 0; i < n; i++) html += '<i style="height:' + Math.round(min + rnd() * (max - min)) + 'px"></i>';
    el.innerHTML = html;
  });

  /* ---------- звук: одна дорожка на страницу ---------- */
  var Sound = (function () {
    var ctx, analyser, data, cur = null;
    function stop() { if (!cur) return; var c = cur; cur = null; if (c.audio) { c.audio.pause(); } if (c.timer) clearInterval(c.timer); if (window.speechSynthesis) speechSynthesis.cancel(); c.onEnd && c.onEnd(); }
    function level() {
      if (!cur) return 0;
      if (cur.audio && analyser && cur.wired) { analyser.getByteFrequencyData(data); var s = 0; for (var i = 2; i < 40; i++) s += data[i]; return Math.min(1, s / (38 * 180)); }
      var t = performance.now() / 1000; return .45 + .55 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 2.1 + 1));
    }
    function time() { if (!cur) return 0; if (cur.audio) return cur.audio.currentTime; return (performance.now() - cur.t0) / 1000; }
    function play(o) {
      stop();
      cur = { onEnd: o.onEnd, onWord: o.onWord, t0: performance.now() };
      var me = cur;
      if (o.src) {
        var a = new Audio(o.src); a.crossOrigin = 'anonymous'; me.audio = a;
        try {
          ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
          if (!analyser) { analyser = ctx.createAnalyser(); analyser.fftSize = 256; data = new Uint8Array(analyser.frequencyBinCount); analyser.connect(ctx.destination); }
          ctx.createMediaElementSource(a).connect(analyser); me.wired = true; ctx.resume();
        } catch (e) { me.wired = false; }
        a.onended = function () { if (cur === me) { cur = null; me.onEnd && me.onEnd(); } };
        a.play();
        return me;
      }
      /* показ дизайна: голос браузера, иначе — по таймеру */
      var ss = window.speechSynthesis, ru = ss && ss.getVoices().filter(function (v) { return /^ru/i.test(v.lang); })[0];
      var words = o.words || 1, step = 380 / (o.rate || 1);
      function byTimer() { var k = 0; me.onWord && me.onWord(0); me.timer = setInterval(function () { k++; if (k >= words) { clearInterval(me.timer); if (cur === me) { cur = null; me.onEnd && me.onEnd(); } } else me.onWord && me.onWord(k); }, step); }
      if (ss && ru && o.text) {
        var u = new SpeechSynthesisUtterance(o.text), got = false; u.voice = ru; u.lang = 'ru-RU'; u.rate = o.rate || 1; u.pitch = o.pitch || 1;
        u.onboundary = function (e) { got = true; me.onWord && me.onWord(e.charIndex, true); };
        u.onend = function () { if (cur === me) { cur = null; me.onEnd && me.onEnd(); } };
        ss.speak(u); setTimeout(function () { if (!got && cur === me && ss.speaking === false) byTimer(); }, 900);
      } else byTimer();
      return me;
    }
    return { play: play, stop: stop, level: level, time: time, active: function () { return cur; } };
  })();
  if (window.speechSynthesis) speechSynthesis.getVoices();

  /* ---------- общий цикл анимации ---------- */
  var tickers = [];
  function loop(now) { var t = now / 1000; tickers.forEach(function (f) { f(t); }); requestAnimationFrame(loop); }
  requestAnimationFrame(loop);

  /* ---------- шапка ---------- */
  var hdr = $('.hdr');
  if (hdr) {
    var solid = function () { hdr.classList.toggle('is-solid', window.scrollY > 24); };
    solid(); window.addEventListener('scroll', solid, { passive: true });
    var mb = $('.hdr__menu'), mn = $('.mnav');
    if (mb && mn) mb.addEventListener('click', function () { var o = mn.classList.toggle('is-open'); mb.setAttribute('aria-expanded', o); document.body.style.overflow = o ? 'hidden' : ''; });
  }

  /* ---------- появление при прокрутке ---------- */
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }); }, { rootMargin: '0px 0px -8% 0px' });
    $$('.rv').forEach(function (el) { io.observe(el); });
  } else $$('.rv').forEach(function (el) { el.classList.add('in'); });

  /* ---------- 1. Говорящий заголовок ---------- */
  var hero = $('[data-speak]');
  if (hero) (function () {
    var h1 = $('h1', hero), btn = $('[data-speak-play]', hero), lbl = $('[data-speak-label]', hero), ico = $('.play__i', hero);
    var wave = $('.hero__wave', hero), bars = [], N = 34, playing = false, voice = $('.voice[aria-pressed="true"]', hero);
    for (var i = 0; i < N; i++) { var b = document.createElement('i'); wave.appendChild(b); bars.push(b); }
    var words = function () { return $$('.w', h1); };
    function mark(k) { words().forEach(function (w, i) { w.classList.toggle('said', i < k); w.classList.toggle('now', i === k); }); }
    function state(on) { playing = on; hero.classList.toggle('is-playing', on); lbl.textContent = on ? lbl.dataset.stop : lbl.dataset.play; ico.innerHTML = on ? ICON_PAUSE : ICON_PLAY; }
    function plain() { return words().map(function (w) { return w.textContent; }).join(' '); }
    function start(src, timings) {
      Sound.stop(); mark(-1); state(true);
      var ws = words(), starts = [], pos = 0; ws.forEach(function (w) { starts.push(pos); pos += w.textContent.length + 1; });
      Sound.play({
        src: src, text: plain(), words: ws.length, rate: +(voice && voice.dataset.rate || 1), pitch: +(voice && voice.dataset.pitch || 1),
        onWord: function (k, isChar) { if (isChar) { var j = 0; starts.forEach(function (s, i) { if (s <= k) j = i; }); k = j; } mark(k); },
        onEnd: function () { mark(ws.length); state(false); }
      });
      if (src && timings) { var me = Sound.active(); var f = function () { if (Sound.active() !== me) return; var t = Sound.time(), k = -1; timings.forEach(function (s, i) { if (t >= s) k = i; }); mark(k); requestAnimationFrame(f); }; f(); }
    }
    function playVoice() { var t = voice && voice.dataset.timings ? JSON.parse(voice.dataset.timings) : null; start(voice && voice.dataset.src, t); }
    btn.addEventListener('click', function () { if (playing) { Sound.stop(); state(false); } else playVoice(); });
    $$('.voice', hero).forEach(function (v) { v.addEventListener('click', function () { $$('.voice', hero).forEach(function (x) { x.setAttribute('aria-pressed', 'false'); }); v.setAttribute('aria-pressed', 'true'); voice = v; if (h1.dataset.custom) restore(); playVoice(); }); });
    var original = h1.innerHTML;
    function restore() { h1.innerHTML = original; delete h1.dataset.custom; }
    var own = $('[data-own]', hero);
    if (own) own.addEventListener('submit', function (e) {
      e.preventDefault(); var txt = own.elements[0].value.trim().slice(0, 120); if (!txt) return;
      h1.innerHTML = txt.split(/\s+/).map(function (w) { return '<span class="w">' + w.replace(/[<>&]/g, '') + '</span>'; }).join(' '); h1.dataset.custom = '1';
      var ep = own.dataset.endpoint;
      if (ep) { fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: txt, voice: voice && voice.dataset.voice }) }).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { start(URL.createObjectURL(b)); }).catch(function () { restore(); var n = $('.hero__note', hero); if (n && own.dataset.busy) n.textContent = own.dataset.busy; }); }
      else start(null);
    });
    tickers.push(function (t) {
      if (reduce && !playing) t = 0;
      var lv = playing ? Sound.level() : .08;
      for (var i = 0; i < N; i++) {
        var env = Math.sin(Math.PI * (i + .5) / N), n = playing ? .45 + .55 * Math.abs(Math.sin(t * 9 + i * 1.7) * Math.cos(t * 3.3 + i * .6)) : .6 + .4 * Math.sin(t * 1.4 + i * .45);
        bars[i].style.height = Math.max(8, Math.round((wave.clientHeight * .88) * env * n * (reduce ? .3 : lv))) + 'px';
      }
    });
  })();

  /* ---------- 2. Одно слово — два смысла ---------- */
  var duel = $('[data-duel]');
  if (duel) (function () {
    var tabs = $$('.pair', duel), sides = $$('.duel__side', duel), active = null;
    function show(p) { tabs.forEach(function (t) { t.setAttribute('aria-selected', t.dataset.pair === p); }); sides.forEach(function (s) { s.hidden = s.dataset.pair !== p; s.classList.remove('on'); }); Sound.stop(); }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.pair); }); });
    sides.forEach(function (s) {
      s.addEventListener('click', function () {
        /* повторное нажатие на звучащую фразу — остановить */
        if (active === s && Sound.active()) { Sound.stop(); return; }
        sides.forEach(function (x) { x.classList.toggle('on', x === s); x.classList.remove('drop'); });
        void s.offsetWidth; s.classList.add('drop');
        var ib = $('.ibtn', s);
        Sound.play({ src: s.dataset.src, text: s.dataset.text, words: 6, onEnd: function () { ib.innerHTML = ICON_PLAY; if (active === s) active = null; } });
        active = s; ib.innerHTML = ICON_PAUSE;
      });
    });
    show(tabs[0].dataset.pair);
    tickers.push(function (t) { sides.forEach(function (s) { $$('.wave i', s).forEach(function (b, j) { var on = s === active && Sound.active(); b.style.height = Math.round(on ? 6 + 34 * Sound.level() * Math.abs(Math.sin(t * 8 + j * .9)) : 5 + 4 * Math.abs(Math.sin(j * .7))) + 'px'; }); }); });
  })();

  /* ---------- 3. Пульт возможностей ---------- */
  var chs = $$('.ch');
  if (chs.length) (function () {
    var playing = null;
    function on(c) { chs.forEach(function (x) { x.classList.toggle('on', x === c); }); }
    chs.forEach(function (c) {
      c.addEventListener('mouseenter', function () { if (!playing) on(c); });
      c.addEventListener('click', function () {
        on(c); var btn = $('.ibtn', c);
        if (playing === c) { Sound.stop(); return; }
        chs.forEach(function (x) { $('.ibtn', x).innerHTML = ICON_PLAY; });
        btn.innerHTML = ICON_PAUSE; playing = c;
        Sound.play({ src: c.dataset.src, text: c.dataset.text, words: 5, onEnd: function () { btn.innerHTML = ICON_PLAY; if (playing === c) playing = null; } });
      });
    });
    on(chs[0]);
    tickers.push(function (t) { chs.forEach(function (c) { var live = c === playing && Sound.active(); $$('.wave i', c).forEach(function (b, j) { var base = +(b.dataset.h || (b.dataset.h = parseFloat(b.style.height))); b.style.height = Math.round(live ? base * (.5 + .9 * Math.abs(Math.sin(t * 6 + j * .8))) : base) + 'px'; }); }); });
  })();

  /* ---------- 4. Плееры с волной ---------- */
  $$('.player').forEach(function (p) {
    var btn = $('.player__btn', p), bars = $$('.wave i', p), time = $('[data-time]', p), dur = +(p.dataset.dur || 0), me = null;
    function fmt(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
    if (time) time.textContent = fmt(dur);
    btn.addEventListener('click', function () {
      if (me && Sound.active() === me) { Sound.stop(); return; }
      btn.innerHTML = ICON_PAUSE;
      me = Sound.play({ src: p.dataset.src, text: p.dataset.text, words: 12, onEnd: function () { btn.innerHTML = ICON_PLAY; bars.forEach(function (b) { b.classList.remove('on'); }); if (time) time.textContent = fmt(dur); } });
    });
    tickers.push(function () { if (!me || Sound.active() !== me) return; var d = (me.audio && me.audio.duration) || dur || 5, k = Sound.time() / d; bars.forEach(function (b, i) { b.classList.toggle('on', i / bars.length <= k); }); if (time) time.textContent = fmt(Sound.time()); });
  });

  /* ---------- 5. Как мы растём: указатель идёт с прокруткой ---------- */
  var tl = $('[data-track]');
  if (tl) (function () {
    var track = $('.track', tl), head = $('.track__head', tl), evs = $$('.ev', tl), bars = $$('.track i', tl), N = bars.length;
    function upd() {
      var r = tl.getBoundingClientRect(), vh = window.innerHeight, p = (vh * .8 - r.top) / (r.height + vh * .3);
      p = Math.max(0, Math.min(1, p)); var k = Math.floor(p * N);
      if (head) head.style.left = (p * 100) + '%';
      bars.forEach(function (b, i) { b.classList.toggle('past', i <= k); });
      evs.forEach(function (e) { e.classList.toggle('on', +e.dataset.at <= k); });
    }
    if (window.matchMedia('(max-width: 960px)').matches) { evs.forEach(function (e) { e.classList.add('on'); }); bars.forEach(function (b) { b.classList.add('past'); }); return; }
    upd(); window.addEventListener('scroll', upd, { passive: true }); window.addEventListener('resize', upd);
  })();

  /* ---------- 6. Позвонить ИИ-администратору ---------- */
  var call = $('[data-call]');
  if (call) (function () {
    var btn = $('.call__btn', call), st = $('[data-call-title]', call), sub = $('[data-call-sub]', call), say = $('.call__say', call), bars = $$('.call__wave i', call);
    var T = JSON.parse(call.dataset.texts), live = false, talk = false, timers = [], sec = 0, clock;
    var ICON_PHONE = btn.innerHTML, ICON_END = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    function clear() { timers.forEach(clearTimeout); timers = []; clearInterval(clock); }
    function type(s, cb) { talk = true; var k = 0; say.textContent = ''; (function step() { if (!live) return; say.textContent = s.slice(0, ++k); if (k < s.length) timers.push(setTimeout(step, 30)); else { talk = false; timers.push(setTimeout(cb, 700)); } })(); }
    function start() {
      /* На сайте здесь запускается голосовой виджет Доброслова: window.UAIT_CALL(call) */
      if (typeof window.UAIT_CALL === 'function') { window.UAIT_CALL(call); return; }
      live = true; call.classList.add('is-live'); btn.innerHTML = ICON_END; btn.setAttribute('aria-label', T.end);
      st.textContent = T.connecting; sub.textContent = '';
      timers.push(setTimeout(function () {
        st.textContent = T.who; sec = 0; sub.textContent = T.live + ' · 0:00';
        clock = setInterval(function () { sec++; sub.textContent = T.live + ' · ' + Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }, 1000);
        var n = 0; (function next() { if (n < T.lines.length) type(T.lines[n++], next); })();
      }, 1100));
    }
    function end() { live = false; talk = false; clear(); call.classList.remove('is-live'); btn.innerHTML = ICON_PHONE; btn.setAttribute('aria-label', T.idle); st.textContent = T.idle; sub.textContent = T.hint; say.textContent = ''; }
    btn.addEventListener('click', function () { live ? end() : start(); });
    tickers.push(function (t) { bars.forEach(function (b, i) { var env = Math.sin(Math.PI * (i + .5) / bars.length); b.style.height = Math.round(talk ? 8 + 46 * env * (.4 + .6 * Math.abs(Math.sin(t * 9 + i * 1.3) * Math.cos(t * 2.7 + i * .4))) : live ? 6 + 6 * env * Math.abs(Math.sin(t * 2 + i)) : 6) + 'px'; }); });
  })();

  /* ---------- 7. Скопировать ---------- */
  $$('[data-copy]').forEach(function (b) {
    var tip = b.dataset.tip;
    b.addEventListener('click', function (e) { e.preventDefault(); if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy); b.dataset.tip = b.dataset.done || tip; setTimeout(function () { b.dataset.tip = tip; }, 1600); });
  });
})();
