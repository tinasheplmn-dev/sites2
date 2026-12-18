/* Zelf een bezichtiging plannen, powered by Mettafel. Twee rustige stappen: moment kiezen, gegevens invullen.
   Zet <div data-planner data-soort="bezichtiging" data-woning="Adres, Plaats"></div> neer; de rest gaat vanzelf. */
(function () {
  'use strict';
  var A = window.BHAgenda, teller = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }
  function maandag(iso) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }
  function plus(iso, n) { var d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function vrij(d) { return d ? d.tijden.filter(function (t) { return t.vrij; }) : []; }

  function maak(el, opt) {
    var nr = ++teller, dagen = [], weken = [], week = 0, keuze = { datum: '', tijd: '' }, woning = opt.woning || '';
    el.classList.add('planner');
    el.innerHTML = '<div class="pl-top"><p class="pl-titel">' + esc(opt.titel || 'Plan je bezichtiging') + '</p><p class="pl-sub">' + A.INSTELLING.duur.bezichtiging + ' minuten, samen met Jacques of George</p></div>'
      + '<div class="pl-stap" data-s="moment">'
      + (opt.woningen ? '<label class="pl-woning">Woning<select>' + opt.woningen.map(function (w) { return '<option' + (w === woning ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select></label>' : '')
      + '<div class="pl-week"><button type="button" data-week="-1" aria-label="Vorige week">' + ik('i-pijl-links') + '</button><p aria-live="polite"></p><button type="button" data-week="1" aria-label="Volgende week">' + ik('i-pijl') + '</button></div>'
      + '<div class="pl-dagen" role="group" aria-label="Kies een dag"></div><div class="pl-tijden" aria-live="polite"><p class="pl-leeg">Agenda laden...</p></div>'
      + '<button type="button" class="pl-link" data-naar="anders">Liever \'s avonds of op zaterdag?</button></div>'
      + '<form class="pl-stap" data-s="gegevens" novalidate hidden><div class="pl-gekozen">' + ik('i-kalender') + '<p><b></b><span></span></p><button type="button" data-naar="moment">Wijzig</button></div>' + velden('Reserveer dit moment') + '</form>'
      + '<form class="pl-stap" data-s="anders" novalidate hidden><p class="pl-uitleg">Wanneer komt het je uit? We bellen je binnen één werkdag om een moment af te spreken.</p><div class="pl-twee">' + [['Doordeweeks \'s avonds', 'Avond'], ['Zaterdag', 'Zaterdag']].map(function (v, i) { return '<label class="pl-optie"><input type="radio" name="voorkeur-' + nr + '" value="' + v[0] + '"' + (i ? '' : ' checked') + '><span>' + v[1] + '</span></label>'; }).join('') + '</div>' + velden('Vraag dit aan') + '<button type="button" class="pl-link" data-naar="moment">Terug naar de agenda</button></form>'
      + '<div class="pl-stap pl-klaar" data-s="klaar" hidden></div>'
      + '<p class="mettafel-noot">Agenda powered by <a href="https://servemore.nl" rel="noopener" target="_blank">ServeMore.nl</a></p>';
    function velden(knop) { return '<label>Naam<input name="naam" autocomplete="name"></label><label>Telefoonnummer<input name="telefoon" type="tel" inputmode="tel" autocomplete="tel"></label><button class="knop knop-vol" type="submit">' + knop + '</button><p class="fout" role="alert" hidden></p>'; }
    function vak(s) { return el.querySelector('[data-s="' + s + '"]'); }
    function naar(s) { ['moment', 'gegevens', 'anders', 'klaar'].forEach(function (x) { vak(x).hidden = x !== s; }); if (s === 'gegevens' || s === 'anders') { var i = vak(s).querySelector('input[name="naam"]'); if (matchMedia('(min-width: 861px)').matches) i.focus({ preventScroll: true }); } }

    function laad() {
      return fetch('api/agenda?soort=bezichtiging&woning=' + encodeURIComponent(woning)).then(function (r) { return r.json(); }).then(function (j) {
        dagen = j.dagen; el.dataset.demo = j.demo ? '1' : ''; weken = [];
        dagen.forEach(function (d) { var m = maandag(d.datum); if (weken.indexOf(m) === -1) weken.push(m); });
        var nu = dagen.find(function (d) { return d.datum === keuze.datum; }); if (!vrij(nu).length) nu = dagen.find(function (d) { return vrij(d).length; });
        keuze = { datum: nu ? nu.datum : '', tijd: '' }; week = nu ? weken.indexOf(maandag(nu.datum)) : 0; teken();
      }).catch(function () { el.querySelector('.pl-tijden').innerHTML = '<p class="pl-leeg">De agenda laadt even niet. Bel <a href="tel:+31735032062">073 503 2062</a>, dan plannen we het samen.</p>'; });
    }
    function teken() {
      var start = weken[week], vijf = [0, 1, 2, 3, 4].map(function (n) { return plus(start, n); }), a = A.lang(vijf[0]).split(' '), b = A.lang(vijf[4]).split(' ');
      el.querySelector('.pl-week p').textContent = a[1] + (a[2] === b[2] ? '' : ' ' + a[2]) + ' tot en met ' + b[1] + ' ' + b[2];
      el.querySelector('[data-week="-1"]').disabled = week === 0; el.querySelector('[data-week="1"]').disabled = week === weken.length - 1;
      el.querySelector('.pl-dagen').innerHTML = vijf.map(function (iso) {
        var d = dagen.find(function (x) { return x.datum === iso; }), n = vrij(d).length, k = A.kort(iso);
        return '<button type="button" class="pl-dag" data-dag="' + iso + '" aria-pressed="' + (iso === keuze.datum) + '" aria-label="' + A.lang(iso) + (n ? ', ' + n + ' tijden vrij' : ', niet beschikbaar') + '"' + (n ? '' : ' disabled') + '><span>' + k.dag + '</span><b>' + k.nr + '</b></button>';
      }).join('');
      var dag = dagen.find(function (d) { return d.datum === keuze.datum; }), tijden = vrij(dag);
      el.querySelector('.pl-tijden').innerHTML = dag && vijf.indexOf(keuze.datum) > -1 ? '<p class="pl-dagnaam">' + A.lang(dag.datum) + '</p><div>' + tijden.map(function (t) { return '<button type="button" class="pl-tijd" data-tijd="' + t.tijd + '">' + A.punt(t.tijd) + '</button>'; }).join('') + '</div>' : '<p class="pl-leeg">Kies een dag, dan zie je de vrije tijden.</p>';
    }
    el.addEventListener('click', function (e) {
      var d = e.target.closest('.pl-dag'), t = e.target.closest('.pl-tijd'), w = e.target.closest('[data-week]'), n = e.target.closest('[data-naar]');
      if (w) { week = Math.max(0, Math.min(weken.length - 1, week + +w.dataset.week)); var eerste = dagen.find(function (x) { return maandag(x.datum) === weken[week] && vrij(x).length; }); keuze.datum = eerste ? eerste.datum : ''; teken(); }
      if (d) { keuze.datum = d.dataset.dag; teken(); var dk = el.querySelector('.pl-dag[aria-pressed="true"]'); if (dk) dk.focus({ preventScroll: true }); }
      if (t) { keuze.tijd = t.dataset.tijd; var g = el.querySelector('.pl-gekozen'); g.querySelector('b').textContent = A.lang(keuze.datum); g.querySelector('span').textContent = A.punt(keuze.tijd) + ' uur' + (opt.woningen ? ', ' + woning.split(',')[0] : ''); naar('gegevens'); }
      if (n) naar(n.dataset.naar);
    });
    var kies = el.querySelector('.pl-woning select'); if (kies) kies.addEventListener('change', function () { woning = kies.value; laad(); });

    function stuur(form, soort, data, gelukt) {
      var f = form.querySelector('.fout'), knop = form.querySelector('button[type="submit"]'), tekst = knop.textContent, mist = []; f.hidden = true;
      data.naam = form.naam.value.trim(); data.telefoon = form.telefoon.value.trim(); data.woning = woning;
      if (!data.naam) mist.push('je naam'); if (data.telefoon.replace(/\D/g, '').length < 10) mist.push('een telefoonnummer van 10 cijfers');
      if (mist.length) { f.textContent = 'Vul nog in: ' + mist.join(' en ') + '.'; f.hidden = false; return; }
      knop.disabled = true; knop.textContent = 'Even vastzetten...';
      fetch('api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.ok) { data.id = j.id; return gelukt(data); }
        f.textContent = j.fout || 'Dat lukte niet. Bel ons gerust.'; f.hidden = false; return laad();
      }).catch(function () { f.textContent = 'Dat lukte niet. Bel 073 503 2062, dan zetten we het er samen in.'; f.hidden = false; }).then(function () { knop.disabled = false; knop.textContent = tekst; });
    }
    function klaar(kop, regels, extra) {
      var k = vak('klaar'); k.innerHTML = '<span class="pl-vink">' + ik('i-vink') + '</span><p class="pl-titel">' + kop + '</p><dl>' + regels.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd></div>'; }).join('') + '</dl>' + extra + (el.dataset.demo ? '<p class="pl-demo">Voorbeeldversie: deze afspraak staat alleen op dit apparaat.</p>' : '');
      el.querySelector('.pl-top').hidden = true; naar('klaar'); k.setAttribute('tabindex', '-1'); k.focus({ preventScroll: true });
    }
    vak('gegevens').addEventListener('submit', function (e) {
      e.preventDefault();
      stuur(this, 'afspraak', { soort: 'bezichtiging', datum: keuze.datum, tijd: keuze.tijd }, function (d) {
        klaar('Je moment is gereserveerd', [['Woning', woning], ['Dag', A.lang(d.datum)], ['Tijd', A.punt(d.tijd) + ' uur'], ['Nummer', d.id]], '<p class="pl-uitleg">We stemmen het af met de bewoners en bellen je ter bevestiging.</p><a class="knop knop-lijn" download="bezichtiging-brouwers-honselaar.ics" href="data:text/calendar;charset=utf-8,' + encodeURIComponent(A.ics([d])) + '">' + ik('i-kalender') + ' Zet in je agenda</a>');
      });
    });
    vak('anders').addEventListener('submit', function (e) {
      e.preventDefault(); var v = this.querySelector('input[type="radio"]:checked').value;
      stuur(this, 'bezichtiging', { voorkeur: v }, function (d) { klaar('We bellen je', [['Woning', woning], ['Voorkeur', v], ['Nummer', d.id]], '<p class="pl-uitleg">Binnen één werkdag hoor je van ons wanneer je kunt komen kijken.</p>'); });
    });
    laad();
    return { woning: function (w) { if (kies) kies.value = w; woning = w; el.querySelector('.pl-top').hidden = false; naar('moment'); laad(); } };
  }
  window.BHPlanner = { maak: maak };
  document.querySelectorAll('[data-planner]').forEach(function (el) {
    var lijst = el.querySelector('script[type="application/json"]'), woningen = lijst ? JSON.parse(lijst.textContent) : null, gevraagd = new URLSearchParams(location.search).get('woning');
    el.bhPlanner = maak(el, { woning: el.dataset.woning || (woningen && (woningen.indexOf(gevraagd) > -1 ? gevraagd : woningen[0])) || '', woningen: woningen, titel: el.dataset.titel });
  });
})();
