/* Demomodus voor statische hosting (bijv. GitHub Pages).
   Draait de site zonder server.js, dan beantwoordt dit script de api-aanroepen zelf,
   met dezelfde regels en antwoorden als server.js, zodat reserveren en het vraagformulier
   toch te proberen zijn. Gegevens blijven dan alleen in deze browser (localStorage) en
   worden nergens heen gestuurd. Met server.js erbij gaat alles gewoon naar de echte backend.
   Behandelingen, prijzen en tijden: gelijk houden met boek-config.js. */
(function () {
  'use strict';
  if (typeof window.fetch !== 'function') return;
  var echt = window.fetch.bind(window);
  var OPSLAG = 'les-demo-';

  /* ---------- gegevens van de zaak, uit boek-config.js ---------- */
  var CFG = {
    zaak: { naam: 'Le\'s Barbershop', adres: 'Snellestraat 17a, 5211 EM \'s-Hertogenbosch', telefoon: '+31655307514', telefoonTekst: '06 55 30 75 14', domein: 'lesbarbershop.nl' },
    tijden: { 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17], 6: [9, 16] },
    dicht: [],
    stap: 30,
    minVooraf: 20,
    vooruit: 28,
    standaard: 'knippen',
    woorden: { wie: 'kapper', afspraak: 'reservering' },
    boekPagina: 'reserveren.html',
    herhaal: true,
    reeksAantal: 6,
    drukte: true,
    reviewUrl: '',
    behandelingen: [
      { id: 'knippen', naam: 'Knippen', oms: 'Heren en dames, wassen en in model', prijs: 25, duur: 30 },
      { id: 'kids', naam: 'Kids knippen', oms: 'Tot en met 12 jaar', prijs: 21, duur: 30 },
      { id: 'baard', naam: 'Baard', oms: 'Trimmen en in model', prijs: 17, duur: 30 }
    ],
    mensen: [
      { id: 'les', naam: 'Les', rol: 'Kapper en eigenaar' }
    ]
  };
  var SOORTEN = {
    boeking: { prefix: 'A', verplicht: ['naam', 'telefoon', 'behandeling', 'datum', 'tijd'] },
    aanvraag: { prefix: 'V', verplicht: ['naam', 'telefoon'] }
  };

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
  function ontsmet(s) { return String(s || '').replace(/[<>]/g, '').trim().slice(0, 2000); }
  function cijfers(s) { return String(s || '').replace(/\D/g, '').slice(-8); }
  function nieuweCode() { var s = ''; while (s.length < 12) s += Math.random().toString(36).slice(2); return s.slice(0, 12); }
  function nieuwNummer(soort, lijst) {
    var jaar = new Date().getFullYear();
    var n = lijst.filter(function (x) { return x.id && x.id.indexOf('-' + jaar + '-') !== -1; }).length + 1;
    return SOORTEN[soort].prefix + '-' + jaar + '-' + String(n).padStart(4, '0');
  }

  /* ---------- boekingsmotor, zelfde regels als boekingen.js; alle tijden in Europe/Amsterdam ---------- */
  function naarTijd(m) { return twee(Math.floor(m / 60)) + ':' + twee(m % 60); }
  function dagVanWeek(datum) { return new Date(datum + 'T12:00:00Z').getUTCDay(); }
  function plusDagen(datum, n) { var d = new Date(datum + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function nu() {
    var d = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(function (p) { d[p.type] = p.value; });
    return { datum: d.year + '-' + d.month + '-' + d.day, min: Number(d.hour) * 60 + Number(d.minute) };
  }
  function behandeling(id) { return CFG.behandelingen.find(function (b) { return b.id === id; }); }
  function sluitingen() { return (CFG.dicht || []).map(function (d) { return typeof d === 'string' ? { datum: d, reden: '' } : d; }); }
  function uren(datum) { return sluitingen().some(function (d) { return d.datum === datum; }) ? null : CFG.tijden[dagVanWeek(datum)] || null; }
  function opDag(lijst, datum) { return lijst.filter(function (x) { return x.datum === datum && x.status !== 'geannuleerd'; }); }

  function vrijOpDag(lijst, datum, b, wie, moment) {
    var u = uren(datum), uit = [];
    if (!u) return uit;
    var dag = opDag(lijst, datum), dow = dagVanWeek(datum);
    var mensen = CFG.mensen.filter(function (m) { return (!wie || wie === 'geen' || m.id === wie) && (!m.dagen || m.dagen.indexOf(dow) !== -1); });
    for (var s = u[0] * 60; s + b.duur <= u[1] * 60; s += CFG.stap) {
      if (datum === moment.datum && s < moment.min + CFG.minVooraf) continue;
      var vrij = vrijeMensen(mensen, dag, s, s + b.duur);
      if (vrij.length) uit.push({ tijd: naarTijd(s), wie: vrij });
    }
    return uit;
  }
  function vrijeMensen(mensen, dag, van, tot) {
    return mensen.filter(function (m) {
      return !dag.some(function (x) { return x.wie === m.id && minuten(x.tijd) < tot && minuten(x.eind) > van; });
    }).map(function (m) { return m.id; });
  }
  function overzicht(behId, wie, aantal) {
    var b = behandeling(behId);
    if (!b) return null;
    var lijst = lees('boeking'), moment = nu(), dagen = [], eerste = null;
    var max = Math.min(Number(aantal) || CFG.vooruit, CFG.vooruit);
    for (var i = 0; i <= max; i++) {
      var datum = plusDagen(moment.datum, i);
      if (!uren(datum)) continue;
      var slots = vrijOpDag(lijst, datum, b, wie, moment).map(function (s) { return s.tijd; });
      if (!eerste && slots.length) eerste = { datum: datum, tijd: slots[0] };
      dagen.push({ datum: datum, slots: slots });
    }
    return { ok: true, vandaag: moment.datum, dagen: dagen, eerste: eerste };
  }
  function instellingen() {
    var moment = nu(), tot = plusDagen(moment.datum, 30);
    return { ok: true, zaak: CFG.zaak, stap: CFG.stap, vooruit: CFG.vooruit, standaard: CFG.standaard || '', wachtlijst: !!CFG.wachtlijst, email: !!CFG.email,
      woorden: CFG.woorden || {}, herhaal: !!CFG.herhaal, reeksAantal: CFG.reeksAantal || 6,
      productVraag: !!CFG.productVraag, producten: CFG.producten || [], reviewUrl: CFG.reviewUrl || '',
      berichten: false, bonBetalen: false, drukte: !!CFG.drukte,
      dicht: sluitingen().filter(function (d) { return d.datum >= moment.datum && d.datum <= tot; }).sort(function (a, c) { return a.datum.localeCompare(c.datum); }),
      behandelingen: CFG.behandelingen.map(function (b) { return { id: b.id, naam: b.naam, oms: b.oms, prijs: b.prijs, duur: b.duur, groep: b.groep }; }),
      mensen: CFG.mensen.map(function (m) { return { id: m.id, naam: m.naam, rol: m.rol, foto: m.foto }; }) };
  }

  /* ---------- boeken, wachtlijst en formulieren ---------- */
  function nieuw(soort, velden) {
    var item = { id: null, soort: soort, status: 'nieuw', ontvangen: new Date().toISOString() };
    Object.keys(velden).forEach(function (k) { item[k] = typeof velden[k] === 'string' ? ontsmet(velden[k]) : velden[k]; });
    var mist = SOORTEN[soort].verplicht.filter(function (v) { return !item[v] || (Array.isArray(item[v]) && !item[v].length); });
    if (mist.length) return antwoord(400, { ok: false, fout: 'Ontbrekend: ' + mist.join(', '), mist: mist });
    var lijst = lees(soort), klaar = {};
    if (soort === 'boeking') {
      var mis = zetBoeking(item, lijst);
      if (mis) return mis;
    }
    item.id = nieuwNummer(soort, lijst);
    lijst.unshift(item);
    if (soort === 'boeking') {
      zetReeks(item, lijst);
      klaar = { wie: item.wieNaam, datum: item.datum, tijd: item.tijd, eind: item.eind, behandeling: item.behandeling, prijs: item.prijs, code: item.code, reeks: item.reeksDatums || [], overgeslagen: item.reeksOvergeslagen || [] };
    }
    schrijf(soort, lijst);
    klaar.ok = true; klaar.id = item.id; klaar.status = item.status;
    return antwoord(201, klaar);
  }
  /* controle vlak voor het opslaan; vult het item aan of geeft het foutantwoord terug */
  function zetBoeking(item, lijst) {
    var b = behandeling(item.behandeling), moment = nu();
    if (!b) return fout(400, 'Kies eerst een behandeling.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.datum) || !/^\d{2}:\d{2}$/.test(item.tijd)) return fout(400, 'Kies een dag en een tijd.');
    if (cijfers(item.telefoon).length < 8) return fout(400, 'Vul een geldig telefoonnummer in.');
    if (item.datum < moment.datum || item.datum > plusDagen(moment.datum, CFG.vooruit)) return fout(400, 'Deze dag is niet te boeken.');
    var wens = item.wie || 'geen';
    var slot = vrijOpDag(lijst, item.datum, b, wens, moment).find(function (s) { return s.tijd === item.tijd; });
    if (!slot) return antwoord(409, { ok: false, fout: 'Deze tijd is net bezet. Kies een andere tijd.', bezet: true });
    /* geen voorkeur: de rustigste van die dag */
    var dag = opDag(lijst, item.datum);
    function druk(id) { return dag.filter(function (x) { return x.wie === id; }).length; }
    var gekozen = wens !== 'geen' ? wens : slot.wie.slice().sort(function (a, c) { return druk(a) - druk(c); })[0];
    var mens = CFG.mensen.find(function (m) { return m.id === gekozen; });
    item.behandelingId = b.id; item.behandeling = b.naam; item.prijs = b.prijs; item.duur = b.duur;
    item.wie = mens.id; item.wieNaam = mens.naam; item.voorkeur = wens !== 'geen' ? 'ja' : 'nee';
    item.eind = naarTijd(minuten(item.tijd) + b.duur);
    item.herhaal = CFG.herhaal && [3, 4, 5, 6, 8].indexOf(Number(item.herhaal)) !== -1 ? Number(item.herhaal) : 0;
    item.berichten = item.berichten === 'nee' || item.berichten === false ? 'nee' : 'ja';
    item.code = nieuweCode();
    return null;
  }
  /* vaste afspraak: de volgende afspraken van de reeks, zelfde persoon en tijd */
  function zetReeks(item, lijst) {
    if (!item.herhaal) return;
    var b = behandeling(item.behandelingId), moment = nu(), laatste = plusDagen(moment.datum, CFG.reeksVooruit || 260);
    item.reeks = item.id; item.reeksDatums = []; item.reeksOvergeslagen = [];
    for (var k = 1; k < (CFG.reeksAantal || 6); k++) {
      var datum = plusDagen(item.datum, 7 * item.herhaal * k);
      if (datum > laatste) break;
      var vrij = vrijOpDag(lijst, datum, b, item.wie, moment).some(function (s) { return s.tijd === item.tijd; });
      if (!vrij) { item.reeksOvergeslagen.push(datum); continue; }
      var kopie = Object.assign({}, item, { id: nieuwNummer('boeking', lijst), datum: datum, code: nieuweCode(), status: 'nieuw' });
      delete kopie.product; delete kopie.opmerking; delete kopie.reeksDatums; delete kopie.reeksOvergeslagen;
      lijst.unshift(kopie);
      item.reeksDatums.push(datum);
    }
  }
  function annuleer(v) {
    var lijst = lees('boeking'), moment = nu(), item = lijst.find(function (x) { return x.id === v.id; });
    var mag = item && ((v.code && item.code === v.code) || (v.telefoon && cijfers(item.telefoon) === cijfers(v.telefoon)));
    if (!mag) return fout(404, 'We vinden deze afspraak niet. Bel ons even.');
    function voorbij(x) { return x.datum < moment.datum || (x.datum === moment.datum && minuten(x.tijd) <= moment.min); }
    if (!v.reeks && item.status === 'geannuleerd') return antwoord(200, { ok: true, aantal: 0 });
    if (!v.reeks && voorbij(item)) return fout(400, 'Deze afspraak is al geweest.');
    var doel = v.reeks && item.reeks
      ? lijst.filter(function (x) { return x.reeks === item.reeks && x.status !== 'geannuleerd' && !voorbij(x); })
      : [item];
    doel.forEach(function (x) { x.status = 'geannuleerd'; x.bijgewerkt = new Date().toISOString(); });
    schrijf('boeking', lijst);
    return antwoord(200, { ok: true, aantal: doel.length });
  }
  function voornaam(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function afspraak(q) {
    var b = lees('boeking').find(function (x) { return x.id === q.get('id') && x.code && x.code === q.get('c'); });
    if (!b) return fout(404, 'Afspraak niet gevonden.');
    return antwoord(200, { ok: true, id: b.id, code: b.code, status: b.status, datum: b.datum, tijd: b.tijd, eind: b.eind, behandeling: b.behandeling, wie: b.wieNaam, prijs: b.prijs, naam: voornaam(b.naam), reeks: !!b.reeks });
  }

  /* drukte: de stand zet Les zelf op zijn telefoon via de server; in de demo is er geen stand */
  function drukte() {
    var moment = nu(), u = uren(moment.datum);
    return antwoord(200, { ok: true, open: !!u && moment.min >= u[0] * 60 && moment.min < u[1] * 60, stand: '', tekst: '', sinds: '' });
  }

  function nep(pad, methode, q, velden) {
    if (methode === 'GET') {
      if (pad === 'boek-config') return antwoord(200, instellingen());
      if (pad === 'vrij') { var o = overzicht(q.get('behandeling') || '', q.get('wie') || 'geen', q.get('dagen')); return o ? antwoord(200, o) : fout(400, 'Onbekende behandeling.'); }
      if (pad === 'afspraak') return afspraak(q);
      if (pad === 'drukte') return drukte();
    }
    if (methode === 'POST') {
      if (pad === 'annuleer') return annuleer(velden);
      if (SOORTEN[pad]) return nieuw(pad, velden);
    }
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
