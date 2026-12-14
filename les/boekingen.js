'use strict';
/* Boekingsmotor, powered by Mettafel. Geen dependencies.
   Rekent vrije tijden uit per behandeling en per persoon, bewaakt dubbele
   boekingen, wijst bij "geen voorkeur" de rustigste persoon toe en zet
   vaste afspraken (een reeks om de zoveel weken) in één keer vast.
   Instellingen staan in boek-config.js. Alle tijden in Europe/Amsterdam. */
const crypto = require('node:crypto');

const TZ = 'Europe/Amsterdam';
const pad = (n) => String(n).padStart(2, '0');
const naarMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const naarTijd = (m) => pad(Math.floor(m / 60)) + ':' + pad(m % 60);
const dagVanWeek = (datum) => new Date(datum + 'T12:00:00Z').getUTCDay();
const cijfers = (s) => String(s || '').replace(/\D/g, '').slice(-8);
const nieuweCode = () => crypto.randomBytes(9).toString('base64url');

function plusDagen(datum, n) {
  const d = new Date(datum + 'T12:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function nu() {
  const d = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date()).forEach((p) => { d[p.type] = p.value; });
  return { datum: `${d.year}-${d.month}-${d.day}`, min: Number(d.hour) * 60 + Number(d.minute) };
}

module.exports = function maak(cfg) {
  const behandeling = (id) => cfg.behandelingen.find((b) => b.id === id);
  const actief = (lijst) => lijst.filter((b) => b.status !== 'geannuleerd');

  /* sluitingsdagen: vast in boek-config.js (dicht) plus wat de zaak zelf
     toevoegt via het dagoverzicht (cfg.dichtExtra, gezet door extra.js) */
  function sluitingen() {
    const vast = (cfg.dicht || []).map((d) => (typeof d === 'string' ? { datum: d, reden: '' } : d));
    return vast.concat(cfg.dichtExtra ? cfg.dichtExtra() : []);
  }
  const gesloten = (datum) => sluitingen().find((d) => d.datum === datum) || null;
  const uren = (datum) => (gesloten(datum) ? null : cfg.tijden[dagVanWeek(datum)] || null);

  /* vrije starttijden op één dag: [{ tijd, wie: [ids] }] */
  function vrijOpDag(lijst, datum, b, wie, moment) {
    const u = uren(datum);
    if (!u) return [];
    const dag = actief(lijst).filter((x) => x.datum === datum);
    const dow = dagVanWeek(datum);
    const mensen = cfg.mensen.filter((m) => (!wie || wie === 'geen' || m.id === wie) && (!m.dagen || m.dagen.includes(dow)));
    const uit = [];
    for (let s = u[0] * 60; s + b.duur <= u[1] * 60; s += cfg.stap) {
      if (datum === moment.datum && s < moment.min + cfg.minVooraf) continue;
      const vrij = mensen.filter((m) => !dag.some((x) => x.wie === m.id && naarMin(x.tijd) < s + b.duur && naarMin(x.eind) > s));
      if (vrij.length) uit.push({ tijd: naarTijd(s), wie: vrij.map((m) => m.id) });
    }
    return uit;
  }

  /* overzicht van de komende open dagen met hun vrije tijden */
  function overzicht(lijst, behId, wie, aantal) {
    const b = behandeling(behId);
    if (!b) return null;
    const moment = nu();
    const dagen = [];
    let eerste = null;
    const max = Math.min(Number(aantal) || cfg.vooruit, cfg.vooruit);
    for (let i = 0; i <= max; i++) {
      const datum = plusDagen(moment.datum, i);
      if (!uren(datum)) continue;
      const slots = vrijOpDag(lijst, datum, b, wie, moment).map((s) => s.tijd);
      if (!eerste && slots.length) eerste = { datum, tijd: slots[0] };
      dagen.push({ datum, slots });
    }
    return { vandaag: moment.datum, dagen, eerste };
  }

  /* controle vlak voor het opslaan; geeft { ok, zet } of { ok: false, code, fout } */
  function valideer(item, lijst) {
    const b = behandeling(item.behandeling);
    if (!b) return { ok: false, code: 400, fout: 'Kies eerst een behandeling.' };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(item.datum || '') || !/^\d{2}:\d{2}$/.test(item.tijd || '')) return { ok: false, code: 400, fout: 'Kies een dag en een tijd.' };
    if (cijfers(item.telefoon).length < 8) return { ok: false, code: 400, fout: 'Vul een geldig telefoonnummer in.' };
    const moment = nu();
    if (item.datum < moment.datum || item.datum > plusDagen(moment.datum, cfg.vooruit)) return { ok: false, code: 400, fout: 'Deze dag is niet te boeken.' };
    const wens = item.wie && item.wie !== 'geen' ? item.wie : 'geen';
    const slot = vrijOpDag(lijst, item.datum, b, wens, moment).find((s) => s.tijd === item.tijd);
    if (!slot) return { ok: false, code: 409, fout: 'Deze tijd is net bezet. Kies een andere tijd.', extra: { bezet: true } };
    const dag = actief(lijst).filter((x) => x.datum === item.datum);
    const druk = (id) => dag.filter((x) => x.wie === id).length;
    const gekozen = wens !== 'geen' ? wens : slot.wie.slice().sort((a, c) => druk(a) - druk(c))[0];
    const mens = cfg.mensen.find((m) => m.id === gekozen);
    const herhaal = cfg.herhaal && [3, 4, 5, 6, 8].includes(Number(item.herhaal)) ? Number(item.herhaal) : 0;
    return { ok: true, zet: {
      behandelingId: b.id, behandeling: b.naam, prijs: b.prijs, duur: b.duur,
      wie: mens.id, wieNaam: mens.naam, voorkeur: wens !== 'geen' ? 'ja' : 'nee',
      eind: naarTijd(naarMin(item.tijd) + b.duur),
      herhaal, berichten: item.berichten === 'nee' || item.berichten === false ? 'nee' : 'ja',
      code: nieuweCode(),
    } };
  }

  /* vaste afspraak: zet de volgende afspraken van de reeks erbij, bij dezelfde
     persoon op dezelfde tijd. Is een dag dicht of de tijd al bezet, dan slaat
     hij die over en meldt dat. Wordt aangeroepen na het opslaan van de eerste. */
  function reeks(item, lijst, nieuwNummer) {
    if (!item.herhaal) return;
    const b = behandeling(item.behandelingId);
    const moment = nu();
    const laatste = plusDagen(moment.datum, cfg.reeksVooruit || 260);
    item.reeks = item.id;
    const gezet = [], overgeslagen = [];
    for (let k = 1; k < (cfg.reeksAantal || 6); k++) {
      const datum = plusDagen(item.datum, 7 * item.herhaal * k);
      if (datum > laatste) break;
      const vrij = vrijOpDag(lijst, datum, b, item.wie, moment).some((s) => s.tijd === item.tijd);
      if (!vrij) { overgeslagen.push(datum); continue; }
      const kopie = Object.assign({}, item, { id: nieuwNummer(lijst), datum, reeks: item.id, code: nieuweCode(), status: 'nieuw' });
      delete kopie.product; delete kopie.opmerking; delete kopie.reeksDatums; delete kopie.reeksOvergeslagen;
      lijst.unshift(kopie);
      gezet.push({ id: kopie.id, datum, code: kopie.code });
    }
    item.reeksDatums = gezet.map((g) => g.datum);
    item.reeksOvergeslagen = overgeslagen;
    return gezet;
  }

  /* annuleren door de klant: nummer plus telefoonnummer of de code uit de link.
     Met heleReeks vervallen ook alle latere afspraken van dezelfde reeks. */
  function annuleer(lijst, id, telefoon, code, heleReeks) {
    const item = lijst.find((x) => x.id === id);
    const mag = item && ((code && item.code === code) || (telefoon && cijfers(item.telefoon) === cijfers(telefoon)));
    if (!mag) return { ok: false, code: 404, fout: 'We vinden deze afspraak niet. Bel ons even.' };
    const moment = nu();
    const voorbij = (x) => x.datum < moment.datum || (x.datum === moment.datum && naarMin(x.tijd) <= moment.min);
    const doel = heleReeks && item.reeks
      ? lijst.filter((x) => x.reeks === item.reeks && x.status !== 'geannuleerd' && !voorbij(x))
      : [item];
    if (!heleReeks && item.status === 'geannuleerd') return { ok: true, items: [], al: true };
    if (!heleReeks && voorbij(item)) return { ok: false, code: 400, fout: 'Deze afspraak is al geweest.' };
    doel.forEach((x) => { x.status = 'geannuleerd'; x.bijgewerkt = new Date().toISOString(); });
    return { ok: true, items: doel };
  }

  /* wat de pagina mag weten: geen interne instellingen */
  function publiek() {
    const moment = nu();
    return {
      zaak: cfg.zaak, stap: cfg.stap, vooruit: cfg.vooruit, standaard: cfg.standaard || '', wachtlijst: !!cfg.wachtlijst, email: !!cfg.email,
      woorden: cfg.woorden || {}, herhaal: !!cfg.herhaal, reeksAantal: cfg.reeksAantal || 6,
      productVraag: !!cfg.productVraag, producten: cfg.producten || [], reviewUrl: cfg.reviewUrl || '',
      berichten: !!process.env.BERICHT_WEBHOOK, bonBetalen: !!(cfg.cadeaubon && process.env.MOLLIE_API_KEY), drukte: !!cfg.drukte,
      dicht: sluitingen().filter((d) => d.datum >= moment.datum && d.datum <= plusDagen(moment.datum, 30)).sort((a, c) => a.datum.localeCompare(c.datum)),
      behandelingen: cfg.behandelingen.map(({ id, naam, oms, prijs, duur, groep }) => ({ id, naam, oms, prijs, duur, groep })),
      mensen: cfg.mensen.map(({ id, naam, rol, foto }) => ({ id, naam, rol, foto })),
    };
  }

  return { overzicht, valideer, reeks, annuleer, publiek, vrijOpDag, behandeling, uren, gesloten, sluitingen, nu, plusDagen, naarMin, naarTijd, dagVanWeek, cijfers };
};
