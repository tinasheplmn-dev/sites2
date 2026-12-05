/* Reserveren bij Les: dienst, dag, tijd, naam, telefoon. Powered by Mettafel.
   Openingstijden (te bevestigen): di t/m vr 09.00-17.00, za 09.00-16.00.
   Tijdsloten per half uur, laatste slot een half uur voor sluiting.
   Bezette tijden komen van GET /api/bezet?datum=YYYY-MM-DD; de boeking gaat
   als JSON naar POST /api/boeking. */
(function () {
  'use strict';
  var form = document.querySelector('[data-boek]');
  if (!form) return;

  var TIJDEN = { 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17], 6: [9, 16] };
  var DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAGEN_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var MAANDEN_LANG = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  var dagenEl = form.querySelector('[data-dagen]');
  var datumEl = form.querySelector('#datum');
  var tijdenEl = form.querySelector('[data-tijden]');
  var tijdNoot = form.querySelector('[data-tijd-noot]');
  var tijdSelect = form.querySelector('#tijd');
  var sv = {
    behandeling: form.querySelector('[data-sv-behandeling]'),
    datum: form.querySelector('[data-sv-datum]'),
    tijd: form.querySelector('[data-sv-tijd]'),
    prijs: form.querySelector('[data-sv-prijs]')
  };
  var foutAlgemeen = form.querySelector('[data-fout-algemeen]');
  var gekozen = { datum: '', tijd: '' };

  function iso(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function vanIso(s) { var p = s.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function mooi(s) { var d = vanIso(s); return DAGEN_LANG[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN_LANG[d.getMonth()]; }
  function behandeling() { return form.querySelector('input[name="behandeling"]:checked'); }

  /* dagchips: vandaag, morgen en de eerstvolgende open dagen tot twee weken vooruit */
  var vandaag = new Date(); vandaag.setHours(0, 0, 0, 0);
  var min = iso(vandaag);
  datumEl.min = min;
  var maxD = new Date(vandaag); maxD.setDate(maxD.getDate() + 60); datumEl.max = iso(maxD);
  var chips = [];
  for (var i = 0; i < 14 && chips.length < 7; i++) {
    var d = new Date(vandaag); d.setDate(d.getDate() + i);
    if (!TIJDEN[d.getDay()]) continue;
    var label = i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()];
    var sub = i < 2 ? DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()] : '';
    chips.push({ datum: iso(d), label: label, sub: sub });
  }
  chips.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.dataset.datum = c.datum; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = c.label + (c.sub ? '<small>' + c.sub + '</small>' : '');
    b.addEventListener('click', function () { kiesDatum(c.datum); });
    dagenEl.appendChild(b);
  });
  datumEl.addEventListener('change', function () { if (datumEl.value) kiesDatum(datumEl.value); });

  function kiesDatum(datum) {
    var d = vanIso(datum);
    if (!TIJDEN[d.getDay()]) {
      toonFout('Op ' + DAGEN_LANG[d.getDay()] + ' is Les gesloten. Kies een dag van dinsdag tot en met zaterdag.');
      tijdenEl.innerHTML = ''; gekozen.datum = ''; gekozen.tijd = ''; bijwerken(); return;
    }
    toonFout('');
    gekozen.datum = datum; gekozen.tijd = '';
    datumEl.value = datum;
    dagenEl.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.datum === datum)); });
    bouwTijden(datum, []);
    tijdNoot.textContent = 'Vrije tijden op ' + mooi(datum) + ' worden geladen...';
    fetch('/api/bezet?datum=' + encodeURIComponent(datum))
      .then(function (r) { return r.json(); })
      .then(function (j) { bouwTijden(datum, (j && j.bezet) || []); })
      .catch(function () { bouwTijden(datum, []); });
    bijwerken();
  }

  function bouwTijden(datum, bezet) {
    var d = vanIso(datum);
    var uren = TIJDEN[d.getDay()];
    var nu = new Date();
    var isVandaag = iso(nu) === datum;
    tijdenEl.innerHTML = ''; tijdSelect.innerHTML = '';
    var vrij = 0;
    for (var u = uren[0]; u < uren[1]; u += 0.5) {
      var hh = Math.floor(u), mm = u % 1 ? '30' : '00';
      var t = String(hh).padStart(2, '0') + ':' + mm;
      var voorbij = isVandaag && (nu.getHours() + nu.getMinutes() / 60) > u - 0.25;
      var dicht = bezet.indexOf(t) !== -1;
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = t.replace(':', '.'); b.dataset.tijd = t;
      b.setAttribute('aria-pressed', 'false');
      if (voorbij || dicht) { b.disabled = true; b.title = dicht ? 'Al gereserveerd' : 'Voorbij'; }
      else { vrij++; b.addEventListener('click', function (e) { kiesTijd(e.currentTarget.dataset.tijd); }); }
      tijdenEl.appendChild(b);
      var o = document.createElement('option'); o.value = t; o.textContent = t; o.disabled = voorbij || dicht; tijdSelect.appendChild(o);
    }
    tijdNoot.textContent = vrij ? 'Kies een tijd op ' + mooi(datum) + '. Elke afspraak duurt ongeveer een half uur.' : 'Vandaag zijn er geen tijden meer. Kies een andere dag, of loop gewoon binnen.';
  }

  function kiesTijd(t) {
    gekozen.tijd = t;
    tijdSelect.value = t;
    tijdenEl.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.tijd === t)); });
    bijwerken();
  }

  function bijwerken() {
    var b = behandeling();
    sv.behandeling.textContent = b ? b.value : 'Nog kiezen';
    sv.prijs.textContent = b ? '€ ' + b.dataset.prijs : '';
    sv.datum.textContent = gekozen.datum ? mooi(gekozen.datum) : 'Nog kiezen';
    sv.tijd.textContent = gekozen.tijd ? gekozen.tijd.replace(':', '.') + ' uur' : 'Nog kiezen';
  }
  form.querySelectorAll('input[name="behandeling"]').forEach(function (r) { r.addEventListener('change', bijwerken); });

  function toonFout(msg) { foutAlgemeen.textContent = msg; foutAlgemeen.hidden = !msg; }
  function veldFout(naam, toon) {
    var el = form.querySelector('[data-fout-voor="' + naam + '"]');
    if (el) el.hidden = !toon;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var naam = form.querySelector('#naam').value.trim();
    var tel = form.querySelector('#telefoon').value.trim();
    var ok = true;
    veldFout('naam', !naam); veldFout('telefoon', !/^[+0-9 ()-]{8,}$/.test(tel));
    if (!naam || !/^[+0-9 ()-]{8,}$/.test(tel)) ok = false;
    if (!gekozen.datum) { toonFout('Kies eerst een dag.'); ok = false; }
    else if (!gekozen.tijd) { toonFout('Kies nog een tijd.'); ok = false; }
    if (!ok) { if (!gekozen.datum || !gekozen.tijd) form.querySelector('[data-dagen]').scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    toonFout('');
    var knop = form.querySelector('button[type="submit"]');
    knop.disabled = true; knop.textContent = 'Even geduld...';
    var data = {
      naam: naam, telefoon: tel,
      behandeling: behandeling().value, prijs: behandeling().dataset.prijs,
      datum: gekozen.datum, tijd: gekozen.tijd,
      opmerking: form.querySelector('#opmerking').value.trim()
    };
    fetch('/api/boeking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
        toonBevestiging(j.id, data);
      })
      .catch(function (err) {
        knop.disabled = false; knop.textContent = 'Bevestig je reservering';
        toonFout('Reserveren lukte net niet (' + err.message + '). Bel of app Les even: 06 55 30 75 14.');
      });
  });

  function toonBevestiging(id, data) {
    var bv = document.querySelector('[data-bevestiging]');
    form.hidden = true;
    document.querySelector('.binnenlopen').hidden = true;
    bv.hidden = false;
    bv.querySelector('[data-bv-naam]').textContent = data.naam.split(' ')[0];
    bv.querySelector('[data-bv-id]').textContent = id;
    bv.querySelector('[data-bv-behandeling]').textContent = data.behandeling + ' (€ ' + data.prijs + ')';
    bv.querySelector('[data-bv-wanneer]').textContent = mooi(data.datum) + ', ' + data.tijd.replace(':', '.') + ' uur';
    /* agenda-bestand */
    var start = data.datum.replace(/-/g, '') + 'T' + data.tijd.replace(':', '') + '00';
    var eindUur = Number(data.tijd.split(':')[0]), eindMin = Number(data.tijd.split(':')[1]) + 30;
    if (eindMin >= 60) { eindUur++; eindMin -= 60; }
    var eind = data.datum.replace(/-/g, '') + 'T' + String(eindUur).padStart(2, '0') + String(eindMin).padStart(2, '0') + '00';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Le\'s Barbershop//NL', 'BEGIN:VEVENT', 'UID:' + id + '@lesbarbershop.nl', 'DTSTART:' + start, 'DTEND:' + eind, 'SUMMARY:' + data.behandeling + ' bij Le\'s Barbershop', 'LOCATION:Snellestraat 17a\\, 5211 EM \'s-Hertogenbosch', 'DESCRIPTION:Reservering ' + id + '. Verhinderd? Bel 06 55 30 75 14.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    bv.querySelector('[data-bv-ics]').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
    requestAnimationFrame(function () { bv.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  }

  bijwerken();
})();
