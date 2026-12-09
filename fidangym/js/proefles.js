/* De proeflesplanner. Alleen de voorkant: het account en de proefles staan in localStorage van deze
   browser, er gaat nog niets naar een server en er gaan geen mails uit. Alle clubgegevens, lessen en
   lestijden komen uit window.PLANNER (gevuld door _bouw/bouw.mjs). De achterkant (account, mails,
   clublijst) sluit later aan op dezelfde gegevens: zie README. */
(function () {
  'use strict';
  var planner = document.querySelector('[data-planner]');
  var C = window.PLANNER;
  if (!planner || !C) return;

  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var KORT = ['Zo', 'Ma', 'Di', 'Wo', 'Do', 'Vr', 'Za'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  var $ = function (s, el) { return (el || planner).querySelector(s); };
  var $$ = function (s, el) { return [].slice.call((el || planner).querySelectorAll(s)); };
  var esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var twee = function (n) { return (n < 10 ? '0' : '') + n; };
  var ik = function (id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; };
  var lesNaam = function (id) { return (C.lessen[id] || {}).naam || id; };

  /* ---------- opslag ---------- */
  function lees() { try { return JSON.parse(localStorage.getItem(C.sleutel)) || null; } catch (e) { return null; } }
  function bewaar(d) { try { localStorage.setItem(C.sleutel, JSON.stringify(d)); } catch (e) {} }
  var staat = lees() || { account: null, boeking: null };
  var concept = { account: staat.account || {}, les: null, moment: null, plus1: false };

  /* ---------- trainingsmomenten van één les: de komende twee weken, minstens twee uur vooruit ---------- */
  function momenten(les) {
    var nu = new Date(), lijst = [], rooster = (C.lessen[les] || {}).rooster || {};
    for (var i = 0; i < 15 && lijst.length < 12; i++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + i);
      var tijden = rooster[d.getDay()] || [];
      for (var j = 0; j < tijden.length && lijst.length < 12; j++) {
        var van = tijden[j].split('-')[0], tot = tijden[j].split('-')[1], v = van.split('.');
        var start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]);
        if (start.getTime() - nu.getTime() < 2 * 3600 * 1000) continue;
        lijst.push({ iso: d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()), van: van, tot: tot, dag: d.getDay(), nr: d.getDate(), maand: d.getMonth(), over: i });
      }
    }
    return lijst;
  }
  function vanIso(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function datumTekst(m) { var d = vanIso(m.iso); return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; }
  function opTijd(m, t) { var d = vanIso(m.iso), v = t.split('.'); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +v[0], +v[1]); }
  function zelfde(a, b) { return a && b && a.iso === b.iso && a.van === b.van; }

  function tekenMomenten(doel, naam, gekozen, les) {
    var lijst = momenten(les);
    if (!lijst.length) { doel.innerHTML = '<p class="planner-melding">Voor deze les staat de komende twee weken geen training gepland. Bel ons, dan zoeken we samen een moment.</p>'; return lijst; }
    doel.innerHTML = lijst.map(function (m, i) {
      var wanneer = m.over === 0 ? 'Vandaag' : m.over === 1 ? 'Morgen' : KORT[m.dag];
      return '<label class="moment"><input type="radio" name="' + naam + '" value="' + i + '"' + (zelfde(gekozen, m) ? ' checked' : '') + '>' +
        '<span><span class="moment-dag">' + wanneer + '</span><strong class="moment-nr">' + m.nr + ' ' + MAANDEN[m.maand].slice(0, 3) + '</strong><span class="moment-tijd">' + m.van + ' tot ' + m.tot + '</span></span></label>';
    }).join('');
    return lijst;
  }

  /* ---------- stappen ---------- */
  function toon(stap) {
    $$('[data-stap]').forEach(function (el) { el.hidden = el.dataset.stap !== String(stap); });
    var nr = stap === 'klaar' ? 4 : +stap;
    $$('[data-stapknop]').forEach(function (li) {
      var n = +li.dataset.stapknop;
      li.classList.toggle('actief', n === nr);
      li.classList.toggle('gedaan', n < nr);
    });
    planner.classList.toggle('is-klaar', stap === 'klaar');
    if (planner.getBoundingClientRect().top < 0) planner.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function meld(form, tekst) {
    var m = $('[data-melding]', form);
    if (!m) return;
    m.hidden = !tekst; m.textContent = tekst || '';
  }

  var f1 = $('[data-stap="1"]'), f2 = $('[data-stap="2"]'), f3 = $('[data-stap="3"]');
  var lijst2 = [];

  /* stap 1: gegevens, het account ontstaat hier */
  f1.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f1);
    var naam = String(d.get('naam') || '').trim(), mail = String(d.get('mail') || '').trim();
    if (!naam) { meld(f1, 'Vul je voornaam in, dan weet de trainer wie er komt.'); $('#p-naam').focus(); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { meld(f1, 'Vul een geldig e-mailadres in. Daar sturen we je bevestiging naartoe.'); $('#p-mail').focus(); return; }
    meld(f1, '');
    concept.account = { naam: naam, mail: mail, tel: String(d.get('tel') || '').trim(), voor: String(d.get('voor')), ervaring: String(d.get('ervaring')), sinds: new Date().toISOString() };
    staat.account = concept.account; bewaar(staat); /* het account bestaat nu, ook als iemand hier afhaakt */
    lessenVoor(concept.account.voor);
    tekenLes();
    toon(2);
  });

  /* alleen de lessen die bij de gekozen groep horen (voor jezelf of voor je kind) */
  function lessenVoor(groep) {
    var eerste = null, gekozenZichtbaar = false;
    $$('[data-lesgroep]', f2).forEach(function (label) {
      var past = label.dataset.lesgroep.split(' ').indexOf(groep) > -1;
      label.hidden = !past;
      var r = $('input', label);
      if (past && !eerste) eerste = r;
      if (past && r.checked) gekozenZichtbaar = true;
      if (!past) r.checked = false;
    });
    if (!gekozenZichtbaar && eerste) eerste.checked = true;
  }
  function gekozenLes() { var r = $('input[name="les"]:checked', f2); return r ? r.value : null; }
  function lesUitleg(les) {
    var rooster = (C.lessen[les] || {}).rooster || {}, perTijd = {}, volgorde = [];
    [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
      (rooster[d] || []).forEach(function (t) { var v = t.split('-')[0]; if (!perTijd[v]) { perTijd[v] = []; volgorde.push(v); } perTijd[v].push(DAGEN[d]); });
    });
    var delen = volgorde.map(function (v) {
      var dagen = perTijd[v], tekst = dagen.length > 1 ? dagen.slice(0, -1).join(', ') + ' en ' + dagen[dagen.length - 1] : dagen[0];
      return tekst + ' om ' + v + ' uur';
    });
    if (!delen.length) return '';
    return 'De les ' + lesNaam(les) + ' is op ' + (delen.length > 1 ? delen.slice(0, -1).join(', ') + ' en op ' + delen[delen.length - 1] : delen[0]) + '.';
  }
  function tekenLes() {
    var les = gekozenLes();
    if (concept.les !== les) concept.moment = null; /* een andere les heeft andere trainingen */
    concept.les = les;
    $('[data-lesuitleg]').textContent = lesUitleg(les);
    lijst2 = tekenMomenten($('[data-momenten]'), 'moment', concept.moment, les);
    meld(f2, '');
  }
  $$('input[name="les"]', f2).forEach(function (r) { r.addEventListener('change', tekenLes); });

  f2.addEventListener('submit', function (e) {
    e.preventDefault();
    var d = new FormData(f2);
    if (d.get('moment') === null || !lijst2[+d.get('moment')]) { meld(f2, 'Kies eerst een training.'); return; }
    meld(f2, '');
    concept.les = String(d.get('les'));
    concept.moment = lijst2[+d.get('moment')];
    concept.plus1 = d.get('plus1') === 'on';
    var a = concept.account;
    $('[data-samenvatting]').innerHTML = [
      ['Wie', esc(a.naam) + (a.voor === 'kind' ? ', voor je kind' : '') + (concept.plus1 ? ', met iemand erbij' : '')],
      ['Les', esc(lesNaam(concept.les)) + ' (gratis proefles)'],
      ['Wanneer', datumTekst(concept.moment) + ', ' + concept.moment.van + ' tot ' + concept.moment.tot + ' uur'],
      ['Waar', esc(C.adres)],
      ['Bevestiging naar', esc(a.mail)]
    ].map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('');
    toon(3);
  });

  f3.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!f3.elements.akkoord.checked) { meld(f3, 'Vink aan dat je fit genoeg bent om te sporten.'); return; }
    meld(f3, '');
    staat.boeking = { les: concept.les, moment: concept.moment, plus1: concept.plus1, gemaakt: new Date().toISOString(), verplaatst: 0 };
    bewaar(staat);
    tekenKlaar('Gelukt. Je bevestiging is onderweg naar ' + staat.account.mail + '.');
  });

  $$('[data-terug]').forEach(function (k) { k.addEventListener('click', function () { toon(k.dataset.terug); }); });

  /* ---------- inloggen (voor wie al een proefles heeft) ---------- */
  var inlog = $('[data-inlog]');
  $('[data-inlogknop]').addEventListener('click', function () { inlog.hidden = !inlog.hidden; if (!inlog.hidden) $('#p-inlog').focus(); });
  $('[data-inlogstuur]').addEventListener('click', function () {
    var mail = $('#p-inlog').value.trim().toLowerCase(), m = $('[data-inlogmelding]');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) { m.hidden = false; m.textContent = 'Vul het e-mailadres in waarmee je de proefles hebt gepland.'; return; }
    if (staat.account && staat.boeking && staat.account.mail.toLowerCase() === mail) { tekenKlaar('Welkom terug, ' + staat.account.naam + '.'); return; }
    m.hidden = false; m.textContent = 'Staat er een proefles op dit adres, dan krijg je binnen een minuut een inloglink in je mail.';
  });

  /* ---------- mijn proefles ---------- */
  function mails(a, b) {
    var m = b.moment, wanneer = datumTekst(m), naam = esc(a.naam), les = esc(lesNaam(b.les)), prijs = esc((C.lessen[b.les] || {}).prijs || '');
    return [
      { moment: 'Direct', onderwerp: 'Je proefles staat vast, ' + naam, tekst: '<p>Hoi ' + naam + ',</p><p>Je gratis proefles ' + les + ' is op <strong>' + wanneer + ' om ' + m.van + ' uur</strong>, aan de ' + esc(C.adres) + '.</p><p>' + esc(C.meenemen) + '</p><p class="mail-knoppen"><span>Zet in agenda</span><span>Verplaats</span><span>Annuleer</span></p><p>Tot dan,<br>' + esc(C.afzender) + '</p>' },
      { moment: '24 uur vooraf', onderwerp: 'Morgen train je bij ' + esc(C.kort), tekst: '<p>Hoi ' + naam + ',</p><p>Morgen om ' + m.van + ' uur is je proefles. We verwachten je.</p><p>Wil je iemand meenemen? Antwoord op deze mail, dan zetten we er een plek bij.</p><p class="mail-knoppen"><span>Route</span><span>Verplaats</span></p>' },
      { moment: '2 uur vooraf', onderwerp: 'Tot straks, ' + naam, tekst: '<p>Over twee uur begint je proefles. Meld je bij binnenkomst bij de trainer, dan helpen we je op weg.</p><p>Kun je toch niet? Laat het even weten, dan geven we je plek aan een ander.</p><p class="mail-knoppen"><span>Bel ons</span></p>' },
      { moment: 'De dag erna', onderwerp: 'Hoe was je eerste training?', tekst: '<p>Hoi ' + naam + ',</p><p>Goed dat je er was. Smaakt het naar meer? Je traint al vanaf <strong>' + prijs + '</strong>.</p><p class="mail-knoppen"><span>Word lid</span><span>Stel een vraag</span></p>' }
    ];
  }

  function tekenKlaar(melding) {
    var a = staat.account, b = staat.boeking;
    if (!a || !b) { toon(1); return; }
    var m = b.moment, d = vanIso(m.iso), geweest = opTijd(m, m.tot).getTime() < Date.now();
    $('[data-k-weekdag]').textContent = DAGEN[d.getDay()];
    $('[data-k-dagnr]').textContent = d.getDate();
    $('[data-k-maand]').textContent = MAANDEN[d.getMonth()];
    $('[data-k-label]').textContent = geweest ? 'Je proefles is geweest' : 'Je proefles staat vast';
    $('[data-k-titel]').textContent = geweest ? 'Smaakt het naar meer?' : 'Tot ' + DAGEN[d.getDay()];
    $('[data-k-tijd]').textContent = m.van + ' tot ' + m.tot + ' uur, ' + lesNaam(b.les);
    $('[data-k-wie]').textContent = (a.voor === 'kind' ? 'Voor je kind' : 'Voor jou') + (b.plus1 ? ', met iemand erbij' : ', ' + a.ervaring.toLowerCase());
    $('[data-k-maillink]').href = 'mailto:' + C.mail + '?subject=' + encodeURIComponent('Vraag over mijn proefles op ' + datumTekst(m));
    $('[data-verplaats]').hidden = geweest; $('[data-annuleer]').hidden = geweest; $('[data-agenda]').hidden = geweest;
    $('[data-verplaatspaneel]').hidden = true;
    var km = $('[data-k-melding]');
    if (geweest) melding = 'Eén gratis proefles per persoon. Verder trainen? Bekijk de tarieven of neem contact op.';
    km.hidden = !melding; km.textContent = melding || '';
    $('[data-mails]').innerHTML = mails(a, b).map(function (ml, i) {
      return '<li><details' + (i === 0 ? ' open' : '') + '><summary><span class="mail-moment">' + ml.moment + '</span><span class="mail-onderwerp">' + ml.onderwerp + '</span>' + ik('i-plus') + '</summary><div class="mail-tekst">' + ml.tekst + '</div></details></li>';
    }).join('');
    toon('klaar');
    knopBijwerken();
  }

  /* agenda: een echt .ics-bestand */
  $('[data-agenda]').addEventListener('click', function () {
    var b = staat.boeking; if (!b) return;
    var f = function (d) { return d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + 'T' + twee(d.getHours()) + twee(d.getMinutes()) + '00'; };
    var veilig = function (t) { return String(t).replace(/([,;])/g, '\\$1'); };
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//' + C.club + '//Proefles//NL', 'BEGIN:VEVENT', 'UID:proefles-' + b.moment.iso + '-' + b.moment.van.replace('.', '') + '@' + C.sleutel, 'DTSTAMP:' + f(new Date()), 'DTSTART:' + f(opTijd(b.moment, b.moment.van)), 'DTEND:' + f(opTijd(b.moment, b.moment.tot)), 'SUMMARY:' + veilig('Gratis proefles ' + lesNaam(b.les) + ' bij ' + C.club), 'LOCATION:' + veilig(C.adres), 'DESCRIPTION:' + veilig(C.meenemen + ' Vragen: ' + C.tel), 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:' + veilig('Proefles bij ' + C.club), 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = C.ics;
    document.body.appendChild(a); a.click(); a.remove();
  });

  /* verplaatsen */
  var paneel = $('[data-verplaatspaneel]'), lijstV = [];
  $('[data-verplaats]').addEventListener('click', function () {
    paneel.hidden = !paneel.hidden;
    if (!paneel.hidden) lijstV = tekenMomenten($('[data-momenten-verplaats]'), 'nieuw', staat.boeking.moment, staat.boeking.les);
  });
  paneel.addEventListener('change', function (e) {
    if (e.target.name !== 'nieuw') return;
    var m = lijstV[+e.target.value];
    if (zelfde(m, staat.boeking.moment)) return;
    staat.boeking.moment = m; staat.boeking.verplaatst = (staat.boeking.verplaatst || 0) + 1; bewaar(staat);
    tekenKlaar('Verplaatst naar ' + datumTekst(m) + ' om ' + m.van + ' uur. Je krijgt een nieuwe bevestiging per mail.');
  });

  /* annuleren: daarna mag je opnieuw plannen */
  $('[data-annuleer]').addEventListener('click', function () {
    var k = this;
    if (k.dataset.zeker !== 'ja') { k.dataset.zeker = 'ja'; k.innerHTML = ik('i-sluit') + ' Zeker weten? Klik nog eens'; return; }
    k.dataset.zeker = ''; k.innerHTML = ik('i-sluit') + ' Annuleer';
    staat.boeking = null; bewaar(staat);
    concept.moment = null;
    vulAccount();
    toon(1);
    meld(f1, 'Je proefles is geannuleerd. Je kunt meteen een nieuw moment kiezen.');
    knopBijwerken();
  });

  function vulAccount() {
    var a = staat.account; if (!a) return;
    $('#p-naam').value = a.naam || ''; $('#p-mail').value = a.mail || ''; $('#p-tel').value = a.tel || '';
    $$('input[name="voor"]', f1).forEach(function (r) { r.checked = r.value === a.voor; });
    $$('input[name="ervaring"]', f1).forEach(function (r) { r.checked = r.value === a.ervaring; });
    if (!$('input[name="voor"]:checked', f1)) $('input[name="voor"]', f1).checked = true;
    if (!$('input[name="ervaring"]:checked', f1)) $('input[name="ervaring"]', f1).checked = true;
  }
  function knopBijwerken() {
    var heeft = !!(staat.account && staat.boeking);
    document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = heeft ? 'Mijn proefles' : 'Gratis proefles'; });
  }

  /* ---------- start ---------- */
  planner.classList.add('klaar-voor-gebruik');
  if (staat.account && staat.boeking) tekenKlaar('');
  else if (staat.account) vulAccount();
})();
