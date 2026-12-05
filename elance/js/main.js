/* Élance: site-eigen scripts. motion.js doet reveals, menu en actiebalk; reserveer-widget.js het reserveren. */
(function () {
  'use strict';

  /* ---------- live openstatus-chip ----------
     ma gesloten, di-vr 10.00-17.00, za 10.00-17.30, zo 12.00-18.00 (contactpagina en Google). */
  var UREN = { 0: [12, 18], 2: [10, 17], 3: [10, 17], 4: [10, 17], 5: [10, 17], 6: [10, 17.5] };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function tijd(u) { var h = Math.floor(u), m = Math.round((u - h) * 60); return String(h).padStart(2, '0') + '.' + String(m).padStart(2, '0'); }
  function openStatus() {
    var nu = new Date(), d = nu.getDay(), u = nu.getHours() + nu.getMinutes() / 60, v = UREN[d];
    if (v && u >= v[0] && u < v[1]) return { open: true, tekst: 'Nu open, tot ' + tijd(v[1]) + ' uur' };
    if (v && u < v[0]) return { open: false, tekst: 'Vandaag open vanaf ' + tijd(v[0]) + ' uur' };
    for (var i = 1; i <= 7; i++) { var w = (d + i) % 7; if (UREN[w]) return { open: false, tekst: 'Gesloten, ' + (i === 1 ? 'morgen' : DAGEN[w]) + ' open om ' + tijd(UREN[w][0]) }; }
    return { open: false, tekst: 'Di t/m vr 10.00-17.00, za 10.00-17.30, zo 12.00-18.00' };
  }
  document.querySelectorAll('[data-open-status]').forEach(function (chip) {
    var s = openStatus(); chip.textContent = s.tekst; chip.classList.add(s.open ? 'open' : 'dicht');
  });

  /* ---------- Mettafel-formulieren: groepsaanvraag en contact (fail-open: mailto zonder JavaScript) ---------- */
  document.querySelectorAll('form[data-mettafel]').forEach(function (form) {
    var soort = form.dataset.mettafel;
    var fout = form.querySelector('[data-fout]');
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (fout) { fout.hidden = true; fout.textContent = ''; }
      var velden = {};
      new FormData(form).forEach(function (v, k) { velden[k] = String(v).trim(); });
      velden.soort = soort;
      var knop = form.querySelector('button[type="submit"]');
      var label = knop ? knop.textContent : '';
      if (!velden.naam) return toon('Vul je naam in.');
      if (!velden.email && !velden.telefoon) return toon('Vul een e-mailadres of telefoonnummer in, anders kunnen we je niet bereiken.');
      if (velden.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(velden.email)) return toon('Controleer je e-mailadres.');
      if (!velden.bericht) velden.bericht = velden.wens || '(geen bericht)';
      if (knop) { knop.disabled = true; knop.textContent = 'Versturen...'; }
      try {
        var r = await fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(velden) });
        var j = await r.json();
        if (!j.ok) throw new Error(j.fout || 'onbekend');
        var bevestiging = form.parentElement.querySelector('[data-bevestiging]');
        if (bevestiging) {
          var nummer = bevestiging.querySelector('[data-nummer]');
          if (nummer) nummer.textContent = 'Aanvraag ' + j.id;
          form.hidden = true; bevestiging.hidden = false;
          bevestiging.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } catch (err) {
        toon('Versturen lukte niet (' + err.message + '). Mail ons dan op info@elanceboutiquecafe.nl.');
      }
      function toon(t) { if (fout) { fout.textContent = t; fout.hidden = false; } if (knop) { knop.disabled = false; knop.textContent = label; } }
    });
  });

  /* ---------- menukaart: op mobiel klapt elke groep dicht behalve de eerste (fail-open) ---------- */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('.kaart-groep').forEach(function (g, i) {
      g.classList.add('vouw');
      if (i > 0) g.querySelectorAll('details[open]').forEach(function (d) { d.removeAttribute('open'); });
    });
  }
  /* actieve categorie in de kaartnavigatie */
  var kaartLinks = document.querySelectorAll('.kaart-nav a');
  if (kaartLinks.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        kaartLinks.forEach(function (a) { a.classList.toggle('actief', a.getAttribute('href') === '#' + en.target.id); });
      });
    }, { rootMargin: '-40% 0px -55% 0px' });
    document.querySelectorAll('.kaart-groep[id]').forEach(function (g) { io.observe(g); });
  }

  /* actieve pagina in de navigatie */
  var pad = location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('.hoofdnav a:not(.knop), .mobiel-menu nav a').forEach(function (a) {
    if (a.getAttribute('href') === pad) a.setAttribute('aria-current', 'page');
  });
})();
