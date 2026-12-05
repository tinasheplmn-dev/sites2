/* BTREAT cadeaubon-bestelflow, powered by Mettafel.
   De bezoeker kiest een bedrag (chips 25/50/75/100 of een vrij bedrag tussen 10 en 150 euro),
   van wie, voor wie, een optionele boodschap en het e-mailadres waar de bon naartoe mag.
   Praat met server.js:  POST /api/cadeaubon  ->  geeft een bonnummer terug (C-2026-xxxx).
   Fail-open: zonder JavaScript blijft .cadeau-zonder staan (nette tekst met bel- en appknop),
   en de interactieve flow verschijnt alleen als dit script zonder fout opstart. */
(function () {
  'use strict';

  var app = document.querySelector('[data-cadeau]');
  var form = document.querySelector('[data-cadeauform]');
  var zonder = document.querySelector('.cadeau-zonder');
  if (!app || !form) return;

  /* de flow onthullen en de fail-open-tekst weghalen */
  app.style.display = 'block';
  if (zonder) zonder.style.display = 'none';

  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (sel) { return app.querySelector(sel); };
  var $$ = function (sel) { return [].slice.call(app.querySelectorAll(sel)); };

  var klaarEl = $('[data-cadeau-klaar]');
  var vrijWrap = $('[data-vrijbedrag]');
  var vrijInput = form.vrij;
  var chips = $$('input[name="bedrag"]');

  function toonVrij(aan) {
    if (vrijWrap) vrijWrap.hidden = !aan;
    if (aan && vrijInput) { try { vrijInput.focus(); } catch (e) {} }
  }

  function gekozenBedrag() {
    var gekozen = null;
    chips.forEach(function (r) { if (r.checked) gekozen = r.value; });
    if (gekozen === null) return null;             /* niets gekozen */
    if (gekozen === 'vrij') {
      var ruw = (vrijInput && vrijInput.value || '').replace(/\D/g, '');
      if (!ruw) return NaN;
      return parseInt(ruw, 10);
    }
    return parseInt(gekozen, 10);
  }

  function fout(veld, tekst) {
    var p = form.querySelector('[data-fout="' + veld + '"]');
    if (p) { p.textContent = tekst || ''; p.hidden = !tekst; }
    var wrap;
    if (veld === 'bedrag') wrap = app.querySelector('.cadeau-vak');
    else { var inp = form.querySelector('[name="' + veld + '"]'); wrap = inp ? inp.closest('.cadeau-veld') : null; }
    if (wrap) wrap.classList.toggle('mis', !!tekst);
  }

  chips.forEach(function (r) {
    r.addEventListener('change', function () {
      toonVrij(r.checked && r.value === 'vrij');
      fout('bedrag', null);
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    fout('algemeen', null);

    var bedrag = gekozenBedrag();
    var van = form.van.value.trim();
    var voor = form.voor.value.trim();
    var boodschap = form.boodschap.value.trim();
    var email = form.email.value.trim();
    var ok = true;

    if (bedrag === null) { fout('bedrag', 'Kies eerst een bedrag.'); ok = false; }
    else if (Number.isNaN(bedrag) || bedrag < 10 || bedrag > 150) { fout('bedrag', 'Kies een bedrag tussen 10 en 150 euro.'); ok = false; }
    else fout('bedrag', null);
    if (van.length < 2) { fout('van', 'Vul in van wie de bon is.'); ok = false; } else fout('van', null);
    if (voor.length < 2) { fout('voor', 'Vul in voor wie de bon is.'); ok = false; } else fout('voor', null);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fout('email', 'Vul het e-mailadres in waar de bon naartoe mag.'); ok = false; } else fout('email', null);

    if (!ok) {
      var eerste = app.querySelector('.mis input, .mis textarea');
      if (eerste) { try { eerste.focus(); } catch (e2) {} }
      return;
    }

    var knop = form.querySelector('[data-cadeau-verstuur]');
    knop.setAttribute('aria-busy', 'true');
    fetch('/api/cadeaubon', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bedrag: bedrag, van: van, voor: voor, boodschap: boodschap, email: email }),
    })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (uit) {
        knop.removeAttribute('aria-busy');
        var j = uit.j || {};
        if (j.ok) {
          var nr = $('[data-cadeau-nummer]');
          var tk = $('[data-cadeau-tekst]');
          if (nr) nr.textContent = j.id;
          if (tk) tk.textContent = 'Je cadeaubon van € ' + bedrag + ' voor ' + voor + ' staat genoteerd. Babette maakt de bon op en stuurt hem naar ' + email + '.';
          form.hidden = true;
          if (klaarEl) klaarEl.hidden = false;
          app.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' });
          return;
        }
        if (j.mist && j.mist.length) {
          j.mist.forEach(function (v) {
            fout(v, v === 'bedrag' ? (j.fout || 'Kies een bedrag tussen 10 en 150 euro.') : 'Vul dit veld nog in.');
          });
        } else {
          fout('algemeen', j.fout || 'Er ging iets mis bij het versturen. Probeer het nog eens of bel Babette.');
        }
      })
      .catch(function () {
        knop.removeAttribute('aria-busy');
        fout('algemeen', 'We konden je bestelling niet versturen. Controleer je verbinding of bel Babette.');
      });
  });
})();
