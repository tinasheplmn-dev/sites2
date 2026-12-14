# Le's Barbershop, Den Bosch

Nieuwe site voor Le's Barbershop, Snellestraat 17a, 's-Hertogenbosch. Wit, rood en het tegeltje: een lichte, oud-Bossche site rond de reden dat mensen komen: vandaag nog goed geknipt, gewoon door binnen te lopen.

## Concept

- **Kop:** "Vandaag nog goed geknipt." (keuze van de opdrachtgever uit drie varianten, na twee eerdere rondes)
- **Het ene idee:** de deur staat open. Binnenlopen is de hoofdroute, reserveren de zekerheid.
- **Signatuur:** het tegeltje (elke kaart is een tegeltje met rode sierrand en gouden verloop-omlijning) en de rood-witte barbierspaal als lint: als scrollbalk bovenin, als lopende band onder de hero en als rand op de prijskaart en de slotband.
- **Hero:** de aangeleverde foto van Les hangt aan een spijker in een houten lijst, licht scheef, en kantelt mee met de muis. Ernaast de kop op altijd precies twee regels: "Vandaag nog" in zwart, "goed geknipt." in rood, met eronder een kniplijn waar bij het laden een schaartje langs loopt. Daaronder drie bullets met elk een eigen icoon, twee knoppen en drie chips: de eerste vrije plek (live uit het reserveringssysteem), de openstatus en de sterren.
- **Kleur:** papier #fdfcfa, rood #9e1226 (tekst en knoppen, 8:1), fel rood #c4162c (alleen grote koppen), inkt #22191a, gedempt #574846.
- **Typografie:** Yeseva One (koppen, warm en ouderwets) met Nunito Sans (body). Beide zelf gehost in `assets/fonts/`.
- **Iconen:** eigen SVG-sprite in `assets/iconen.svg`; bullets krijgen een schaartje, deur of klok in een cirkel.

## Pagina's

- `index.html`: hero, drie USP-tegeltjes, prijskaart, acht reviews (uitgelicht plus raster, carrousel op mobiel), het verhaal van Les, openingstijden en adres, slotband.
- `reserveren.html`: het reserveringssysteem, powered by Mettafel (`boekingen.js` op de server, `js/boeken.js` in de pagina, instellingen in `boek-config.js`). Sinds 7 december 2026 in stappen:
  - Knippen staat al gekozen, dus de pagina opent direct op de tijdkeuze. Wijzigen kan met één tik.
  - Eén knop voor de eerste vrije plek; dagen tonen het aantal vrije tijden; tijden staan per dagdeel.
  - Elke keuze schuift vanzelf door naar de volgende stap. Naam en nummer worden op het toestel onthouden.
  - De server weigert dubbele boekingen en tijden buiten de openingstijden.
  - De klant annuleert zelf op dezelfde pagina, en zet de afspraak in zijn agenda.
  - De chip in de hero linkt naar de eerste vrije plek, die dan al gekozen staat: nog alleen bevestigen.
- `over-les.html`: het verhaal, voor wie Les knipt.
- `contact.html`: adres, kaart, openingstijden, vraagformulier (naar de backend, anders WhatsApp), vijf veelgestelde vragen met FAQPage-data.

## Draaien en uitrollen

```bash
node server.js
```

Draait op http://localhost:8146 (of de poort in `PORT`). Ook via `.claude/launch.json` als `les-website`.

De site heeft een Node-host nodig (Railway, Render, Fly of een VPS) vanwege het reserveringssysteem. `server.js` is de Mettafel-backend: statische bestanden plus `POST /api/boeking`, `POST /api/annuleer`, `POST /api/aanvraag`, `GET /api/vrij` en de beheerpagina op `/beheer?token=...`. Zet in productie:

- `BEHEER_TOKEN`: het wachtwoord voor de beheerpagina (standaard `les`, alleen voor lokaal)
- `MELDING_URL` (optioneel): webhook die bij elke nieuwe reservering of vraag een JSON-bericht krijgt

Reserveringen staan in `_data/boeking.json`, vragen in `_data/aanvraag.json`. Op de beheerpagina zet Les een reservering op bevestigd, afgerond of geannuleerd; geannuleerde tijden komen weer vrij.

## Beeld

- `assets/img/les-knipt-*.webp`: de aangeleverde foto (2000x1333), in twee maten.
- `assets/img/les-portret-900.webp` en `tegeltje-600.webp`: uitsnedes van dezelfde foto.
- Geen stock, geen AI-beeld. Origineel staat in `_bouw/origineel/`.

## Keuring (7 december 2026)

- `scripts/keuring.mjs`: 0 fouten, 0 waarschuwingen.
- Alle vier pagina's gecontroleerd met animaties aan, op 1440 en 375 breed: elke sectie verschijnt bij scrollen, 0 contrastmeldingen, geen horizontale scroll.
- De kop staat op 1440, 900 en 375 breed op precies twee regels; alle paginatitels en tussenkoppen op één regel.
- Reserveringsflow getest op 375 breed: tijd kiezen, lege bevestiging geeft een nette melding, bevestigen, terugkomen ("je hebt al een reservering"), annuleren. Server getest op dubbel boeken, een dag in het verleden en een gesloten dag. Testdata verwijderd.
- Gerepareerd: de stappenlijst liep op mobiel buiten beeld (rasterkolom zonder minimum).

## Wat de site Les oplevert (8 december 2026)

| Onderdeel | Wat het doet | Aanzetten |
|---|---|---|
| Drukte-knop | Les opent `/drukte?token=...` op zijn telefoon en tikt op Vrij, Eén wachtende of Druk. De hero toont het een uur lang; daarna verdwijnt het vanzelf, tot hij opnieuw tikt. Buiten openingstijden toont de site niets | staat aan |
| Vaste afspraak | Bij het reserveren kiezen voor elke 3, 4, 5 of 6 weken; de volgende vijf staan meteen vast | `herhaal` in `boek-config.js` |
| Herinnering | Een dag vooraf een bericht met een afzeglink | `BERICHT_WEBHOOK` |
| Dagoverzicht | `/dagoverzicht?token=...`: de dag met vrije gaten, bezetting en geboekte omzet per week, klaarstaande berichten | staat aan |
| Sluitingsdagen | Toevoegen op het dagoverzicht; de reserveerpagina en een melding bovenaan de site volgen | staat aan |
| Reviewverzoek | Na het bezoek een bericht en een reviewkaart op de reserveerpagina | vul `reviewUrl` in `boek-config.js` zodra de Google-link bekend is |

Omgevingsvariabelen: `BEHEER_TOKEN` (standaard `les`), `SITE_URL`, en optioneel `BERICHT_WEBHOOK` (bijvoorbeeld n8n, dat de berichten als WhatsApp verstuurt). Zonder webhook staan berichten klaar op het dagoverzicht met een WhatsApp-link.

Getest: de drukte-knop met een nagebootste klok (stand zichtbaar tijdens openingstijden, weg na 70 minuten), de vaste reservering in de browser op 375 breed, alle pagina's met animaties aan. Keuring: 0 fouten, 0 waarschuwingen.

## Open punten (voor livegang bevestigen)

1. **Adres.** Alle online bronnen voor 06 55307514 wijzen naar Kerkenkampstraat 1 in Herten. De opdrachtgever bevestigde Snellestraat 17a, Den Bosch; daarmee is gebouwd.
2. **Openingstijden.** Op Google staat alleen "opent di 09.00". De site gebruikt di t/m vr 09.00-17.00 en za 09.00-16.00 (uit een bedrijvengids). Aanpassen in: `index.html`, `contact.html`, de footer van elke pagina, `js/main.js` (TIJDEN), `boek-config.js` (tijden) en de JSON-LD in `index.html`.
3. **Prijzen.** Knippen € 25, kids € 21, baard € 17 komen van de gearchiveerde oude site (2021). Bevestigen of aanpassen in `index.html`, `boek-config.js` en `contact.html` (FAQ en JSON-LD).
4. **Google-score en aantal reviews**, plus de directe reviewlink. Nu: sterren zonder aantal, link naar een Google Maps-zoekopdracht.
5. **Het artikel** (archive.is/5SeA2) kon niet gelezen worden (captcha). Graag de tekst of de originele link; dan kan het verhaal op `over-les.html` erop worden aangescherpt.
6. **Foto's van de zaak**: gevel, interieur, de muur met foto's en tegeltjes, 6 tot 10 stuks van minimaal 1600 px breed. Nu draagt één foto de hele site.
7. **Logo** als bestand (het "Le's" op het overhemd). Nu een woordmerk in Yeseva One met een schaartje; te vervangen in `.merk` op elke pagina.
8. **WhatsApp**: de site gaat ervan uit dat het 06-nummer WhatsApp heeft.
9. **Domein**: canonical en sitemap wijzen naar lesbarbershop.nl (de oude domeinnaam, nu offline).
10. **OG-beeld** `assets/img/og.jpg` (1200x630) nog maken zodra er meer beeld is.
