/* Restaurant Benjamin: site-eigen gedrag bovenop motion.js.
   - live openstatus-chip (fail-open: zonder script staat de vaste regel)
   - de gangenlijn: markers lichten op per sectie en kleuren mee met licht of donker
   - lange lijsten (menukaart, tafelkaart, vragen) op mobiel dichtklappen
   - contactformulier naar /api/aanvraag met nette bevestiging */
(function () {
  'use strict';

  /* ---------- Openstatus ----------
     wo t/m za 12.00-21.00, zo 12.00-17.00, ma en di gesloten (opgave eigenaar). */
  var TIJDEN = { 0: [12, 17], 3: [12, 21], 4: [12, 21], 5: [12, 21], 6: [12, 21] };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function uur(u) { return String(u).padStart(2, '0') + '.00'; }
  function status() {
    var nu = new Date();
    var d = nu.getDay();
    var h = nu.getHours() + nu.getMinutes() / 60;
    var t = TIJDEN[d];
    if (t && h >= t[0] && h < t[1]) return { open: true, tekst: 'Nu geopend, tot ' + uur(t[1]) + ' uur' };
    if (t && h < t[0]) return { open: false, tekst: 'Vandaag geopend vanaf ' + uur(t[0]) + ' uur' };
    for (var i = 1; i <= 7; i++) {
      var v = (d + i) % 7;
      if (TIJDEN[v]) return { open: false, tekst: (i === 1 ? 'Morgen' : DAGEN[v].charAt(0).toUpperCase() + DAGEN[v].slice(1)) + ' weer open vanaf ' + uur(TIJDEN[v][0]) + ' uur' };
    }
    return null;
  }
  document.querySelectorAll('[data-open-status]').forEach(function (el) {
    var s = status();
    if (!s) return;
    el.innerHTML = '<span class="stip' + (s.open ? '' : ' dicht') + '" aria-hidden="true"></span>' + s.tekst;
  });

  /* ---------- Gangenlijn ---------- */
  var lijn = document.querySelector('[data-gangenlijn]');
  if (lijn) {
    var links = [].slice.call(lijn.querySelectorAll('a'));
    var doelen = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var bezig = false;
    function stand() {
      bezig = false;
      var midden = window.innerHeight * 0.45;
      var actief = 0;
      doelen.forEach(function (sec, i) { if (sec && sec.getBoundingClientRect().top <= midden) actief = i; });
      links.forEach(function (a, i) { a.classList.toggle('actief', i === actief); });
      var sec = doelen[actief];
      lijn.classList.toggle('op-licht', !!(sec && /\blicht\b|\blicht-2\b/.test(sec.className)));
    }
    var vraag = function () { if (!bezig) { bezig = true; requestAnimationFrame(stand); } };
    window.addEventListener('scroll', vraag, { passive: true });
    window.addEventListener('resize', vraag, { passive: true });
    stand();
  }

  /* ---------- Lange lijsten op mobiel dichtklappen ----------
     De details staan open in de HTML (fail-open, zoekmachines zien alles);
     op een telefoon klapt alles behalve de eerste dicht. */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('[data-vouw-mobiel]').forEach(function (groep) {
      [].slice.call(groep.querySelectorAll('details')).forEach(function (d, i) { if (i > 0) d.open = false; });
    });
  }

  /* ---------- Contactformulier ---------- */
  var form = document.querySelector('[data-contactformulier]');
  if (form) {
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var foutEl = form.querySelector('[data-fout]');
      foutEl.hidden = true;
      var naam = form.naam.value.trim();
      var bericht = form.bericht.value.trim();
      var contact = form.telefoon.value.trim() || form.email.value.trim();
      if (!naam || !bericht) { foutEl.textContent = 'Vul je naam en je bericht in.'; foutEl.hidden = false; return; }
      if (!contact) { foutEl.textContent = 'Vul een telefoonnummer of e-mailadres in, anders kunnen we niet antwoorden.'; foutEl.hidden = false; return; }
      var knop = form.querySelector('button[type="submit"]');
      knop.disabled = true; knop.textContent = 'Versturen...';
      try {
        var r = await fetch('/api/aanvraag', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            naam: naam, telefoon: form.telefoon.value.trim(), email: form.email.value.trim(),
            onderwerp: form.onderwerp.value, personen: form.personen.value.trim(), datum: form.datum.value, bericht: bericht,
          }),
        });
        var j = await r.json();
        if (!j.ok) throw new Error(j.fout || '?');
        form.hidden = true;
        var klaar = document.querySelector('[data-contact-klaar]');
        klaar.querySelector('[data-nummer]').textContent = 'Bericht ' + j.id;
        klaar.hidden = false;
        klaar.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } catch (err) {
        foutEl.textContent = 'Versturen lukte niet (' + err.message + '). Probeer het zo nog eens, of mail naar info@benjamin-denbosch.nl.';
        foutEl.hidden = false;
        knop.disabled = false; knop.textContent = 'Verstuur bericht';
      }
    });
  }

  /* ---------- Zoeken in de tafelkaart ---------- */
  var zoek = document.querySelector('[data-kaart-zoek]');
  if (zoek) {
    var regels = [].slice.call(document.querySelectorAll('[data-kaart-regel]'));
    var groepen = [].slice.call(document.querySelectorAll('[data-kaart-groep]'));
    var leeg = document.querySelector('[data-kaart-leeg]');
    zoek.addEventListener('input', function () {
      var q = zoek.value.trim().toLowerCase();
      regels.forEach(function (r) { r.hidden = !!q && r.textContent.toLowerCase().indexOf(q) === -1; });
      var totaal = 0;
      groepen.forEach(function (g) {
        var n = g.querySelectorAll('[data-kaart-regel]:not([hidden])').length;
        g.hidden = n === 0;
        if (q) g.open = true;
        totaal += n;
      });
      if (leeg) leeg.hidden = totaal > 0;
    });
  }
})();
