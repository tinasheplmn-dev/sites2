/* Rekenkern van het reserveringssysteem: prijs, aantal boten en vrije starttijden.
   Gedeeld door server.js en _bouw/demo.mjs, zodat er maar één waarheid is.
   Het aanbod zelf (producten, vloot, tijden) staat in aanbod.json, gemaakt door _bouw/bouw.mjs. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const naarMin = (t) => { const [h, m] = String(t).split(':').map(Number); return h * 60 + m; };
const vanMin = (n) => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const rond = (n) => Math.round(n * 100) / 100;

function laadAanbod(root) { return JSON.parse(fs.readFileSync(path.join(root, 'aanbod.json'), 'utf8')); }
function product(aanbod, id) { return aanbod.producten.find((p) => p.id === id) || null; }

/* een salonboot vaart altijd alleen; sloepen varen bij grote groepen naast elkaar */
function botenNodig(aanbod, p, personen) {
  return p.boot === 'salon' ? 1 : Math.max(1, Math.ceil(personen / aanbod.vloot.sloep.plekken));
}
function maxPersonen(aanbod, p) {
  if (p.max) return p.max;
  const v = aanbod.vloot[p.boot];
  return p.boot === 'salon' ? v.plekken : v.plekken * v.aantal;
}
function kindPrijs(p, optie) {
  if (p.kindVast != null) return p.kindVast;
  if (p.kindFactor != null) return rond(optie.prijs * p.kindFactor);
  return null; /* geen kindertarief: kinderen tellen als volwassene */
}
function prijs(p, optie, volwassenen, kinderen) {
  if (p.perBoot) return optie.prijs;
  const kp = kindPrijs(p, optie);
  return rond(volwassenen * optie.prijs + kinderen * (kp == null ? optie.prijs : kp));
}

/* Vrije starttijden op één dag voor dit product, deze optie en deze groepsgrootte.
   Een boot is bezet van de starttijd tot en met de vaartijd plus de wisseltijd (buffer). */
function slotsVoor(aanbod, p, optie, personen, datum, reserveringen, blokkades, nu = new Date()) {
  const T = aanbod.tijden, vloot = aanbod.vloot[p.boot];
  const dag = new Date(datum + 'T12:00:00');
  if (isNaN(dag)) return null;
  const grens = new Date(nu); grens.setDate(grens.getDate() + T.vooruitDagen);
  if (datum < iso(nu) || dag > grens) return { dicht: true, reden: 'buiten', slots: [] };
  const blok = blokkades.filter((b) => b.datum === datum && (b.boot === 'alles' || b.boot === p.boot));
  let uit = 0;
  for (const b of blok) uit += (b.boot === 'alles' || !b.aantal) ? vloot.aantal : Number(b.aantal);
  if (uit >= vloot.aantal) return { dicht: true, reden: 'gesloten', slots: [] };
  const beschikbaar = vloot.aantal - uit;
  const nodig = botenNodig(aanbod, p, personen);
  const bezet = reserveringen
    .filter((r) => r.datum === datum && r.boot === p.boot && r.status !== 'geannuleerd')
    .map((r) => [naarMin(r.tijd), naarMin(r.tijd) + r.duur + T.buffer, r.boten]);
  const [eerste, laatste] = (p.venster || [T.eerste, T.laatste]).map(naarMin);
  const terug = naarMin(T.uiterlijkTerug);
  const vroegst = nu.getTime() + T.minimaalVoorafUur * 3600e3;
  const slots = [];
  for (let t = eerste; t <= laatste; t += T.stap) {
    if (t + optie.duur > terug) break;
    if (new Date(datum + 'T' + vanMin(t) + ':00').getTime() < vroegst) continue;
    let piek = 0;
    for (let u = t; u < t + optie.duur + T.buffer; u += 15) {
      let n = 0;
      for (const [s, e, b] of bezet) if (u >= s && u < e) n += b;
      if (n > piek) piek = n;
    }
    const vrij = beschikbaar - piek;
    slots.push({ tijd: vanMin(t), vrij: Math.max(0, vrij), kan: vrij >= nodig });
  }
  return { dicht: false, nodig, slots };
}

/* kleur van een dag in de kalender */
function dagStatus(uitkomst) {
  if (!uitkomst || uitkomst.dicht || !uitkomst.slots.length) return 'dicht';
  const kan = uitkomst.slots.filter((s) => s.kan).length;
  if (!kan) return 'vol';
  return kan < uitkomst.slots.length * 0.5 ? 'beperkt' : 'vrij';
}

module.exports = { naarMin, vanMin, iso, rond, laadAanbod, product, botenNodig, maxPersonen, kindPrijs, prijs, slotsVoor, dagStatus };
