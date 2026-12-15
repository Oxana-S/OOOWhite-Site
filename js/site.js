/* ООО «УАЙТ» — отправка форм (заявка, школа, подписка). Тексты — в site.json (#uait-forms). */
(function () {
  'use strict';
  var T = JSON.parse(document.getElementById('uait-forms').textContent);
  function send(url, body, msg, ok) {
    msg.textContent = T.sending;
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw r.status; msg.textContent = ok; return true; })
      .catch(function () { msg.textContent = T.error; return false; });
  }
  [].forEach.call(document.querySelectorAll('.js-form'), function (f) {
    var msg = f.querySelector('.js-form-msg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = { kind: f.dataset.kind, page: location.pathname };
      [].forEach.call(f.elements, function (el) { if (!el.name) return; b[el.name] = el.type === 'checkbox' ? (el.checked ? 'on' : '') : el.value; });
      if (!b.name || !b.contact) { msg.textContent = T.needFields; return; }
      if (b.consent !== 'on') { msg.textContent = T.needConsent; return; }
      send('/api/request', b, msg, T.success).then(function (ok) { if (ok) f.reset(); });
    });
  });
  [].forEach.call(document.querySelectorAll('.js-sub'), function (f) {
    var msg = f.querySelector('.js-form-msg');
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var b = { email: f.elements.email.value, website: f.elements.website.value, consent: f.elements.consent.checked ? 'on' : '' };
      if (b.consent !== 'on') { msg.textContent = T.needConsent; return; }
      send('/api/subscribe', b, msg, T.nl.success).then(function (ok) { if (ok) f.reset(); else msg.textContent = T.nl.error; });
    });
  });
})();
/* Видео на той же странице: кнопка [data-video] открывает окно с плеером */
(function () {
  'use strict';
  var box = document.querySelector('.vbox'); if (!box || !box.showModal) return;
  var v = box.querySelector('video');
  function close() { v.pause(); box.close(); }
  [].forEach.call(document.querySelectorAll('[data-video]'), function (b) {
    b.addEventListener('click', function () { if (v.getAttribute('src') !== b.dataset.video) v.src = b.dataset.video; box.showModal(); v.play().catch(function () {}); });
  });
  box.querySelector('.vbox__x').addEventListener('click', close);
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  box.addEventListener('close', function () { v.pause(); });
})();
