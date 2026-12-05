/* addax.js: live openstatus, carrouselpijlen, openingstijden van vandaag en het kennismakingsformulier.
   Alles fail-open: zonder dit script staat de vaste tekst er gewoon. */
(function () {
  'use strict';

  /* tijd in Nederland, ongeacht waar de bezoeker zit */
  function nuInNL() {
    var d = new Date();
    try {
      var p = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(d);
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; });
      var dagen = { zo: 0, ma: 1, di: 2, wo: 3, do: 4, vr: 5, za: 6 };
      return { dag: dagen[o.weekday.replace('.', '').slice(0, 2)], min: (+o.hour % 24) * 60 + +o.minute };
    } catch (e) { return { dag: d.getDay(), min: d.getHours() * 60 + d.getMinutes() }; }
  }
  var nu = nuInNL();
  var werkdag = nu.dag >= 1 && nu.dag <= 5;
  var open = 8 * 60 + 30, dicht = 17 * 60 + 30;

  var chip = document.querySelector('[data-openstatus]');
  if (chip) {
    var tekst = chip.querySelector('[data-openstatus-tekst]');
    var stip = chip.querySelector('.stip');
    var t;
    if (werkdag && nu.min >= open && nu.min < dicht) t = 'Nu geopend, tot 17.30 uur';
    else if (werkdag && nu.min < open) t = 'Vandaag geopend vanaf 8.30 uur';
    else {
      t = (nu.dag === 5 || nu.dag === 6) ? 'Gesloten, maandag weer open om 8.30 uur' : 'Gesloten, morgen weer open om 8.30 uur';
      if (nu.dag === 0) t = 'Gesloten, morgen weer open om 8.30 uur';
      stip.classList.add('dicht');
    }
    tekst.textContent = t;
  }

  var tijden = document.querySelector('[data-tijden]');
  if (tijden) {
    var rij = tijden.querySelector('[data-dag="' + nu.dag + '"]');
    if (rij) rij.classList.add('vandaag');
  }

  /* carrouselpijlen: één kaart vooruit of terug */
  document.querySelectorAll('[data-carrousel-vorige], [data-carrousel-volgende]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var id = knop.getAttribute('data-carrousel-vorige') || knop.getAttribute('data-carrousel-volgende');
      var rij = document.getElementById(id);
      if (!rij || !rij.firstElementChild) return;
      var stap = rij.firstElementChild.getBoundingClientRect().width + 16;
      rij.scrollBy({ left: knop.hasAttribute('data-carrousel-vorige') ? -stap : stap, behavior: 'smooth' });
    });
  });

  /* kennismakingsformulier naar de eigen backend (Mettafel) */
  var form = document.querySelector('[data-formulier]');
  if (form) {
    var melding = form.querySelector('[data-melding]');
    var bedankt = document.querySelector('[data-bedankt]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      melding.hidden = true;
      var leeg = ['naam', 'telefoon', 'email'].filter(function (n) { return !form.elements[n].value.trim(); });
      var mail = form.elements.email.value.trim();
      if (leeg.length || (mail && !/^\S+@\S+\.\S+$/.test(mail))) {
        melding.textContent = leeg.length ? 'Vul je naam, telefoonnummer en e-mailadres in, dan bellen we je terug.' : 'Controleer je e-mailadres, daar lijkt iets mis te gaan.';
        melding.hidden = false;
        (form.elements[leeg[0] || 'email']).focus();
        return;
      }
      var data = {
        naam: form.elements.naam.value.trim(), bedrijf: form.elements.bedrijf.value.trim(),
        telefoon: form.elements.telefoon.value.trim(), email: mail,
        vorm: (form.querySelector('[name="vorm"]:checked') || {}).value || '',
        hulp: [].map.call(form.querySelectorAll('[name="hulp"]:checked'), function (x) { return x.value; }).join(', '),
        bericht: form.elements.bericht.value.trim(),
      };
      var knop = form.querySelector('[type="submit"]');
      knop.disabled = true;
      fetch('/api/' + form.getAttribute('data-formulier'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout || 'fout');
          form.hidden = true;
          bedankt.hidden = false;
          bedankt.focus();
        })
        .catch(function () {
          knop.disabled = false;
          melding.innerHTML = 'Versturen lukte niet. Bel ons op <a href="tel:+31736137414">073-6137414</a> of mail naar <a href="mailto:info@addaxadvies.nl">info@addaxadvies.nl</a>.';
          melding.hidden = false;
        });
    });
  }
})();
