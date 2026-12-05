/* Efendys: contact- en evenementenformulier, powered by Mettafel.
   Fail-open: zonder JavaScript staan telefoonnummer en e-mail als tekst op de pagina. */
(function () {
  'use strict';

  document.querySelectorAll('form[data-api]').forEach(function (form) {
    var soort = form.dataset.api;
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      var foutEl = form.querySelector('[data-fout]');
      var knop = form.querySelector('button[type="submit"]');
      if (foutEl) { foutEl.hidden = true; foutEl.textContent = ''; }

      /* honeypot */
      var honing = form.querySelector('[name="website"]');
      if (honing && honing.value) return;

      var velden = {};
      new FormData(form).forEach(function (v, k) { if (k !== 'website') velden[k] = String(v).trim(); });

      var oud = knop.textContent;
      knop.disabled = true; knop.textContent = 'Versturen...';
      try {
        var r = await fetch('/api/' + soort, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(velden),
        });
        var j = await r.json();
        if (!j.ok) throw new Error(j.fout || 'onbekend');
        var klaar = form.parentElement.querySelector('[data-na-verzenden]');
        form.hidden = true;
        if (klaar) {
          var nr = klaar.querySelector('[data-nummer]');
          if (nr) nr.textContent = j.id;
          klaar.hidden = false;
          klaar.scrollIntoView({ block: 'center', behavior: 'smooth' });
        }
      } catch (err) {
        if (foutEl) {
          foutEl.textContent = 'Versturen lukte niet (' + err.message + '). Probeer het zo nog eens, of mail ons op info@efendys-foodbar.nl.';
          foutEl.hidden = false;
        }
        knop.disabled = false; knop.textContent = oud;
      }
    });
  });
})();
