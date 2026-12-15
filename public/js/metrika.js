/* Яндекс Метрика — включается только после согласия посетителя (152-ФЗ). Номер счётчика — PUBLIC_YANDEX_METRIKA_ID при сборке. */
(function () {
  'use strict';
  var bar = document.querySelector('.consent-bar'); if (!bar) return;
  var id = +bar.dataset.metrika, KEY = 'uait-consent', v = null;
  try { v = localStorage.getItem(KEY); } catch (e) {}
  function load() {
    (function (m, e, t, r, i, k, a) { m[i] = m[i] || function () { (m[i].a = m[i].a || []).push(arguments); }; m[i].l = 1 * new Date(); k = e.createElement(t); a = e.getElementsByTagName(t)[0]; k.async = 1; k.src = r; a.parentNode.insertBefore(k, a); })(window, document, 'script', 'https://mc.yandex.ru/metrika/tag.js', 'ym');
    window.ym(id, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, webvisor: false });
  }
  if (v === 'yes') return load();
  if (v === 'no') return;
  bar.hidden = false;
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('[data-consent]'); if (!b) return;
    try { localStorage.setItem(KEY, b.dataset.consent); } catch (err) {}
    bar.hidden = true; if (b.dataset.consent === 'yes') load();
  });
})();
