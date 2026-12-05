/* Biab And More: site-eigen gedrag. Alles fail-open: zonder dit script staat alle inhoud er gewoon. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* jaartal in de footer */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- live openstatus ----------
     Openingstijden van biabandmore.nl. Zonder script staat er de vaste regel. */
  var TIJDEN = { 2: ['09:00', '19:00'], 3: ['09:00', '19:00'], 4: ['09:00', '20:00'], 5: ['09:00', '17:00'], 6: ['10:00', '16:30'] };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var mooi = function (t) { return t.replace(':', '.'); };
  var min = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
  function openStatus() {
    var nu = new Date(), dag = nu.getDay(), m = nu.getHours() * 60 + nu.getMinutes(), t = TIJDEN[dag];
    if (t && m >= min(t[0]) && m < min(t[1])) return { open: true, tekst: 'Nu open, tot ' + mooi(t[1]) + ' uur' };
    if (t && m < min(t[0])) return { open: false, tekst: 'Vandaag open vanaf ' + mooi(t[0]) + ' uur' };
    for (var i = 1; i <= 7; i++) {
      var d = (dag + i) % 7;
      if (TIJDEN[d]) return { open: false, tekst: 'Nu gesloten, ' + (i === 1 ? 'morgen' : DAGEN[d]) + ' open vanaf ' + mooi(TIJDEN[d][0]) };
    }
    return null;
  }
  var s = openStatus();
  if (s) document.querySelectorAll('[data-openstatus]').forEach(function (el) {
    el.innerHTML = '<span class="stip' + (s.open ? '' : ' dicht') + '" aria-hidden="true"></span> ' + s.tekst;
  });
  /* vandaag markeren in tabellen met openingstijden */
  document.querySelectorAll('[data-dag="' + new Date().getDay() + '"]').forEach(function (li) { li.classList.add('vandaag'); });

  /* ---------- video's die pas laden en spelen als ze in beeld zijn ---------- */
  var lui = [].slice.call(document.querySelectorAll('video[data-lui]'));
  if (lui.length && 'IntersectionObserver' in window && !kalm) {
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { if (v.preload === 'none') { v.preload = 'auto'; v.load(); } var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { rootMargin: '120px 0px' });
    lui.forEach(function (v) { v.removeAttribute('autoplay'); io.observe(v); });
  } else if (kalm) {
    lui.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });
  }
  /* de hero-film staat stil bij minder beweging; de poster blijft staan */
  if (kalm) document.querySelectorAll('[data-hero-beeld]').forEach(function (v) { if (v.pause) { v.removeAttribute('autoplay'); v.pause(); } });

  /* ---------- film met afspeelknop ---------- */
  document.querySelectorAll('[data-film]').forEach(function (kader) {
    var v = kader.querySelector('video'), knop = kader.querySelector('[data-speel]');
    if (!v || !knop) return;
    v.removeAttribute('controls');
    knop.addEventListener('click', function () {
      knop.hidden = true; v.controls = true; v.preload = 'auto';
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
    v.addEventListener('ended', function () { knop.hidden = false; v.controls = false; });
  });

  /* ---------- carrousel-pijlen voor reviews (mobiel) ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var blok = rij.parentElement;
    var stap = function (r) { var k = rij.firstElementChild; rij.scrollBy({ left: r * (k ? k.getBoundingClientRect().width + 16 : 300), behavior: kalm ? 'auto' : 'smooth' }); };
    var v = blok.querySelector('[data-vorige]'), n = blok.querySelector('[data-volgende]');
    if (v) v.addEventListener('click', function () { stap(-1); });
    if (n) n.addEventListener('click', function () { stap(1); });
  });

  /* ---------- lange lijsten op mobiel dichtklappen (in de HTML staan ze open) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }

  /* ---------- contactformulier ---------- */
  var form = document.querySelector('[data-contactform]');
  if (form && typeof fetch === 'function') {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fouten = 0;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var wrap = veld.closest('.veld'); if (!wrap) return;
        var ok = veld.value.trim().length > 1 && (veld.type !== 'email' || !veld.value || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(veld.value));
        wrap.classList.toggle('mis', !ok); var f = wrap.querySelector('.fout'); if (f) f.hidden = ok; if (!ok) fouten++;
      });
      if (fouten) return;
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      var knop = form.querySelector('button[type="submit"]'); knop.disabled = true;
      var melding = document.querySelector('[data-contactmelding]');
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout);
          form.hidden = true;
          melding.className = 'melding ok'; melding.hidden = false;
          melding.textContent = 'Dank je! Je bericht is binnen. Senna reageert zelf, via WhatsApp of mail.';
        })
        .catch(function (err) {
          knop.disabled = false; melding.className = 'melding'; melding.hidden = false;
          melding.textContent = (err && err.message) || 'Versturen lukte niet. App Senna gerust via 06 37448927.';
        });
    });
  }
})();
