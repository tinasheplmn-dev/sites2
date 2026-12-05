/* Boekingssysteem Biab And More, powered by Mettafel.
   Stappen: behandeling(en), dag en tijd (of wachtlijst / squeeze-in), gegevens, aanbetaling (demo), bevestiging met .ics.
   Fail-open: zonder script staat er een WhatsApp-knop (noscript). */
(function () {
  'use strict';
  var wortel = document.querySelector('[data-boeken]');
  if (!wortel || typeof fetch !== 'function') return;

  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || wortel).querySelector(s); };
  var toMin = function (t) { var p = t.split(':'); return Number(p[0]) * 60 + Number(p[1]); };
  var iso24 = function (m) { return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
  var mooi = function (m) { return Math.floor(m / 60) + '.' + String(m % 60).padStart(2, '0'); };
  var euro = function (n) { return '€ ' + Number(n).toFixed(2).replace('.', ','); };
  var isoDag = function (d) { return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  var mooiDatum = function (iso) { var d = new Date(iso + 'T00:00:00'); return DAGEN[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]; };
  var duurTekst = function (m) { return m >= 60 ? Math.floor(m / 60) + ' uur' + (m % 60 ? ' ' + (m % 60) + ' min' : '') : m + ' min'; };
  var scrollNaar = function (el) { if (el) el.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'start' }); };

  var staat = { cats: [], dienst: {}, gekozen: [], datum: null, tijd: null, wachtlijst: false, agenda: null, dagen: {}, maand: new Date(), boekingId: null, boeking: null, pct: .35, kosten: .32, tab: null };
  staat.maand.setDate(1);

  var elTabs = $('[data-tabs]'), elLijst = $('[data-dienstlijst]'), elKalender = $('[data-kalender]'), elTijdblok = $('[data-tijdblok]'), elTijden = $('[data-tijden]');
  var elWacht = $('[data-wachtlijst]'), elWachtAan = $('[data-wachtlijst-aan]'), elSamen = document.querySelector('[data-samenvatting]'), form = $('[data-boekform]'), melding = $('[data-melding]');
  var elBetaal = $('[data-betaal]');

  function toon(tekst) { melding.textContent = tekst; melding.hidden = !tekst; if (tekst) melding.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'center' }); }

  /* ---------- stap 1: behandelingen ---------- */
  function laadDiensten() {
    return fetch('/api/diensten').then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error();
      staat.cats = j.categorieen; staat.pct = j.aanbetaling; staat.kosten = j.transactiekosten;
      j.categorieen.forEach(function (c) { c.diensten.forEach(function (d) { d.groep = c.groep; staat.dienst[d.id] = d; }); });
      staat.tab = j.categorieen[0].id;
      var vooraf = new URLSearchParams(location.search).get('dienst');
      if (vooraf && staat.dienst[vooraf] && staat.dienst[vooraf].boekbaar !== false) {
        staat.gekozen = [vooraf];
        staat.tab = j.categorieen.filter(function (c) { return c.diensten.some(function (d) { return d.id === vooraf; }); })[0].id;
      }
      tekenTabs(); tekenLijst();
    }).catch(function () { toon('De behandelingen konden niet laden. App Senna via 06 37448927, dan plant ze het met je in.'); });
  }
  function tekenTabs() {
    elTabs.innerHTML = staat.cats.map(function (c) {
      var n = c.diensten.filter(function (d) { return staat.gekozen.indexOf(d.id) > -1; }).length;
      return '<button type="button" role="tab" data-tab="' + c.id + '" class="' + (c.id === staat.tab ? 'actief' : '') + '" aria-selected="' + (c.id === staat.tab) + '">' + c.naam + (n ? '<span class="n">' + n + '</span>' : '') + '</button>';
    }).join('');
  }
  function tekenLijst() {
    var cat = staat.cats.filter(function (c) { return c.id === staat.tab; })[0];
    if (!cat) return;
    var html = '<p class="hint">' + (cat.intro || '') + '</p>';
    html += cat.diensten.map(function (d) {
      var aan = staat.gekozen.indexOf(d.id) > -1;
      if (d.boekbaar === false) return '<div class="kies uit"><span class="vakje" aria-hidden="true"></span><span><span class="naam">' + d.naam + '</span></span><span class="rechts"><b>' + euro(d.prijs) + '</b></span><span class="om">' + d.omschrijving + '</span></div>';
      var type = cat.groep === 'extra' ? 'checkbox' : 'radio';
      return '<label class="kies ' + (aan ? 'aan' : '') + '"><input type="' + type + '" name="d-' + cat.groep + '" data-dienst="' + d.id + '"' + (aan ? ' checked' : '') + '><span class="vakje" aria-hidden="true"></span>'
        + '<span><span class="naam">' + d.naam + '</span></span><span class="rechts"><b>' + (d.vanaf ? 'vanaf ' : '') + euro(d.prijs) + '</b><small>' + d.duur + ' min</small></span>'
        + (d.omschrijving ? '<span class="om">' + d.omschrijving + '</span>' : '') + '</label>';
    }).join('');
    elLijst.innerHTML = html;
  }
  elTabs.addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (!b) return; staat.tab = b.dataset.tab; tekenTabs(); tekenLijst(); });
  elLijst.addEventListener('click', function (e) {
    /* radio's binnen een groep: nog een keer klikken zet hem weer uit */
    var inp = e.target.closest('label.kies') && e.target.closest('label.kies').querySelector('input[type="radio"]');
    if (inp && inp.checked && staat.gekozen.indexOf(inp.dataset.dienst) > -1 && e.target === inp) { e.preventDefault(); kies(inp.dataset.dienst, false); }
  });
  elLijst.addEventListener('change', function (e) {
    var inp = e.target.closest('[data-dienst]'); if (!inp) return;
    kies(inp.dataset.dienst, inp.checked);
  });
  function kies(id, aan) {
    var d = staat.dienst[id];
    staat.gekozen = staat.gekozen.filter(function (x) { return x !== id && (!aan || d.groep === 'extra' || staat.dienst[x].groep !== d.groep); });
    if (aan) staat.gekozen.push(id);
    staat.tijd = null; tekenTabs(); tekenLijst(); tekenKalender(); tekenTijden(); herteken();
  }

  function totalen() {
    var duur = 0, prijs = 0, regels = [], vanaf = false, nagels = false, brows = false;
    staat.gekozen.forEach(function (id) {
      var d = staat.dienst[id];
      duur += d.duur; prijs += d.prijs; if (d.vanaf) vanaf = true;
      if (d.groep === 'nagels') nagels = true; if (d.groep === 'brows') brows = true;
      regels.push(d);
    });
    prijs = Math.round(prijs * 100) / 100;
    return { duur: duur, prijs: prijs, regels: regels, vanaf: vanaf, nagels: nagels, brows: brows, aanbetaling: Math.round(prijs * staat.pct * 100) / 100 };
  }

  /* ---------- stap 2: agenda ---------- */
  function laadMaand() {
    var m = staat.maand;
    var van = new Date(m.getFullYear(), m.getMonth(), 1), tot = new Date(m.getFullYear(), m.getMonth() + 1, 0);
    return fetch('/api/agenda?van=' + isoDag(van) + '&tot=' + isoDag(tot)).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error();
      staat.agenda = j.agenda; j.dagen.forEach(function (d) { staat.dagen[d.datum] = d; });
    }).catch(function () { toon('De agenda is even niet bereikbaar. App Senna via 06 37448927.'); });
  }
  function vrijeTijden(dag) {
    var t = totalen();
    if (!dag || !dag.werkdag || !t.duur || !staat.agenda) return [];
    var start = toMin(dag.open), eind = toMin(dag.dicht), nu = Date.now(), uit = [];
    for (var m = start; m + t.duur <= eind; m += staat.agenda.stap) {
      var ms = new Date(dag.datum + 'T' + iso24(m) + ':00').getTime();
      if (ms - nu < staat.agenda.minUrenVooraf * 3600000 || ms - nu > staat.agenda.vooruit * 86400000) continue;
      if (dag.bezet.every(function (b) { return m >= b.tot || m + t.duur <= b.van; })) uit.push(m);
    }
    return uit;
  }
  function binnenBereik(datum) {
    if (!staat.agenda) return true;
    var ms = new Date(datum + 'T23:59:00').getTime() - Date.now();
    return ms > 0 && ms < (staat.agenda.vooruit + 1) * 86400000;
  }
  function tekenKalender() {
    var m = staat.maand, jaar = m.getFullYear(), maand = m.getMonth();
    var vandaag = new Date(); vandaag.setHours(0, 0, 0, 0);
    var offset = (new Date(jaar, maand, 1).getDay() + 6) % 7, aantal = new Date(jaar, maand + 1, 0).getDate();
    var heeftDienst = totalen().duur > 0;
    var laatste = staat.agenda ? new Date(Date.now() + staat.agenda.vooruit * 86400000) : null;
    var volgendeUit = laatste && (jaar > laatste.getFullYear() || (jaar === laatste.getFullYear() && maand >= laatste.getMonth()));
    var html = '<div class="maandkop"><button type="button" data-vorige aria-label="Vorige maand"' + (maand === vandaag.getMonth() && jaar === vandaag.getFullYear() ? ' disabled' : '') + '><svg class="ico" style="rotate:180deg" aria-hidden="true"><use href="assets/iconen.svg#i-pijl"/></svg></button><h3>' + MAANDEN[maand] + ' ' + jaar + '</h3><button type="button" data-volgende aria-label="Volgende maand"' + (volgendeUit ? ' disabled' : '') + '><svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-pijl"/></svg></button></div>';
    html += '<div class="dagnamen" aria-hidden="true"><span>ma</span><span>di</span><span>wo</span><span>do</span><span>vr</span><span>za</span><span>zo</span></div><div class="dagen">';
    for (var i = 0; i < offset; i++) html += '<span class="dag leeg"></span>';
    for (var d = 1; d <= aantal; d++) {
      var datum = isoDag(new Date(jaar, maand, d)), info = staat.dagen[datum], klas = 'dag', label = '', uit = false;
      if (new Date(jaar, maand, d) < vandaag || !info || !info.werkdag || !binnenBereik(datum)) { klas += ' dicht'; label = 'niet te boeken'; uit = true; }
      else if (!heeftDienst) { klas += ' wacht'; label = 'kies eerst een behandeling'; uit = true; }
      else if (vrijeTijden(info).length) { klas += ' vrij'; label = 'vrije plekken'; }
      else { klas += ' vol'; label = 'vol, wachtlijst mogelijk'; }
      if (datum === staat.datum) klas += ' gekozen';
      html += '<button type="button" class="' + klas + '" data-datum="' + datum + '" aria-label="' + DAGEN[new Date(jaar, maand, d).getDay()] + ' ' + d + ' ' + MAANDEN[maand] + ', ' + label + '"' + (uit ? ' disabled' : '') + '>' + d + '</button>';
    }
    html += '</div><div class="legenda"><span><i class="l-vrij"></i> vrije plekken</span><span><i class="l-vol"></i> vol, wachtlijst mogelijk</span><span><i class="l-dicht"></i> gesloten</span></div>';
    if (!heeftDienst) html += '<p class="hint">Kies eerst een behandeling, dan zie je op welke dagen die nog past.</p>';
    elKalender.innerHTML = html;
  }
  elKalender.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.hasAttribute('data-vorige')) { staat.maand.setMonth(staat.maand.getMonth() - 1); laadMaand().then(tekenKalender); return; }
    if (b.hasAttribute('data-volgende')) { staat.maand.setMonth(staat.maand.getMonth() + 1); laadMaand().then(tekenKalender); return; }
    if (b.dataset.datum) {
      staat.datum = b.dataset.datum; staat.tijd = null; staat.wachtlijst = false; elWachtAan.checked = false;
      tekenKalender(); tekenTijden(); herteken();
      scrollNaar(elTijdblok);
    }
  });
  function tekenTijden() {
    if (!staat.datum) { elTijdblok.hidden = true; elWacht.hidden = true; return; }
    var dag = staat.dagen[staat.datum], tijden = vrijeTijden(dag), t = totalen();
    elTijdblok.hidden = false;
    $('[data-tijd-kop]').textContent = tijden.length ? 'Kies een begintijd op ' + mooiDatum(staat.datum) : mooiDatum(staat.datum) + ' is vol';
    elTijden.innerHTML = tijden.length ? tijden.map(function (m) {
      return '<button type="button" data-tijd="' + iso24(m) + '" class="' + (iso24(m) === staat.tijd ? 'gekozen' : '') + '" aria-label="Begin ' + mooi(m) + ', klaar om ' + mooi(m + t.duur) + '">' + mooi(m) + '</button>';
    }).join('') : '<p class="geen">Op deze dag past deze behandeling niet meer in de agenda. Kies een andere dag, of stuur hieronder een verzoek voor de wachtlijst of een squeeze-in.</p>';
    elWacht.hidden = false;
  }
  elTijden.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tijd]'); if (!b) return;
    staat.tijd = b.dataset.tijd; staat.wachtlijst = false; elWachtAan.checked = false;
    tekenTijden(); herteken();
    scrollNaar(form.closest('.boek-stap'));
  });
  elWachtAan.addEventListener('change', function () { staat.wachtlijst = elWachtAan.checked; if (staat.wachtlijst) { staat.tijd = null; tekenTijden(); } herteken(); });

  /* ---------- samenvatting ---------- */
  function herteken() {
    var t = totalen();
    $('[data-s-regels]', elSamen).innerHTML = t.regels.length ? t.regels.map(function (r) { return '<li><span>' + r.naam + '</span><span>' + (r.vanaf ? 'v.a. ' : '') + euro(r.prijs) + '</span></li>'; }).join('') : '<li class="leeg">Nog geen behandeling gekozen</li>';
    $('[data-s-wanneer]', elSamen).textContent = staat.wachtlijst && staat.datum ? 'Verzoek voor ' + mooiDatum(staat.datum) : staat.datum && staat.tijd ? mooiDatum(staat.datum) + ', ' + mooi(toMin(staat.tijd)) + ' uur' : staat.datum ? mooiDatum(staat.datum) + ', kies een tijd' : 'Kies een dag en tijd';
    $('[data-s-duur]', elSamen).textContent = duurTekst(t.duur);
    $('[data-s-totaal]', elSamen).textContent = (t.vanaf ? 'vanaf ' : '') + euro(t.prijs);
    $('[data-s-aanbetaling]', elSamen).textContent = staat.wachtlijst ? 'pas later' : euro(t.aanbetaling);
    var knop = $('[data-s-knop]', elSamen);
    var klaar = t.regels.length && staat.datum && (staat.tijd || staat.wachtlijst);
    knop.disabled = !klaar;
    if (staat.boekingId) { knop.disabled = false; knop.textContent = 'Rond de aanbetaling af'; } else
    knop.textContent = !t.regels.length ? 'Kies eerst een behandeling' : !staat.datum ? 'Kies een dag' : !(staat.tijd || staat.wachtlijst) ? 'Kies een tijd of de wachtlijst' : 'Vul je gegevens in';
    $('[data-verstuur]').textContent = staat.wachtlijst ? 'Verstuur mijn verzoek' : 'Naar de aanbetaling';
    $('[data-form-hint]').textContent = staat.wachtlijst ? 'Senna laat je via WhatsApp of mail weten of er een plek is. Je betaalt pas als de afspraak staat.' : 'Je afspraak staat vast zodra de aanbetaling binnen is.';
    $('[data-rij-leeftijd]').hidden = !t.nagels || staat.wachtlijst;
    $('[data-rij-intake]').hidden = !t.brows || staat.wachtlijst;
    $('[data-rij-akkoord]').hidden = staat.wachtlijst;
  }
  $('[data-s-knop]', elSamen).addEventListener('click', function () { if (staat.boekingId) { scrollNaar(elBetaal); return; } scrollNaar(form.closest('.boek-stap')); var n = form.querySelector('input[name="naam"]'); if (n) setTimeout(function () { n.focus({ preventScroll: true }); }, 350); });

  /* ---------- stap 3: gegevens ---------- */
  form.addEventListener('submit', function (e) {
    e.preventDefault(); toon('');
    var fouten = 0, t = totalen();
    form.querySelectorAll('input[required]').forEach(function (veld) {
      var wrap = veld.closest('.veld');
      var ok = veld.value.trim().length > 1 && (veld.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(veld.value));
      wrap.classList.toggle('mis', !ok); var f = wrap.querySelector('.fout'); if (f) f.hidden = ok; if (!ok) fouten++;
    });
    var check = function (sel, fout, nodig) { var ok = !nodig || $(sel).checked; $(fout).hidden = ok; if (!ok) fouten++; };
    check('[data-leeftijd]', '[data-leeftijd-fout]', t.nagels && !staat.wachtlijst);
    check('[data-intake]', '[data-intake-fout]', t.brows && !staat.wachtlijst);
    check('[data-akkoord]', '[data-akkoord-fout]', !staat.wachtlijst);
    if (fouten) { var eerste = form.querySelector('.mis input, .fout:not([hidden])'); if (eerste) eerste.scrollIntoView({ block: 'center' }); return; }
    if (!t.regels.length || !staat.datum || !(staat.tijd || staat.wachtlijst)) { toon('Kies eerst een behandeling, een dag en een tijd (of de wachtlijst).'); return; }
    var data = { datum: staat.datum, diensten: staat.gekozen.slice() };
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    data.leeftijd = !!$('[data-leeftijd]').checked; data.intake = !!$('[data-intake]').checked; data.akkoord = !!$('[data-akkoord]').checked;
    var knop = $('[data-verstuur]'); knop.disabled = true; knop.textContent = 'Even geduld...';
    if (staat.wachtlijst) {
      var vk = wortel.querySelector('input[name="voorkeur"]:checked'), vz = wortel.querySelector('input[name="verzoek"]:checked');
      data.voorkeur = vk ? vk.value : 'maakt niet uit'; data.verzoek = vz ? vz.value : 'wachtlijst';
      fetch('/api/wachtlijst', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.fout); bevestig(j.id, data.verzoek); })
        .catch(function (err) { toon(err.message || 'Er ging iets mis. Probeer het nog eens of app Senna.'); knop.disabled = false; herteken(); });
      return;
    }
    data.tijd = staat.tijd;
    fetch('/api/boeking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (!j.ok) throw new Error(j.fout || 'Er ging iets mis.');
        staat.boekingId = j.id; staat.boeking = j.item;
        knop.disabled = false; herteken();
        var totaalNu = Math.round((j.item.aanbetaling + j.item.transactiekosten) * 100) / 100;
        $('[data-betaal-bedrag]').textContent = euro(totaalNu);
        $('[data-betaal-uitleg]').textContent = '35% van ' + (j.item.vanaf ? 'vanaf ' : '') + euro(j.item.prijs) + ' = ' + euro(j.item.aanbetaling) + ', plus ' + euro(j.item.transactiekosten) + ' transactiekosten';
        form.querySelectorAll('input, textarea, button').forEach(function (x) { x.disabled = true; });
        elBetaal.hidden = false; scrollNaar(elBetaal); elBetaal.focus({ preventScroll: true });
      })
      .catch(function (err) {
        toon(err.message); knop.disabled = false; herteken();
        if (/bezet/.test(err.message)) { staat.dagen = {}; laadMaand().then(function () { tekenKalender(); tekenTijden(); }); }
      });
  });

  /* ---------- stap 4: aanbetaling (demo) ---------- */
  $('[data-betaal-knop]').addEventListener('click', function () {
    if (!staat.boekingId) return;
    var bank = wortel.querySelector('input[name="bank"]:checked');
    var knop = $('[data-betaal-knop]'); knop.disabled = true; $('[data-betaal-bezig]').hidden = false;
    setTimeout(function () {
      fetch('/api/betaling', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: staat.boekingId, bank: bank ? bank.value : '' }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (!j.ok) throw new Error(j.fout); bevestig(staat.boekingId, null, j.betaling); })
        .catch(function (err) { toon(err.message || 'De betaling lukte niet. Probeer het nog eens.'); knop.disabled = false; $('[data-betaal-bezig]').hidden = true; });
    }, 1400);
  });

  function bevestig(id, verzoek, betaling) {
    var bev = $('[data-bevestiging]'), t = totalen();
    var regels = t.regels.map(function (r) { return r.naam; }).join(', ');
    if (verzoek) {
      $('[data-b-titel]', bev).textContent = verzoek === 'squeeze-in' ? 'Je squeeze-in-verzoek is binnen' : 'Je staat op de wachtlijst';
      $('[data-b-intro]', bev).textContent = 'Nummer ' + id + '. Senna kijkt of er op ' + mooiDatum(staat.datum) + ' plek is en laat het je weten via WhatsApp of mail. Je betaalt pas als de afspraak echt staat.';
      $('[data-b-wanneer]', bev).textContent = (verzoek === 'squeeze-in' ? 'Squeeze-in (+ € 15), ' : 'Wachtlijst, ') + mooiDatum(staat.datum);
      $('[data-b-bedrag]', bev).textContent = 'Richtprijs ' + (t.vanaf ? 'vanaf ' : '') + euro(t.prijs) + (verzoek === 'squeeze-in' ? ' plus € 15 toeslag' : '');
      $('[data-b-ics]', bev).hidden = true;
    } else {
      $('[data-b-titel]', bev).textContent = 'Je afspraak staat vast';
      $('[data-b-intro]', bev).textContent = 'Nummer ' + id + '. Je aanbetaling van ' + euro(betaling ? betaling.bedrag : t.aanbetaling) + ' is ontvangen. Senna ziet je graag!';
      $('[data-b-wanneer]', bev).textContent = mooiDatum(staat.datum) + ', ' + mooi(toMin(staat.tijd)) + ' tot ' + mooi(toMin(staat.tijd) + t.duur) + ' uur bij Senna';
      $('[data-b-bedrag]', bev).textContent = 'Totaal ' + (t.vanaf ? 'vanaf ' : '') + euro(t.prijs) + ', nog te betalen in de salon: ' + (t.vanaf ? 'vanaf ' : '') + euro(t.prijs - t.aanbetaling);
      var stamp = function (iso, m) { return iso.replace(/-/g, '') + 'T' + iso24(m).replace(':', '') + '00'; };
      var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Biab And More//Boeken//NL', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + id + '@biabandmore.nl',
        'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z',
        'DTSTART;TZID=Europe/Amsterdam:' + stamp(staat.datum, toMin(staat.tijd)), 'DTEND;TZID=Europe/Amsterdam:' + stamp(staat.datum, toMin(staat.tijd) + t.duur),
        'SUMMARY:Biab And More: ' + regels.replace(/,/g, '\\,'), 'LOCATION:Manis Krijgsmanhof 178A\\, 5233 BV \'s-Hertogenbosch',
        'DESCRIPTION:Afspraak ' + id + ' bij Senna. Verzetten of annuleren kan tot 24 uur vooraf via 06 37448927.', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      var a = $('[data-b-ics]', bev);
      a.href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics); a.download = 'biabandmore-' + staat.datum + '.ics'; a.hidden = false;
    }
    $('[data-b-regels]', bev).textContent = regels;
    $('[data-b-browtip]', bev).hidden = !t.brows;
    $('[data-boek-stappen]').hidden = true; bev.hidden = false; scrollNaar(bev); bev.focus({ preventScroll: true });
  }

  /* ---------- start ---------- */
  laadDiensten().then(laadMaand).then(function () { tekenKalender(); herteken(); });
})();
