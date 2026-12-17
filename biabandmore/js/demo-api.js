/* Demomodus voor statische hosting (bijv. GitHub Pages).
   Draait de site zonder server.js, dan beantwoordt dit script de api-aanroepen zelf,
   met dezelfde regels en antwoorden als server.js, zodat boeken, de wachtlijst en het contactformulier
   toch te proberen zijn. Gegevens blijven dan alleen in deze browser (localStorage) en
   worden nergens heen gestuurd. Met server.js erbij gaat alles gewoon naar de echte backend.
   Behandelingen, prijzen en tijden: gelijk houden met _bouw/diensten.json en INSTELLINGEN in server.js. */
(function () {
  'use strict';
  if (typeof window.fetch !== 'function') return;
  var echt = window.fetch.bind(window);
  var OPSLAG = 'biabandmore-demo-';

  /* ---------- gegevens van de salon ---------- */
  var AANBETALING = 0.35;
  var TRANSACTIEKOSTEN = 0.32;
  var VASTHOUDEN = 30;   /* minuten */
  var GROEPEN = { nagels: 'Kies \u00e9\u00e9n nagelbehandeling per afspraak.', brows: 'Kies \u00e9\u00e9n wenkbrauwbehandeling per afspraak.', extra: 'Erbij te boeken.' };
  var AGENDA = { stap: 15, vooruit: 120, minUrenVooraf: 24, gesloten: [], tijden: { 2: ['09:00', '19:00'], 3: ['09:00', '19:00'], 4: ['09:00', '20:00'], 5: ['09:00', '17:00'], 6: ['10:00', '16:30'] } };
  var SOORTEN = {
    boeking: { prefix: 'BM', status: 'wacht op aanbetaling', verplicht: ['naam', 'telefoon', 'email', 'datum', 'tijd', 'diensten'] },
    wachtlijst: { prefix: 'W', status: 'open', verplicht: ['naam', 'telefoon', 'email', 'datum'] },
    aanvraag: { prefix: 'V', status: 'nieuw', verplicht: ['naam', 'bericht'] }
  };
  var CATEGORIEEN = [
    { id: 'nagels', naam: 'Nagels', groep: 'nagels', intro: 'Elke treatment begint met een Russian manicure. Senna kiest BIAB of hard gel op basis van jouw eigen nagels. Geen verlengingen.', diensten: [
      { id: 'classic-treatment', naam: 'Classic treatment', duur: 60, prijs: 50, omschrijving: 'De basisbehandeling voor verzorgde, natuurlijk ogende en verstevigde nagels. Russian manicure, daarna BIAB of hard gel, passend bij de conditie, lengte en stevigheid van je nagels. Afgesloten met een korte handmassage.' },
      { id: 'french-treatment', naam: 'French treatment', duur: 75, prijs: 55, omschrijving: 'Russian manicure en de versteviging die past bij jouw nagels, met een klassieke witte French of een French tip in een kleur naar keuze. Afgesloten met een korte handmassage.' },
      { id: 'nail-art', naam: 'Nail art treatment', duur: 75, prijs: 55, vanaf: true, omschrijving: 'Voor minimalistische nail art: subtiele details, lijntjes of kleine accentjes. De uiteindelijke prijs hangt af van het design. BIAB of hard gel, passend bij jouw nagels.' },
      { id: 'nail-art-next-level', naam: 'Nail art treatment next level', duur: 90, prijs: 60, vanaf: true, omschrijving: 'Voor uitgebreidere en gedetailleerde nail art. Hoe meer details en technieken, hoe hoger de prijs kan uitvallen. BIAB of hard gel, passend bij jouw nagels.' },
      { id: 'gellak-gel', naam: 'Gellak + gel treatment', duur: 75, prijs: 55, omschrijving: 'Russian manicure, een verstevigende basis die past bij jouw nagels en een gellak in de kleur van je keuze. Strak, glanzend en afgesloten met een korte handmassage.' },
      { id: 'classic-manicure', naam: 'Classic manicure', duur: 30, prijs: 27.5, omschrijving: 'Verzorging zonder BIAB: Russian manicure, de nagelplaat mooi egaal en je nagels in vorm gevijld. Topcoat voor extra glans mag, hoeft niet. Afgesloten met een uitgebreide handmassage.' },
      { id: 'gellak-natuurlijk', naam: 'Gellak op natuurlijke nagel', duur: 60, prijs: 37.5, omschrijving: '' }
    ] },
    { id: 'brows', naam: 'Brows', groep: 'brows', intro: 'Voor elke wenkbrauwbehandeling vul je vooraf een intakeformulier in.', diensten: [
      { id: 'brow-perfection', naam: 'Brow perfection touch', duur: 25, prijs: 21.5, omschrijving: 'Je natuurlijke vorm geoptimaliseerd met epileren, waxen en shapen. Zonder verf of lamination, voor een strakke en verzorgde look.' },
      { id: 'teenbrow', naam: 'Teenbrow touch', duur: 20, prijs: 17.5, omschrijving: 'Speciaal voor tieners tot 15 jaar: zacht en natuurlijk in vorm gebracht met epileren en waxen, zonder verf.' },
      { id: 'hybrid-brows', naam: 'Hybrid brows', duur: 60, prijs: 40, omschrijving: 'Huid en haartjes gekleurd en in vorm gebracht, afgestemd op je haarkleur en huid. De kleur blijft 7 tot 10 dagen op de huid en tot wel 7 weken op de haartjes. Ook een optie als je allergisch bent voor henna.' },
      { id: 'brow-lamination', naam: 'Brow lamination', duur: 45, prijs: 45, omschrijving: 'Vorm gecorrigeerd, onhandelbare haartjes in model en naar beneden groeiende haren omhoog. Vollere, gelifte brows die tot wel 6 weken zichtbaar blijven. Zonder verf.' },
      { id: 'lamination-hybrid', naam: 'Brow lamination + hybrid brows', duur: 90, prijs: 60, omschrijving: 'Het beste van beide: de gelifte vorm van de lamination (tot wel 6 weken) en de vollere kleur van hybrid brows (7 tot 10 dagen op de huid, tot 7 weken op de haartjes).' }
    ] },
    { id: 'extra', naam: 'Extra en waxen', groep: 'extra', intro: 'Kom je van een andere salon met product op je nagels? Boek dan Product verwijderen erbij, dat is verplicht.', diensten: [
      { id: 'product-verwijderen', naam: 'Product verwijderen', duur: 30, prijs: 15, omschrijving: 'Het verwijderen van het product op je nagels. Verplicht als je van een andere salon komt.' },
      { id: 'waxen-bovenlip', naam: 'Waxen bovenlip', duur: 10, prijs: 10, omschrijving: '' },
      { id: 'waxen-bovenlip-kin', naam: 'Waxen bovenlip + kin', duur: 15, prijs: 17.5, omschrijving: '' },
      { id: 'reparatie', naam: 'Reparatie/correctie (per nagel)', duur: 0, prijs: 2.5, boekbaar: false, omschrijving: 'Niet online te boeken. Vraag het aan Senna tijdens je afspraak of via WhatsApp.' }
    ] }
  ];

  /* ---------- opslag en hulpjes ---------- */
  var geheugen = {};   /* alleen als localStorage niet mag, bijvoorbeeld in een privevenster */
  function lees(soort) {
    if (geheugen[soort]) return JSON.parse(geheugen[soort]);
    try { return JSON.parse(localStorage.getItem(OPSLAG + soort)) || []; } catch (e) { return []; }
  }
  function schrijf(soort, lijst) {
    var tekst = JSON.stringify(lijst);
    try { localStorage.setItem(OPSLAG + soort, tekst); } catch (e) { geheugen[soort] = tekst; }
  }
  function antwoord(status, data) {
    data.demo = true;
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json; charset=utf-8' } });
  }
  function fout(status, tekst) { return antwoord(status, { ok: false, fout: tekst }); }
  function twee(n) { return String(n).padStart(2, '0'); }
  function minuten(t) { var p = String(t).split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function ontsmet(s) { return String(s || '').replace(/[<>]/g, '').trim().slice(0, 1000); }

  /* ---------- agenda ---------- */
  function isoDag(d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); }
  function geldigeDatum(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !isNaN(new Date(s + 'T00:00:00').getTime()); }
  function nieuwNummer(soort, lijst) {
    var jaar = new Date().getFullYear(), hoogste = 0;
    lijst.forEach(function (x) { var r = new RegExp('-' + jaar + '-(\\d+)$').exec(x.id || ''); if (r) hoogste = Math.max(hoogste, Number(r[1])); });
    return SOORTEN[soort].prefix + '-' + jaar + '-' + String(hoogste + 1).padStart(4, '0');
  }
  var DIENST = {};
  CATEGORIEEN.forEach(function (c) { c.diensten.forEach(function (d) { DIENST[d.id] = { dienst: d, groep: c.groep }; }); });
  function rond(n) { return Math.round(n * 100) / 100; }
  function dagInfo(datum, lijst) {
    var dicht = AGENDA.gesloten.some(function (p) { return datum >= p[0] && datum <= p[1]; });
    var uren = AGENDA.tijden[new Date(datum + 'T00:00:00').getDay()];
    var werkdag = !!uren && !dicht;
    var bezet = !werkdag ? [] : lijst.filter(function (b) { return b.datum === datum && b.status !== 'geannuleerd' && !verlopen(b); })
      .map(function (b) { return { van: minuten(b.tijd), tot: minuten(b.tijd) + Number(b.duur || 60) }; });
    return { datum: datum, werkdag: werkdag, gesloten: dicht, open: uren ? uren[0] : null, dicht: uren ? uren[1] : null, bezet: bezet };
  }
  /* een boeking zonder aanbetaling houdt de plek 30 minuten vast, daarna komt hij weer vrij */
  function verlopen(b) { return b.status === 'wacht op aanbetaling' && Date.now() - new Date(b.ontvangen).getTime() > VASTHOUDEN * 60000; }
  function pastBlok(datum, tijd, duur, lijst) {
    var info = dagInfo(datum, lijst);
    if (info.gesloten) return 'De salon is die dag gesloten.';
    if (!info.werkdag) return 'Op die dag is de salon gesloten.';
    var van = minuten(tijd), tot = van + duur;
    if (van < minuten(info.open) || tot > minuten(info.dicht)) return 'Die tijd valt buiten de openingstijden.';
    if ((van - minuten(info.open)) % AGENDA.stap !== 0) return 'Kies een tijd op het kwartier.';
    var straks = new Date(datum + 'T' + tijd + ':00').getTime() - Date.now();
    if (straks < AGENDA.minUrenVooraf * 3600000) return 'Die tijd is te dichtbij. Kies een later moment of stuur Senna een berichtje.';
    if (straks > AGENDA.vooruit * 86400000) return 'Zo ver vooruit kun je nog niet boeken.';
    if (info.bezet.some(function (b) { return van < b.tot && tot > b.van; })) return 'Die tijd is net bezet. Kies een andere tijd of zet je op de wachtlijst.';
    return null;
  }
  /* gekozen diensten (lijst van ids) omzetten in regels, duur en prijs; per groep (nagels, brows) maximaal een */
  function bereken(ids) {
    var leeg = { fout: 'Kies minimaal \u00e9\u00e9n behandeling.' };
    if (!Array.isArray(ids)) return leeg;
    var regels = [], perGroep = {}, duur = 0, prijs = 0, vanaf = false;
    for (var i = 0; i < ids.length; i++) {
      var id = typeof ids[i] === 'string' ? ids[i] : ids[i] && ids[i].id;
      var d = DIENST[id] && DIENST[id].dienst, groep = d && DIENST[id].groep;
      if (!d || d.boekbaar === false || regels.some(function (r) { return r.id === d.id; })) continue;
      if (groep !== 'extra') {
        if (perGroep[groep]) return { fout: 'Kies \u00e9\u00e9n ' + (groep === 'nagels' ? 'nagelbehandeling' : 'wenkbrauwbehandeling') + ' per afspraak.' };
        perGroep[groep] = true;
      }
      regels.push({ id: d.id, naam: d.naam, duur: d.duur, prijs: d.prijs, vanaf: !!d.vanaf, groep: groep });
      duur += d.duur; prijs += d.prijs; if (d.vanaf) vanaf = true;
    }
    if (!regels.length) return leeg;
    prijs = rond(prijs);
    return { regels: regels, duur: duur, prijs: prijs, vanaf: vanaf, aanbetaling: rond(prijs * AANBETALING), nagels: !!perGroep.nagels, brows: !!perGroep.brows };
  }

  /* ---------- antwoorden ---------- */
  function diensten() {
    return antwoord(200, { ok: true, groepen: GROEPEN, categorieen: CATEGORIEEN, aanbetaling: AANBETALING, transactiekosten: TRANSACTIEKOSTEN,
      agenda: { stap: AGENDA.stap, vooruit: AGENDA.vooruit, minUrenVooraf: AGENDA.minUrenVooraf, tijden: AGENDA.tijden } });
  }
  function agenda(q) {
    var van = q.get('van'), tot = q.get('tot');
    if (!geldigeDatum(van) || !geldigeDatum(tot)) return fout(400, 'Ongeldige datum.');
    var lijst = lees('boeking'), dagen = [], d = new Date(van + 'T00:00:00'), eind = new Date(tot + 'T00:00:00'), teller = 0;
    while (d <= eind && teller++ < 70) { dagen.push(dagInfo(isoDag(d), lijst)); d.setDate(d.getDate() + 1); }
    return antwoord(200, { ok: true, agenda: { stap: AGENDA.stap, vooruit: AGENDA.vooruit, minUrenVooraf: AGENDA.minUrenVooraf }, dagen: dagen });
  }
  function nieuw(soort, velden) {
    if (velden.website) return antwoord(201, { ok: true, id: 'ontvangen' });   /* honeypot */
    var item = { id: null, soort: soort, status: SOORTEN[soort].status, ontvangen: new Date().toISOString() }, b;
    Object.keys(velden).forEach(function (k) {
      var v = velden[k];
      item[k] = typeof v === 'string' ? ontsmet(v) : Array.isArray(v) ? v.slice(0, 12) : typeof v === 'boolean' ? v : undefined;
    });
    var mist = SOORTEN[soort].verplicht.filter(function (v) { return !item[v] || (Array.isArray(item[v]) && !item[v].length); });
    if (mist.length) return antwoord(400, { ok: false, fout: 'Vul nog in: ' + mist.join(', ') + '.', mist: mist });
    if (item.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(item.email)) return fout(400, 'Controleer je e-mailadres.');
    var lijst = lees(soort), klaar = {};
    if (soort === 'boeking') {
      b = bereken(item.diensten);
      if (b.fout) return fout(400, b.fout);
      if (!geldigeDatum(item.datum) || !/^\d{2}:\d{2}$/.test(item.tijd)) return fout(400, 'Ongeldige datum of tijd.');
      if (!item.akkoord) return fout(400, 'Ga akkoord met de policy om te boeken.');
      if (b.nagels && !item.leeftijd) return fout(400, 'Nagelbehandelingen zijn vanaf 16 jaar. Bevestig je leeftijd.');
      if (b.brows && !item.intake) return fout(400, 'Bevestig dat je de voorzorg en het intakeformulier voor brows hebt gelezen.');
      var probleem = pastBlok(item.datum, item.tijd, b.duur, lijst);
      if (probleem) return fout(409, probleem);
      item.regels = b.regels; item.duur = b.duur; item.prijs = b.prijs; item.vanaf = b.vanaf; item.aanbetaling = b.aanbetaling; item.transactiekosten = TRANSACTIEKOSTEN;
      delete item.diensten;
      klaar.item = { datum: item.datum, tijd: item.tijd, duur: item.duur, prijs: item.prijs, vanaf: item.vanaf, aanbetaling: item.aanbetaling, transactiekosten: item.transactiekosten, regels: item.regels };
    }
    if (soort === 'wachtlijst') {
      if (!geldigeDatum(item.datum)) return fout(400, 'Ongeldige datum.');
      b = bereken(item.diensten);
      if (!b.fout) { item.regels = b.regels; item.duur = b.duur; item.prijs = b.prijs; }
      delete item.diensten;
    }
    item.id = nieuwNummer(soort, lijst);
    lijst.unshift(item); schrijf(soort, lijst);
    klaar.ok = true; klaar.id = item.id; klaar.status = item.status;
    return antwoord(201, klaar);
  }
  function betaling(velden) {
    if (!velden.id) return fout(400, 'Geen boeking.');
    var lijst = lees('boeking'), item = lijst.find(function (x) { return x.id === velden.id; });
    if (!item) return fout(404, 'Boeking niet gevonden.');
    if (item.status === 'wacht op aanbetaling') {
      /* is de plek verlopen en inmiddels door een ander geboekt, dan niet bevestigen */
      if (verlopen(item)) {
        var probleem = pastBlok(item.datum, item.tijd, item.duur, lijst.filter(function (x) { return x.id !== item.id; }));
        if (probleem && /bezet/.test(probleem)) return fout(409, 'Je plek is na 30 minuten vrijgegeven en inmiddels geboekt. Kies een nieuwe tijd.');
      }
      item.status = 'bevestigd';
      item.betaling = { wijze: 'iDEAL', bank: ontsmet(velden.bank || ''), bedrag: rond(item.aanbetaling + (item.transactiekosten || 0)), demo: true, betaald: new Date().toISOString() };
      schrijf('boeking', lijst);
    }
    return antwoord(200, { ok: true, id: item.id, status: item.status, betaling: item.betaling });
  }

  function nep(pad, methode, q, velden) {
    if (pad === 'diensten' && methode === 'GET') return diensten();
    if (pad === 'agenda' && methode === 'GET') return agenda(q);
    if (pad === 'betaling' && methode === 'POST') return betaling(velden);
    if (SOORTEN[pad] && methode === 'POST') return nieuw(pad, velden);
    return antwoord(404, { ok: false, fout: 'Onbekende soort' });
  }

  /* ---------- fetch: alleen /api/ opvangen, en alleen als er geen server antwoordt ---------- */
  window.fetch = function (invoer, opties) {
    var url = typeof invoer === 'string' ? invoer : (invoer && (invoer.url || invoer.href)) || '';
    if (!/^\/?api\//.test(url.replace(location.origin, ''))) return echt(invoer, opties);
    function demo() {
      var u = new URL(url, location.href), velden = {};
      try { velden = JSON.parse((opties && opties.body) || '{}') || {}; } catch (e) { velden = {}; }
      return nep(u.pathname.replace(/^.*?\/api\//, ''), ((opties && opties.method) || 'GET').toUpperCase(), u.searchParams, velden);
    }
    return echt(invoer, opties).then(function (r) {
      var type = r.headers.get('content-type') || '';
      return type.indexOf('application/json') === -1 ? demo() : r;
    }, demo);
  };
})();
