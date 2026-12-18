/* Restaurant Benjamin: reserveringssysteem, powered by Mettafel.
   Eén widget, twee gedaanten:
   - een compact paneel dat rechtsonder openklapt via de zwevende knop
     (de rest van de site blijft gewoon zichtbaar en bruikbaar)
   - dezelfde widget vast op de pagina, in [data-reserveer-widget]
   Flow: personen -> dag (uitgelichte dagchips of eigen datum) -> tijd
   (lunch en diner apart, live beschikbaarheid, bij bijna vol het aantal
   resterende plekken) -> naam en telefoon -> directe bevestiging met
   agenda-bestand. De wachtlijst is een keuze van de gast, nooit automatisch.
   Groepen vanaf 7 personen gaan via het contactformulier. */
(function () {
  'use strict';

  var MAX_ONLINE = 6;
  var CAPACITEIT = 16;
  /* tijdslots per weekdag (0 = zondag). Wo t/m za lunch en diner, zondag lunch.
     Laatste diner-slot 20.00 uur bij sluiting 21.00; zondag laatste slot 15.00
     bij sluiting 17.00. De eigenaar bevestigt dit (open punt in README). */
  var LUNCH = ['12:00', '12:30', '13:00', '13:30', '14:00'];
  var DINER = ['17:30', '18:00', '18:30', '19:00', '19:30', '20:00'];
  var ZONDAG = ['12:00', '12:30', '13:00', '13:30', '14:00', '14:30', '15:00'];
  function dienstenVoor(d) {
    var dag = d.getDay();
    if (dag === 0) return [{ naam: 'Lunch', slots: ZONDAG }];
    if (dag >= 3) return [{ naam: 'Lunch', slots: LUNCH }, { naam: 'Diner', slots: DINER }];
    return [];
  }
  function openDag(d) { return d.getDay() === 0 || d.getDay() >= 3; }

  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDKORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var CONTACT = 'contact.html';

  function iso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  /* de eerstvolgende open dagen, voor de uitgelichte dagchips */
  function dagOpties(aantal) {
    var uit = [];
    var d = new Date();
    for (var i = 0; i < 21 && uit.length < aantal; i++) {
      if (openDag(d)) {
        var diensten = dienstenVoor(d);
        var laatsteSlot = diensten[diensten.length - 1].slots.slice(-1)[0].split(':');
        var laatste = new Date(d); laatste.setHours(+laatsteSlot[0], +laatsteSlot[1] - 45, 0, 0);
        if (i > 0 || new Date() < laatste) {
          var label = i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAGKORT[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDKORT[d.getMonth()];
          uit.push({ iso: iso(d), label: label });
        }
      }
      d = new Date(d); d.setDate(d.getDate() + 1);
    }
    return uit;
  }

  var MARKUP = '' +
    '<div class="rw" data-rw>' +
    '  <div class="rw-stap" data-rw-stap="kies">' +
    '    <div class="veld">' +
    '      <span class="rw-label">Met hoeveel personen?</span>' +
    '      <div class="slot-raster" data-rw-personen role="group" aria-label="Aantal personen">' +
    [1, 2, 3, 4, 5, 6].map(function (n) {
      return '<button type="button" class="slot" data-p="' + n + '" aria-pressed="' + (n === 2) + '">' + n + '</button>';
    }).join('') +
    '        <button type="button" class="slot" data-p="7" aria-pressed="false">7+</button>' +
    '      </div>' +
    '      <p class="rw-groep dim" data-rw-groep hidden>Vanaf 7 personen bevestigen we persoonlijk, zodat we de tafel en de wijnen goed kunnen voorbereiden. Stuur ons een bericht via het <a href="' + CONTACT + '">contactformulier</a>.</p>' +
    '    </div>' +
    '    <div class="veld">' +
    '      <span class="rw-label">Welke dag?</span>' +
    '      <div class="slot-raster" data-rw-dagen role="group" aria-label="Kies een dag"></div>' +
    '      <input type="date" data-rw-datum hidden aria-label="Andere datum">' +
    '      <p class="fout" data-rw-fout="datum" hidden></p>' +
    '    </div>' +
    '    <div class="veld">' +
    '      <span class="rw-label">Hoe laat?</span>' +
    '      <div class="slot-raster diensten" data-rw-tijden role="group" aria-label="Beschikbare tijden" aria-live="polite"><p class="dim rw-tip">Kies eerst een dag.</p></div>' +
    '      <p class="fout" data-rw-fout="tijd" hidden></p>' +
    '    </div>' +
    '    <div class="wachtlijst-kader" data-rw-wacht hidden>' +
    '      <strong>Dit tijdstip is vol.</strong>' +
    '      <p class="rw-tip">Kies een andere tijd, of laat je op de wachtlijst zetten: komt er een tafel vrij, dan bellen we je meteen.</p>' +
    '      <label class="rw-vink"><input type="checkbox" data-rw-wachtvink> Zet mij op de wachtlijst voor dit tijdstip</label>' +
    '    </div>' +
    '    <div class="veld"><label>Je naam<input data-rw-naam autocomplete="name" required></label><p class="fout" data-rw-fout="naam" hidden></p></div>' +
    '    <div class="veld"><label>Telefoonnummer<input data-rw-telefoon type="tel" autocomplete="tel" inputmode="tel" required></label><p class="fout" data-rw-fout="telefoon" hidden></p></div>' +
    '    <div class="veld"><label>Wensen <span class="rw-optioneel">(niet verplicht)</span><textarea data-rw-opmerking rows="2" placeholder="Bijvoorbeeld: allergie, vegetarisch, verjaardag, kinderstoel"></textarea></label></div>' +
    '    <button type="button" class="knop knop-vol rw-verstuur" data-rw-verstuur>Bevestig reservering</button>' +
    '    <p class="fout" data-rw-fout="algemeen" hidden></p>' +
    '    <p class="rw-tip dim">Je tafel staat direct vast. Verhinderd? Laat het ons weten via 073 203 26 38, dan maken we iemand anders blij.</p>' +
    '    <p class="mettafel-noot">Reserveringssysteem powered by <a href="https://servemore.nl" rel="noopener" target="_blank">ServeMore.nl</a></p>' +
    '  </div>' +
    '  <div class="bevestiging" data-rw-stap="klaar" hidden>' +
    '    <span class="eyebrow">Tot snel</span>' +
    '    <p class="nummer" data-rw-nummer></p>' +
    '    <p data-rw-tekst></p>' +
    '    <a class="knop knop-lijn" data-rw-agenda hidden download="benjamin.ics"><svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-kalender"/></svg> Zet in je agenda</a>' +
    '  </div>' +
    '</div>';

  function Widget(wortel) {
    var q = function (sel) { return wortel.querySelector(sel); };
    var personen = 2, datum = null, tijd = null, bezet = {}, capaciteit = CAPACITEIT;
    var dagenWrap = q('[data-rw-dagen]');
    var datumVeld = q('[data-rw-datum]');
    var tijdenWrap = q('[data-rw-tijden]');
    var wachtKader = q('[data-rw-wacht]');
    var wachtVink = q('[data-rw-wachtvink]');
    var groepNoot = q('[data-rw-groep]');

    function fout(veld, tekst) {
      var el = q('[data-rw-fout="' + veld + '"]');
      if (!el) return;
      el.textContent = tekst || '';
      el.hidden = !tekst;
    }

    var opties = dagOpties(4);
    dagenWrap.innerHTML = opties.map(function (o) {
      return '<button type="button" class="slot" data-dag="' + o.iso + '" aria-pressed="false">' + o.label + '</button>';
    }).join('') + '<button type="button" class="slot" data-dag="anders" aria-pressed="false">Andere datum</button>';

    var vandaag = new Date();
    datumVeld.min = iso(vandaag);
    var max = new Date(vandaag); max.setDate(max.getDate() + 90);
    datumVeld.max = iso(max);

    dagenWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-dag]');
      if (!b) return;
      fout('datum', '');
      dagenWrap.querySelectorAll('.slot').forEach(function (s) { s.setAttribute('aria-pressed', String(s === b)); });
      if (b.dataset.dag === 'anders') {
        datumVeld.hidden = false;
        datumVeld.focus();
        datum = datumVeld.value || null;
        if (datum) kiesDatum(datum); else tijdenWrap.innerHTML = '<p class="dim rw-tip">Kies hierboven een datum.</p>';
        return;
      }
      datumVeld.hidden = true;
      kiesDatum(b.dataset.dag);
    });

    datumVeld.addEventListener('change', function () {
      if (!datumVeld.value) return;
      var d = new Date(datumVeld.value + 'T12:00');
      if (!openDag(d)) {
        tijdenWrap.innerHTML = '';
        fout('datum', 'Op maandag en dinsdag zijn we gesloten. Kies een dag van woensdag tot en met zondag.');
        datum = null;
        return;
      }
      fout('datum', '');
      kiesDatum(datumVeld.value);
    });

    function kiesDatum(nieuwe) {
      datum = nieuwe;
      tijd = null;
      wachtKader.hidden = true;
      laadBeschikbaarheid();
    }

    async function laadBeschikbaarheid() {
      tijdenWrap.innerHTML = '<p class="dim rw-tip">Beschikbaarheid ophalen...</p>';
      bezet = {};
      try {
        var r = await fetch('/api/beschikbaarheid?datum=' + encodeURIComponent(datum));
        var j = await r.json();
        if (j.ok) { bezet = j.bezet || {}; capaciteit = j.capaciteitPerSlot || capaciteit; }
      } catch (e) { /* server onbereikbaar: toon de tijden zonder bezetting */ }
      toonTijden();
    }

    function toonTijden() {
      if (!datum) return;
      var nu = new Date();
      var isVandaag = datum === iso(nu);
      var d = new Date(datum + 'T12:00');
      var html = '';
      dienstenVoor(d).forEach(function (dienst) {
        var knoppen = dienst.slots.map(function (t) {
          if (isVandaag) {
            var um = t.split(':');
            var slotTijd = new Date(nu); slotTijd.setHours(+um[0], +um[1], 0, 0);
            if (slotTijd.getTime() < nu.getTime() + 45 * 60000) return '';
          }
          var rest = capaciteit - (bezet[t] || 0);
          var vol = rest < personen;
          var extra = vol ? '<span class="rest">vol</span>' : (rest <= 6 ? '<span class="rest">nog ' + rest + '</span>' : '');
          return '<button type="button" class="slot' + (vol ? ' vol' : '') + '" data-t="' + t + '" data-vol="' + vol + '" aria-pressed="false">' + t + extra + '</button>';
        }).join('');
        if (knoppen) html += '<span class="dienst-kop">' + dienst.naam + '</span>' + knoppen;
      });
      tijdenWrap.innerHTML = html || '<p class="dim rw-tip">Voor vandaag zijn er online geen tijden meer. Kies een andere dag.</p>';
    }

    tijdenWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]');
      if (!b) return;
      fout('tijd', '');
      tijd = b.dataset.t;
      tijdenWrap.querySelectorAll('.slot').forEach(function (s) { s.setAttribute('aria-pressed', String(s === b)); });
      var vol = b.dataset.vol === 'true';
      wachtKader.hidden = !vol;          /* wachtlijst is een keuze: alleen tonen, nooit aanvinken */
      wachtVink.checked = false;
    });

    q('[data-rw-personen]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-p]');
      if (!b) return;
      personen = parseInt(b.dataset.p, 10);
      this.querySelectorAll('.slot').forEach(function (s) { s.setAttribute('aria-pressed', String(s === b)); });
      groepNoot.hidden = personen <= MAX_ONLINE;
      if (datum) toonTijden();
    });

    q('[data-rw-verstuur]').addEventListener('click', async function () {
      ['datum', 'tijd', 'naam', 'telefoon', 'algemeen'].forEach(function (v) { fout(v, ''); });
      var naam = q('[data-rw-naam]').value.trim();
      var telefoon = q('[data-rw-telefoon]').value.trim();
      var ok = true;
      if (personen > MAX_ONLINE) { fout('algemeen', 'Voor groepen vanaf 7 personen: stuur ons een bericht via het contactformulier, dan bevestigen we persoonlijk.'); ok = false; }
      if (!datum) { fout('datum', 'Kies een dag.'); ok = false; }
      if (datum && !tijd) { fout('tijd', 'Kies een tijd.'); ok = false; }
      if (!naam) { fout('naam', 'Vul je naam in, dan staat de tafel op jouw naam.'); ok = false; }
      if (!/^[\d+][\d\s\-()]{7,}$/.test(telefoon)) { fout('telefoon', 'Vul een telefoonnummer in waarop we je kunnen bereiken.'); ok = false; }
      if (!ok) return;

      var knop = this;
      knop.disabled = true; knop.textContent = 'Versturen...';

      try {
        var r = await fetch('/api/reservering', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            naam: naam, telefoon: telefoon, datum: datum, tijd: tijd, personen: personen,
            opmerking: q('[data-rw-opmerking]').value.trim(),
            wachtlijst: wachtVink.checked,
          }),
        });
        var j = await r.json();
        if (r.status === 409 && j.vol) {
          wachtKader.hidden = false;
          fout('algemeen', 'Dit tijdstip is net vol geraakt. Kies een andere tijd, of vink de wachtlijst aan en bevestig opnieuw.');
          laadBeschikbaarheid();
          knop.disabled = false; knop.textContent = 'Bevestig reservering';
          return;
        }
        if (!j.ok) throw new Error(j.fout || '?');

        var d = new Date(datum + 'T12:00');
        var datumTekst = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
        var p = personen + (personen === 1 ? ' persoon' : ' personen');
        q('[data-rw-nummer]').textContent = 'Reservering ' + j.id;
        q('[data-rw-tekst]').textContent = j.status === 'wachtlijst'
          ? 'Je staat op de wachtlijst voor ' + datumTekst + ' om ' + tijd + ' uur met ' + p + '. Komt er een tafel vrij, dan bellen we je meteen op ' + telefoon + '.'
          : 'Dank je, ' + naam + '. Je tafel voor ' + p + ' staat vast op ' + datumTekst + ' om ' + tijd + ' uur. Tot dan, aan de Kerkstraat 77.';

        /* agenda-bestand, alleen bij een echte bevestiging */
        var agenda = q('[data-rw-agenda]');
        if (agenda && j.status !== 'wachtlijst') {
          var stamp = datum.replace(/-/g, '') + 'T' + tijd.replace(':', '') + '00';
          var eind = new Date(datum + 'T' + tijd + ':00');
          eind.setHours(eind.getHours() + 2, eind.getMinutes() + 30);
          var eindStamp = iso(eind).replace(/-/g, '') + 'T' + String(eind.getHours()).padStart(2, '0') + String(eind.getMinutes()).padStart(2, '0') + '00';
          var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//Restaurant Benjamin//NL', 'BEGIN:VEVENT',
            'UID:' + j.id + '@benjamin-denbosch.nl',
            'DTSTART:' + stamp, 'DTEND:' + eindStamp,
            'SUMMARY:Aan tafel bij Benjamin (' + j.id + ')',
            'LOCATION:Kerkstraat 77\\, 5211 KE \'s-Hertogenbosch',
            'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
          agenda.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
          agenda.hidden = false;
        }

        q('[data-rw-stap="kies"]').hidden = true;
        q('[data-rw-stap="klaar"]').hidden = false;
      } catch (err) {
        fout('algemeen', 'Versturen lukte niet (' + err.message + '). Probeer het zo nog eens.');
        knop.disabled = false; knop.textContent = 'Bevestig reservering';
      }
    });
  }

  /* ---------- vast op de pagina (reserveren.html) ---------- */
  var inline = document.querySelector('[data-reserveer-widget]');
  if (inline) {
    inline.innerHTML = MARKUP;
    Widget(inline);
  }

  /* ---------- compact paneel rechtsonder, op elke andere pagina ---------- */
  if (!inline) {
    var overlay = document.createElement('div');
    overlay.className = 'rw-overlay';
    overlay.hidden = true;
    overlay.innerHTML =
      '<div class="rw-paneel" role="dialog" aria-modal="true" aria-label="Reserveer een tafel">' +
      '  <div class="rw-paneel-kop">' +
      '    <div><span class="eyebrow">Restaurant Benjamin</span><h2>Reserveer een tafel</h2></div>' +
      '    <button type="button" class="rw-sluit" data-rw-sluit aria-label="Sluiten"><svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-kruis"/></svg></button>' +
      '  </div>' + MARKUP +
      '</div>';
    document.body.appendChild(overlay);
    Widget(overlay);

    var zwever = document.createElement('button');
    zwever.type = 'button';
    zwever.className = 'knop knop-vol reserveer-zwever';
    zwever.setAttribute('data-reserveer-open', '');
    zwever.innerHTML = '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-bestek"/></svg> Reserveer';
    document.body.appendChild(zwever);

    function toon(open) {
      overlay.hidden = !open;
      if (open) {
        var eerste = overlay.querySelector('.slot[aria-pressed="true"], .slot');
        if (eerste) eerste.focus({ preventScroll: true });
      }
    }
    document.addEventListener('click', function (e) {
      var opener = e.target.closest('[data-reserveer-open]');
      if (opener) { e.preventDefault(); toon(overlay.hidden); return; }
      if (e.target.closest('[data-rw-sluit]')) toon(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !overlay.hidden) { toon(false); return; }
      if (e.key === 'Tab' && !overlay.hidden) {
        var f = overlay.querySelectorAll('button, [href], input, select, textarea');
        f = [].filter.call(f, function (el) { return !el.hidden && el.offsetParent !== null; });
        if (!f.length) return;
        var eerste = f[0], laatste = f[f.length - 1];
        if (e.shiftKey && document.activeElement === eerste) { e.preventDefault(); laatste.focus(); }
        else if (!e.shiftKey && document.activeElement === laatste) { e.preventDefault(); eerste.focus(); }
        else if (!overlay.contains(document.activeElement)) { e.preventDefault(); eerste.focus(); }
      }
    });
  }
})();
