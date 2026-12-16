/* Overzicht voor het kantoor: agenda en aanvragen op één scherm, powered by Mettafel.
   Met server.js: toegang met BEHEER_TOKEN. Op de voorbeeldsite: de gegevens van dit apparaat. */
(function () {
  'use strict';
  var A = window.BHAgenda, token = '', demo = false, data = {}, SOORT = { afspraak: 'Afspraak', bezichtiging: 'Bezichtiging gevraagd', waardebepaling: 'Waardebepaling gevraagd', zoekopdracht: 'Zoekopdracht', aanvraag: 'Bericht' };
  var ACTIE = { afspraak: { gereserveerd: ['bevestigd', 'Bevestig'], bevestigd: ['geweest', 'Geweest'] }, bezichtiging: { nieuw: ['gepland', 'Gepland'], gepland: ['geweest', 'Geweest'] }, waardebepaling: { nieuw: ['gebeld', 'Gebeld'], gebeld: ['afspraak', 'Afspraak gemaakt'], afspraak: ['afgerond', 'Afgerond'] }, zoekopdracht: { nieuw: ['actief', 'Actief zoeken'], actief: ['gevonden', 'Gevonden'] }, aanvraag: { nieuw: ['beantwoord', 'Beantwoord'], beantwoord: ['afgerond', 'Afgerond'] } };
  function $(s) { return document.querySelector(s); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function api(pad, body) { return fetch('api/' + pad, { method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'X-Beheer-Token': token }, body: body ? JSON.stringify(body) : undefined }).then(function (r) { if (r.status === 401 || r.status === 403) throw new Error('toegang'); return r.json(); }); }
  function laad() {
    return Promise.all(Object.keys(SOORT).concat('blokkade').map(function (s) { return api(s).then(function (j) { if (j.demo) demo = true; data[s] = j.items || j.lijst || []; }); })).then(function () {
      $('[data-kt-inlog]').hidden = true; $('[data-kt-inhoud]').hidden = false;
      $('[data-kt-melding]').textContent = demo ? 'Voorbeeldversie: je ziet de afspraken die op dit apparaat zijn gemaakt.' : '';
      teken();
    }).catch(function (e) { if (e.message !== 'toegang') { $('[data-kt-melding]').textContent = 'De gegevens laden niet. Vernieuw de pagina.'; return; } $('[data-kt-inlog]').hidden = false; if (token) $('[data-kt-melding]').textContent = 'Deze toegangscode klopt niet.'; token = ''; });
  }
  function teken() {
    var actief = data.afspraak.filter(function (a) { return a.status !== 'geannuleerd'; }), vandaag = A.vandaag(), nieuw = Object.keys(SOORT).reduce(function (t, s) { return t + data[s].filter(function (x) { return x.status === 'nieuw' || x.status === 'gereserveerd'; }).length; }, 0);
    $('[data-kt-cijfers]').innerHTML = [[nieuw, 'wacht op jullie'], [actief.filter(function (a) { return a.soort === 'bezichtiging' && a.datum >= vandaag; }).length, 'bezichtigingen gepland'], [actief.filter(function (a) { return a.soort === 'keukentafel' && a.datum >= vandaag; }).length, 'gesprekken aan de keukentafel']].map(function (c) { return '<div><dd>' + c[0] + '</dd><dt>' + c[1] + '</dt></div>'; }).join('');
    $('[data-kt-dagen]').innerHTML = A.dagen({ soort: 'keukentafel', afspraken: data.afspraak, blokkades: data.blokkade }).slice(0, 8).map(function (d) {
      var dagdicht = data.blokkade.some(function (b) { return b.datum === d.datum && b.tijd === 'dag'; });
      return '<article class="kt-dag"><header><h3>' + A.lang(d.datum) + '</h3><button type="button" data-blok="' + d.datum + '" data-tijd="dag">' + (dagdicht ? 'Open de dag' : 'Dag dicht') + '</button></header><div>' + A.INSTELLING.tijden.map(function (t) {
        var hier = actief.filter(function (a) { return a.datum === d.datum && a.tijd === t; }), dicht = dagdicht || data.blokkade.some(function (b) { return b.datum === d.datum && b.tijd === t; });
        if (hier.length) return '<p class="kt-afspraak">' + '<b>' + A.punt(t) + '</b><span>' + hier.map(function (a) { return esc(a.naam) + '<small>' + esc(a.soort === 'bezichtiging' ? a.woning : a.adres) + '</small>'; }).join('') + '</span></p>';
        return '<button type="button" class="kt-moment' + (dicht ? ' dicht' : '') + '" data-blok="' + d.datum + '" data-tijd="' + t + '"' + (dagdicht ? ' disabled' : '') + ' aria-pressed="' + dicht + '">' + A.punt(t) + (dicht ? ' dicht' : '') + '</button>';
      }).join('') + '</div></article>';
    }).join('');
    var alles = []; Object.keys(SOORT).forEach(function (s) { data[s].forEach(function (x) { alles.push({ s: s, x: x }); }); }); alles.sort(function (a, b) { return String(b.x.ontvangen).localeCompare(String(a.x.ontvangen)); });
    $('[data-kt-lijst]').innerHTML = alles.length ? alles.slice(0, 40).map(function (r) {
      var x = r.x, act = ACTIE[r.s][x.status], kop = r.s === 'afspraak' ? (x.soort === 'bezichtiging' ? 'Bezichtiging' : 'Keukentafelgesprek') + ', ' + A.lang(x.datum) + ' om ' + A.punt(x.tijd) : SOORT[r.s], tel = String(x.telefoon || '').replace(/[^\d+]/g, '');
      return '<article class="kt-rij"><header><span class="kt-status s-' + esc(x.status) + '">' + esc(x.status) + '</span><small>' + esc(x.id) + '</small></header><h3>' + esc(kop) + '</h3><p>' + esc([x.woning || x.adres, x.voorkeur, x.opmerking || x.bericht].filter(Boolean).join('. ')) + '</p><p><b>' + esc(x.naam) + '</b>' + (tel ? ' · <a href="tel:' + esc(tel) + '">' + esc(x.telefoon) + '</a>' : '') + (x.email ? ' · <a href="mailto:' + esc(x.email) + '">' + esc(x.email) + '</a>' : '') + '</p><div class="kt-knoppen">' + (act ? '<button type="button" data-status="' + act[0] + '" data-soort="' + r.s + '" data-id="' + esc(x.id) + '">' + act[1] + '</button>' : '') + (r.s === 'afspraak' && /gereserveerd|bevestigd/.test(x.status) ? '<button type="button" class="zacht" data-status="geannuleerd" data-soort="afspraak" data-id="' + esc(x.id) + '">Annuleer</button>' : '') + '</div></article>';
    }).join('') : '<p class="kt-leeg">Nog niets binnengekomen. <a class="rood" href="aanbod.html#bezichtiging">Plan een bezichtiging op de site</a> en je ziet hem hier verschijnen.</p>';
    $('[data-kt-feed]').innerHTML = demo ? 'Op de eigen server krijgt het kantoor een agendalink voor Outlook, Google of Apple Agenda.' : 'Zet deze agenda in Outlook, Google of Apple: <a class="rood" href="agenda.ics?token=' + encodeURIComponent(token) + '">kopieer de agendalink</a>.';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-blok]'), s = e.target.closest('[data-status]');
    if (b) api('blokkade', { datum: b.dataset.blok, tijd: b.dataset.tijd }).then(laad);
    if (s) { s.disabled = true; api(s.dataset.soort + '/' + s.dataset.id + '/status', { status: s.dataset.status }).then(laad); }
  });
  $('[data-kt-inlog]').addEventListener('submit', function (e) { e.preventDefault(); token = this.token.value.trim(); laad(); });
  window.addEventListener('storage', laad);
  laad();
})();
