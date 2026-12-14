/* BTREAT boekingssysteem, powered by Mettafel. Herbouwd op 07-12-2026.
   Drie stappen: behandeling (met extra's), dag en tijd, gegevens. Praat met server.js:
     GET  api/beschikbaar?datum=JJJJ-MM-DD  -> bezette tijden (zonder persoonsgegevens)
     POST api/boeking                        -> nieuwe boeking, geeft een boekingsnummer terug
   Stap 1 is tegelijk de prijslijst van de site. Zonder JavaScript staan de vier groepen
   onder elkaar als gewone prijslijst, met een bel- en appknop erboven (.boek-zonder).
   Behandelingen, extra's en openingstijden komen uit <script id="boekdata"> (_bouw/bouw.mjs). */
(function () {
  'use strict';

  var app = document.querySelector('[data-boek]');
  var bron = document.getElementById('boekdata');
  var zonder = document.querySelector('.boek-zonder');
  if (!app || !bron) return;

  var D;
  try { D = JSON.parse(bron.textContent); } catch (e) { D = null; }
  if (!D || !D.behandelingen || !D.opening) {
    app.style.display = 'none';
    if (zonder) zonder.style.display = 'block';
    return;
  }
  D.extras = D.extras || [];

  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DAG_KORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAG_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAAND_KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var MAAND_LANG = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var AANLOOP = 30; /* minuten: vandaag boeken kan tot een half uur van tevoren */

  var staat = { stap: 1, behandeling: null, extras: [], datum: null, tijd: null, klaar: false, laatste: null };
  var bezetPerDag = {};

  var $ = function (sel, root) { return (root || app).querySelector(sel); };
  var $$ = function (sel, root) { return [].slice.call((root || app).querySelectorAll(sel)); };

  var stappen = $$('.stap');
  var stapKnoppen = $$('[data-stapknop]');
  var menu = $('.menu');
  var tabs = $$('.menutab');
  var groepen = $$('.menugroep');
  var extrasBlok = $('[data-extras]');
  var kalender = $('[data-kalender]');
  var tijdenBlok = $('[data-tijden]');
  var tijdKop = $('[data-tijdkop]');
  var slotNoot = $('[data-slotnoot]');
  var dagdelen = $('[data-dagdelen]');
  var form = $('[data-boekform]');
  var kaart = $('[data-samenvatting]');
  var balk = document.querySelector('[data-boekbalk]');
  var balkKnop = balk ? balk.querySelector('[data-bb-knop]') : null;

  /* ---------- hulpjes ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function vanIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function tijdTekst(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function euro(n) { return '€ ' + n; }
  function zoek(lijst, id) { for (var i = 0; i < lijst.length; i++) if (lijst[i].id === id) return lijst[i]; return null; }
  function gekozenExtras() { return staat.extras.map(function (id) { return zoek(D.extras, id); }).filter(Boolean); }
  function totaalDuur() {
    if (!staat.behandeling) return 0;
    return gekozenExtras().reduce(function (s, x) { return s + x.duur; }, staat.behandeling.duur);
  }
  function totaalPrijs() {
    if (!staat.behandeling) return 0;
    return gekozenExtras().reduce(function (s, x) { return s + x.prijs; }, staat.behandeling.prijs);
  }
  function dagTekst(lang) {
    if (!staat.datum) return '';
    var d = vanIso(staat.datum);
    return (lang ? DAG_LANG : DAG_KORT)[d.getDay()] + ' ' + d.getDate() + ' ' + (lang ? MAAND_LANG : MAAND_KORT)[d.getMonth()];
  }
  function wanneerTekst(lang) {
    if (!staat.datum) return '';
    return dagTekst(lang) + (staat.tijd ? ', ' + staat.tijd.replace(':', '.') + ' uur' : '');
  }
  function naarBoven() {
    var top = app.getBoundingClientRect().top + window.scrollY - 110;
    window.scrollTo({ top: top, behavior: kalm ? 'auto' : 'smooth' });
  }
  function melding(stapNr, tekst) {
    var voet = $('.stap[data-stap="' + stapNr + '"] .stapvoet');
    if (!voet) return;
    var el = voet.previousElementSibling && voet.previousElementSibling.classList.contains('stapmelding') ? voet.previousElementSibling : null;
    if (!tekst) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('p');
      el.className = 'foutje algemeen stapmelding';
      el.setAttribute('role', 'alert');
      el.style.marginTop = '1.2rem';
      voet.parentNode.insertBefore(el, voet);
    }
    el.textContent = tekst;
  }

  /* ---------- stap 1: tabbladen, behandeling, extra's ---------- */
  menu.classList.add('tabs');
  function toonGroep(id) {
    groepen.forEach(function (g) { g.classList.toggle('actief', g.getAttribute('data-groep') === id); });
    tabs.forEach(function (t) {
      var aan = t.getAttribute('data-tab') === id;
      t.classList.toggle('actief', aan);
      t.setAttribute('aria-selected', String(aan));
    });
  }
  tabs.forEach(function (t) {
    t.addEventListener('click', function () { toonGroep(t.getAttribute('data-tab')); });
  });
  toonGroep(groepen[0].getAttribute('data-groep'));

  $$('input[name="behandeling"]').forEach(function (r) {
    r.addEventListener('change', function () {
      var b = zoek(D.behandelingen, r.value);
      if (!b) return;
      var duurVoor = totaalDuur();
      staat.behandeling = b;
      if (totaalDuur() !== duurVoor) staat.tijd = null;
      extrasBlok.classList.add('aan');
      melding(1, '');
      werkBij();
    });
  });
  $$('input[name="extra"]').forEach(function (c) {
    c.addEventListener('change', function () {
      staat.extras = $$('input[name="extra"]').filter(function (x) { return x.checked; }).map(function (x) { return x.value; });
      staat.tijd = null; /* de duur verandert, dus de gekozen tijd past misschien niet meer */
      werkBij();
    });
  });

  /* ---------- stap 2: kalender ---------- */
  function slotenVoor(datumIso) {
    var d = vanIso(datumIso);
    var open = D.opening[d.getDay()];
    if (!open) return [];
    var duur = totaalDuur() || 30;
    var begin = minuten(open[0]), eind = minuten(open[1]) - duur;
    var nu = new Date();
    var vandaag = iso(nu) === datumIso;
    var vanaf = vandaag ? nu.getHours() * 60 + nu.getMinutes() + AANLOOP : -1;
    var bezet = bezetPerDag[datumIso] || [];
    var uit = [];
    for (var m = begin; m <= eind; m += D.stap) {
      if (m < vanaf) continue;
      var botst = bezet.some(function (b) {
        var b1 = minuten(b.tijd), b2 = b1 + (parseInt(b.duur, 10) || 60);
        return m < b2 && b1 < m + duur;
      });
      if (!botst) uit.push(m);
    }
    return uit;
  }

  function bouwKalender() {
    var nu = new Date();
    var start = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate());
    var openDagen = [2, 3, 4, 5, 6].filter(function (d) { return D.opening[d]; });
    /* begin bij de dinsdag van deze week (of de volgende, als de week al voorbij is) */
    var eerste = new Date(start);
    eerste.setDate(start.getDate() - ((start.getDay() + 6) % 7)); /* maandag van deze week */
    var laatste = new Date(start); laatste.setDate(start.getDate() + D.dagen);
    var weken = [];
    for (var w = new Date(eerste); w <= laatste; w.setDate(w.getDate() + 7)) {
      var rij = [], bruikbaar = false;
      openDagen.forEach(function (wd) {
        var dag = new Date(w); dag.setDate(w.getDate() + ((wd + 6) % 7));
        var voorbij = dag < start || dag > laatste;
        var vol = !voorbij && iso(dag) === iso(start) && !slotenVoor(iso(dag)).length;
        if (!voorbij && !vol) bruikbaar = true;
        rij.push({ dag: dag, uit: voorbij || vol });
      });
      if (bruikbaar) weken.push(rij);
    }
    var eersteDag = weken.length ? weken[0][0].dag : start;
    var laatsteDag = weken.length ? weken[weken.length - 1][rijEinde(weken)].dag : start;
    var maand = MAAND_LANG[eersteDag.getMonth()] + ' ' + eersteDag.getFullYear();
    if (laatsteDag.getMonth() !== eersteDag.getMonth()) maand += ' en ' + MAAND_LANG[laatsteDag.getMonth()] + ' ' + laatsteDag.getFullYear();
    maand = maand.charAt(0).toUpperCase() + maand.slice(1);
    var html = '<div class="kal-kop"><span class="kal-maand">' + maand + '</span></div>'
      + '<div class="kal-dagnamen" aria-hidden="true">' + openDagen.map(function (wd) { return '<span>' + DAG_KORT[wd] + '</span>'; }).join('') + '</div>';
    weken.forEach(function (rij) {
      html += '<div class="kal-week">' + rij.map(function (c) {
        var d = c.dag, id = iso(d);
        var vandaag = id === iso(start);
        return '<button type="button" class="kal-dag' + (vandaag ? ' vandaag' : '') + (staat.datum === id ? ' gekozen' : '') + '" data-datum="' + id + '"'
          + (c.uit ? ' disabled' : '') + ' aria-pressed="' + (staat.datum === id) + '" aria-label="' + DAG_LANG[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND_LANG[d.getMonth()] + '">'
          + '<b>' + d.getDate() + '</b><small>' + (vandaag ? 'vandaag' : MAAND_KORT[d.getMonth()]) + '</small></button>';
      }).join('') + '</div>';
    });
    kalender.innerHTML = html;
  }
  function rijEinde(weken) { return weken[weken.length - 1].length - 1; }

  kalender.addEventListener('click', function (e) {
    var knop = e.target.closest('.kal-dag');
    if (!knop || knop.disabled) return;
    kiesDag(knop.getAttribute('data-datum'));
  });

  function kiesDag(datumIso) {
    if (staat.datum !== datumIso) staat.tijd = null;
    staat.datum = datumIso;
    $$('.kal-dag', kalender).forEach(function (k) {
      var aan = k.getAttribute('data-datum') === datumIso;
      k.classList.toggle('gekozen', aan);
      k.setAttribute('aria-pressed', String(aan));
    });
    melding(2, '');
    tijdenBlok.hidden = false;
    tijdKop.textContent = 'Kies een tijd op ' + dagTekst(true);
    slotNoot.textContent = 'Even kijken wat er vrij is.';
    dagdelen.innerHTML = '';
    werkBij();
    haalBezet(datumIso).then(function (gelukt) {
      if (staat.datum !== datumIso) return;
      toonSloten(gelukt);
    });
  }

  function haalBezet(datumIso) {
    return fetch('api/beschikbaar?datum=' + encodeURIComponent(datumIso), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
      .then(function (j) { bezetPerDag[datumIso] = (j && j.bezet) || []; return true; })
      .catch(function () { bezetPerDag[datumIso] = bezetPerDag[datumIso] || []; return false; });
  }

  function toonSloten(agendaGelukt) {
    var sloten = slotenVoor(staat.datum);
    if (staat.tijd && sloten.indexOf(minuten(staat.tijd)) === -1) staat.tijd = null;
    if (!sloten.length) {
      slotNoot.textContent = 'Op deze dag is er geen ruimte meer voor deze behandeling. Kies een andere dag.';
      dagdelen.innerHTML = '';
      werkBij();
      return;
    }
    var duur = totaalDuur();
    slotNoot.textContent = (agendaGelukt
      ? 'Je behandeling duurt ' + duur + ' minuten. Dit zijn de vrije starttijden.'
      : 'De agenda laadt even niet. Kies een tijd, Babette controleert hem bij het bevestigen.');
    var delen = [
      { naam: 'Ochtend', van: 0, tot: 12 * 60 },
      { naam: 'Middag', van: 12 * 60, tot: 24 * 60 }
    ];
    dagdelen.innerHTML = delen.map(function (deel) {
      var binnen = sloten.filter(function (m) { return m >= deel.van && m < deel.tot; });
      if (!binnen.length) return '';
      return '<div class="dagdeel"><p class="dagdeel-kop">' + deel.naam + '</p><div class="sloten" role="group" aria-label="' + deel.naam + '">'
        + binnen.map(function (m) {
          var t = tijdTekst(m);
          return '<button type="button" class="slot' + (staat.tijd === t ? ' gekozen' : '') + '" data-tijd="' + t + '" aria-pressed="' + (staat.tijd === t) + '">' + t.replace(':', '.') + '</button>';
        }).join('') + '</div></div>';
    }).join('');
    werkBij();
  }

  dagdelen.addEventListener('click', function (e) {
    var knop = e.target.closest('.slot');
    if (!knop) return;
    staat.tijd = knop.getAttribute('data-tijd');
    $$('.slot', dagdelen).forEach(function (s) {
      var aan = s === knop;
      s.classList.toggle('gekozen', aan);
      s.setAttribute('aria-pressed', String(aan));
    });
    melding(2, '');
    werkBij();
  });

  /* ---------- navigatie tussen de stappen ---------- */
  function kanNaar(n) {
    if (staat.klaar) return false;
    if (n === 1) return true;
    if (n === 2) return !!staat.behandeling;
    if (n === 3) return !!(staat.behandeling && staat.datum && staat.tijd);
    return false;
  }
  function toonStap(n, scroll) {
    staat.stap = n;
    stappen.forEach(function (s) { s.hidden = s.getAttribute('data-stap') !== String(n); });
    stapKnoppen.forEach(function (li) {
      var nr = +li.getAttribute('data-stapknop');
      li.classList.toggle('actief', nr === n);
      li.classList.toggle('af', n === 'klaar' || nr < n);
      var b = li.querySelector('button');
      if (nr === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    if (n === 2) {
      bouwKalender();
      if (staat.datum) {
        tijdenBlok.hidden = false;
        tijdKop.textContent = 'Kies een tijd op ' + dagTekst(true);
        haalBezet(staat.datum).then(toonSloten);
      }
    }
    if (kaart) kaart.classList.toggle('toon', n === 3);
    werkBij();
    if (scroll) naarBoven();
  }
  function verder() {
    if (staat.stap === 1) {
      if (!staat.behandeling) { melding(1, 'Kies eerst een behandeling.'); return; }
      toonStap(2, true);
    } else if (staat.stap === 2) {
      if (!staat.datum) { melding(2, 'Kies eerst een dag.'); return; }
      if (!staat.tijd) { melding(2, 'Kies een tijd.'); return; }
      toonStap(3, true);
      var eerste = form.querySelector('input');
      if (eerste && window.matchMedia('(min-width: 861px)').matches) eerste.focus({ preventScroll: true });
    } else if (staat.stap === 3) {
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  }
  $$('[data-verder]').forEach(function (b) { b.addEventListener('click', verder); });
  $$('[data-terug]').forEach(function (b) {
    b.addEventListener('click', function () { toonStap(+b.getAttribute('data-terug'), true); });
  });
  stapKnoppen.forEach(function (li) {
    li.querySelector('button').addEventListener('click', function () {
      var n = +li.getAttribute('data-stapknop');
      if (n < staat.stap && kanNaar(n)) toonStap(n, true);
    });
  });
  if (balkKnop) balkKnop.addEventListener('click', verder);

  /* ---------- afsprakenkaart en mobiele balk ---------- */
  function zet(sleutel, tekst, leeg) {
    var el = kaart && kaart.querySelector('[data-sv="' + sleutel + '"]');
    if (!el) return;
    el.textContent = tekst;
    el.classList.toggle('leeg', !!leeg);
  }
  function werkBij() {
    var b = staat.behandeling;
    var ex = gekozenExtras();
    zet('behandeling', b ? b.naam : 'Nog niet gekozen', !b);
    var exRij = kaart && kaart.querySelector('[data-sv-rij="extras"]');
    if (exRij) exRij.hidden = !ex.length;
    zet('extras', ex.map(function (x) { return x.naam; }).join(' + '));
    zet('wanneer', staat.datum ? wanneerTekst(true) : 'Nog niet gekozen', !staat.datum);
    zet('duur', b ? totaalDuur() + ' minuten' : '–', !b);
    zet('prijs', b ? euro(totaalPrijs()) : '–');

    if (!balk) return;
    var titel = balk.querySelector('[data-bb="behandeling"]');
    var detail = balk.querySelector('[data-bb="detail"]');
    if (!b) {
      titel.textContent = 'Kies een behandeling';
      detail.textContent = '';
    } else {
      titel.textContent = b.naam + (ex.length ? ' + ' + ex.length + ' extra' : '');
      detail.textContent = euro(totaalPrijs()) + ' · ' + totaalDuur() + ' min' + (staat.datum ? ' · ' + wanneerTekst(false) : '');
    }
    balkKnop.textContent = staat.stap === 3 ? 'Bevestig' : 'Verder';
    balk.classList.toggle('zichtbaar', inBeeld && !!b && !staat.klaar);
    document.body.classList.toggle('boekt', inBeeld && !!b && !staat.klaar);
  }

  /* de mobiele balk is er alleen terwijl het boekingsblok in beeld is */
  var inBeeld = false;
  function meetBeeld() {
    var r = app.getBoundingClientRect();
    var nu = r.top < window.innerHeight * 0.75 && r.bottom > 140;
    if (nu !== inBeeld) { inBeeld = nu; werkBij(); }
  }
  window.addEventListener('scroll', meetBeeld, { passive: true });
  window.addEventListener('resize', meetBeeld, { passive: true });

  /* ---------- stap 3: versturen ---------- */
  function fout(naam, tekst) {
    var el = form.querySelector('[data-fout="' + naam + '"]');
    if (!el) return;
    el.textContent = tekst || '';
    el.hidden = !tekst;
    var veld = el.closest('.veld');
    if (veld) veld.classList.toggle('mis', !!tekst);
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    ['naam', 'telefoon', 'email', 'algemeen'].forEach(function (n) { fout(n, ''); });
    var naam = form.naam.value.trim();
    var telefoon = form.telefoon.value.trim();
    var email = form.email.value.trim();
    var mis = false;
    if (naam.length < 2) { fout('naam', 'Vul je naam in.'); mis = true; }
    if (telefoon.replace(/\D/g, '').length < 9) { fout('telefoon', 'Vul een telefoonnummer in waarop Babette je kan bereiken.'); mis = true; }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fout('email', 'Dit e-mailadres lijkt niet te kloppen.'); mis = true; }
    if (mis) {
      var eersteFout = form.querySelector('.veld.mis input');
      if (eersteFout) eersteFout.focus();
      return;
    }
    var knop = form.querySelector('[data-verstuur]');
    knop.setAttribute('aria-busy', 'true');
    var ex = gekozenExtras();
    var gegevens = {
      naam: naam, telefoon: telefoon, email: email,
      opmerking: form.opmerking.value.trim(),
      behandeling: staat.behandeling.naam + (ex.length ? ' + ' + ex.map(function (x) { return x.naam; }).join(' + ') : ''),
      behandeling_id: staat.behandeling.id,
      extras: ex.map(function (x) { return x.naam; }).join(', '),
      duur: totaalDuur(), prijs: totaalPrijs(),
      datum: staat.datum, tijd: staat.tijd
    };
    fetch('api/boeking', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(gegevens) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (uit) {
        knop.removeAttribute('aria-busy');
        if (uit.status === 201 && uit.j && uit.j.ok) { klaar(uit.j.id, gegevens); return; }
        if (uit.status === 409) {
          /* iemand was net voor: terug naar de tijden, met de agenda ververst */
          staat.tijd = null;
          toonStap(2, true);
          melding(2, 'Die tijd is net door iemand anders geboekt. Kies een andere tijd.');
          return;
        }
        var velden = (uit.j && uit.j.mist) || [];
        if (velden.indexOf('naam') !== -1) fout('naam', 'Vul je naam in.');
        if (velden.indexOf('telefoon') !== -1) fout('telefoon', 'Vul je telefoonnummer in.');
        fout('algemeen', (uit.j && uit.j.fout) || 'Het boeken lukte niet. Probeer het opnieuw, of bel Babette.');
      })
      .catch(function () {
        knop.removeAttribute('aria-busy');
        fout('algemeen', 'Er is geen verbinding met de agenda. Probeer het opnieuw, of bel of app Babette.');
      });
  });

  /* ---------- bevestiging ---------- */
  function icsTekst(g, nummer) {
    var d = vanIso(g.datum), m = minuten(g.tijd);
    var stempel = function (min) {
      return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(Math.floor(min / 60)) + pad(min % 60) + '00';
    };
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//BTREAT//Boeken//NL', 'BEGIN:VEVENT',
      'UID:' + nummer + '@btreat.nl',
      'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''),
      'DTSTART;TZID=Europe/Amsterdam:' + stempel(m),
      'DTEND;TZID=Europe/Amsterdam:' + stempel(m + g.duur),
      'SUMMARY:' + g.behandeling + ' bij BTREAT',
      'LOCATION:BTREAT\\, Snellestraat 7\\, 5211 EM \'s-Hertogenbosch',
      'DESCRIPTION:Boekingsnummer ' + nummer + '. Wijzigen? Bel of app 06 31 54 08 48.',
      'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  }
  function klaar(nummer, g) {
    staat.klaar = true;
    staat.laatste = g;
    var tekst = $('[data-klaartekst]');
    tekst.innerHTML = '';
    tekst.appendChild(document.createTextNode('Bedankt, ' + g.naam.split(' ')[0] + '. Je ' + g.behandeling + ' staat op '));
    var sterk = document.createElement('strong');
    sterk.textContent = wanneerTekst(true);
    tekst.appendChild(sterk);
    tekst.appendChild(document.createTextNode('. Je boekingsnummer is '));
    var nr = document.createElement('strong');
    nr.textContent = nummer;
    tekst.appendChild(nr);
    tekst.appendChild(document.createTextNode('.'));
    var ics = $('[data-ics]');
    if (ics) ics.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(icsTekst(g, nummer));
    toonStap('klaar', true);
    if (kaart) kaart.classList.add('toon');
    document.body.classList.remove('boekt');
    if (balk) balk.classList.remove('zichtbaar');
    delete bezetPerDag[g.datum];
  }

  toonStap(1, false);
  meetBeeld();
})();
