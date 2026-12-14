# Bistro de Bistro, nieuwe website

Frans-Spaanse bistro, Guardianenhof 26, 's-Hertogenbosch. Geopend 13 mei 2026 door Sander van
Tiel, Noud van Rosmalen en Jaimy van Oijen (Restaurant Faran). Nieuwe site ter vervanging van
bistrodebistro.nl (Wix, kaart als PDF's).

## Concept

"Franse klassiekers met Spaanse knipoog." Donker navy als grondtoon, goud als licht, cream als
de menukaart. Jost (geometrische schreefloze in de lijn van Futura, de letter van Franse
caféruiten en affiches) voor koppen, Karla als warme body. De signatuur is de boog: de gevel op
het Guardianenhof heeft rondbogen. De hero is de gevelfoto over de volle breedte, met het
verlichte "DE BISTRO" van het pand zelf in beeld; iconen staan in een boogje met gouden lijn en
een stippelrand, beelden in een boogkader.

- Kleuren: navy #0b1a33, navy-2 #122647, kaartvlak #182f55, cream #f3ecdc, goud #d9bd75 (9,5:1
  op navy), goud-licht #e6cf8f, goudtekst #5a4a18 op cream (7,3:1).
- Typografie: Jost en Karla, zelf gehost (variabel). Geen cursieve accentwoorden.
- Zes pagina's: home, menukaart, wijnkaart, de-bistro, reserveren, contact.
- Onderzoek en keuzes per kleur: `_bouw/dossier.md`.

## Herziening 7 en 8 december 2026

Op verzoek van de opdrachtgever. Wat er veranderde en wat het alternatief was:

- **Header full-bleed.** De aangeleverde brede gevelfoto (terras met parasols, letters DE BISTRO)
  vult de hele header; de tekst staat links op een navy verloop zodat het uithangbord vrij
  blijft. De getekende lichtreclame is eruit. Op telefoon staat de foto boven de tekst.
  Bron: `_bouw/origineel/gevel-terras-breed.webp` (1672 px breed, groter is er niet).
- **Nieuwe headertitel, twee regels.** "Franse klassiekers / met Spaanse knipoog" (de eigen
  omschrijving van de zaak). Vaste regels, lettergrootte schaalt mee. Alternatief dat afviel:
  "De avond waarop alles klopt", dat zegt niet wat je er eet.
- **Nieuw lettertype.** Bodoni Moda met cursieve accentwoorden is vervangen door Jost; accenten
  alleen nog in kleur. Alternatief: een smalle affiche-letter (te schreeuwerig naast de kaart).
- **Iconen.** Eigen set op één raster (oester, glas, parasol, vis, bord, kaas, kaars, lamp) in
  een boogvormig embleem, overal waar bullets of kaartkoppen staan.
- **Kaarten.** USP-kaarten met gelijke opbouw (foto, embleem met titel op één regel, tekst).
  De greep uit de kaart op home: drie kolommen met elk vier regels op dezelfde hoogte.
- **Menukaart en wijnkaart.** Eén papieren vel met sprongknoppen bovenaan. Drie inklapbare
  groepen (Borrel, Diner, Dessert en kaas; eerste open). Per regel: naam, stippellijn, prijs
  rechts uitgelijnd in vaste cijferbreedte, omschrijving eronder; twee kolommen met een
  middenlijn op desktop, één op telefoon. Wijnkaart: vaste kolommen voor glas en fles,
  regio's als tussenkop.
- **Koppen.** Alle sectie- en paginatitels op één regel, ook op 390 breed.
- **OG-beeld** opnieuw gemaakt met de gevelfoto en de nieuwe titel (`_bouw/og.html`, 1200 bij
  630, daarna als jpg in `assets/img/og.jpg`).

## Reserveren (Tebi, overgenomen)

De zaak reserveert via Tebi, een echt planningssysteem met live beschikbaarheid. Dat houden we.
Het originele widget-script staat op elke pagina; elke reserveerknop stuurt het bericht
`openReservationsWidget` naar het paneel zodat het direct opent. Laadt het paneel niet, dan gaat
de knop naar `reserveren.html` (fail-open). Token in `_bouw/site.json`. Geen belknoppen: het
nummer staat als tekst in topbalk, footer en contact, groepen gaan via het contactformulier.

## Kaart en wijnkaart

`_bouw/kaart.json` (56 regels) en `_bouw/wijnkaart.json` (220 wijnen: 16 per glas, 4 Coravin,
200 flessen per land, kleur en regio), getranscribeerd uit de vijf PDF's van de huidige site en
geteld tegen de bron. Aanpassen: bestand bijwerken en `node _bouw/bouw.mjs` draaien. Categorieën
staan inklapbaar (eerste open); de hele inhoud blijft in de HTML.

## Bouwen en draaien

```bash
node server.js
```

Open http://localhost:8151 (in `.claude/launch.json` als `bistro-website`). Pagina's genereren:
`node _bouw/bouw.mjs`. Uitrollen: Vercel of Netlify werkt voor alles behalve het contactformulier
(dat valt dan terug op een mailto naar info@bistrodebistro.nl); met `node server.js` op een
Node-host komen berichten in `/beheer?token=...` (omgeving: `PORT`, `BEHEER_TOKEN`, optioneel
`MELDING_URL`).

## Bronnen en beeld

- NAW, openingstijden, KvK, allergie-regel, welkomsttekst: huidige site (28-09-2026).
- Opening, eigenaren, Faran-link: Entree Magazine (29-06-2026), Barts Boekje (20-07-2026),
  Gault&Millau (Faran). Google 4,3 uit 36 (kennispaneel 28-09-2026, aantal onder voorbehoud).
- Reviews: 17 van de 18 uit de bijlage, verbatim (de Engelse review is weggelaten); namen zoals
  aangeleverd, "L" en "MvdD" als initialen.
- Beeld: de zes aangeleverde foto's plus de brede gevelfoto van 7 december, lokaal als webp.
  Geen foto's van de eigenaren; favicon is een eigen boog-icoon, OG-beeld `assets/img/og.jpg`.

## Keuring

- `keuring.mjs`: 0 fouten. Bewust gelaten: "geen duidelijke knop in de hero" (vals alarm, de
  knoppen staan onder de bullets), accentkleur goud komt vaker voor (huisstijl van de zaak).
- contrast.js en meten.js op alle 6 pagina's, 1440 en 390: schoon. Gerepareerd tijdens de
  controle: klassennaam-botsing `.kop` (review-naamregel kreeg de headerachtergrond), slotsecties
  op subpagina's van navy naar cream (feit-tekst haalde geen 7:1), hero-bullets op één regel op
  390, tikdoel van het logo.
- De wijnkaart telt 1.239 DOM-elementen door de 220 regels; bewust, de pagina is een leeslijst.
- "4 blokken met tekst onzichtbaar" is het dichtgeklapte mobiele menu.

### Keuring van de herziening (8 december 2026)

- `keuring.mjs`: 0 fouten. Waarschuwingen bewust gelaten: de heroafbeelding is 325 kB (norm
  300; het is de enige foto over de volle breedte en verder knijpen geeft blokken in de
  avondlucht), Jost komt op zeven andere sites voor (andere branches), goud is de huisstijl.
- contrast.js op alle 6 pagina's, 1440 en 390: 0 problemen. meten.js: schoon, met drie
  meldingen die we laten staan: "letterspatiëring kop" is een vals alarm (het script leest
  `sans-serif` in de lettertypelijst als schreefletter), "leesbreedte 44 tekens" op home 1440
  is een kaarttekst in drie kolommen, en de wijnkaart telt 1.531 DOM-elementen door de 220
  regels.
- Gerepareerd tijdens de controle: paginakopbeelden zonder width en height, rubrieken van de
  menukaart telden als secties zonder eigen ruimte (nu groepen binnen het vel).
- Met animaties aan: op elke pagina, 1440 en 390, komt alles onder de vouw in beeld bij het
  scrollen en blijft niets verborgen; geen scriptfouten. Het Tebi-paneel laadt.

## Open punten

1. Google-score en aantal bevestigen en de gedeelde reviewlink aanleveren.
2. Kaart en wijnkaart zijn van 28-09-2026; bevestigen vóór livegang, en doorgeven hoe vaak de
   kaart wisselt.
3. Foto's van Sander, Noud en Jaimy en van de chef, plus de naam van de chef.
4. Is er een aparte lunchkaart op vrijdag en zaterdag? Nu tonen we de dinerkaart.
5. Maximale groepsgrootte in Tebi en beleid voor grotere groepen en de chef's table.
6. Parkeeradvies (welke garage).
7. De gevelfoto in hogere resolutie (minimaal 2400 px breed) maakt de header op grote schermen
   scherper en kan dan ook lichter worden opgeslagen.
