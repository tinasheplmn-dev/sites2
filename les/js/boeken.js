/* Boeken in stappen, powered by Mettafel. Eén script voor elke zaak:
   de instellingen komen van GET /api/boek-config, vrije tijden van
   GET /api/vrij, de afspraak gaat naar POST /api/boeking.

   Wat de bezoeker merkt:
   - stappen die na elke keuze vanzelf doorschuiven, met een regel
     "gekozen: ..." en een knop Wijzig bij elke afgeronde stap
   - één knop voor de eerste vrije plek
   - dagen met het aantal vrije tijden, tijden per dagdeel
   - gegevens worden op dit toestel onthouden; een terugkerende klant
     boekt "hetzelfde als vorige keer" in twee tikken
   - vaste afspraak om de zoveel weken, een product laten klaarleggen
   - afspraak online annuleren (ook via de link uit de herinnering) en in de agenda zetten
   - na het bezoek de vraag om een review
   Laadt de configuratie niet (statische host, storing), dan blijft de
   terugvaltekst in de pagina staan: bellen, appen of de externe boeklink. */
(function () {
  'use strict';
  var wortel = document.querySelector('[data-boek]');
  if (!wortel) return;

  var SLEUTEL = 'boek-' + (wortel.dataset.opslag || 'site');
  var DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAGL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MND = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var MNDL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var qs = new URLSearchParams(location.search);
  var cfg = null, vrij = null, vrijSleutel = '', STAPPEN = [];
  var st = { beh: '', wie: 'geen', datum: '', tijd: '', stap: 0, naam: '', telefoon: '', email: '', opmerking: '', onthoud: true,
             product: '', herhaal: '0', berichten: true,
             fout: '', bezig: false, klaar: null, wacht: false, wachtKlaar: false, welkom: null, mijn: null, review: null, annuleerVraag: '' };

  /* ---------- hulpjes ---------- */
  function lees() { try { return JSON.parse(localStorage.getItem(SLEUTEL) || '{}'); } catch (e) { return {}; } }
  function bewaar(o) { try { localStorage.setItem(SLEUTEL, JSON.stringify(o)); } catch (e) { /* privé-venster: dan onthouden we niets */ } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ik(n) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg>'; }
  function dt(s) { var p = s.split('-'); return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
  function plus(s, n) { var d = dt(s); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function kort(s) { var d = dt(s); return DAG[d.getDay()] + ' ' + d.getDate() + ' ' + MND[d.getMonth()]; }
  function lang(s) {
    var d = dt(s), basis = DAGL[d.getDay()] + ' ' + d.getDate() + ' ' + MNDL[d.getMonth()];
    if (vrij && s === vrij.vandaag) return 'vandaag, ' + basis;
    if (vrij && s === plus(vrij.vandaag, 1)) return 'morgen, ' + basis;
    return basis;
  }
  function relatief(s) {
    if (vrij && s === vrij.vandaag) return 'vandaag';
    if (vrij && s === plus(vrij.vandaag, 1)) return 'morgen';
    return kort(s);
  }
  function uur(t) { return t.replace(':', '.'); }
  function euro(n) { return '€ ' + String(n).replace('.', ','); }
  function beh(id) { return cfg.behandelingen.find(function (b) { return b.id === (id || st.beh); }); }
  function mens(id) { return cfg.mensen.find(function (m) { return m.id === id; }); }
  function woord(k, std) { return (cfg.woorden && cfg.woorden[k]) || std; }
  function meer(w) { return w === 'afspraak' ? 'afspraken' : w + 'en'; }
  function telOk(t) { return String(t).replace(/\D/g, '').length >= 9; }
  function stapNr(naam) { return STAPPEN.indexOf(naam); }
  function post(pad, data) {
    return fetch(pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { return r.json().then(function (j) { j.status_http = r.status; return j; }); });
  }

  /* ---------- vrije tijden ---------- */
  function haalVrij(daarna) {
    if (!st.beh) return;
    var sleutel = st.beh + '|' + st.wie;
    vrijSleutel = sleutel;
    vrij = null;
    fetch('/api/vrij?behandeling=' + encodeURIComponent(st.beh) + '&wie=' + encodeURIComponent(st.wie))
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (vrijSleutel !== sleutel) return;              /* er is intussen iets anders gekozen */
        vrij = j.ok ? j : { vandaag: '', dagen: [], eerste: null };
        /* een eerder gekozen tijd die niet meer vrij is, vervalt */
        var dag = dagVan(st.datum);
        if (st.datum && (!dag || dag.slots.indexOf(st.tijd) === -1)) { st.tijd = ''; if (!dag) st.datum = ''; }
        if (!st.datum && vrij.eerste) st.datum = vrij.eerste.datum;
        if (daarna) daarna();
        teken();
      })
      .catch(function () { vrij = { vandaag: '', dagen: [], eerste: null, storing: true }; teken(); });
  }
  function dagVan(datum) { return vrij && vrij.dagen.find(function (d) { return d.datum === datum; }); }

  /* ---------- stappen ---------- */
  function samenvatting(naam) {
    var b = beh();
    if (naam === 'behandeling') return b ? esc(b.naam) + ' · ' + euro(b.prijs) : '';
    if (naam === 'wie') return st.wie === 'geen' ? 'Geen voorkeur' : esc(mens(st.wie).naam);
    if (naam === 'moment') return st.datum && st.tijd ? esc(relatief(st.datum)) + ', ' + uur(st.tijd) + ' uur' : '';
    return '';
  }
  function klaarMet(naam) {
    if (naam === 'behandeling') return !!st.beh;
    if (naam === 'wie') return true;
    if (naam === 'moment') return !!(st.datum && st.tijd);
    return false;
  }
  var TITEL = {
    behandeling: 'Wat wil je laten doen?',
    wie: 'Bij wie wil je zitten?',
    moment: 'Wanneer kom je?',
    gegevens: 'Op welke naam?'
  };

  function inhoudBehandeling() {
    var groepen = [], per = {};
    cfg.behandelingen.forEach(function (b) { var g = b.groep || ''; if (!per[g]) { per[g] = []; groepen.push(g); } per[g].push(b); });
    return groepen.map(function (g) {
      return (g ? '<p class="bk-groep">' + esc(g) + '</p>' : '') + '<div class="bk-opties">' + per[g].map(function (b) {
        return '<button type="button" class="bk-optie" data-kies-beh="' + b.id + '" aria-pressed="' + (st.beh === b.id) + '">' +
          '<span class="bk-optie-tekst"><b>' + esc(b.naam) + '</b><small>' + esc(b.oms) + '</small></span>' +
          '<span class="bk-optie-rechts"><span class="bk-prijs">' + euro(b.prijs) + '</span><small>' + b.duur + ' min</small></span></button>';
      }).join('') + '</div>';
    }).join('');
  }

  function inhoudWie() {
    var w = woord('wie', 'barber');
    return '<div class="bk-mensen">' +
      '<button type="button" class="bk-mens bk-mens-geen" data-kies-wie="geen" aria-pressed="' + (st.wie === 'geen') + '"><span class="bk-mens-beeld">' + ik('klok') + '</span><span><b>Geen voorkeur</b><small>De eerste vrije ' + esc(w) + '</small></span></button>' +
      cfg.mensen.map(function (m) {
        return '<button type="button" class="bk-mens" data-kies-wie="' + m.id + '" aria-pressed="' + (st.wie === m.id) + '">' +
          '<span class="bk-mens-beeld">' + (m.foto ? '<img src="' + esc(m.foto) + '" alt="" width="64" height="64" loading="lazy">' : ik('man')) + '</span>' +
          '<span><b>' + esc(m.naam) + '</b><small>' + esc(m.rol) + '</small></span></button>';
      }).join('') + '</div>';
  }

  function inhoudMoment() {
    if (!vrij) return '<p class="bk-laden">Vrije tijden laden...</p>';
    if (vrij.storing) return '<p class="bk-melding">De vrije tijden laden nu niet. Bel ' + esc(cfg.zaak.telefoonTekst) + ', dan plannen we je meteen in.</p>';
    var uit = '';
    if (vrij.eerste && !(st.datum === vrij.eerste.datum && st.tijd === vrij.eerste.tijd)) {
      uit += '<button type="button" class="bk-eerste" data-kies-eerste>' + ik('klok') + '<span><small>Eerste vrije plek</small><b>' + esc(relatief(vrij.eerste.datum)) + ' om ' + uur(vrij.eerste.tijd) + ' uur</b></span><span class="bk-eerste-knop">Kies deze ' + ik('pijl') + '</span></button>';
    }
    uit += '<div class="bk-dagen" role="group" aria-label="Kies een dag">' + vrij.dagen.map(function (d) {
      var n = d.slots.length, x = dt(d.datum);
      return '<button type="button" class="bk-dag' + (n ? '' : ' bk-dag-vol') + '" data-kies-dag="' + d.datum + '" aria-pressed="' + (st.datum === d.datum) + '">' +
        '<small>' + (d.datum === vrij.vandaag ? 'vandaag' : d.datum === plus(vrij.vandaag, 1) ? 'morgen' : DAG[x.getDay()]) + '</small>' +
        '<b>' + x.getDate() + ' ' + MND[x.getMonth()] + '</b><em>' + (n ? n + ' vrij' : 'vol') + '</em></button>';
    }).join('') + '</div>';
    var dag = dagVan(st.datum);
    if (dag && dag.slots.length) {
      var delen = [['Ochtend', []], ['Middag', []], ['Avond', []]];
      dag.slots.forEach(function (t) { var h = Number(t.slice(0, 2)); delen[h < 12 ? 0 : h < 17 ? 1 : 2][1].push(t); });
      uit += '<div class="bk-tijden" role="group" aria-label="Kies een tijd op ' + esc(lang(st.datum)) + '">' + delen.filter(function (x) { return x[1].length; }).map(function (x) {
        return '<div class="bk-dagdeel"><p>' + x[0] + '</p><div class="bk-slots">' + x[1].map(function (t) {
          return '<button type="button" class="bk-slot" data-kies-tijd="' + t + '" aria-pressed="' + (st.tijd === t) + '">' + uur(t) + '</button>';
        }).join('') + '</div></div>';
      }).join('') + '</div>';
    } else if (dag) {
      uit += '<p class="bk-melding">Op ' + esc(lang(st.datum)) + ' zit alles vol. Kies een andere dag' + (cfg.wachtlijst ? ', of laat je bellen zodra er een plek vrijkomt.' : ', of loop gewoon binnen.') + '</p>';
    }
    if (cfg.wachtlijst && st.datum) {
      if (st.wachtKlaar) {
        uit += '<p class="bk-goed">' + ik('vink') + ' Je staat op de last-minute lijst voor ' + esc(lang(st.datum)) + '. Komt er een plek vrij, dan bellen of appen we je.</p>';
      } else if (st.wacht || (dag && !dag.slots.length)) {
        uit += '<div class="bk-wacht"><p><b>Last-minute lijst voor ' + esc(lang(st.datum)) + '</b>Zegt iemand af, dan bellen of appen we jou als eerste.</p>' +
          '<div class="bk-rij"><label>Je naam<input type="text" data-veld="naam" autocomplete="name" value="' + esc(st.naam) + '"></label>' +
          '<label>Je telefoonnummer<input type="tel" data-veld="telefoon" autocomplete="tel" inputmode="tel" value="' + esc(st.telefoon) + '"></label></div>' +
          '<button type="button" class="knop knop-lijn" data-wacht-stuur>Zet me op de lijst</button></div>';
      } else {
        uit += '<button type="button" class="bk-link" data-wacht-open>Geen tijd die past? Zet je op de last-minute lijst</button>';
      }
    }
    return uit;
  }

  function inhoudGegevens() {
    var a = woord('afspraak', 'afspraak');
    return '<div class="bk-rij">' +
      '<label>Je naam<input type="text" data-veld="naam" autocomplete="name" value="' + esc(st.naam) + '"></label>' +
      '<label>Je telefoonnummer<input type="tel" data-veld="telefoon" autocomplete="tel" inputmode="tel" value="' + esc(st.telefoon) + '"></label></div>' +
      (cfg.email ? '<label>Je e-mail <span class="bk-zacht">(niet verplicht)</span><input type="email" data-veld="email" autocomplete="email" value="' + esc(st.email) + '"></label>' : '') +
      (cfg.herhaal ? '<label>Hoe vaak wil je komen?<select data-veld="herhaal" data-teken>' +
        [['0', 'Alleen deze keer'], ['3', 'Elke 3 weken, vaste afspraak'], ['4', 'Elke 4 weken, vaste afspraak'], ['5', 'Elke 5 weken, vaste afspraak'], ['6', 'Elke 6 weken, vaste afspraak']].map(function (o) { return '<option value="' + o[0] + '"' + (st.herhaal === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        (st.herhaal !== '0' ? '<p class="bk-uitleg">' + ik('kalender') + ' We zetten ook je volgende ' + (cfg.reeksAantal - 1) + ' ' + esc(meer(a)) + ' vast: elke ' + st.herhaal + ' weken op ' + esc(DAGL[dt(st.datum).getDay()]) + ' om ' + uur(st.tijd) + ' uur' + (cfg.mensen.length > 1 ? ', bij dezelfde ' + esc(woord('wie', 'barber')) : '') + '. Afzeggen kan per keer.</p>' : '') : '') +
      (cfg.productVraag ? (cfg.producten.length
        ? '<div class="bk-veldgroep"><p>Product laten klaarleggen? <span class="bk-zacht">(niet verplicht)</span></p><div class="bk-chips">' + cfg.producten.map(function (pr) { return '<button type="button" class="bk-chip" data-product="' + esc(pr.naam) + '" aria-pressed="' + (st.product === pr.naam) + '">' + esc(pr.naam) + (pr.prijs ? ' · ' + euro(pr.prijs) : '') + '</button>'; }).join('') + '</div></div>'
        : '<label>Product laten klaarleggen? <span class="bk-zacht">(niet verplicht)</span><input type="text" data-veld="product" value="' + esc(st.product) + '" placeholder="Noem het product, dan ligt het klaar bij je stoel"></label>') : '') +
      '<label>Iets wat we moeten weten? <span class="bk-zacht">(niet verplicht)</span><textarea data-veld="opmerking" rows="2">' + esc(st.opmerking) + '</textarea></label>' +
      (cfg.berichten ? '<label class="bk-vink"><input type="checkbox" data-veld="berichten"' + (st.berichten ? ' checked' : '') + '> Stuur mij een dag vooraf een herinnering</label>' : '') +
      '<label class="bk-vink"><input type="checkbox" data-veld="onthoud"' + (st.onthoud ? ' checked' : '') + '> Onthoud mijn gegevens op dit toestel</label>' +
      '<button type="button" class="knop knop-vol knop-groot bk-bevestig" data-bevestig' + (st.bezig ? ' disabled' : '') + '>' + (st.bezig ? 'Even geduld...' : 'Bevestig je ' + esc(a)) + '</button>' +
      '<p class="bk-zacht bk-na">Je krijgt direct een bevestiging op je scherm. Betalen doe je in de zaak. Verhinderd? Dan annuleer je hier online.</p>';
  }

  var INHOUD = { behandeling: inhoudBehandeling, wie: inhoudWie, moment: inhoudMoment, gegevens: inhoudGegevens };

  /* ---------- tekenen ---------- */
  function tekenBon() {
    var b = beh(), rijen = [];
    rijen.push(['Behandeling', b ? esc(b.naam) : 'Nog kiezen']);
    if (cfg.mensen.length > 1) rijen.push([woord('wie', 'barber').replace(/^./, function (c) { return c.toUpperCase(); }), st.wie === 'geen' ? 'Geen voorkeur' : esc(mens(st.wie).naam)]);
    rijen.push(['Wanneer', st.datum && st.tijd ? esc(relatief(st.datum)) + ', ' + uur(st.tijd) + ' uur' : 'Nog kiezen']);
    if (b) rijen.push(['Duur', 'ongeveer ' + b.duur + ' min']);
    if (st.herhaal !== '0') rijen.push(['Herhaling', 'elke ' + st.herhaal + ' weken']);
    return '<aside class="bk-bon" aria-label="Je ' + esc(woord('afspraak', 'afspraak')) + '"><h2>Je ' + esc(woord('afspraak', 'afspraak')) + '</h2><dl>' +
      rijen.map(function (r) { return '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>'; }).join('') +
      '</dl><p class="bk-totaal"><span>Te betalen in de zaak</span><b>' + (b ? euro(b.prijs) : '') + '</b></p>' +
      '<p class="bk-powered">Boeken powered by ServeMore.nl</p></aside>';
  }

  function annuleerKnoppen(reeks) {
    if (st.annuleerVraag) return '<button type="button" class="knop knop-vol" data-annuleer-ja>' + (st.annuleerVraag === 'reeks' ? 'Ja, annuleer alles' : 'Ja, annuleer') + '</button><button type="button" class="knop knop-lijn" data-annuleer-nee>Nee, laat staan</button>';
    return '<button type="button" class="knop knop-lijn" data-annuleer="een">Annuleer' + (reeks ? ' deze keer' : '') + '</button>' + (reeks ? '<button type="button" class="knop knop-lijn" data-annuleer="reeks">Annuleer de hele reeks</button>' : '');
  }

  function tekenBovenaan() {
    var uit = '';
    if (st.review) {
      uit += '<div class="bk-mijn"><span class="bk-mijn-ikoon">' + ik('ster') + '</span><p><b>Hoe was het' + (st.review.wie && cfg.mensen.length > 1 ? ' bij ' + esc(st.review.wie) : '') + '?</b>Een korte review op Google helpt ons enorm. Het kost je een minuut.</p>' +
        '<span class="bk-mijn-knoppen"><a class="knop knop-vol" href="' + esc(cfg.reviewUrl) + '" target="_blank" rel="noopener" data-review-ja>Schrijf een review</a><button type="button" class="knop knop-lijn" data-review-nee>Nu niet</button></span></div>';
    }
    if (st.mijn) {
      uit += '<div class="bk-mijn"><span class="bk-mijn-ikoon">' + ik('kalender') + '</span><p><b>Je hebt al een ' + esc(woord('afspraak', 'afspraak')) + '</b>' +
        esc(lang(st.mijn.datum)) + ' om ' + uur(st.mijn.tijd) + ' uur, ' + esc(st.mijn.behandeling) + (st.mijn.wie && cfg.mensen.length > 1 ? ' bij ' + esc(st.mijn.wie) : '') + '.' + (st.mijn.reeks ? ' Dit is een vaste afspraak.' : '') + '</p>' +
        '<span class="bk-mijn-knoppen">' + annuleerKnoppen(st.mijn.reeks) + '</span></div>';
    } else if (st.welkom) {
      var b = beh(st.welkom.beh), m = st.welkom.wie && st.welkom.wie !== 'geen' ? mens(st.welkom.wie) : null;
      if (b) uit += '<div class="bk-mijn"><span class="bk-mijn-ikoon">' + ik('vink') + '</span><p><b>Welkom terug' + (st.naam ? ', ' + esc(st.naam.split(' ')[0]) : '') + '</b>Hetzelfde als vorige keer: ' + esc(b.naam) + (m ? ' bij ' + esc(m.naam) : '') + '?</p>' +
        '<span class="bk-mijn-knoppen"><button type="button" class="knop knop-vol" data-zelfde>Ja, kies een tijd</button></span></div>';
    }
    return uit;
  }

  function teken() {
    if (st.klaar) { tekenKlaar(); return; }
    var uit = tekenBovenaan();
    uit += '<div class="bk-grid"><ol class="bk-stappen">' + STAPPEN.map(function (naam, i) {
      var open = i === st.stap, af = i < st.stap || (klaarMet(naam) && i !== st.stap && naam !== 'gegevens' && i < hoogste());
      var sv = samenvatting(naam);
      return '<li class="bk-stap' + (open ? ' is-open' : '') + (af ? ' is-af' : '') + (!open && !af ? ' is-later' : '') + '" data-stap="' + naam + '">' +
        '<div class="bk-stapkop"><span class="bk-nr" aria-hidden="true">' + (af ? ik('vink') : i + 1) + '</span>' +
        '<h2>' + TITEL[naam] + '</h2>' +
        (af && sv ? '<span class="bk-gekozen">' + sv + '</span><button type="button" class="bk-wijzig" data-naar="' + i + '">Wijzig<span class="sr-only"> ' + esc(naam) + '</span></button>' : '') + '</div>' +
        (open ? '<div class="bk-inhoud">' + INHOUD[naam]() + (st.fout ? '<p class="bk-fout" role="alert">' + esc(st.fout) + '</p>' : '') + '</div>' : '') + '</li>';
    }).join('') + '</ol>' + tekenBon() + '</div>';
    wortel.innerHTML = uit;
    wortel.classList.add('is-klaar');
  }
  function hoogste() { for (var i = 0; i < STAPPEN.length; i++) { if (!klaarMet(STAPPEN[i])) return i; } return STAPPEN.length - 1; }

  function naarStap(i, scroll) {
    st.stap = Math.max(0, Math.min(i, STAPPEN.length - 1));
    st.fout = '';
    teken();
    if (scroll !== false) {
      var el = wortel.querySelector('.bk-stap.is-open');
      if (el) requestAnimationFrame(function () { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    }
  }

  /* ---------- bevestigd ---------- */
  function ics(k) {
    var start = k.datum.replace(/-/g, '') + 'T' + k.tijd.replace(':', '') + '00';
    var eind = k.datum.replace(/-/g, '') + 'T' + (k.eind || k.tijd).replace(':', '') + '00';
    var regels = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ServeMore.nl//Boeken//NL', 'BEGIN:VEVENT', 'UID:' + k.id + '@' + cfg.zaak.domein,
      'DTSTART;TZID=Europe/Amsterdam:' + start, 'DTEND;TZID=Europe/Amsterdam:' + eind,
      'SUMMARY:' + k.behandeling + ' bij ' + cfg.zaak.naam, 'LOCATION:' + cfg.zaak.adres.replace(/,/g, '\\,'),
      'DESCRIPTION:Nummer ' + k.id + '. Verhinderd? Annuleer online of bel ' + cfg.zaak.telefoonTekst + '.', 'END:VEVENT', 'END:VCALENDAR'];
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(regels.join('\r\n'));
  }
  function tekenKlaar() {
    var k = st.klaar, a = woord('afspraak', 'afspraak');
    if (k.geannuleerd) {
      wortel.innerHTML = '<div class="bk-klaar"><span class="bk-klaar-ikoon">' + ik('vink') + '</span><h2>Je ' + esc(a) + ' is geannuleerd</h2>' +
        '<p>De tijd is weer vrij voor iemand anders. Bedankt dat je het even liet weten.</p>' +
        '<div class="knoppen"><button type="button" class="knop knop-vol" data-opnieuw>Kies een nieuwe tijd</button></div></div>';
      return;
    }
    wortel.innerHTML = '<div class="bk-klaar"><span class="bk-klaar-ikoon">' + ik('vink') + '</span>' +
      '<h2>Staat genoteerd, ' + esc((k.naam || '').split(' ')[0] || 'tot dan') + '</h2>' +
      '<p>Je ' + esc(a) + ' is bevestigd. Kom een paar minuten van tevoren, dan zit je zo.</p>' +
      '<dl><div><dt>Nummer</dt><dd>' + esc(k.id) + '</dd></div>' +
      '<div><dt>Behandeling</dt><dd>' + esc(k.behandeling) + ' · ' + euro(k.prijs) + '</dd></div>' +
      (cfg.mensen.length > 1 ? '<div><dt>Bij</dt><dd>' + esc(k.wie) + '</dd></div>' : '') +
      '<div><dt>Wanneer</dt><dd>' + esc(lang(k.datum)) + ', ' + uur(k.tijd) + ' tot ' + uur(k.eind) + ' uur</dd></div>' +
      '<div><dt>Waar</dt><dd>' + esc(cfg.zaak.adres) + '</dd></div></dl>' +
      (k.reeks && k.reeks.length ? '<div class="bk-reeks"><p><b>Je volgende ' + esc(meer(a)) + ' staan ook vast</b>Zelfde tijd' + (cfg.mensen.length > 1 ? ', zelfde ' + esc(woord('wie', 'barber')) : '') + ':</p><ul>' + k.reeks.map(function (d) { return '<li>' + ik('kalender') + ' ' + esc(lang(d)) + '</li>'; }).join('') + '</ul>' +
        (k.overgeslagen && k.overgeslagen.length ? '<p class="bk-zacht">Overgeslagen, omdat de tijd bezet is of de zaak dicht: ' + k.overgeslagen.map(function (d) { return esc(kort(d)); }).join(', ') + '.</p>' : '') + '</div>' : '') +
      '<div class="knoppen"><a class="knop knop-vol" href="' + ics(k) + '" download="afspraak-' + esc(k.id) + '.ics">' + ik('kalender') + ' Zet in mijn agenda</a>' +
      annuleerKnoppen(k.reeks && k.reeks.length) + '</div>' +
      (st.fout ? '<p class="bk-fout" role="alert">' + esc(st.fout) + '</p>' : '') +
      '<p class="bk-zacht">Bewaar je nummer. Je vindt deze ' + esc(a) + ' op dit toestel terug op deze pagina.</p></div>';
  }

  /* ---------- acties ---------- */
  function bevestig() {
    if (st.bezig) return;
    if (!st.naam.trim()) { st.fout = 'Vul je naam in, dan weten we wie er komt.'; teken(); return; }
    if (!telOk(st.telefoon)) { st.fout = 'Vul je telefoonnummer in, voor als er iets verandert.'; teken(); return; }
    st.bezig = true; st.fout = ''; teken();
    post('/api/boeking', { naam: st.naam.trim(), telefoon: st.telefoon.trim(), email: st.email.trim(), opmerking: st.opmerking.trim(), behandeling: st.beh, wie: st.wie, datum: st.datum, tijd: st.tijd, product: st.product.trim(), herhaal: st.herhaal, berichten: st.berichten ? 'ja' : 'nee' })
      .then(function (j) {
        st.bezig = false;
        if (!j.ok) {
          if (j.bezet) { st.tijd = ''; haalVrij(function () { st.stap = stapNr('moment'); st.fout = 'Die tijd is net door iemand anders geboekt. Kies een andere tijd.'; }); return; }
          st.fout = j.fout || 'Er ging iets mis. Bel ons even.'; teken(); return;
        }
        var o = lees();
        if (st.onthoud) { o.naam = st.naam.trim(); o.telefoon = st.telefoon.trim(); o.email = st.email.trim(); o.vorige = { beh: st.beh, wie: st.wie }; }
        else { delete o.naam; delete o.telefoon; delete o.email; delete o.vorige; }
        o.afspraak = { id: j.id, code: j.code, datum: j.datum, tijd: j.tijd, eind: j.eind, behandeling: j.behandeling, wie: j.wie, prijs: j.prijs, telefoon: st.telefoon.trim(), reeks: !!(j.reeks && j.reeks.length) };
        delete o.geweest;
        bewaar(o);
        st.klaar = { id: j.id, code: j.code, naam: st.naam.trim(), datum: j.datum, tijd: j.tijd, eind: j.eind, behandeling: j.behandeling, wie: j.wie, prijs: j.prijs, telefoon: st.telefoon.trim(), reeks: j.reeks || [], overgeslagen: j.overgeslagen || [] };
        st.herhaal = '0'; st.product = '';
        st.mijn = null;
        teken();
        requestAnimationFrame(function () { wortel.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      })
      .catch(function () { st.bezig = false; st.fout = 'Boeken lukte net niet. Bel ' + cfg.zaak.telefoonTekst + ', dan regelen we het meteen.'; teken(); });
  }

  function annuleer() {
    var k = st.klaar || st.mijn;
    if (!k) return;
    post('/api/annuleer', { id: k.id, telefoon: k.telefoon, code: k.code, reeks: st.annuleerVraag === 'reeks' }).then(function (j) {
      st.annuleerVraag = '';
      if (!j.ok) { st.fout = j.fout || 'Annuleren lukte niet. Bel ons even.'; st.mijn = null; var o = lees(); delete o.afspraak; bewaar(o); teken(); return; }
      var op = lees(); delete op.afspraak; bewaar(op);
      st.mijn = null; st.klaar = { geannuleerd: true }; st.tijd = '';
      teken();
    }).catch(function () { st.annuleerVraag = ''; st.fout = 'Annuleren lukte niet. Bel ' + cfg.zaak.telefoonTekst + '.'; teken(); });
  }

  function wachtlijst() {
    if (!st.naam.trim() || !telOk(st.telefoon)) { st.fout = 'Vul je naam en telefoonnummer in, dan kunnen we je bellen.'; teken(); return; }
    var b = beh();
    post('/api/wachtlijst', { naam: st.naam.trim(), telefoon: st.telefoon.trim(), datum: st.datum, behandeling: b ? b.naam : '', wie: st.wie === 'geen' ? 'geen voorkeur' : mens(st.wie).naam })
      .then(function (j) { if (j.ok) { st.wachtKlaar = true; st.wacht = false; st.fout = ''; } else st.fout = j.fout || 'Dat lukte niet. Bel ons even.'; teken(); })
      .catch(function () { st.fout = 'Dat lukte niet. Bel ' + cfg.zaak.telefoonTekst + '.'; teken(); });
  }

  wortel.addEventListener('click', function (e) {
    var k = e.target.closest('button, a');
    if (!k || !wortel.contains(k)) return;
    var d = k.dataset;
    if (d.kiesBeh) { st.beh = d.kiesBeh; st.tijd = ''; st.wachtKlaar = false; haalVrij(); naarStap(st.stap + 1); }
    else if (d.kiesWie) { st.wie = d.kiesWie; st.tijd = ''; st.wachtKlaar = false; haalVrij(); naarStap(st.stap + 1); }
    else if (d.kiesDag) { st.datum = d.kiesDag; st.tijd = ''; st.wacht = false; st.wachtKlaar = false; st.fout = ''; teken(); }
    else if (d.kiesTijd) { st.tijd = d.kiesTijd; naarStap(st.stap + 1); }
    else if ('kiesEerste' in d) { st.datum = vrij.eerste.datum; st.tijd = vrij.eerste.tijd; naarStap(st.stap + 1); }
    else if (d.naar) { naarStap(Number(d.naar)); }
    else if ('bevestig' in d) { bevestig(); }
    else if ('wachtOpen' in d) { st.wacht = true; teken(); }
    else if ('wachtStuur' in d) { wachtlijst(); }
    else if ('annuleer' in d) { st.annuleerVraag = d.annuleer === 'reeks' ? 'reeks' : 'een'; teken(); }
    else if ('annuleerNee' in d) { st.annuleerVraag = ''; teken(); }
    else if ('product' in d) { st.product = st.product === d.product ? '' : d.product; teken(); }
    else if ('reviewJa' in d || 'reviewNee' in d) { var op = lees(); delete op.geweest; bewaar(op); st.review = null; if ('reviewNee' in d) teken(); else setTimeout(teken, 300); }
    else if ('annuleerJa' in d) { annuleer(); }
    else if ('zelfde' in d) { st.beh = st.welkom.beh; st.wie = mens(st.welkom.wie) ? st.welkom.wie : 'geen'; st.welkom = null; haalVrij(); naarStap(stapNr('moment')); }
    else if ('opnieuw' in d) { st.klaar = null; haalVrij(); naarStap(stapNr('moment')); }
  });
  wortel.addEventListener('input', function (e) {
    var v = e.target.dataset && e.target.dataset.veld;
    if (!v) return;
    st[v] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
  });
  wortel.addEventListener('change', function (e) {
    if (e.target.dataset && 'teken' in e.target.dataset) { st[e.target.dataset.veld] = e.target.value; teken(); }
  });
  wortel.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && st.stap === stapNr('gegevens')) { e.preventDefault(); bevestig(); }
  });

  /* ---------- start ---------- */
  fetch('/api/boek-config').then(function (r) { return r.json(); }).then(function (j) {
    if (!j.ok) return;
    cfg = j;
    STAPPEN = ['behandeling'].concat(cfg.mensen.length > 1 ? ['wie'] : [], ['moment', 'gegevens']);
    if (cfg.mensen.length === 1) st.wie = cfg.mensen[0].id;
    var o = lees();
    st.naam = o.naam || ''; st.telefoon = o.telefoon || ''; st.email = o.email || '';

    /* een lopende afspraak op dit toestel */
    var nu = new Date();
    if (o.afspraak) {
      var eind = dt(o.afspraak.datum); var t = (o.afspraak.tijd || '00:00').split(':'); eind.setHours(Number(t[0]), Number(t[1]));
      if (eind > nu) st.mijn = o.afspraak; else { o.geweest = { datum: o.afspraak.datum, wie: o.afspraak.wie }; delete o.afspraak; bewaar(o); }
    }
    /* na het bezoek: drie weken lang de vraag om een review, tot de klant kiest */
    if (o.geweest && cfg.reviewUrl && !st.mijn) {
      if ((nu - dt(o.geweest.datum)) / 86400000 <= 21) st.review = o.geweest; else { delete o.geweest; bewaar(o); }
    }
    /* de link uit de herinnering: toont de afspraak met de knop om af te zeggen */
    if (qs.get('afspraak') && qs.get('c')) {
      fetch('/api/afspraak?id=' + encodeURIComponent(qs.get('afspraak')) + '&c=' + encodeURIComponent(qs.get('c')))
        .then(function (r) { return r.json(); })
        .then(function (a) {
          if (a.ok && a.status !== 'geannuleerd') { st.mijn = { id: a.id, code: a.code, datum: a.datum, tijd: a.tijd, eind: a.eind, behandeling: a.behandeling, wie: a.wie, prijs: a.prijs, reeks: a.reeks }; st.welkom = null; }
          else st.fout = a.ok ? 'Deze afspraak is al geannuleerd.' : 'We vinden deze afspraak niet meer. Bel ons even.';
          teken();
        }).catch(function () {});
    }
    /* voorkeuze uit de link, dan de standaard van de zaak, dan vorige keer */
    var qb = qs.get('behandeling'), qw = qs.get('wie');
    if (qb && beh(qb)) st.beh = qb;
    if (qw && mens(qw)) st.wie = qw;
    if (!st.beh && cfg.standaard && beh(cfg.standaard)) st.beh = cfg.standaard;
    if (o.vorige && beh(o.vorige.beh) && !qb && !qw && !st.mijn) {
      if (cfg.standaard) { st.beh = o.vorige.beh; } else st.welkom = o.vorige;
    }
    var start = 0;
    if (st.beh) start = qw || cfg.mensen.length === 1 ? stapNr('moment') : stapNr('behandeling') + 1;
    st.stap = start;
    teken();
    if (st.beh) {
      haalVrij(function () {
        var qd = qs.get('datum'), qt = qs.get('tijd'), dag = qd && dagVan(qd);
        if (dag) { st.datum = qd; if (qt && dag.slots.indexOf(qt) !== -1) { st.tijd = qt; st.stap = stapNr('gegevens'); } }
      });
    }
  }).catch(function () { /* de terugvaltekst blijft staan */ });
})();
