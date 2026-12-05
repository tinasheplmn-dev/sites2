/* Arif Usta: contactformulier naar /api/aanvraag. Powered by Mettafel.
   Fail-open: zonder JavaScript staan adres en telefoonnummer er gewoon. */
(function () {
  'use strict';
  var form = document.querySelector('[data-contact-form]');
  if (!form) return;

  function fout(veld, tekst) {
    var el = form.querySelector('[data-fout="' + veld + '"]');
    if (!el) return;
    el.textContent = tekst || '';
    el.hidden = !tekst;
    var invoer = form.querySelector('[name="' + veld + '"]');
    if (invoer) invoer.closest('.veld').classList.toggle('heeft-fout', !!tekst);
  }

  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    ['naam', 'bereikbaar', 'bericht', 'algemeen'].forEach(function (v) { fout(v, ''); });
    var naam = form.naam.value.trim();
    var bereikbaar = form.bereikbaar.value.trim();
    var bericht = form.bericht.value.trim();
    var ok = true;
    if (!naam) { fout('naam', 'Vul je naam in, dan weten we wie we antwoorden.'); ok = false; }
    if (!bereikbaar) { fout('bereikbaar', 'Vul een telefoonnummer of e-mailadres in voor het antwoord.'); ok = false; }
    if (!bericht) { fout('bericht', 'Vertel kort waar we je mee kunnen helpen.'); ok = false; }
    if (!ok) return;

    var knop = form.querySelector('[data-verstuur]');
    knop.disabled = true; knop.textContent = 'Versturen...';
    try {
      var r = await fetch('/api/aanvraag', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ naam: naam, bereikbaar: bereikbaar, bericht: bericht }),
      });
      var j = await r.json();
      if (!j.ok) throw new Error(j.fout || '?');
      var klaar = form.querySelector('[data-contact-klaar]');
      klaar.textContent = 'Bedankt ' + naam + '! Je vraag is binnen (' + j.id + '). Je krijgt antwoord van de zaak zelf, meestal dezelfde dag nog.';
      klaar.hidden = false;
      form.naam.value = ''; form.bereikbaar.value = ''; form.bericht.value = '';
      knop.disabled = false; knop.textContent = 'Verstuur je vraag';
    } catch (err) {
      fout('algemeen', 'Versturen lukte niet (' + err.message + '). Probeer het zo opnieuw, of bel ons op 040 844 8101.');
      knop.disabled = false; knop.textContent = 'Verstuur je vraag';
    }
  });
})();
