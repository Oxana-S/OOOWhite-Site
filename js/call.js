/* ООО «УАЙТ» — звонок ИИ-администратору на странице «Контакты».
   uait.js вызывает window.UAIT_CALL(el) вместо имитации.
   Настройки (#uait-call): src — скрипт виджета Доброслова, agent — код ИИ-сотрудника «Администратор УАЙТ»,
   fallback — куда вести, пока виджета нет: демо-звонок Доброслова (site.json → nav.cta.href), в новой вкладке. */
(function () {
  'use strict';
  var cfg = JSON.parse(document.getElementById('uait-call').textContent);
  function toForm() { var w = document.getElementById('write'); if (w) w.scrollIntoView({ behavior: 'smooth' }); var i = w && w.querySelector('input'); if (i) setTimeout(function () { i.focus({ preventScroll: true }); }, 600); }
  function set(el, title, sub, live) {
    var T = JSON.parse(el.dataset.texts);
    el.querySelector('[data-call-title]').textContent = title != null ? title : T.idle;
    el.querySelector('[data-call-sub]').textContent = sub != null ? sub : T.hint;
    el.classList.toggle('is-live', !!live);
  }
  var loaded = null;
  function load() {
    if (loaded) return loaded;
    loaded = new Promise(function (ok, bad) { var s = document.createElement('script'); s.src = cfg.src; s.async = true; s.onload = ok; s.onerror = bad; document.head.appendChild(s); });
    return loaded;
  }
  window.UAIT_CALL = function (el) {
    var T = JSON.parse(el.dataset.texts);
    if (!cfg.src) { window.open(cfg.fallback, '_blank', 'noopener'); return; }
    if (el.classList.contains('is-live')) { if (window.DobroslovWidget && window.DobroslovWidget.stop) window.DobroslovWidget.stop(); set(el); return; }
    set(el, T.connecting, '', true);
    var mic = navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? navigator.mediaDevices.getUserMedia({ audio: true }) : Promise.reject();
    mic.then(function (st) {
      st.getTracks().forEach(function (t) { t.stop(); });
      return load();
    }, function () { throw 'mic'; }).then(function () {
      /* Запуск виджета Доброслова. Имя объекта и событий — по коду встраивания от агента Доброслова. */
      var W = window.DobroslovWidget;
      W.start({
        agent: cfg.agent,
        onState: function (s) { if (s === 'live') set(el, T.who, T.live, true); if (s === 'ended') set(el); },
        onText: function (t) { var say = el.querySelector('.call__say'); if (say) say.textContent = t; }
      });
    }).catch(function (e) {
      if (e === 'mic') { set(el, T.noMic, T.noMicSub, false); setTimeout(toForm, 900); }
      else { set(el); toForm(); }
    });
  };
})();
