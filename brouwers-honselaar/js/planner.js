/* Zelf een moment kiezen: bezichtiging of waardebepaling aan de keukentafel, powered by Mettafel.
   Zet <div data-planner data-soort="bezichtiging" data-woning="Adres, Plaats"></div> neer; de rest gaat vanzelf.
   window.BHPlanner.maak(el, opties) doet hetzelfde vanuit een ander script. */
(function () {
  'use strict';
  var A = window.BHAgenda, teller = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }

  function maak(el, opt) {
    var nr = ++teller, dagen = [], gekozen = { datum: '', tijd: '' };
    var bez = opt.soort === 'bezichtiging';
    var st = { woning: opt.woning || '' };
    el.classList.add('planner');

    function laad() {
      return fetch('api/agenda?soort=' + opt.soort + '&woning=' + encodeURIComponent(st.woning)).then(function (r) { return r.json(); }).then(function (j) {
        dagen = j.dagen; el.dataset.demo = j.demo ? '1' : '';
        if (!gekozen.datum || !dagen.some(function (d) { return d.datum === gekozen.datum; })) { var eerste = dagen.find(function (d) { return d.tijden.some(function (t) { return t.vrij; }); }); gekozen.datum = eerste ? eerste.datum : ''; }
        tekenDagen(); tekenTijden();
      }).catch(function () { el.querySelector('.pl-tijden').innerHTML = '<p>De agenda laadt even niet. Bel <a class="rood" href="tel:+31735032062">073 503 2062</a>, dan plannen we het samen.</p>'; });
    }
    function tekenDagen() {
      el.querySelector('.pl-dagen').innerHTML = dagen.map(function (d) {
        var k = A.kort(d.datum), n = d.tijden.filter(function (t) { return t.vrij; }).length;
        return '<button type="button" class="pl-dag" data-dag="' + d.datum + '" aria-pressed="' + (d.datum === gekozen.datum) + '" aria-label="' + A.lang(d.datum) + ', ' + n + ' momenten vrij"' + (n ? '' : ' disabled') + '><small>' + k.dag + '</small><b>' + k.nr + '</b><small>' + k.maand + '</small></button>';
      }).join('');
    }
    function tekenTijden() {
      var dag = dagen.find(function (d) { return d.datum === gekozen.datum; });
      var rij = function (titel, lijst) { return '<div class="pl-deel"><span>' + titel + '</span><div>' + lijst.map(function (t) { return '<button type="button" class="pl-tijd" data-tijd="' + t.tijd + '" aria-pressed="' + (t.tijd === gekozen.tijd) + '"' + (t.vrij ? '' : ' disabled aria-label="' + A.punt(t.tijd) + ' bezet"') + '>' + A.punt(t.tijd) + '</button>'; }).join('') + '</div></div>'; };
      el.querySelector('.pl-tijden').innerHTML = dag ? '<p class="pl-kop">' + A.lang(dag.datum) + '</p>' + rij('Ochtend', dag.tijden.filter(function (t) { return t.tijd < '12'; })) + rij('Middag', dag.tijden.filter(function (t) { return t.tijd > '12'; })) : '<p>De komende drie weken zitten vol. Bel ons even, dan kijken we samen.</p>';
      var keuze = el.querySelector('.pl-keuze');
      keuze.hidden = !gekozen.tijd;
      if (gekozen.tijd) keuze.querySelector('b').textContent = A.lang(gekozen.datum) + ' om ' + A.punt(gekozen.tijd) + ' uur';
    }
    function fout(t) { var f = el.querySelector('.fout'); f.textContent = t || ''; f.hidden = !t; }

    el.innerHTML = '<div class="pl-top"><span class="pl-titel">' + esc(opt.titel || (bez ? 'Kies zelf je moment' : 'Wanneer komen we langs?')) + '</span><span class="pl-duur">' + ik('i-klok') + ' ' + A.INSTELLING.duur[opt.soort] + ' minuten</span></div>'
      + (opt.woningen ? '<label class="pl-woning">Welke woning<select>' + opt.woningen.map(function (w) { return '<option' + (w === st.woning ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('') + '</select></label>' : '')
      + '<div class="pl-dagen" role="group" aria-label="Kies een dag"></div><div class="pl-tijden" aria-live="polite"><p>Agenda laden...</p></div>'
      + '<form class="pl-keuze" novalidate hidden><p class="pl-gekozen">' + ik('i-kalender') + ' <b></b></p>'
      + (bez || opt.adres ? '' : '<label>Adres van je huis<input name="adres" autocomplete="street-address"></label>')
      + '<div class="twee"><label>Je naam<input name="naam" autocomplete="name"></label><label>Telefoonnummer<input name="telefoon" type="tel" inputmode="tel" autocomplete="tel"></label></div>'
      + '<label>E-mailadres <span class="optioneel">(niet verplicht)</span><input name="email" type="email" autocomplete="email"></label>'
      + '<button class="knop knop-vol" type="submit">' + (bez ? 'Reserveer dit moment' : 'Plan het gesprek') + '</button><p class="fout" role="alert" hidden></p></form>'
      + '<form class="pl-anders" novalidate hidden><p>' + (bez ? 'Bezichtigen kan ook buiten kantooruren.' : 'We komen ook buiten kantooruren.') + ' Laat weten wat je uitkomt, dan bellen we je binnen één werkdag.</p><div class="keuzes"><label><input type="radio" name="pl-voorkeur-' + nr + '" value="Doordeweeks \'s avonds" checked> \'s Avonds</label><label><input type="radio" name="pl-voorkeur-' + nr + '" value="Zaterdag"> Zaterdag</label></div>'
      + '<div class="twee"><label>Je naam<input name="naam" autocomplete="name"></label><label>Telefoonnummer<input name="telefoon" type="tel" inputmode="tel" autocomplete="tel"></label></div><button class="knop knop-vol" type="submit">Vraag dit moment aan</button><p class="fout" role="alert" hidden></p></form>'
      + '<button type="button" class="pl-wissel">Liever \'s avonds of op zaterdag?</button>'
      + '<div class="pl-klaar" hidden></div><p class="mettafel-noot">Agenda powered by <a href="https://mettafel.nl" rel="noopener" target="_blank">Mettafel</a></p>';

    var keuze = el.querySelector('.pl-keuze'), anders = el.querySelector('.pl-anders'), wissel = el.querySelector('.pl-wissel');
    el.addEventListener('click', function (e) {
      var d = e.target.closest('.pl-dag'), t = e.target.closest('.pl-tijd');
      if (d) { gekozen = { datum: d.dataset.dag, tijd: '' }; [].forEach.call(el.querySelectorAll('.pl-dag'), function (x) { x.setAttribute('aria-pressed', String(x === d)); }); tekenTijden(); }
      if (t) { gekozen.tijd = t.dataset.tijd; tekenTijden(); fout(''); var b = el.querySelector('.pl-tijd[aria-pressed="true"]'); if (b) b.focus({ preventScroll: true }); }
    });
    var kies = el.querySelector('.pl-woning select');
    if (kies) kies.addEventListener('change', function () { st.woning = kies.value; gekozen.tijd = ''; laad(); });
    wissel.addEventListener('click', function () {
      var open = anders.hidden; anders.hidden = !open;
      el.querySelector('.pl-dagen').hidden = open; el.querySelector('.pl-tijden').hidden = open; keuze.hidden = open || !gekozen.tijd;
      wissel.textContent = open ? 'Terug naar de agenda' : 'Liever \'s avonds of op zaterdag?';
    });
    function velden(form) { var o = {}; [].forEach.call(form.querySelectorAll('input'), function (i) { if (i.type !== 'radio' || i.checked) o[i.name.indexOf('pl-voorkeur') === 0 ? 'voorkeur' : i.name] = i.value.trim(); }); return o; }
    function klaar(html) {
      [].forEach.call(el.children, function (k) { if (!k.classList.contains('mettafel-noot')) k.hidden = true; });
      var k = el.querySelector('.pl-klaar'); k.innerHTML = html + (el.dataset.demo ? '<p class="pl-demo">Voorbeeldversie: deze afspraak staat alleen op dit apparaat.</p>' : ''); k.hidden = false; k.setAttribute('tabindex', '-1'); k.focus({ preventScroll: true });
    }
    function stuur(form, soort, data, gelukt) {
      var f = form.querySelector('.fout'), knop = form.querySelector('button[type="submit"]'), tekst = knop.textContent; f.hidden = true;
      var mist = []; if (!data.naam) mist.push('je naam'); if ((data.telefoon || '').replace(/\D/g, '').length < 10) mist.push('een telefoonnummer van 10 cijfers'); if ('adres' in data && !data.adres) mist.push('het adres');
      if (mist.length) { f.textContent = 'Vul nog in: ' + mist.join(' en ') + '.'; f.hidden = false; return; }
      knop.disabled = true; knop.textContent = 'Even vastzetten...';
      fetch('api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) { return r.json(); }).then(function (j) {
        if (j.ok) return gelukt(j);
        f.textContent = j.fout || 'Dat lukte niet. Bel ons gerust.'; f.hidden = false; gekozen.tijd = ''; return laad().then(function () { keuze.hidden = false; });
      }).catch(function () { f.textContent = 'Dat lukte niet. Bel 073 503 2062, dan zetten we het er samen in.'; f.hidden = false; })
        .then(function () { knop.disabled = false; knop.textContent = tekst; });
    }
    keuze.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = velden(keuze); data.soort = opt.soort; data.datum = gekozen.datum; data.tijd = gekozen.tijd;
      if (bez) data.woning = st.woning; else if (opt.adres) data.adres = opt.adres;
      if (opt.extra) data.opmerking = opt.extra();
      stuur(keuze, 'afspraak', data, function (j) {
        data.id = j.id; data.status = j.status;
        klaar('<span class="eyebrow">Moment gereserveerd</span><p class="nummer">' + A.lang(data.datum) + ', ' + A.punt(data.tijd) + ' uur</p><p>' + (bez ? esc(st.woning) + '. We stemmen het af met de bewoners en bevestigen je afspraak telefonisch.' : 'Jacques of George komt langs op ' + esc(data.adres) + '. We bellen je vooraf kort ter bevestiging.') + '</p><p class="pl-nr">Afspraak ' + esc(j.id) + '</p><a class="knop knop-lijn" download="afspraak-brouwers-honselaar.ics" href="data:text/calendar;charset=utf-8,' + encodeURIComponent(A.ics([data])) + '">' + ik('i-kalender') + ' Zet in je agenda</a>');
      });
    });
    anders.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = velden(anders); if (bez) data.woning = st.woning; else data.adres = opt.adres || 'nog te bespreken';
      if (opt.extra) data.opmerking = opt.extra();
      stuur(anders, bez ? 'bezichtiging' : 'waardebepaling', data, function (j) { klaar('<span class="eyebrow">Aanvraag ontvangen</span><p class="nummer">' + esc(data.voorkeur) + '</p><p>We bellen je binnen één werkdag om het precieze moment af te spreken.</p><p class="pl-nr">Aanvraag ' + esc(j.id) + '</p>'); });
    });
    laad();
    return { woning: function (w) { if (kies) kies.value = w; st.woning = w; gekozen.tijd = ''; laad(); } };
  }
  window.BHPlanner = { maak: maak };
  document.querySelectorAll('[data-planner]').forEach(function (el) {
    var lijst = el.querySelector('script[type="application/json"]');
    var woningen = lijst ? JSON.parse(lijst.textContent) : null;
    var gevraagd = new URLSearchParams(location.search).get('woning');
    var w = el.dataset.woning || (woningen && (woningen.indexOf(gevraagd) > -1 ? gevraagd : woningen[0])) || '';
    el.bhPlanner = maak(el, { soort: el.dataset.soort, woning: w, woningen: woningen, titel: el.dataset.titel });
  });
})();
