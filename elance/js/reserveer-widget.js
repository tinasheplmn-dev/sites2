/* Élance Boutique Café: reserveringswidget, powered by Mettafel.
   Eén widget, twee gedaanten:
   - compact paneel dat rechtsonder openklapt via de zwevende knop (site blijft bruikbaar)
   - dezelfde widget vast op de pagina, in [data-reserveer-widget]
   Flow: waarvoor kom je (tafel / high tea / ontbijt / koffietafel) -> personen
   -> dag (uitgelichte dagchips of eigen datum) -> tijd (live beschikbaarheid)
   -> gegevens -> directe bevestiging met agenda-bestand.
   De wachtlijst is een keuze van de gast, nooit automatisch.
   Openingstijden: ma gesloten, di-vr 10.00-17.00, za 10.00-17.30, zo 12.00-18.00. */
(function () {
  'use strict';

  var CONTACT = 'feestje.html';
  var CAPACITEIT = 16;
  var MAX_ONLINE = 8;

  /* wat je komt doen bepaalt hoe lang je blijft en hoe laat je nog kunt starten */
  var SOORTEN = [
    { key: 'tafel',       label: 'Koffie of lunch', duur: 60,  vanaf: null, tip: 'Voor koffie, gebak, ontbijt of lunch.' },
    { key: 'hightea',     label: 'High tea',        duur: 120, vanaf: null, tip: 'Twee uur genieten. Reserveer minimaal een dag vooraf, dan staat alles vers klaar.', vooraf: 1 },
    { key: 'koffietafel', label: 'Brabantse koffietafel', duur: 60, vanaf: null, tip: 'Een uur lang hartig en zoet delen. Reserveer minimaal een dag vooraf.', vooraf: 1 },
  ];

  /* openingstijden per weekdag (0 = zondag): [open, dicht] in minuten */
  var UREN = { 0: [12 * 60, 18 * 60], 1: null, 2: [10 * 60, 17 * 60], 3: [10 * 60, 17 * 60], 4: [10 * 60, 17 * 60], 5: [10 * 60, 17 * 60], 6: [10 * 60, 17 * 60 + 30] };
  function openDag(d) { return !!UREN[d.getDay()]; }
  var DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDKORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function mm(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }

  /* tijdslots voor een dag en een soort: elk half uur, laatste start = sluiting min duur */
  function slotsVoor(d, soort) {
    var u = UREN[d.getDay()];
    if (!u) return [];
    var uit = [];
    for (var t = u[0]; t + soort.duur <= u[1]; t += 30) uit.push(mm(t));
    return uit;
  }

  /* de eerstvolgende open dagen, voor de uitgelichte dagchips */
  function dagOpties(aantal, soort) {
    var uit = [];
    var d = new Date();
    var start = soort.vooraf || 0;
    for (var i = start; i < 21 + start && uit.length < aantal; i++) {
      var dag = new Date(); dag.setDate(dag.getDate() + i);
      if (openDag(dag)) {
        var laatsteSlot = slotsVoor(dag, soort).slice(-1)[0];
        var okVandaag = true;
        if (i === 0 && laatsteSlot) {
          var l = new Date(dag); var hm = laatsteSlot.split(':'); l.setHours(+hm[0], +hm[1], 0, 0);
          okVandaag = new Date() < new Date(l.getTime() - 30 * 60000);
        }
        if (i > 0 || okVandaag) {
          var label = i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAGKORT[dag.getDay()] + ' ' + dag.getDate() + ' ' + MAANDKORT[dag.getMonth()];
          uit.push({ iso: iso(dag), label: label });
        }
      }
    }
    return uit;
  }

  var MARKUP = '' +
    '<div class="rw" data-rw>' +
    '  <div class="rw-stap" data-rw-stap="kies">' +
    '    <div class="veld">' +
    '      <span class="rw-label">Waar kom je voor?</span>' +
    '      <div class="slot-raster" data-rw-soorten role="group" aria-label="Kies wat je komt doen">' +
    SOORTEN.map(function (s, i) { return '<button type="button" class="slot" data-soort="' + s.key + '" aria-pressed="' + (i === 0) + '">' + s.label + '</button>'; }).join('') +
    '      </div>' +
    '      <p class="rw-tip dim" data-rw-soorttip>' + SOORTEN[0].tip + '</p>' +
    '    </div>' +
    '    <div class="veld">' +
    '      <span class="rw-label">Met hoeveel personen?</span>' +
    '      <div class="slot-raster" data-rw-personen role="group" aria-label="Aantal personen">' +
    [1, 2, 3, 4, 5, 6, 7, 8].map(function (n) { return '<button type="button" class="slot" data-p="' + n + '" aria-pressed="' + (n === 2) + '">' + n + '</button>'; }).join('') +
    '        <button type="button" class="slot" data-p="9" aria-pressed="false">9+</button>' +
    '      </div>' +
    '      <p class="rw-groep dim" data-rw-groep hidden>Vanaf 9 personen regelen we het persoonlijk: stuur een <a href="' + CONTACT + '#groep" style="font-weight:700;text-decoration:underline">groepsaanvraag</a>, dan bevestigen Marleen of Cien binnen een werkdag.</p>' +
    '    </div>' +
    '    <div class="veld">' +
    '      <span class="rw-label">Welke dag?</span>' +
    '      <div class="slot-raster" data-rw-dagen role="group" aria-label="Kies een dag"></div>' +
    '      <input type="date" data-rw-datum hidden aria-label="Andere datum">' +
    '      <p class="fout" data-rw-fout="datum" hidden></p>' +
    '    </div>' +
    '    <div class="veld">' +
    '      <span class="rw-label">Hoe laat?</span>' +
    '      <div class="slot-raster" data-rw-tijden role="group" aria-label="Beschikbare tijden" aria-live="polite"><p class="dim rw-tip">Kies eerst een dag.</p></div>' +
    '      <p class="fout" data-rw-fout="tijd" hidden></p>' +
    '    </div>' +
    '    <div class="wachtlijst-kader" data-rw-wacht hidden>' +
    '      <strong>Dit tijdstip is vol.</strong>' +
    '      <p class="rw-tip" style="color:inherit">Kies een andere tijd, of laat je op de wachtlijst zetten: komt er een tafel vrij, dan bellen we je meteen.</p>' +
    '      <label class="rw-vink"><input type="checkbox" data-rw-wachtvink> Zet mij op de wachtlijst voor dit tijdstip</label>' +
    '    </div>' +
    '    <div class="veld"><label>Je naam<input data-rw-naam autocomplete="name" required></label><p class="fout" data-rw-fout="naam" hidden></p></div>' +
    '    <div class="veld"><label>Telefoonnummer<input data-rw-telefoon type="tel" autocomplete="tel" inputmode="tel" required></label><p class="fout" data-rw-fout="telefoon" hidden></p></div>' +
    '    <div class="veld"><label>Opmerking <span class="rw-optioneel">(niet verplicht)</span><textarea data-rw-opmerking rows="2" placeholder="Bijvoorbeeld: verjaardag, kinderstoel, allergie, vegetarisch"></textarea></label></div>' +
    '    <button type="button" class="knop knop-vol rw-verstuur" data-rw-verstuur>Bevestig reservering</button>' +
    '    <p class="fout" data-rw-fout="algemeen" hidden></p>' +
    '    <p class="mettafel-noot">Reserveringssysteem powered by <a href="https://servemore.nl" rel="noopener" target="_blank">ServeMore.nl</a></p>' +
    '  </div>' +
    '  <div class="bevestiging" data-rw-stap="klaar" hidden>' +
    '    <span class="eyebrow">Tot snel!</span>' +
    '    <p class="nummer" data-rw-nummer></p>' +
    '    <p data-rw-tekst></p>' +
    '    <a class="knop knop-lijn" data-rw-agenda hidden download="elance.ics"><svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-agenda"/></svg> Zet in je agenda</a>' +
    '  </div>' +
    '</div>';

  function Widget(wortel) {
    var q = function (sel) { return wortel.querySelector(sel); };
    var soort = SOORTEN[0], personen = 2, datum = null, tijd = null, bezet = {}, capaciteit = CAPACITEIT;
    var dagenWrap = q('[data-rw-dagen]');
    var datumVeld = q('[data-rw-datum]');
    var tijdenWrap = q('[data-rw-tijden]');
    var wachtKader = q('[data-rw-wacht]');
    var wachtVink = q('[data-rw-wachtvink]');
    var groepNoot = q('[data-rw-groep]');
    var soortTip = q('[data-rw-soorttip]');

    function fout(veld, tekst) {
      var el = q('[data-rw-fout="' + veld + '"]');
      if (!el) return;
      el.textContent = tekst || '';
      el.hidden = !tekst;
    }

    function vulDagen() {
      var opties = dagOpties(4, soort);
      dagenWrap.innerHTML = opties.map(function (o) {
        return '<button type="button" class="slot" data-dag="' + o.iso + '" aria-pressed="false">' + o.label + '</button>';
      }).join('') + '<button type="button" class="slot" data-dag="anders" aria-pressed="false">Andere datum</button>';
      var vandaag = new Date(); vandaag.setDate(vandaag.getDate() + (soort.vooraf || 0));
      datumVeld.min = iso(vandaag);
      var max = new Date(vandaag); max.setDate(max.getDate() + 90);
      datumVeld.max = iso(max);
      datumVeld.hidden = true;
      datum = null; tijd = null;
      tijdenWrap.innerHTML = '<p class="dim rw-tip">Kies eerst een dag.</p>';
      wachtKader.hidden = true;
    }
    vulDagen();

    q('[data-rw-soorten]').addEventListener('click', function (e) {
      var b = e.target.closest('[data-soort]');
      if (!b) return;
      soort = SOORTEN.filter(function (s) { return s.key === b.dataset.soort; })[0] || SOORTEN[0];
      this.querySelectorAll('.slot').forEach(function (s) { s.setAttribute('aria-pressed', String(s === b)); });
      soortTip.textContent = soort.tip;
      fout('datum', ''); fout('tijd', '');
      vulDagen();
    });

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
        fout('datum', 'Op maandag zijn we gesloten. Kies een dag van dinsdag tot en met zondag.');
        datum = null;
        return;
      }
      if (soort.vooraf && datumVeld.value < datumVeld.min) {
        tijdenWrap.innerHTML = '';
        fout('datum', 'Een ' + soort.label.toLowerCase() + ' reserveer je minimaal een dag vooraf, zodat alles vers klaarstaat.');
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
      var d = new Date(datum + 'T12:00');
      var isVandaag = datum === iso(nu);
      tijdenWrap.innerHTML = slotsVoor(d, soort).map(function (t) {
        if (isVandaag) {
          var um = t.split(':');
          var slotTijd = new Date(nu); slotTijd.setHours(+um[0], +um[1], 0, 0);
          if (slotTijd.getTime() < nu.getTime() + 30 * 60000) return '';
        }
        var rest = capaciteit - (bezet[t] || 0);
        var vol = rest < personen;
        var extra = vol ? ' · vol' : (rest <= 6 ? ' · nog ' + rest : '');
        return '<button type="button" class="slot' + (vol ? ' vol wacht' : '') + '" data-t="' + t + '" data-vol="' + vol + '" aria-pressed="false">' + t + extra + '</button>';
      }).join('');
      if (!tijdenWrap.querySelector('.slot')) {
        tijdenWrap.innerHTML = '<p class="dim rw-tip">Voor deze dag zijn er online geen tijden meer. Kies een andere dag.</p>';
      }
    }

    tijdenWrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-t]');
      if (!b) return;
      fout('tijd', '');
      tijd = b.dataset.t;
      tijdenWrap.querySelectorAll('.slot').forEach(function (s) { s.setAttribute('aria-pressed', String(s === b)); });
      var vol = b.dataset.vol === 'true';
      wachtKader.hidden = !vol;
      wachtVink.checked = false;
      b.classList.remove('vol');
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
      if (personen > MAX_ONLINE) { fout('algemeen', 'Vanaf 9 personen: stuur een groepsaanvraag via de contactpagina, dan bevestigen we persoonlijk.'); ok = false; }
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
            soort: soort.label,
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
        var pTekst = personen + (personen === 1 ? ' persoon' : ' personen');
        q('[data-rw-nummer]').textContent = 'Reservering ' + j.id;
        q('[data-rw-tekst]').textContent = j.status === 'wachtlijst'
          ? 'Je staat op de wachtlijst voor ' + datumTekst + ' om ' + tijd + ' met ' + pTekst + '. Komt er een tafel vrij, dan bellen we je meteen op ' + telefoon + '.'
          : 'Dankjewel ' + naam + '! Je tafel voor ' + pTekst + ' (' + soort.label.toLowerCase() + ') staat vast op ' + datumTekst + ' om ' + tijd + ' uur. Tot dan, aan de Vughterstraat 8D!';

        var agenda = q('[data-rw-agenda]');
        if (agenda && j.status !== 'wachtlijst') {
          var stamp = datum.replace(/-/g, '') + 'T' + tijd.replace(':', '') + '00';
          var eind = new Date(datum + 'T' + tijd + ':00');
          eind.setMinutes(eind.getMinutes() + soort.duur);
          var eindStamp = iso(eind).replace(/-/g, '') + 'T' + String(eind.getHours()).padStart(2, '0') + String(eind.getMinutes()).padStart(2, '0') + '00';
          var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//Elance Boutique Cafe//NL', 'BEGIN:VEVENT',
            'UID:' + j.id + '@elanceboutiquecafe.nl',
            'DTSTART:' + stamp, 'DTEND:' + eindStamp,
            'SUMMARY:' + soort.label + ' bij Élance Boutique Café (' + j.id + ')',
            'LOCATION:Vughterstraat 8D\\, 5211 GH \'s-Hertogenbosch',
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
      '    <div><span class="eyebrow">Élance Boutique Café</span><h2>Reserveer een tafel</h2></div>' +
      '    <button type="button" class="rw-sluit" data-rw-sluit aria-label="Sluiten"><svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-kruis"/></svg></button>' +
      '  </div>' + MARKUP +
      '</div>';
    document.body.appendChild(overlay);
    Widget(overlay);

    var zwever = document.createElement('button');
    zwever.type = 'button';
    zwever.className = 'knop knop-vol reserveer-zwever';
    zwever.setAttribute('data-reserveer-open', '');
    zwever.innerHTML = '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-kalender"/></svg> Reserveer';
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
      if (opener) {
        e.preventDefault();
        toon(overlay.hidden || !!opener.dataset.soort);
        /* een knop met data-soort (bijv. high tea) zet die keuze alvast aan */
        if (opener.dataset.soort) {
          var knop = overlay.querySelector('[data-soort="' + opener.dataset.soort + '"]');
          if (knop && knop.getAttribute('aria-pressed') !== 'true') knop.click();
        }
        return;
      }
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
    /* de navigatielink "Reserveer een tafel" opent voortaan ook het paneel; footer en mobiel menu blijven een gewone link */
    document.querySelectorAll('a[href="reserveren.html"]').forEach(function (a) {
      if (a.closest('footer') || a.closest('.mobiel-menu') || a.hasAttribute('data-reserveer-open')) return;
      a.addEventListener('click', function (e) { e.preventDefault(); toon(overlay.hidden); });
    });
  }
})();
