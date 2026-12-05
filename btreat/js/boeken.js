/* BTREAT boekingssysteem, powered by Mettafel.
   Drie stappen: behandeling, dag en tijd, gegevens. Praat met server.js:
     GET  /api/beschikbaar?datum=JJJJ-MM-DD  -> bezette tijden (zonder persoonsgegevens)
     POST /api/boeking                        -> nieuwe boeking, geeft een boekingsnummer terug
   Stap 1 is tegelijk de prijslijst van de site (groepen als details, met duur en prijs).
   Fail-open: zonder JavaScript staat die lijst er gewoon, met een bel- en appknop erboven (.boek-zonder).
   De behandelingen en openingstijden komen uit <script id="boekdata"> (gegenereerd door _bouw/bouw.mjs). */
(function () {
  'use strict';

  var app = document.querySelector('[data-boek]');
  var bron = document.getElementById('boekdata');
  var zonder = document.querySelector('.boek-zonder');
  if (!app || !bron) return;

  var D;
  try { D = JSON.parse(bron.textContent); } catch (e) { D = null; }
  if (!D || !D.behandelingen || !D.opening) {
    /* geen bruikbare data: toon de belknop, verberg de app */
    app.style.display = 'none';
    if (zonder) zonder.style.display = 'block';
    return;
  }

  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAGEN_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

  var staat = { stap: 1, behandeling: null, datum: null, tijd: null, bezet: [], klaar: false };

  var $ = function (sel, root) { return (root || app).querySelector(sel); };
  var $$ = function (sel, root) { return [].slice.call((root || app).querySelectorAll(sel)); };

  var stappen = $$('.stap');
  var stapKnoppen = $$('[data-stapknop]');
  var dagenEl = $('[data-dagen]');
  var slotenEl = $('[data-sloten]');
  var slotNoot = $('[data-slotnoot]');
  var form = $('[data-boekform]');
  var balk = document.querySelector('[data-boekbalk]');
  var balkKnop = balk ? balk.querySelector('[data-bb-knop]') : null;

  app.style.scrollMarginTop = '6.5rem';

  /* ---------- hulpjes ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function vanIso(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function minuten(t) { var p = t.split(':'); return (+p[0]) * 60 + (+p[1]); }
  function tijdTekst(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function euro(n) { return '€ ' + n; }
  function behandelingBij(id) {
    for (var i = 0; i < D.behandelingen.length; i++) if (D.behandelingen[i].id === id) return D.behandelingen[i];
    return null;
  }
  function wanneerTekst(lang) {
    if (!staat.datum) return null;
    var d = vanIso(staat.datum);
    var dag = (lang ? DAGEN_LANG : DAGEN)[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()];
    return staat.tijd ? dag + ' om ' + staat.tijd : dag;
  }
  function overlapt(start, duur, bezet) {
    var a1 = start, a2 = start + duur;
    for (var i = 0; i < bezet.length; i++) {
      var b1 = minuten(bezet[i].tijd), b2 = b1 + (parseInt(bezet[i].duur, 10) || 60);
      if (a1 < b2 && b1 < a2) return true;
    }
    return false;
  }
  function melding(container, tekst) {
    var el = container.querySelector('.foutje.stapfout');
    if (!tekst) { if (el) el.remove(); return; }
    if (!el) {
      el = document.createElement('p');
      el.className = 'foutje stapfout';
      el.setAttribute('role', 'alert');
      var voet = container.querySelector('.stapvoet');
      container.insertBefore(el, voet);
    }
    el.textContent = tekst;
  }

  /* ---------- samenvatting en mobiele balk ---------- */
  function bijwerken() {
    var b = staat.behandeling;
    var sv = function (k, v) { var el = $('[data-sv="' + k + '"]'); if (el) el.textContent = v; };
    sv('behandeling', b ? b.naam : 'Nog niet gekozen');
    sv('duur', b ? b.duur + ' min' : '–');
    sv('wanneer', wanneerTekst() || '–');
    sv('prijs', b ? euro(b.prijs) : '–');

    if (balk) {
      var kop = balk.querySelector('[data-bb="behandeling"]');
      var detail = balk.querySelector('[data-bb="detail"]');
      if (b) {
        kop.textContent = b.naam;
        detail.textContent = b.duur + ' min · ' + euro(b.prijs) + (wanneerTekst() ? ' · ' + wanneerTekst() : '');
      } else {
        kop.textContent = 'Kies een behandeling';
        detail.textContent = '';
      }
      if (balkKnop) {
        balkKnop.textContent = staat.stap === 3 ? 'Bevestig' : 'Verder';
        balkKnop.hidden = !b;
      }
    }
    balkStand();
  }

  /* De balk verschijnt alleen zolang het boekingsblok in beeld is, er een keuze is
     en de boeking nog niet klaar is. De vaste actiebalk wijkt dan even. */
  var inBeeld = false;
  function balkStand() {
    if (!balk) return;
    var toon = inBeeld && !!staat.behandeling && !staat.klaar;
    balk.classList.toggle('zichtbaar', toon);
    document.body.classList.toggle('boekt', toon);
  }
  function meetInBeeld() {
    var r = app.getBoundingClientRect();
    var nu = r.top < window.innerHeight - 120 && r.bottom > 160;
    if (nu !== inBeeld) { inBeeld = nu; balkStand(); }
  }
  window.addEventListener('scroll', meetInBeeld, { passive: true });
  window.addEventListener('resize', meetInBeeld, { passive: true });
  meetInBeeld();

  /* ---------- stappen ---------- */
  function toonStap(n, scroll) {
    staat.stap = n;
    stappen.forEach(function (s) { s.hidden = s.getAttribute('data-stap') !== String(n); });
    stapKnoppen.forEach(function (li) {
      var k = parseInt(li.getAttribute('data-stapknop'), 10);
      li.classList.toggle('actief', k === n);
      li.classList.toggle('af', n === 'klaar' || k < n);
    });
    if (n === 2) bouwDagen();
    if (scroll !== false) app.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' });
    bijwerken();
  }

  stapKnoppen.forEach(function (li) {
    li.querySelector('button').addEventListener('click', function () {
      var k = parseInt(li.getAttribute('data-stapknop'), 10);
      if (staat.klaar || k >= staat.stap) return;
      toonStap(k);
    });
  });
  $$('[data-terug]').forEach(function (b) {
    b.addEventListener('click', function () { toonStap(parseInt(b.getAttribute('data-terug'), 10)); });
  });

  function verder() {
    if (staat.stap === 1) {
      if (!staat.behandeling) { melding(stappen[0], 'Kies eerst een behandeling.'); return; }
      melding(stappen[0], null);
      toonStap(2);
    } else if (staat.stap === 2) {
      if (!staat.datum) { melding(stappen[1], 'Kies eerst een dag.'); return; }
      if (!staat.tijd) { melding(stappen[1], 'Kies ook een tijd.'); return; }
      melding(stappen[1], null);
      toonStap(3);
      var naam = $('#b-naam');
      if (naam && window.matchMedia('(min-width: 861px)').matches) naam.focus({ preventScroll: true });
    } else if (staat.stap === 3 && form) {
      if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true }));
    }
  }
  $$('[data-verder]').forEach(function (b) { b.addEventListener('click', verder); });
  if (balkKnop) balkKnop.addEventListener('click', function () {
    if (staat.stap === 3 || staat.stap === 2) app.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' });
    verder();
  });

  /* ---------- stap 1: behandeling ---------- */
  var radios = $$('input[name="behandeling"]');
  function kies(id, stil) {
    var b = behandelingBij(id);
    if (!b) return;
    staat.behandeling = b;
    staat.tijd = null;                       /* een andere duur betekent andere sloten */
    radios.forEach(function (r) {
      var aan = r.value === id;
      r.checked = aan;
      r.closest('.keuze').classList.toggle('gekozen', aan);
      /* op een smal scherm staan groepen dichtgeklapt; de groep met de keuze gaat open */
      var groep = r.closest('details');
      if (aan && groep) groep.open = true;
    });
    melding(stappen[0], null);
    if (!stil) bijwerken();
  }
  radios.forEach(function (r) {
    r.addEventListener('change', function () { if (r.checked) kies(r.value); });
  });

  /* ---------- stap 2: dag en tijd ---------- */
  var dagenGebouwd = false;
  function bouwDagen() {
    if (dagenGebouwd || !dagenEl) return;
    dagenGebouwd = true;
    var vandaag = new Date();
    vandaag.setHours(0, 0, 0, 0);
    var html = '';
    for (var i = 0; i < (D.dagen || 21); i++) {
      var d = new Date(vandaag.getTime());
      d.setDate(vandaag.getDate() + i);
      var open = D.opening[d.getDay()];
      if (!open) continue;                   /* gesloten dag (zo en ma) */
      if (i === 0) {
        /* vandaag alleen als er nog een slot kan beginnen voor sluitingstijd */
        var nu = new Date();
        if (nu.getHours() * 60 + nu.getMinutes() >= minuten(open[1]) - 30) continue;
      }
      html += '<button type="button" class="dag" data-datum="' + iso(d) + '" role="radio" aria-checked="false">'
        + '<small>' + DAGEN[d.getDay()] + '</small><b>' + d.getDate() + '</b><span>' + MAANDEN[d.getMonth()] + '</span></button>';
    }
    dagenEl.innerHTML = html || '<p class="dim">Er zijn de komende drie weken geen dagen beschikbaar. Bel of app Babette.</p>';
    $$('.dag', dagenEl).forEach(function (b) {
      b.addEventListener('click', function () { kiesDag(b.getAttribute('data-datum')); });
    });
  }

  var laadTeller = 0;
  function kiesDag(datum) {
    staat.datum = datum;
    staat.tijd = null;
    $$('.dag', dagenEl).forEach(function (b) {
      var aan = b.getAttribute('data-datum') === datum;
      b.classList.toggle('gekozen', aan);
      b.setAttribute('aria-checked', aan ? 'true' : 'false');
    });
    melding(stappen[1], null);
    bijwerken();
    slotenEl.innerHTML = '';
    slotNoot.textContent = 'Even kijken welke tijden vrij zijn...';
    var mijn = ++laadTeller;
    var klaarMet = function (bezet, waarschuwing) {
      if (mijn !== laadTeller) return;       /* er is intussen een andere dag gekozen */
      staat.bezet = bezet;
      bouwSloten(waarschuwing);
    };
    if (typeof fetch !== 'function') { klaarMet([], true); return; }
    fetch('/api/beschikbaar?datum=' + encodeURIComponent(datum), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { klaarMet(j && j.ok && Array.isArray(j.bezet) ? j.bezet : [], !(j && j.ok)); })
      .catch(function () { klaarMet([], true); });
  }

  function bouwSloten(waarschuwing) {
    var b = staat.behandeling;
    var d = vanIso(staat.datum);
    var open = D.opening[d.getDay()];
    if (!b || !open) { slotNoot.textContent = 'Kies eerst een behandeling en een dag.'; return; }
    var start = minuten(open[0]), eind = minuten(open[1]), stap = D.stap || 15;
    var nu = new Date();
    var isVandaag = iso(nu) === staat.datum;
    var nuMin = nu.getHours() * 60 + nu.getMinutes();
    var html = '', aantal = 0;
    for (var t = start; t + b.duur <= eind; t += stap) {
      if (isVandaag && t <= nuMin) continue;
      if (overlapt(t, b.duur, staat.bezet)) continue;
      aantal++;
      html += '<button type="button" class="slot" data-tijd="' + tijdTekst(t) + '" role="radio" aria-checked="false">' + tijdTekst(t) + '</button>';
    }
    slotenEl.innerHTML = html;
    if (!aantal) {
      slotNoot.textContent = 'Op ' + wanneerTekst(true) + ' is geen tijd meer vrij voor ' + b.naam + ' (' + b.duur + ' min). Kies een andere dag.';
    } else {
      slotNoot.textContent = (waarschuwing ? 'De agenda kon niet worden opgehaald; Babette controleert je tijd bij het bevestigen. ' : '')
        + aantal + ' tijden vrij op ' + wanneerTekst(true) + ', voor ' + b.naam + ' (' + b.duur + ' min).';
    }
    $$('.slot', slotenEl).forEach(function (s) {
      s.addEventListener('click', function () {
        staat.tijd = s.getAttribute('data-tijd');
        $$('.slot', slotenEl).forEach(function (x) {
          var aan = x === s;
          x.classList.toggle('gekozen', aan);
          x.setAttribute('aria-checked', aan ? 'true' : 'false');
        });
        melding(stappen[1], null);
        bijwerken();
      });
    });
  }

  /* ---------- stap 3: gegevens en versturen ---------- */
  function fout(veld, tekst) {
    var p = form.querySelector('[data-fout="' + veld + '"]');
    var wrap = form.querySelector('[name="' + veld + '"]');
    if (p) { p.textContent = tekst || ''; p.hidden = !tekst; }
    if (wrap && wrap.closest('.veld')) wrap.closest('.veld').classList.toggle('mis', !!tekst);
  }

  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var naam = form.naam.value.trim();
    var telefoon = form.telefoon.value.trim();
    var email = form.email.value.trim();
    var opmerking = form.opmerking.value.trim();
    var ok = true;
    fout('algemeen', null);
    if (naam.length < 2) { fout('naam', 'Vul je naam in.'); ok = false; } else fout('naam', null);
    if (telefoon.replace(/\D/g, '').length < 8) { fout('telefoon', 'Vul een telefoonnummer in waarop Babette je kan bereiken.'); ok = false; } else fout('telefoon', null);
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { fout('email', 'Dit e-mailadres klopt niet helemaal.'); ok = false; } else fout('email', null);
    if (!staat.behandeling) { fout('algemeen', 'Kies eerst een behandeling.'); ok = false; }
    else if (!staat.datum || !staat.tijd) { fout('algemeen', 'Kies eerst een dag en een tijd.'); ok = false; }
    if (!ok) {
      var eerste = form.querySelector('.veld.mis input, .veld.mis textarea');
      if (eerste) eerste.focus();
      return;
    }

    var knopje = form.querySelector('[data-verstuur]');
    knopje.setAttribute('aria-busy', 'true');
    var b = staat.behandeling;
    var body = {
      naam: naam, telefoon: telefoon, email: email, opmerking: opmerking,
      behandeling: b.naam, behandeling_id: b.id, duur: b.duur, prijs: b.prijs,
      datum: staat.datum, tijd: staat.tijd,
    };
    fetch('/api/boeking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { status: r.status, j: j }; }); })
      .then(function (uit) {
        knopje.removeAttribute('aria-busy');
        var j = uit.j || {};
        if (j.ok) {
          staat.klaar = true;
          $('[data-boeknummer]').textContent = j.id;
          $('[data-klaartekst]').textContent = 'Je ' + b.naam + ' staat genoteerd op ' + wanneerTekst(true) + '.'
            + (email ? ' We hebben je e-mailadres, dus houd je inbox in de gaten.' : '');
          toonStap('klaar');
          return;
        }
        if (uit.status === 409 || j.bezet) {
          staat.tijd = null;
          toonStap(2);
          kiesDag(staat.datum);
          melding(stappen[1], 'Die tijd is net bezet. Kies een andere tijd.');
          return;
        }
        if (j.mist && j.mist.length) {
          j.mist.forEach(function (v) { if (form[v]) fout(v, 'Dit veld is verplicht.'); });
        }
        fout('algemeen', j.fout || 'Er ging iets mis bij het versturen. Probeer het nog eens of bel Babette.');
      })
      .catch(function () {
        knopje.removeAttribute('aria-busy');
        fout('algemeen', 'We konden je boeking niet versturen. Controleer je verbinding of bel Babette.');
      });
  });

  /* ---------- start ---------- */
  bijwerken();
})();
