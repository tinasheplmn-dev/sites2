/* Boxingstudio MM: de try-out boeken en betalen in één kaart.
   Stap 1 gegevens, stap 2 training en moment, stap 3 afrekenen met iDEAL, dan de eindkaart.
   Alles gebeurt in deze browser: de gegevens staan in localStorage, er gaat niets naar een server,
   en de betaling wordt hier alleen afgebeeld (geen betaalprovider, geen verzoek naar buiten).
   Lessen en tijden komen uit window.MM_PLANNER (gezet in _bouw/bouw.mjs, uit het rooster). */
(function () {
  'use strict';
  var planner = document.querySelector('[data-planner]');
  if (!planner) return;
  var C = window.MM_PLANNER || {};
  var SLEUTEL = C.sleutel || 'mm-tryout';
  var LES = C.lessen || {};
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || null; } catch (e) { return null; } }
  function bewaar(d) { try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch (e) {} }
  var staat = lees() || { account: null, boeking: null };

  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var KORT = ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var MAX = 8;

  var $ = function (s, el) { return (el || planner).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || planner).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var twee = function (n) { return (n < 10 ? '0' : '') + n; };
  var euro = function (n) { return '€ ' + n + ',00'; };

  var concept = { les: 'personal', moment: null };

  /* ---------- momenten: de komende twee weken, minstens twee uur vooruit ---------- */
  function momenten(les) {
    var nu = new Date(), lijst = [], rooster = (LES[les] || {}).rooster || {};
    for (var i = 0; i < 15 && lijst.length < MAX; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      var opDag = rooster[d.getDay()] || [];
      for (var j = 0; j < opDag.length && lijst.length < MAX; j++) {
        var tijd = opDag[j][0], van = tijd.split('-')[0].split('.');
        var start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +van[0], +van[1]);
        if (start.getTime() - nu.getTime() < 2 * 3600 * 1000) continue;
        lijst.push({ iso: d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()), van: tijd.split('-')[0], tot: tijd.split('-')[1], les: opDag[j][1], dag: d.getDay(), nr: d.getDate(), maand: d.getMonth(), over: i });
      }
    }
    return lijst;
  }
  /* "Smallgroup, Heavybag Attack", "Personal training, 1-op-1", "Kids boxing" */
  function lesTekst(l, m, tussen) { return (l.naam || '') + (m.les && m.les !== l.naam ? tussen + m.les : ''); }
  function vanIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function datumTekst(m) { var d = vanIso(m.iso); return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; }
  function tijdVan(m, veld) { var d = vanIso(m.iso), v = m[veld].split('.'); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]); }

  /* ---------- stappen ---------- */
  function toon(stap, focus) {
    $$('[data-stap]').forEach(function (el) { el.hidden = el.dataset.stap !== String(stap); });
    var nr = stap === 'klaar' ? 4 : +stap;
    $$('[data-stapknop]').forEach(function (li) {
      var n = +li.dataset.stapknop;
      li.classList.toggle('actief', n === nr);
      li.classList.toggle('gedaan', n < nr);
      if (n === nr) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    planner.classList.toggle('is-klaar', stap === 'klaar');
    if (planner.getBoundingClientRect().top < 0) planner.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' });
    if (focus) { var h = $('[data-stap="' + stap + '"] h2'); if (h) h.focus({ preventScroll: true }); }
  }
  function meld(form, tekst) {
    var m = $('[data-melding]', form);
    if (!m) return;
    m.hidden = !tekst; m.textContent = tekst || '';
  }

  var f1 = $('[data-stap="1"]'), f2 = $('[data-stap="2"]'), f3 = $('[data-stap="3"]');
  var lijst2 = [];

  /* stap 1: wie komt er */
  f1.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f1);
    var naam = String(d.get('naam') || '').trim(), mail = String(d.get('mail') || '').trim();
    if (!naam) { meld(f1, 'Vul je voornaam in, dan weet je motivator wie er komt.'); $('#pl-naam').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { meld(f1, 'Vul een geldig e-mailadres in. Daar sturen we je bevestiging en betaalbewijs naartoe.'); $('#pl-mail').focus(); return; }
    meld(f1, '');
    staat.account = { naam: naam, mail: mail, ervaring: String(d.get('ervaring') || ''), taal: String(d.get('taal') || '') };
    bewaar(staat);
    tekenLes();
    toon(2, true);
  });

  /* stap 2: de gekozen training bepaalt welke momenten je ziet */
  function gekozenLes() { var r = $('input[name="les"]:checked', f2); return r ? r.value : 'personal'; }
  function tekenLes() {
    var les = gekozenLes();
    if (concept.les !== les) concept.moment = null;
    concept.les = les;
    $('[data-lesuitleg]').textContent = (LES[les] || {}).uitleg || '';
    lijst2 = momenten(les);
    var doel = $('[data-momenten]');
    if (!lijst2.length) { doel.innerHTML = '<p class="planner-melding">Hiervoor staat de komende twee weken niets open. Kies een andere training, of bel ' + esc(C.tel || '') + '.</p>'; return; }
    doel.innerHTML = lijst2.map(function (m, i) {
      var wanneer = m.over === 0 ? 'Vandaag' : m.over === 1 ? 'Morgen' : KORT[m.dag];
      var aan = concept.moment && concept.moment.iso === m.iso && concept.moment.van === m.van;
      return '<label class="moment"><input type="radio" name="moment" value="' + i + '"' + (aan ? ' checked' : '') + '>' +
        '<span><span class="moment-dag">' + wanneer + ' ' + m.nr + ' ' + MAANDEN[m.maand].slice(0, 3) + '</span><strong class="moment-tijd">' + m.van + '</strong><span class="moment-les">' + esc(m.les) + '</span></span></label>';
    }).join('');
    meld(f2, '');
  }
  $$('input[name="les"]', f2).forEach(function (r) { r.addEventListener('change', tekenLes); });

  f2.addEventListener('submit', function (e) {
    e.preventDefault();
    var k = new FormData(f2).get('moment');
    if (k === null || !lijst2[+k]) { meld(f2, 'Kies eerst een moment.'); return; }
    meld(f2, '');
    concept.les = gekozenLes();
    concept.moment = lijst2[+k];
    var m = concept.moment, l = LES[concept.les] || {}, a = staat.account || {};
    $('[data-samenvatting]').innerHTML = [
      ['Try-out', esc(lesTekst(l, m, ', '))],
      ['Datum', datumTekst(m)],
      ['Tijd', m.van + ' tot ' + m.tot + ' uur'],
      ['Voor', esc(a.naam) + (a.taal === 'Engels' ? ', in het Engels' : '')]
    ].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    toon(3, true);
  });

  /* stap 3: afrekenen. De betaling wordt hier afgebeeld: twee korte schermen, dan de eindkaart. */
  var scherm = $('[data-betaalscherm]'), betaalknop = $('[data-betaalknop]');
  f3.addEventListener('submit', function (e) {
    e.preventDefault();
    var bank = $('input[name="bank"]:checked', f3);
    if (!bank) { meld(f3, 'Kies je bank om met iDEAL te betalen.'); return; }
    meld(f3, '');
    var bankNaam = bank.dataset.naam || bank.value;
    betaalknop.disabled = true;
    $('[data-betaal-titel]').textContent = 'Betalen bij ' + bankNaam;
    $('[data-betaal-regel]').textContent = euro(C.prijs || 15) + ' aan ' + (C.club || '') + ' via iDEAL';
    scherm.classList.remove('betaald');
    scherm.hidden = false;
    planner.classList.add('is-betalen');
    setTimeout(function () {
      scherm.classList.add('betaald');
      $('[data-betaal-titel]').textContent = 'Betaald';
      $('[data-betaal-regel]').textContent = euro(C.prijs || 15) + ' ontvangen, dank je wel!';
      setTimeout(function () {
        staat.boeking = {
          les: concept.les, moment: concept.moment, gemaakt: new Date().toISOString(),
          betaling: { bank: bankNaam, bedrag: C.prijs || 15, kenmerk: 'MM' + String(Date.now()).slice(-7) }
        };
        bewaar(staat);
        scherm.hidden = true;
        planner.classList.remove('is-betalen');
        betaalknop.disabled = false;
        tekenKlaar('Je bevestiging en betaalbewijs zijn onderweg naar ' + staat.account.mail + '.', true);
      }, 750);
    }, 1150);
  });

  $$('[data-terug]').forEach(function (k) { k.addEventListener('click', function () { toon(k.dataset.terug, true); }); });

  /* ---------- eindkaart ---------- */
  function tekenKlaar(melding, focus) {
    var a = staat.account, b = staat.boeking;
    if (!a || !b) { toon(1); return; }
    var m = b.moment, l = LES[b.les] || {}, d = vanIso(m.iso), geweest = tijdVan(m, 'tot').getTime() < Date.now();
    var bet = b.betaling || {};
    $('[data-k-weekdag]').textContent = DAGEN[d.getDay()];
    $('[data-k-dagnr]').textContent = d.getDate();
    $('[data-k-maand]').textContent = MAANDEN[d.getMonth()];
    $('[data-k-label]').textContent = geweest ? 'Je try-out is geweest' : 'Try-out bij ' + (C.club || '');
    $('[data-k-titel]').textContent = geweest ? 'Smaakt het naar meer?' : 'Betaald, je try-out staat';
    $('[data-k-tijd]').textContent = m.van + ' tot ' + m.tot + ' uur, ' + lesTekst(l, m, ', ');
    $('[data-k-betaald]').textContent = euro(bet.bedrag || C.prijs || 15) + ' betaald met iDEAL' + (bet.bank ? ' (' + bet.bank + ')' : '') + (bet.kenmerk ? ', kenmerk ' + bet.kenmerk : '');
    $('[data-agenda]').hidden = geweest;
    var km = $('[data-k-melding]');
    if (geweest) melding = 'Verder trainen? Kijk bij rooster en prijzen, of app ons even.';
    km.hidden = !melding; km.textContent = melding || '';
    toon('klaar', focus);
  }

  /* agenda: een echt .ics-bestand, met een herinnering twee uur vooraf */
  $('[data-agenda]').addEventListener('click', function () {
    var b = staat.boeking; if (!b) return;
    var f = function (d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; };
    var titel = 'Try-out bij ' + (C.club || '');
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + (C.club || '') + '//Try-out//NL', 'BEGIN:VEVENT', 'UID:tryout-' + b.moment.iso + '-' + b.moment.van.replace('.', '') + '@' + SLEUTEL, 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(tijdVan(b.moment, 'van')), 'DTEND:' + f(tijdVan(b.moment, 'tot')), 'SUMMARY:' + titel, 'LOCATION:' + String(C.adres || '').replace(/,/g, '\\,'), 'DESCRIPTION:Neem sportkleding\\, schone sportschoenen\\, water en een handdoek mee. Vragen: ' + (C.tel || ''), 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + titel, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'try-out-boxingstudio-mm.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* nog iemand aanmelden: terug naar stap 1 voor een nieuwe try-out */
  $('[data-opnieuw]').addEventListener('click', function () {
    staat.boeking = null; bewaar(staat);
    concept.moment = null;
    $('#pl-naam').value = ''; $('#pl-mail').value = staat.account ? staat.account.mail : '';
    toon(1, true);
  });

  /* ---------- start ---------- */
  var gevraagd = new URLSearchParams(location.search).get('les');
  if (gevraagd && LES[gevraagd]) { var r = $('input[name="les"][value="' + gevraagd + '"]', f2); if (r) r.checked = true; }
  if (staat.account && staat.boeking) tekenKlaar('');
  else if (staat.account) { $('#pl-naam').value = staat.account.naam || ''; $('#pl-mail').value = staat.account.mail || ''; }
})();
