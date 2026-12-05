/* Brouwers Honselaar: aanvraagformulieren (waardebepaling, zoekopdracht, bezichtiging, contact), powered by Mettafel.
   Stuurt naar /api/<soort>; lukt dat niet, dan opent de mailclient met alles al ingevuld. */
(function () {
  'use strict';
  document.querySelectorAll('form[data-soort]').forEach(function (form) {
    var soort = form.getAttribute('data-soort');
    var knop = form.querySelector('button[type="submit"]');
    var fout = form.querySelector('[data-fout]');
    var klaar = document.getElementById(form.getAttribute('data-klaar'));
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (fout) fout.hidden = true;
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = data[k] ? data[k] + ', ' + String(v).trim() : String(v).trim(); });
      var verplicht = (form.getAttribute('data-verplicht') || 'naam').split(',');
      var mist = verplicht.filter(function (k) { return !data[k]; });
      if (mist.length) {
        if (fout) { fout.textContent = 'Vul nog in: ' + mist.map(function (k) { return ({ naam: 'je naam', telefoon: 'je telefoonnummer', email: 'je e-mailadres', adres: 'het adres', woning: 'de woning' })[k] || k; }).join(', ') + '.'; fout.hidden = false; }
        return;
      }
      var tekst = knop.textContent;
      knop.disabled = true; knop.textContent = 'Versturen...';
      try {
        var r = await fetch('/api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
        var j = await r.json();
        if (!j.ok) throw new Error(j.fout || 'onbekend');
        form.hidden = true;
        if (klaar) {
          var nr = klaar.querySelector('[data-nummer]');
          if (nr) nr.textContent = 'Aanvraag ' + j.id;
          klaar.hidden = false;
          klaar.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      } catch (err) {
        var regels = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n');
        location.href = 'mailto:info@brouwershonselaar.nl?subject=' + encodeURIComponent('Aanvraag ' + soort + ' via de website') + '&body=' + encodeURIComponent(regels);
        knop.disabled = false; knop.textContent = tekst;
      }
    });
  });
})();
