'use strict';
/* Extra's bovenop de Mettafel-backend, powered by Mettafel. Geen dependencies.
   Eén module voor alles wat de zaak tijd of geld scheelt:

   1. Berichten         herinnering een dag vooraf, "plek vrij" naar de last-minute
                        lijst en een reviewverzoek na het bezoek. Met BERICHT_WEBHOOK
                        gaan ze vanzelf de deur uit (bijvoorbeeld via n8n naar WhatsApp
                        of sms). Zonder webhook staan ze klaar op het dagoverzicht,
                        met een WhatsApp-link om ze met één tik zelf te sturen.
   2. Annuleren         door de klant, met nummer plus telefoon of de link uit het bericht.
   3. Sluitingsdagen    toevoegen op het dagoverzicht; site en boekpagina volgen.
   4. Dagoverzicht      /dagoverzicht?token=...  afspraken per persoon, bezetting en
                        omzet per week, klaarstaande berichten, sluitingsdagen.
   5. Drukte            /drukte?token=...  drie knoppen voor een inloopzaak.
   6. Assistent         POST /api/assistent  beantwoordt vragen uit kennis.json en de
                        instellingen. Met ANTHROPIC_API_KEY via Claude, anders op trefwoord.
   7. Cadeaubon         POST /api/cadeaubon  met MOLLIE_API_KEY online betalen, anders
                        een aanvraag die in de zaak wordt betaald.

   Omgeving: SITE_URL, BERICHT_WEBHOOK, ANTHROPIC_API_KEY, ASSISTENT_MODEL,
   ASSISTENT_MAX_PER_DAG, MOLLIE_API_KEY. */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

module.exports = function maak(ctx) {
  const { INSTELLINGEN, lees, schrijf, json, leesBody, tokenOk, nieuwNummer, motor, cfg } = ctx;
  const SITE = (process.env.SITE_URL || 'https://www.' + cfg.zaak.domein).replace(/\/$/, '');
  const BOEK = cfg.boekPagina || 'boeken.html';
  const DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  const mooi = (datum) => { const d = new Date(datum + 'T12:00:00Z'); return DAGEN[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MAANDEN[d.getUTCMonth()]; };
  const uur = (t) => String(t || '').replace(':', '.');
  const voornaam = (n) => String(n || '').trim().split(/\s+/)[0] || '';
  const q = (req) => new URL(req.url, 'http://x').searchParams;
  async function body(req) { try { return JSON.parse((await leesBody(req)).toString('utf8') || '{}'); } catch { return {}; } }

  /* sluitingsdagen die de zaak zelf toevoegt, tellen mee in de boekingsmotor */
  cfg.dichtExtra = () => lees('sluiting');

  /* ================= 1. Berichten ================= */
  function stuur(soort, naar, tekst, ref) {
    const bericht = { id: crypto.randomBytes(4).toString('hex'), soort, naar, tekst, ref: ref || '', tijd: new Date().toISOString(), status: 'klaar om te sturen' };
    const lijst = lees('bericht');
    lijst.unshift(bericht);
    schrijf('bericht', lijst.slice(0, 400));
    const url = process.env.BERICHT_WEBHOOK;
    if (!url || typeof fetch !== 'function') return bericht;
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bedrijf: INSTELLINGEN.bedrijf, soort, naar, tekst, ref: bericht.ref }) })
      .then((r) => zetBerichtStatus(bericht.id, r.ok ? 'verstuurd' : 'klaar om te sturen'))
      .catch((e) => console.error('Bericht niet verstuurd:', e.message));
    return bericht;
  }
  function zetBerichtStatus(id, status) {
    const lijst = lees('bericht');
    const b = lijst.find((x) => x.id === id);
    if (b) { b.status = status; schrijf('bericht', lijst); }
  }

  /* elke vijf minuten: herinneringen voor morgen en reviewverzoeken na het bezoek.
     Alleen tussen 10.00 en 20.00 uur, zodat niemand 's nachts een bericht krijgt. */
  function tik() {
    try {
      const moment = motor.nu();
      if (moment.min < 10 * 60 || moment.min > 20 * 60) return;
      const lijst = lees('boeking');
      const morgen = motor.plusDagen(moment.datum, 1);
      const eerder = lees('bericht');
      let gewijzigd = false;
      for (const b of lijst) {
        if (b.status === 'geannuleerd' || b.berichten === 'nee') continue;
        if (!b.herinnerd && b.datum === morgen && Date.now() - Date.parse(b.ontvangen) > 2 * 3600e3) {
          stuur('herinnering', b.telefoon, `Hoi ${voornaam(b.naam)}, morgen om ${uur(b.tijd)} uur heb je een afspraak bij ${cfg.mensen.length > 1 ? b.wieNaam + ' van ' : ''}${cfg.zaak.naam}: ${b.behandeling}. Kun je niet? Zeg hier af: ${SITE}/${BOEK}?afspraak=${b.id}&c=${b.code}`, b.id);
          b.herinnerd = 'ja'; gewijzigd = true;
        }
        const geweest = b.datum < moment.datum || (b.datum === moment.datum && motor.naarMin(b.eind) + 120 <= moment.min);
        if (cfg.reviewUrl && geweest && !b.reviewGevraagd && b.datum >= motor.plusDagen(moment.datum, -3)) {
          b.reviewGevraagd = 'ja'; gewijzigd = true;
          const recent = eerder.some((x) => x.soort === 'review' && motor.cijfers(x.naar) === motor.cijfers(b.telefoon) && Date.now() - Date.parse(x.tijd) < 90 * 86400e3);
          if (!recent) stuur('review', b.telefoon, `Bedankt voor je bezoek aan ${cfg.zaak.naam}, ${voornaam(b.naam)}. Help je ons met een korte review op Google? ${cfg.reviewUrl}`, b.id);
        }
      }
      if (gewijzigd) schrijf('boeking', lijst);
    } catch (e) { console.error('Berichtenronde mislukt:', e.message); }
  }
  setInterval(tik, 5 * 60e3).unref();
  setTimeout(tik, 4000).unref();

  /* ================= 2. Annuleren en afspraak ophalen ================= */
  async function annuleer(req, res) {
    const b = await body(req);
    const lijst = lees('boeking');
    const uit = motor.annuleer(lijst, String(b.id || ''), b.telefoon, b.code, !!b.reeks);
    if (!uit.ok) return json(res, uit.code, { ok: false, fout: uit.fout });
    if (uit.items.length) {
      schrijf('boeking', lijst);
      /* wie voor die dag op de last-minute lijst staat, krijgt bericht met een boeklink */
      if (INSTELLINGEN.soorten.wachtlijst) {
        const wacht = lees('wachtlijst');
        let geraakt = false;
        for (const item of uit.items) {
          for (const w of wacht) {
            if (w.datum !== item.datum || (w.status !== 'nieuw' && w.status !== 'plek vrij')) continue;
            w.status = 'plek vrij'; w.vrijgekomen = item.tijd + ' bij ' + item.wieNaam; geraakt = true;
            stuur('plek vrij', w.telefoon, `Hoi ${voornaam(w.naam)}, er is een plek vrijgekomen bij ${cfg.zaak.naam}: ${mooi(item.datum)} om ${uur(item.tijd)} uur bij ${item.wieNaam}. Wie het eerst boekt, heeft hem: ${SITE}/${BOEK}?behandeling=${item.behandelingId}&wie=${item.wie}&datum=${item.datum}&tijd=${encodeURIComponent(item.tijd)}`, w.id);
          }
        }
        if (geraakt) schrijf('wachtlijst', wacht);
      }
      ctx.meld('annulering', uit.items[0]);
      console.log(`[${INSTELLINGEN.bedrijf}] ${uit.items.map((x) => x.id).join(', ')} geannuleerd door de klant`);
    }
    return json(res, 200, { ok: true, aantal: uit.items.length });
  }
  function afspraak(req, res) {
    const p = q(req);
    const b = lees('boeking').find((x) => x.id === p.get('id') && x.code && x.code === p.get('c'));
    if (!b) return json(res, 404, { ok: false, fout: 'Afspraak niet gevonden.' });
    return json(res, 200, { ok: true, id: b.id, code: b.code, status: b.status, datum: b.datum, tijd: b.tijd, eind: b.eind, behandeling: b.behandeling, wie: b.wieNaam, prijs: b.prijs, naam: voornaam(b.naam), reeks: !!b.reeks });
  }

  /* ================= 3. Sluitingsdagen ================= */
  async function sluiting(req, res, weg) {
    if (!tokenOk(req)) return json(res, 401, { ok: false, fout: 'Geen toegang.' });
    const b = await body(req);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(b.datum || '')) return json(res, 400, { ok: false, fout: 'Kies een datum.' });
    let lijst = lees('sluiting').filter((d) => d.datum !== b.datum);
    if (!weg) lijst.push({ datum: b.datum, reden: String(b.reden || '').replace(/[<>]/g, '').slice(0, 80) });
    lijst.sort((a, c) => a.datum.localeCompare(c.datum));
    schrijf('sluiting', lijst);
    const geraakt = weg ? [] : lees('boeking').filter((x) => x.datum === b.datum && x.status !== 'geannuleerd').map((x) => ({ id: x.id, naam: x.naam, telefoon: x.telefoon, tijd: x.tijd }));
    return json(res, 200, { ok: true, sluitingen: lijst, geraakt });
  }

  /* ================= 4. Dagoverzicht ================= */
  function dag(req, res) {
    if (!tokenOk(req)) return json(res, 401, { ok: false, fout: 'Geen toegang.' });
    const moment = motor.nu();
    const datum = /^\d{4}-\d{2}-\d{2}$/.test(q(req).get('datum') || '') ? q(req).get('datum') : moment.datum;
    const boekingen = lees('boeking').filter((x) => x.status !== 'geannuleerd');
    const u = motor.uren(datum);
    const dow = motor.dagVanWeek(datum);
    const mensen = cfg.mensen.map((m) => {
      const werkt = !!u && (!m.dagen || m.dagen.includes(dow));
      const afspraken = boekingen.filter((x) => x.datum === datum && x.wie === m.id).sort((a, c) => a.tijd.localeCompare(c.tijd))
        .map((x) => ({ id: x.id, tijd: x.tijd, eind: x.eind, naam: x.naam, telefoon: x.telefoon, behandeling: x.behandeling, prijs: x.prijs, opmerking: x.opmerking || '', product: x.product || '', voorkeur: x.voorkeur, reeks: !!x.reeks, status: x.status }));
      return { id: m.id, naam: m.naam, werkt, afspraken };
    });
    /* week van maandag tot en met zondag rond de gekozen dag */
    const maandag = motor.plusDagen(datum, -((dow + 6) % 7));
    const week = [];
    for (let i = 0; i < 7; i++) {
      const d = motor.plusDagen(maandag, i);
      const du = motor.uren(d), dd = motor.dagVanWeek(d);
      const werkend = du ? cfg.mensen.filter((m) => !m.dagen || m.dagen.includes(dd)).length : 0;
      const beschikbaar = du ? Math.round((du[1] - du[0]) * 60) * werkend : 0;
      const vandaag = boekingen.filter((x) => x.datum === d);
      week.push({ datum: d, beschikbaar, bezet: vandaag.reduce((n, x) => n + (Number(x.duur) || 0), 0), omzet: vandaag.reduce((n, x) => n + (Number(x.prijs) || 0), 0), aantal: vandaag.length });
    }
    const gesloten = motor.gesloten(datum);
    return json(res, 200, { ok: true, bedrijf: INSTELLINGEN.bedrijf, vandaag: moment.datum, datum, open: u, gesloten: gesloten ? (gesloten.reden || 'gesloten') : '', mensen, week,
      berichten: lees('bericht').filter((b) => b.status === 'klaar om te sturen').slice(0, 30), webhook: !!process.env.BERICHT_WEBHOOK,
      sluitingen: motor.sluitingen().filter((d) => d.datum >= moment.datum).sort((a, c) => a.datum.localeCompare(c.datum)),
      wachtlijst: INSTELLINGEN.soorten.wachtlijst ? lees('wachtlijst').filter((w) => w.datum === datum && w.status !== 'afgerond') : [] });
  }
  async function berichtKlaar(req, res) {
    if (!tokenOk(req)) return json(res, 401, { ok: false });
    const b = await body(req);
    zetBerichtStatus(String(b.id || ''), b.status === 'overgeslagen' ? 'overgeslagen' : 'verstuurd');
    return json(res, 200, { ok: true });
  }

  /* ================= 5. Drukte (inloopzaak) ================= */
  const STANDEN = { vrij: 'Nu vrij, loop zo binnen', wacht: 'Eén wachtende voor je', druk: 'Nu druk, reserveer liever' };
  function drukteNu() {
    const d = lees('drukte')[0];
    const moment = motor.nu();
    const u = motor.uren(moment.datum);
    const open = !!u && moment.min >= u[0] * 60 && moment.min < u[1] * 60;
    const vers = !!d && Date.now() - Date.parse(d.tijd) < (cfg.drukteMinuten || 60) * 60e3;
    return { open, stand: open && vers ? d.stand : '', tekst: open && vers ? STANDEN[d.stand] : '', sinds: d ? d.tijd : '' };
  }
  async function drukteZet(req, res) {
    if (!tokenOk(req)) return json(res, 401, { ok: false, fout: 'Geen toegang.' });
    const b = await body(req);
    if (!STANDEN[b.stand]) return json(res, 400, { ok: false, fout: 'Onbekende stand.' });
    schrijf('drukte', [{ stand: b.stand, tijd: new Date().toISOString() }]);
    return json(res, 200, Object.assign({ ok: true }, drukteNu()));
  }

  /* ================= 6. Assistent ================= */
  let kennis = [];
  try { kennis = JSON.parse(fs.readFileSync(path.join(INSTELLINGEN.root, 'kennis.json'), 'utf8')); } catch { /* geen kennisbestand: dan alleen de instellingen */ }
  const DAGKORT = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  function tijdenTekst() {
    return [1, 2, 3, 4, 5, 6, 0].map((d) => DAGEN[d] + ': ' + (cfg.tijden[d] ? uur(motor.naarTijd(cfg.tijden[d][0] * 60)) + ' tot ' + uur(motor.naarTijd(cfg.tijden[d][1] * 60)) + ' uur' : 'gesloten')).join('\n');
  }
  function prijsTekst() { return cfg.behandelingen.map((b) => `${b.naam}: € ${b.prijs}, ongeveer ${b.duur} minuten`).join('\n'); }
  /* De systeemprompt is vast en wordt door de API gecachet. Alles wat per vraag
     verandert (datum, eerste vrije plek, sluitingsdagen) gaat mee in de gebruikersbeurt. */
  const SYSTEEM = [
    `Je bent de digitale assistent op de website van ${cfg.zaak.naam}, ${cfg.assistentIntro || 'een kapperszaak'}. Bezoekers stellen je korte praktische vragen terwijl de mensen in de zaak aan het werk zijn. Jouw antwoord scheelt hen een telefoontje, dus het moet kloppen.`,
    'Zo antwoord je:',
    '- Gebruik alleen de gegevens hieronder en de actuele gegevens die bij de vraag staan. Staat het antwoord er niet in, zeg dan eerlijk dat je het niet zeker weet en verwijs naar het telefoonnummer. Een verzonnen prijs of tijd kost de zaak een klant.',
    '- Schrijf zoals iemand achter de balie praat: vriendelijk, in je-vorm, hooguit drie korte zinnen, zonder opsommingstekens of opmaak.',
    '- Antwoord in het Nederlands. Schrijft de bezoeker in een andere taal, antwoord dan in die taal.',
    `- Wil iemand een afspraak maken, wijzigen of annuleren, verwijs dan naar de boekpagina (${SITE}/${BOEK}). Je kunt zelf geen afspraken inzien of vastleggen, en je vraagt niet om naam, telefoonnummer of andere persoonsgegevens.`,
    '- Vraagt iemand of je een mens bent, zeg dan dat je een digitale assistent bent.',
    '- Gaat een vraag niet over de zaak, zeg dan kort dat je alleen vragen over de zaak beantwoordt.',
    '',
    `ZAAK\n${cfg.zaak.naam}\n${cfg.zaak.adres}\nTelefoon: ${cfg.zaak.telefoonTekst}`,
    `OPENINGSTIJDEN\n${tijdenTekst()}`,
    `BEHANDELINGEN EN PRIJZEN\n${prijsTekst()}`,
    cfg.mensen.length > 1 ? `TEAM\n${cfg.mensen.map((m) => m.naam + ', ' + m.rol.toLowerCase()).join('\n')}` : `KAPPER\n${cfg.mensen[0].naam}, ${cfg.mensen[0].rol.toLowerCase()}`,
    `VEELGESTELDE VRAGEN\n${kennis.map((k) => 'Vraag: ' + k.v + '\nAntwoord: ' + k.a).join('\n\n')}`,
  ].join('\n');

  function actueel() {
    const moment = motor.nu();
    const o = motor.overzicht(lees('boeking'), cfg.behandelingen[0].id, 'geen', 14);
    const dicht = motor.sluitingen().filter((d) => d.datum >= moment.datum && d.datum <= motor.plusDagen(moment.datum, 30));
    return { moment, eerste: o && o.eerste, dicht,
      tekst: `Actuele gegevens: het is nu ${mooi(moment.datum)}, ${uur(motor.naarTijd(moment.min))} uur.` +
        (o && o.eerste ? ` Eerste vrije plek voor ${cfg.behandelingen[0].naam.toLowerCase()}: ${mooi(o.eerste.datum)} om ${uur(o.eerste.tijd)} uur.` : ' Er zijn de komende twee weken geen vrije plekken online.') +
        (dicht.length ? ' Extra gesloten op: ' + dicht.map((d) => mooi(d.datum) + (d.reden ? ' (' + d.reden + ')' : '')).join(', ') + '.' : '') };
  }

  /* zonder API-sleutel: het best passende antwoord uit de veelgestelde vragen */
  const STOP = new Set('de het een en of ik je jij u we wij is zijn kan kunnen ook bij voor van op in te met dat die er wat hoe mag moet wil naar om aan als dan nog al mijn jullie hebben heb ben doen doet laten alleen echt iets krijg komen kom graag even'.split(' '));
  const woorden = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));
  function opTrefwoord(vraag) {
    const v = woorden(vraag), tekst = ' ' + v.join(' ') + ' ';
    const a = actueel();
    const heeft = (...ws) => ws.some((w) => tekst.includes(w));
    if (heeft('vrij', 'plek', 'terecht', 'vandaag nog', 'eerstvolgende')) {
      return { antwoord: a.eerste ? `De eerste vrije plek is ${mooi(a.eerste.datum)} om ${uur(a.eerste.tijd)} uur. Je boekt hem op de boekpagina.` : `Online staat de komende twee weken alles vol. Bel ${cfg.zaak.telefoonTekst}, dan kijken we wat er kan.`, links: [{ tekst: 'Naar de boekpagina', href: BOEK }] };
    }
    /* een vraag over één behandeling: de prijs en duur van precies die behandeling */
    if (heeft('prijs', 'kost', 'tarief', 'euro', 'duur', 'lang')) {
      const b = cfg.behandelingen.find((x) => woorden(x.naam + ' ' + (x.zoek || '')).some((w) => w.length > 3 && v.includes(w)));
      if (b) return { antwoord: `${b.naam} kost € ${b.prijs} en duurt ongeveer ${b.duur} minuten.`, links: [{ tekst: 'Boek deze behandeling', href: BOEK + '?behandeling=' + b.id }] };
    }
    let beste = null, score = 0;
    for (const k of kennis) {
      const doel = new Set(woorden(k.v + ' ' + (k.trefwoorden || '')));
      const raak = v.filter((w) => doel.has(w) || [...doel].some((d) => d.length > 4 && w.length > 4 && (d.startsWith(w) || w.startsWith(d)))).length;
      /* welk deel van de vraag dit antwoord dekt; bij gelijke stand wint wie de meeste woorden raakt */
      const s = raak ? raak / v.length + raak / 100 : 0;
      if (s > score) { score = s; beste = k; }
    }
    if (beste && score >= 0.34) return { antwoord: beste.a, links: beste.link ? [beste.link] : [] };
    if (heeft('prijs', 'kost', 'tarief', 'euro', 'duur', 'betalen')) return { antwoord: cfg.behandelingen.slice(0, 3).map((b) => `${b.naam} kost € ${b.prijs}`).join(', ') + '. De hele prijslijst staat op de site.', links: cfg.prijsPagina ? [{ tekst: 'Bekijk alle prijzen', href: cfg.prijsPagina }] : [] };
    if (heeft('open', 'dicht', 'gesloten', 'tijden', 'laat', 'zondag', 'maandag', 'zaterdag')) return { antwoord: 'We zijn open op ' + [2, 3, 4, 5, 6, 0, 1].filter((d) => cfg.tijden[d]).map((d) => DAGKORT[d] + ' ' + uur(motor.naarTijd(cfg.tijden[d][0] * 60)) + '-' + uur(motor.naarTijd(cfg.tijden[d][1] * 60))).join(', ') + '.' + (a.dicht.length ? ' Let op: extra gesloten op ' + a.dicht.map((d) => mooi(d.datum)).join(' en ') + '.' : ''), links: [] };
    if (heeft('adres', 'waar', 'route', 'zitten', 'straat')) return { antwoord: `Je vindt ons op ${cfg.zaak.adres}.`, links: [] };
    if (heeft('boek', 'afspraak', 'reserve', 'annule', 'verzet')) return { antwoord: 'Boeken, wijzigen en annuleren doe je op de boekpagina. Dat duurt een halve minuut.', links: [{ tekst: 'Naar de boekpagina', href: BOEK }] };
    return { antwoord: `Dat weet ik niet zeker. Bel ${cfg.zaak.telefoonTekst}, dan heb je meteen antwoord.`, links: [{ tekst: 'Bel ' + cfg.zaak.telefoonTekst, href: 'tel:' + cfg.zaak.telefoon }] };
  }

  const perAdres = new Map();
  function teVaak(req) {
    const adres = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const nuMs = Date.now();
    const lijst = (perAdres.get(adres) || []).filter((t) => nuMs - t < 10 * 60e3);
    lijst.push(nuMs); perAdres.set(adres, lijst);
    if (perAdres.size > 5000) perAdres.clear();
    return lijst.length > 15;
  }
  function telGebruik(veld, usage) {
    const datum = motor.nu().datum;
    const lijst = lees('assistent');
    let dagRegel = lijst.find((d) => d.datum === datum);
    if (!dagRegel) { dagRegel = { datum, vragen: 0, viaClaude: 0, invoer: 0, uitvoer: 0, uitCache: 0 }; lijst.unshift(dagRegel); }
    dagRegel.vragen += veld === 'vraag' ? 1 : 0;
    if (usage) { dagRegel.viaClaude += 1; dagRegel.invoer += usage.input_tokens || 0; dagRegel.uitvoer += usage.output_tokens || 0; dagRegel.uitCache += usage.cache_read_input_tokens || 0; }
    schrijf('assistent', lijst.slice(0, 120));
    return dagRegel;
  }

  async function viaClaude(vraag, geschiedenis) {
    const sleutel = process.env.ANTHROPIC_API_KEY;
    const berichten = (Array.isArray(geschiedenis) ? geschiedenis : []).slice(-6)
      .filter((b) => b && typeof b.tekst === 'string' && b.tekst.trim())
      .map((b) => ({ role: b.rol === 'assistent' ? 'assistant' : 'user', content: String(b.tekst).slice(0, 600) }));
    while (berichten.length && berichten[0].role !== 'user') berichten.shift();
    berichten.push({ role: 'user', content: actueel().tekst + '\n\nVraag van de bezoeker: ' + vraag });
    /* opeenvolgende beurten van dezelfde rol samenvoegen: de API wil ze om en om */
    const omEnOm = [];
    for (const b of berichten) { const vorige = omEnOm[omEnOm.length - 1]; if (vorige && vorige.role === b.role) vorige.content += '\n' + b.content; else omEnOm.push(b); }
    const stop = new AbortController();
    const klok = setTimeout(() => stop.abort(), 25000);
    try {
      const r = await fetch((process.env.ANTHROPIC_BASE_URL || 'https://api.anthropic.com') + '/v1/messages', {
        method: 'POST', signal: stop.signal,
        headers: { 'content-type': 'application/json', 'x-api-key': sleutel, 'anthropic-version': '2026-10-21' },
        body: JSON.stringify({
          model: process.env.ASSISTENT_MODEL || 'claude-haiku-5-5',
          max_tokens: 4000,
          output_config: { effort: 'low' },
          system: [{ type: 'text', text: SYSTEEM, cache_control: { type: 'ephemeral' } }],
          messages: omEnOm,
        }),
      });
      if (!r.ok) throw new Error('Claude API gaf ' + r.status);
      const j = await r.json();
      if (j.stop_reason === 'refusal') return null;
      const tekst = (j.content || []).filter((c) => c.type === 'text').map((c) => c.text).join(' ').trim();
      if (!tekst) return null;
      telGebruik('claude', j.usage || {});
      return tekst;
    } finally { clearTimeout(klok); }
  }

  async function assistent(req, res) {
    const b = await body(req);
    const vraag = String(b.vraag || '').replace(/\s+/g, ' ').trim().slice(0, 400);
    if (vraag.length < 2) return json(res, 400, { ok: false, fout: 'Stel een vraag.' });
    if (teVaak(req)) return json(res, 429, { ok: false, fout: `Dat zijn veel vragen achter elkaar. Bel ${cfg.zaak.telefoonTekst}, dan helpen we je meteen.` });
    const vandaag = telGebruik('vraag');
    const max = Number(process.env.ASSISTENT_MAX_PER_DAG) || 300;
    if (process.env.ANTHROPIC_API_KEY && vandaag.viaClaude < max) {
      try {
        const tekst = await viaClaude(vraag, b.geschiedenis);
        if (tekst) return json(res, 200, { ok: true, antwoord: tekst, bron: 'claude', links: /boek|afspraak|reserve|annule/i.test(vraag + ' ' + tekst) ? [{ tekst: 'Naar de boekpagina', href: BOEK }] : [] });
      } catch (e) { console.error('Assistent valt terug op trefwoorden:', e.message); }
    }
    return json(res, 200, Object.assign({ ok: true, bron: 'faq' }, opTrefwoord(vraag)));
  }

  /* ================= 7. Cadeaubon ================= */
  const MOLLIE = (process.env.MOLLIE_API_BASE || 'https://api.mollie.com') + '/v2/payments';
  async function mollie(methode, url, data) {
    const r = await fetch(url, { method: methode, headers: { Authorization: 'Bearer ' + process.env.MOLLIE_API_KEY, 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error('Mollie gaf ' + r.status + (j.detail ? ': ' + j.detail : ''));
    return j;
  }
  async function bonNieuw(req, res) {
    const b = await body(req);
    const schoon = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
    const naam = schoon(b.naam, 80), telefoon = schoon(b.telefoon, 30);
    if (!naam || motor.cijfers(telefoon).length < 8) return json(res, 400, { ok: false, fout: 'Vul je naam en telefoonnummer in.' });
    /* het bedrag komt altijd uit de eigen prijslijst, nooit uit de browser */
    let bon, bedrag;
    const beh = motor.behandeling(String(b.keuze || ''));
    if (beh) { bon = beh.naam; bedrag = beh.prijs; }
    else {
      bedrag = Math.round(Number(String(b.bedrag || '').replace(',', '.')));
      if (!(bedrag >= 10 && bedrag <= 250)) return json(res, 400, { ok: false, fout: 'Kies een bedrag tussen € 10 en € 250.' });
      bon = 'Tegoed van € ' + bedrag;
    }
    const lijst = lees('cadeaubon');
    const item = { id: nieuwNummer('cadeaubon', lijst), soort: 'cadeaubon', status: 'nieuw', ontvangen: new Date().toISOString(), naam, telefoon, bon, bedrag, voor: schoon(b.voor, 60), boodschap: schoon(b.boodschap, 240), code: crypto.randomBytes(5).toString('hex').toUpperCase(), sleutel: crypto.randomBytes(9).toString('base64url') };
    let betaalUrl = '';
    if (process.env.MOLLIE_API_KEY) {
      try {
        const p = await mollie('POST', MOLLIE, { amount: { currency: 'EUR', value: bedrag.toFixed(2) }, description: `Cadeaubon ${cfg.zaak.naam} ${item.id}`, redirectUrl: `${SITE}/cadeaubon.html?bon=${item.id}&c=${item.sleutel}`, webhookUrl: `${SITE}/api/mollie`, metadata: { bon: item.id } });
        item.betaalId = p.id; item.status = 'wacht op betaling';
        betaalUrl = p._links && p._links.checkout && p._links.checkout.href;
      } catch (e) { console.error('Online betalen lukt nu niet, de bon wordt een aanvraag:', e.message); }
    }
    lijst.unshift(item);
    schrijf('cadeaubon', lijst);
    ctx.meld('cadeaubon', item);
    return json(res, 201, { ok: true, id: item.id, sleutel: item.sleutel, betaalUrl });
  }
  async function bonVerversen(item, lijst) {
    if (!item.betaalId || item.status !== 'wacht op betaling' || !process.env.MOLLIE_API_KEY) return;
    try {
      const p = await mollie('GET', MOLLIE + '/' + encodeURIComponent(item.betaalId));
      if (p.status === 'paid') { item.status = 'betaald'; item.betaaldOp = new Date().toISOString(); schrijf('cadeaubon', lijst); }
      else if (['canceled', 'expired', 'failed'].includes(p.status)) { item.status = 'niet betaald'; schrijf('cadeaubon', lijst); }
    } catch (e) { console.error('Betaalstatus ophalen mislukt:', e.message); }
  }
  async function mollieWebhook(req, res) {
    const ruw = (await leesBody(req)).toString('utf8');
    const id = new URLSearchParams(ruw).get('id') || '';
    const lijst = lees('cadeaubon');
    const item = lijst.find((x) => x.betaalId && x.betaalId === id);
    if (item) await bonVerversen(item, lijst);
    res.writeHead(200); res.end('ok');
  }
  async function bon(req, res) {
    const p = q(req);
    const lijst = lees('cadeaubon');
    const item = lijst.find((x) => x.id === p.get('id') && x.sleutel === p.get('c'));
    if (!item) return json(res, 404, { ok: false, fout: 'Cadeaubon niet gevonden.' });
    await bonVerversen(item, lijst);
    const betaald = ['betaald', 'klaargelegd', 'ingewisseld'].includes(item.status);
    return json(res, 200, { ok: true, id: item.id, status: item.status, betaald, bon: item.bon, bedrag: item.bedrag, voor: item.voor, boodschap: item.boodschap, van: voornaam(item.naam), code: betaald ? item.code : '', zaak: cfg.zaak });
  }

  /* ================= pagina's voor de zaak ================= */
  const STIJL = `:root{--inkt:#141414;--papier:#f4f4f2;--vlak:#fff;--lijn:#ddd;--ok:#1d7a4a;--let:#b3261e;--accent:${cfg.beheerKleur || '#141414'}}
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:var(--papier);color:var(--inkt)}
header{display:flex;flex-wrap:wrap;gap:.6rem 1rem;justify-content:space-between;align-items:center;padding:.9rem 1.2rem;background:var(--vlak);border-bottom:1px solid var(--lijn);position:sticky;top:0;z-index:5}
header nav a,button,.knop{font:inherit;padding:.55rem .9rem;border:1px solid var(--lijn);background:var(--vlak);border-radius:8px;cursor:pointer;color:inherit;text-decoration:none;display:inline-block;min-height:44px}
button.vol,.knop.vol{background:var(--accent);color:#fff;border-color:var(--accent)}
main{padding:1.2rem;max-width:1400px;margin:0 auto}h1{font-size:1.2rem;margin:0}h2{font-size:1.05rem;margin:1.6rem 0 .6rem}
.leeg{color:#555}.kolommen{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:.8rem;align-items:start}
.kolom{background:var(--vlak);border:1px solid var(--lijn);border-radius:10px;padding:.8rem}.kolom h3{margin:0 0 .5rem;font-size:1rem;display:flex;justify-content:space-between}
.afspraak{border-left:4px solid var(--accent);background:#f7f7f5;border-radius:6px;padding:.5rem .65rem;margin-bottom:.45rem}.afspraak b{display:block}.afspraak small{color:#444;display:block}
.vrij{border-left:4px solid var(--ok);color:var(--ok);padding:.3rem .65rem;margin-bottom:.45rem;font-size:.92rem}
.week{display:grid;grid-template-columns:repeat(7,1fr);gap:.5rem}.weekdag{background:var(--vlak);border:1px solid var(--lijn);border-radius:10px;padding:.6rem;text-align:center}
.weekdag.nu{border-color:var(--accent);border-width:2px}.balk{height:8px;background:#e6e6e2;border-radius:99px;overflow:hidden;margin:.35rem 0}.balk i{display:block;height:100%;background:var(--accent)}
.rij{background:var(--vlak);border:1px solid var(--lijn);border-radius:10px;padding:.7rem .9rem;margin-bottom:.5rem;display:flex;flex-wrap:wrap;gap:.5rem 1rem;justify-content:space-between;align-items:center}
.rij p{margin:0;flex:1 1 20rem}.rij small{color:#555;display:block}form.inline{display:flex;flex-wrap:wrap;gap:.5rem;align-items:center}input{font:inherit;padding:.55rem .7rem;border:1px solid #999;border-radius:8px;min-height:44px}
.melding{background:#fff4e5;border:1px solid #e0b070;border-radius:10px;padding:.7rem .9rem;margin-bottom:.8rem}footer{text-align:center;color:#666;font-size:.85rem;padding:2rem}
@media(max-width:700px){.week{grid-template-columns:repeat(4,1fr)}}`;
  function inlog(res, titel) {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titel}</title><style>${STIJL}body{display:grid;place-items:center;min-height:100vh}form{background:#fff;padding:2rem;border-radius:10px;display:grid;gap:.8rem;min-width:280px}</style><form><strong>${INSTELLINGEN.bedrijf}: ${titel}</strong><input name="token" type="password" placeholder="Wachtwoord" autofocus><button class="vol">Openen</button><small>Powered by ServeMore.nl</small></form>`);
  }

  function dagPagina(req, res) {
    if (!tokenOk(req)) return inlog(res, 'dagoverzicht');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Dagoverzicht ${INSTELLINGEN.bedrijf}</title><style>${STIJL}</style>
<header><h1 id="kop">${INSTELLINGEN.bedrijf}</h1><nav><button data-stap="-1">Vorige dag</button> <button data-stap="0" class="vol">Vandaag</button> <button data-stap="1">Volgende dag</button> <a id="naarBeheer" href="#">Alle inzendingen</a>${cfg.drukte ? ' <a id="naarDrukte" href="#">Drukte</a>' : ''}</nav></header>
<main><div id="melding"></div><div id="dag" class="kolommen"><p class="leeg">Laden...</p></div>
<h2>Deze week</h2><div id="week" class="week"></div><p id="weektotaal" class="leeg"></p>
<div id="wacht"></div>
<h2>Berichten die klaarstaan</h2><div id="berichten"></div>
<h2>Sluitingsdagen</h2><div id="sluit"></div>
<form class="inline" id="sluitform"><input type="date" name="datum" required><input type="text" name="reden" placeholder="Reden, bijvoorbeeld Kerst" maxlength="80"><button class="vol">Voeg sluitingsdag toe</button></form></main>
<footer>Dagoverzicht powered by ServeMore.nl · ververst elke minuut</footer>
<script>
var TOKEN=new URL(location).searchParams.get('token'),datum='';
var DAG=['zondag','maandag','dinsdag','woensdag','donderdag','vrijdag','zaterdag'],DK=['zo','ma','di','wo','do','vr','za'],MND=['jan','feb','mrt','apr','mei','jun','jul','aug','sep','okt','nov','dec'];
document.getElementById('naarBeheer').href='/beheer?token='+encodeURIComponent(TOKEN);
var nd=document.getElementById('naarDrukte'); if(nd) nd.href='/drukte?token='+encodeURIComponent(TOKEN);
function t(x){return String(x==null?'':x).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function d(s){var p=s.split('-');return new Date(+p[0],p[1]-1,+p[2])}
function plus(s,n){var x=d(s);x.setDate(x.getDate()+n);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function mooi(s){var x=d(s);return DAG[x.getDay()]+' '+x.getDate()+' '+MND[x.getMonth()]}
function u(s){return s.replace(':','.')}
function min(s){return +s.slice(0,2)*60+ +s.slice(3,5)}
function tijd(m){return String(Math.floor(m/60)).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')}
function wa(nr,tekst){var c=String(nr).replace(/\\D/g,'');if(c.charAt(0)==='0')c='31'+c.slice(1);return 'https://wa.me/'+c+'?text='+encodeURIComponent(tekst)}
function api(pad,data){return fetch(pad+(pad.indexOf('?')<0?'?':'&')+'token='+encodeURIComponent(TOKEN),data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:undefined).then(function(r){return r.json()})}
function laad(){api('/api/dag'+(datum?'?datum='+datum:'')).then(function(j){
 if(!j.ok){document.getElementById('dag').innerHTML='<p class="leeg">'+t(j.fout)+'</p>';return}
 datum=j.datum;
 document.getElementById('kop').textContent=j.bedrijf+' · '+mooi(j.datum)+(j.datum===j.vandaag?' (vandaag)':'');
 document.getElementById('melding').innerHTML=j.gesloten?'<p class="melding">Deze dag is gesloten: '+t(j.gesloten)+'</p>':(!j.open?'<p class="melding">Op deze dag is de zaak dicht.</p>':'');
 document.getElementById('dag').innerHTML=j.mensen.map(function(m){
  var uit='',vorige=j.open?j.open[0]*60:0,eind=j.open?j.open[1]*60:0;
  if(!m.werkt) uit='<p class="leeg">Werkt niet</p>';
  else{m.afspraken.forEach(function(a){if(min(a.tijd)-vorige>=15)uit+='<div class="vrij">vrij '+tijd(vorige)+' tot '+u(a.tijd)+'</div>';
    uit+='<div class="afspraak"><b>'+u(a.tijd)+' tot '+u(a.eind)+' · '+t(a.naam)+'</b><small>'+t(a.behandeling)+' · € '+t(a.prijs)+(a.reeks?' · vaste afspraak':'')+(a.voorkeur==='ja'?' · vroeg om '+t(m.naam):'')+'</small>'+(a.product?'<small>Klaarleggen: '+t(a.product)+'</small>':'')+(a.opmerking?'<small>Let op: '+t(a.opmerking)+'</small>':'')+'<small>'+t(a.telefoon)+'</small></div>';vorige=min(a.eind)});
   if(eind-vorige>=15)uit+='<div class="vrij">vrij '+tijd(vorige)+' tot '+tijd(eind)+'</div>'}
  return '<div class="kolom"><h3><span>'+t(m.naam)+'</span><span>'+m.afspraken.length+'</span></h3>'+uit+'</div>'}).join('');
 var tb=0,to=0,tz=0,ta=0;
 document.getElementById('week').innerHTML=j.week.map(function(w){var p=w.beschikbaar?Math.round(w.bezet/w.beschikbaar*100):0,x=d(w.datum);tb+=w.bezet;to+=w.beschikbaar;tz+=w.omzet;ta+=w.aantal;
  return '<div class="weekdag'+(w.datum===j.datum?' nu':'')+'"><b>'+DK[x.getDay()]+' '+x.getDate()+'</b><div class="balk"><i style="width:'+p+'%"></i></div><small>'+(w.beschikbaar?p+'% bezet':'dicht')+'</small><br><small>'+w.aantal+' afspr. · € '+w.omzet+'</small></div>'}).join('');
 document.getElementById('weektotaal').textContent='Week: '+ta+' afspraken, '+(to?Math.round(tb/to*100):0)+'% bezet, € '+tz+' geboekte omzet.';
 document.getElementById('wacht').innerHTML=j.wachtlijst.length?'<h2>Last-minute lijst voor deze dag</h2>'+j.wachtlijst.map(function(w){return '<div class="rij"><p><b>'+t(w.naam)+'</b> '+t(w.telefoon)+'<small>'+t(w.behandeling||'')+' · '+t(w.wie||'')+' · '+t(w.status)+(w.vrijgekomen?' · vrijgekomen: '+t(w.vrijgekomen):'')+'</small></p></div>'}).join(''):'';
 document.getElementById('berichten').innerHTML=j.berichten.length?j.berichten.map(function(b){return '<div class="rij"><p><b>'+t(b.soort)+'</b> naar '+t(b.naar)+'<small>'+t(b.tekst)+'</small></p><span><a class="knop vol" target="_blank" rel="noopener" data-klaar="'+b.id+'" href="'+wa(b.naar,b.tekst)+'">Stuur via WhatsApp</a> <button data-over="'+b.id+'">Sla over</button></span></div>'}).join(''):'<p class="leeg">'+(j.webhook?'Niets: alle berichten gaan vanzelf de deur uit.':'Niets te versturen.')+'</p>';
 document.getElementById('sluit').innerHTML=j.sluitingen.length?j.sluitingen.map(function(s){return '<div class="rij"><p><b>'+mooi(s.datum)+'</b>'+(s.reden?' · '+t(s.reden):'')+'</p><button data-weg="'+s.datum+'">Verwijder</button></div>'}).join(''):'<p class="leeg">Geen extra sluitingsdagen.</p>';
}).catch(function(){})}
document.querySelector('header').addEventListener('click',function(e){var b=e.target.closest('button[data-stap]');if(!b)return;var n=+b.dataset.stap;datum=n===0?'':plus(datum,n);laad()});
document.addEventListener('click',function(e){var k=e.target.closest('[data-klaar],[data-over],[data-weg]');if(!k)return;
 if(k.dataset.weg){api('/api/sluiting/weg',{datum:k.dataset.weg}).then(laad);return}
 api('/api/bericht/klaar',{id:k.dataset.klaar||k.dataset.over,status:k.dataset.over?'overgeslagen':'verstuurd'}).then(function(){setTimeout(laad,400)})});
document.getElementById('sluitform').addEventListener('submit',function(e){e.preventDefault();var f=e.target;api('/api/sluiting',{datum:f.datum.value,reden:f.reden.value}).then(function(j){
 if(j.ok&&j.geraakt.length)alert('Let op: op deze dag staan nog '+j.geraakt.length+' afspraken. Bel deze klanten: '+j.geraakt.map(function(g){return g.naam+' ('+g.telefoon+', '+g.tijd+')'}).join(', '));f.reset();laad()})});
laad();setInterval(laad,60000);
</script></html>`);
  }

  function druktePagina(req, res) {
    if (!tokenOk(req)) return inlog(res, 'drukte');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(`<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Drukte ${INSTELLINGEN.bedrijf}</title><style>${STIJL}
main{max-width:520px}.groot{display:block;width:100%;font-size:1.5rem;font-weight:700;padding:1.6rem 1rem;margin-bottom:.8rem;border-radius:14px;border:3px solid var(--lijn);background:#fff}
.groot small{display:block;font-size:.95rem;font-weight:400;color:#444}.groot.aan{border-color:var(--accent);background:var(--accent);color:#fff}.groot.aan small{color:#fff}#nu{font-size:1.05rem;margin:.4rem 0 1.2rem}</style>
<header><h1>${INSTELLINGEN.bedrijf}: hoe druk is het?</h1><nav><a id="terug" href="#">Dagoverzicht</a></nav></header>
<main><p id="nu" class="leeg">Laden...</p>
<button class="groot" data-stand="vrij">Vrij<small>De stoel is leeg, kom maar binnen</small></button>
<button class="groot" data-stand="wacht">Eén wachtende<small>Even geduld, je bent zo aan de beurt</small></button>
<button class="groot" data-stand="druk">Druk<small>Reserveren is nu slimmer</small></button>
<p class="leeg">De site toont je keuze ${cfg.drukteMinuten || 60} minuten. Daarna verdwijnt de melding vanzelf, tot je opnieuw tikt.</p></main>
<footer>Drukte powered by ServeMore.nl</footer>
<script>
var TOKEN=new URL(location).searchParams.get('token');
document.getElementById('terug').href='/dagoverzicht?token='+encodeURIComponent(TOKEN);
function toon(j){document.querySelectorAll('.groot').forEach(function(b){b.classList.toggle('aan',b.dataset.stand===j.stand)});
 document.getElementById('nu').textContent=!j.open?'De zaak is nu dicht. Op de site staat geen drukte.':(j.tekst?'Op de site staat nu: '+j.tekst:'Op de site staat nu geen drukte. Tik op een knop.')}
fetch('/api/drukte').then(function(r){return r.json()}).then(toon);
document.addEventListener('click',function(e){var b=e.target.closest('[data-stand]');if(!b)return;
 fetch('/api/drukte?token='+encodeURIComponent(TOKEN),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({stand:b.dataset.stand})}).then(function(r){return r.json()}).then(toon)});
</script></html>`);
  }

  /* ================= routes ================= */
  async function handle(req, res, pad) {
    const M = req.method;
    if (pad === '/api/annuleer' && M === 'POST') { await annuleer(req, res); return true; }
    if (pad === '/api/afspraak' && M === 'GET') { afspraak(req, res); return true; }
    if (pad === '/api/sluiting' && M === 'POST') { await sluiting(req, res, false); return true; }
    if (pad === '/api/sluiting/weg' && M === 'POST') { await sluiting(req, res, true); return true; }
    if (pad === '/api/dag' && M === 'GET') { dag(req, res); return true; }
    if (pad === '/api/bericht/klaar' && M === 'POST') { await berichtKlaar(req, res); return true; }
    if (pad === '/dagoverzicht' && M === 'GET') { dagPagina(req, res); return true; }
    if (cfg.drukte) {
      if (pad === '/api/drukte' && M === 'GET') { json(res, 200, Object.assign({ ok: true }, drukteNu())); return true; }
      if (pad === '/api/drukte' && M === 'POST') { await drukteZet(req, res); return true; }
      if (pad === '/drukte' && M === 'GET') { druktePagina(req, res); return true; }
    }
    if (cfg.assistent && pad === '/api/assistent' && M === 'POST') { await assistent(req, res); return true; }
    if (cfg.cadeaubon) {
      if (pad === '/api/cadeaubon' && M === 'POST') { await bonNieuw(req, res); return true; }
      if (pad === '/api/bon' && M === 'GET') { await bon(req, res); return true; }
      if (pad === '/api/mollie' && M === 'POST') { await mollieWebhook(req, res); return true; }
    }
    return false;
  }

  return { handle, stuur, tik, opTrefwoord };
};
