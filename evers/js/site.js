/* site.js: de eigen onderdelen van Evers Kassasystemen.
   Het toetsenbord-e in de hero, carrouselknoppen en het demoformulier. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Het e van toetsen: af en toe slaat iemand een bedrag aan ---------- */
  var toetsen = [].slice.call(document.querySelectorAll('.toets:not(.leeg)'));
  if (toetsen.length && !kalm) {
    var zichtbaar = true;
    var hero = document.querySelector('.hero');
    if (hero && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { zichtbaar = e[0].isIntersecting; }).observe(hero);
    }
    var druk = function () {
      if (zichtbaar && !document.hidden) {
        var aantal = 1 + Math.floor(Math.random() * 3);
        for (var i = 0; i < aantal; i++) {
          (function (t, vertraging) {
            setTimeout(function () {
              t.classList.add('druk');
              setTimeout(function () { t.classList.remove('druk'); }, 160);
            }, vertraging);
          })(toetsen[Math.floor(Math.random() * toetsen.length)], i * 190);
        }
      }
      setTimeout(druk, 1100 + Math.random() * 900);
    };
    setTimeout(druk, 2600);
  }

  /* ---------- Carrouselknoppen ---------- */
  var rij = document.querySelector('[data-carrousel]');
  if (rij) {
    var schuif = function (r) {
      var kaart = rij.firstElementChild;
      var breedte = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: r * breedte, behavior: kalm ? 'auto' : 'smooth' });
    };
    var v = document.querySelector('[data-vorige]'), n = document.querySelector('[data-volgende]');
    if (v) v.addEventListener('click', function () { schuif(-1); });
    if (n) n.addEventListener('click', function () { schuif(1); });
  }

  /* ---------- Lange lijsten op mobiel inklappen (alle open in de HTML) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }

  /* ---------- Jaartal ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Terugbelverzoek (powered by Mettafel) ---------- */
  var form = document.querySelector('form[data-aanvraag]');
  if (form) {
    var bevestiging = document.querySelector('[data-bevestiging]');
    var melding = form.querySelector('[data-melding]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var fout = veld.closest('.veld') && veld.closest('.veld').querySelector('.fout');
        var leeg = !veld.value.trim();
        var mailFout = veld.type === 'email' && veld.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(veld.value);
        if (fout) fout.hidden = !(leeg || mailFout);
        if (leeg || mailFout) { if (ok) veld.focus(); ok = false; veld.setAttribute('aria-invalid', 'true'); }
        else veld.removeAttribute('aria-invalid');
      });
      if (!ok) return;
      var data = {};
      new FormData(form).forEach(function (waarde, sleutel) { data[sleutel] = waarde; });
      var knop = form.querySelector('[type="submit"]');
      knop.disabled = true;
      fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); })
        .then(function (antwoord) {
          form.hidden = true;
          if (bevestiging) {
            var nr = bevestiging.querySelector('[data-nummer]');
            if (nr && antwoord && antwoord.id) nr.textContent = antwoord.id;
            bevestiging.hidden = false;
            bevestiging.focus();
          }
        })
        .catch(function () {
          knop.disabled = false;
          if (melding) melding.hidden = false;
        });
    });
  }
})();
