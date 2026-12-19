/* Ali & van Es Boxing: de proeflesplanner op proefles.html. Alleen in de browser: de proefles staat in localStorage
   van dit apparaat, er gaat niets naar een server en er gaan geen mails uit. Lessen, tijden en adres komen uit
   window.AVE_PLANNER (gezet in _bouw/bouw.mjs uit het rooster). proefles.html?les=kickfit zet die les alvast aan. */
(function () {
  'use strict';
  var planner = document.querySelector('[data-planner]');
  var C = window.AVE_PLANNER;
  if (!planner || !C) return;

  var SLEUTEL = C.sleutel || 'ave-proefles';
  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL)) || null; } catch (e) { return null; } }
  function bewaar(d) { try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); } catch (e) {} }
  var staat = lees() || { wie: null, boeking: null };

  var LES = C.lessen || {};
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  var $ = function (s, el) { return (el || planner).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || planner).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var twee = function (n) { return (n < 10 ? '0' : '') + n; };
  var MAIL_OK = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  var concept = { les: C.standaard, moment: null };

  /* ---------- momenten: de komende twee weken, minstens twee uur vooruit ---------- */
  function momenten(les) {
    var nu = new Date(), lijst = [], rooster = (LES[les] || {}).rooster || {};
    for (var i = 0; i < 15 && lijst.length < 8; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      var tijd = rooster[d.getDay()];
      if (!tijd) continue;
      var van = tijd.split('-')[0], tot = tijd.split('-')[1], v = van.split('.');
      var start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]);
      if (start.getTime() - nu.getTime() < 2 * 3600 * 1000) continue;
      lijst.push({ iso: d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()), van: van, tot: tot, dag: d.getDay(), nr: d.getDate(), maand: d.getMonth(), over: i });
    }
    return lijst;
  }
  function vanIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function datumTekst(m) { var d = vanIso(m.iso); return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; }
  function tijdVan(m, veld) { var d = vanIso(m.iso), v = m[veld].split('.'); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]); }

  function tekenMomenten(doel, naam, gekozen, les) {
    var lijst = momenten(les);
    if (!lijst.length) {
      doel.innerHTML = '<p class="planner-melding">Deze les staat de komende twee weken niet meer op het rooster. Kies een andere les, of vraag Amar of Roel naar een moment.</p>';
      return lijst;
    }
    doel.innerHTML = lijst.map(function (m, i) {
      var wanneer = m.over === 0 ? 'Vandaag' : m.over === 1 ? 'Morgen' : KORT[m.dag];
      var aan = gekozen && gekozen.iso === m.iso && gekozen.van === m.van;
      return '<label class="moment"><input type="radio" name="' + naam + '" value="' + i + '"' + (aan ? ' checked' : '') + '>' +
        '<span><span class="moment-dag">' + wanneer + '</span><strong class="moment-nr">' + m.nr + ' ' + MAANDEN[m.maand].slice(0, 3) + '</strong><span class="moment-tijd">' + m.van + '-' + m.tot + '</span></span></label>';
    }).join('');
    return lijst;
  }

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
    if (planner.getBoundingClientRect().top < 0) planner.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (focus) { var h = $('[data-stap="' + stap + '"] h2'); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); } }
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
    if (!naam) { meld(f1, 'Vul je voornaam in, dan weten Amar en Roel wie er komt.'); $('#pl-naam').focus(); return; }
    if (!MAIL_OK.test(mail)) { meld(f1, 'Vul een geldig e-mailadres in.'); $('#pl-mail').focus(); return; }
    meld(f1, '');
    staat.wie = { naam: naam, mail: mail, ervaring: String(d.get('ervaring') || '') };
    bewaar(staat);
    tekenLes();
    toon(2, true);
  });

  /* stap 2: de gekozen les bepaalt welke momenten je ziet */
  function gekozenLes() { var r = $('input[name="les"]:checked', f2); return r ? r.value : C.standaard; }
  function tekenLes() {
    var les = gekozenLes();
    if (concept.les !== les) concept.moment = null;
    concept.les = les;
    $('[data-lesuitleg]').textContent = (LES[les] || {}).uitleg || '';
    lijst2 = tekenMomenten($('[data-momenten]'), 'moment', concept.moment, les);
    meld(f2, '');
  }
  $$('input[name="les"]', f2).forEach(function (r) { r.addEventListener('change', tekenLes); });

  f2.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f2);
    if (d.get('moment') === null || !lijst2[+d.get('moment')]) { meld(f2, 'Kies eerst een moment.'); return; }
    meld(f2, '');
    concept.les = gekozenLes();
    concept.moment = lijst2[+d.get('moment')];
    var w = staat.wie, l = LES[concept.les];
    $('[data-samenvatting]').innerHTML = [
      ['Wie', esc(w.naam) + (w.ervaring ? ', ' + esc(w.ervaring.toLowerCase()) : '')],
      ['Les', esc(l.naam) + ', gratis proefles'],
      ['Wanneer', datumTekst(concept.moment) + ', ' + concept.moment.van + ' tot ' + concept.moment.tot + ' uur'],
      ['Waar', esc(C.adres) + '<br><small>' + esc(C.ingang) + '</small>'],
      ['E-mail', esc(w.mail)]
    ].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    toon(3, true);
  });

  f3.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f3.elements.akkoord.checked) { meld(f3, 'Vink aan dat je fit genoeg bent om te sporten.'); return; }
    meld(f3, '');
    staat.boeking = { les: concept.les, moment: concept.moment, gemaakt: new Date().toISOString() };
    bewaar(staat);
    tekenKlaar('Gelukt, ' + staat.wie.naam + '. Je gratis proefles staat erin.', true);
  });

  $$('[data-terug]').forEach(function (k) { k.addEventListener('click', function () { toon(k.dataset.terug, true); }); });

  /* ---------- de eindkaart ---------- */
  function tekenKlaar(melding, focus) {
    var w = staat.wie, b = staat.boeking;
    if (!w || !b || !LES[b.les]) { toon(1); return; }
    var m = b.moment, l = LES[b.les], d = vanIso(m.iso), geweest = tijdVan(m, 'tot').getTime() < Date.now();
    $('[data-k-weekdag]').textContent = DAGEN[d.getDay()];
    $('[data-k-dagnr]').textContent = d.getDate();
    $('[data-k-maand]').textContent = MAANDEN[d.getMonth()];
    $('[data-k-label]').textContent = geweest ? 'Je proefles is geweest' : 'Je gratis proefles staat';
    $('[data-k-titel]').textContent = geweest ? 'Smaakt het naar meer?' : 'Tot ' + DAGEN[d.getDay()] + ', ' + w.naam;
    $('[data-k-tijd]').textContent = m.van + ' tot ' + m.tot + ' uur, ' + l.naam.toLowerCase();
    $('[data-k-wie]').textContent = 'Voor ' + w.naam + (w.ervaring ? ', ' + w.ervaring.toLowerCase() : '');
    var vraag = 'Hoi Amar! Ik heb een gratis proefles ' + l.naam.toLowerCase() + ' gepland op ' + datumTekst(m) + ' om ' + m.van + ' uur.';
    $('[data-k-wa]').href = 'https://wa.me/' + C.wa + '?text=' + encodeURIComponent(vraag);
    $('[data-k-mail]').href = 'mailto:' + C.mail + '?subject=' + encodeURIComponent('Vraag over mijn proefles op ' + datumTekst(m));
    $('[data-verplaats]').hidden = geweest; $('[data-annuleer]').hidden = geweest; $('[data-agenda]').hidden = geweest;
    $('[data-verplaatspaneel]').hidden = true;
    var km = $('[data-k-melding]');
    if (geweest) melding = 'Je proefles is geweest. Verder trainen? Schrijf je in via het inschrijfformulier, of plan een nieuwe proefles in een andere les.';
    km.hidden = !melding; km.textContent = melding || '';
    toon('klaar', focus);
  }

  /* agenda: een echt .ics-bestand, gemaakt in de browser */
  $('[data-agenda]').addEventListener('click', function () {
    var b = staat.boeking; if (!b) return;
    var l = LES[b.les] || {};
    var f = function (d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; };
    var ics = function (t) { return String(t).replace(/\\/g, '\\\\').replace(/[,;]/g, function (c) { return '\\' + c; }); };
    var regels = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + C.club + '//Proefles//NL', 'BEGIN:VEVENT',
      'UID:proefles-' + b.moment.iso + '-' + b.moment.van.replace('.', '') + '@' + SLEUTEL, 'DTSTAMP:' + f(new Date()),
      'DTSTART:' + f(tijdVan(b.moment, 'van')), 'DTEND:' + f(tijdVan(b.moment, 'tot')),
      'SUMMARY:' + ics('Gratis proefles ' + (l.naam || '').toLowerCase() + ' bij ' + C.club),
      'LOCATION:' + ics(C.adres + ' (' + C.ingang + ')'),
      'DESCRIPTION:' + ics('Neem ' + C.meenemen + ' mee. Kom tien minuten eerder. Vragen? Bel Roel: ' + C.tel),
      'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + ics('Proefles bij ' + C.club), 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'];
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([regels.join('\r\n')], { type: 'text/calendar' }));
    a.download = 'proefles-ali-van-es.ics';
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* verplaatsen: naar een ander moment van dezelfde les */
  var paneel = $('[data-verplaatspaneel]'), lijstV = [];
  $('[data-verplaats]').addEventListener('click', function () {
    paneel.hidden = !paneel.hidden;
    if (!paneel.hidden) lijstV = tekenMomenten($('[data-momenten-verplaats]'), 'nieuw', staat.boeking.moment, staat.boeking.les);
  });
  paneel.addEventListener('change', function (e) {
    if (e.target.name !== 'nieuw') return;
    var m = lijstV[+e.target.value];
    if (!m || (m.iso === staat.boeking.moment.iso && m.van === staat.boeking.moment.van)) return;
    staat.boeking.moment = m; bewaar(staat);
    tekenKlaar('Verplaatst naar ' + datumTekst(m) + ' om ' + m.van + ' uur.');
  });

  /* annuleren: twee keer klikken, daarna mag je opnieuw plannen */
  var annuleer = $('[data-annuleer]'), annuleerHtml = annuleer.innerHTML;
  annuleer.addEventListener('click', function () {
    if (annuleer.dataset.zeker !== 'ja') { annuleer.dataset.zeker = 'ja'; annuleer.lastChild.textContent = ' Zeker weten? Klik nog eens'; return; }
    annuleer.dataset.zeker = ''; annuleer.innerHTML = annuleerHtml;
    staat.boeking = null; bewaar(staat);
    concept.moment = null;
    $('#pl-naam').value = staat.wie.naam; $('#pl-mail').value = staat.wie.mail;
    toon(1, true);
    meld(f1, 'Je proefles is geannuleerd. Je kunt meteen een nieuw moment kiezen.');
  });

  /* ---------- start ---------- */
  var gevraagd = (location.search.match(/[?&]les=([a-z]+)/) || [])[1];
  if (gevraagd && LES[gevraagd]) {
    var r = $('input[name="les"][value="' + gevraagd + '"]', f2);
    if (r) { r.checked = true; concept.les = gevraagd; }
  }
  if (staat.wie && staat.boeking) tekenKlaar('');
  else if (staat.wie) { $('#pl-naam').value = staat.wie.naam || ''; $('#pl-mail').value = staat.wie.mail || ''; }
})();
