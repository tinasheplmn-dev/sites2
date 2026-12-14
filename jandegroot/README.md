# Banketbakkerij Jan de Groot: bosschebollen.nl

Statische website (zes pagina's) voor de specialist in de echte Bossche bol,
Stationsweg 24, 's-Hertogenbosch. Herbouwd met de website-bouwen-skill: nieuw
design, zelfde inhoud.

## Concept: "De laag"

Een Bossche bol bestaat uit drie lagen: soes, room, chocolade. Het hele design
werkt met die gedachte.

- **Signatuur: de druip.** Een chocoladerand die onder elke sectie hangt en de
  volgende sectie in "loopt". Bij binnenkomst rekt hij uit. Zijn kleur is de
  kleur van de sectie waarin hij staat (`.druip--donker`, `--licht`, `--tweede`).
- **Full-bleed hero** op de homepage met de bakkersfoto, donker verloop en de
  kernbelofte. Subpagina's hebben een kleinere full-bleed band.
- **Branded iconografie.** Eigen iconenset in `assets/iconen.svg` (één sprite,
  `currentColor`, lijnstijl met een bolletje als achtergrond). Het merkteken is
  een bol met roze onderstreping.
- **Typografie:** Bodoni Moda (koppen, cursief voor het accent) en Hanken
  Grotesk (lopende tekst).
- **Palet:** papier, room, chocolade (`#1f0e06` tot `#3a1d0e`) en merkroze
  (`#8f0f57` voor knoppen, `#f08cc0` als accent op donker). Afgeleid van de
  bestaande huisstijl, met betere contrasten.
- **Motion, zacht:** woord-voor-woord koppen, reveals, een sticky
  laag-voor-laag-stap op de bol-pagina, en een openingsstatus die live meeloopt.
  Zonder JavaScript of met `prefers-reduced-motion` is alles gewoon zichtbaar.

## Pagina's

| Pagina | Bestand | Inhoud |
| --- | --- | --- |
| Home | `index.html` | Hero, het origineel, drie lagen, drie redenen, vitrine, lunchroom, reviews, bezoek |
| De Bossche Bol | `bossche-bol.html` | Sticky "laag voor laag", vier manieren om hem te eten, meenemen |
| Assortiment | `assortiment.html` | Bossche bol, Bossche Kus, Likorette, taarten en banket |
| Lunchroom & High Tea | `lunchroom.html` | Lunchproeverij, high tea, reserveringsformulier |
| Bezoek ons | `bezoek.html` | Route in drie stappen, openingstijden met "vandaag", praktisch |
| Contact | `contact.html` | Contactgegevens, formulier, vacature-regel |

## Gemaakte keuzes (met het alternatief)

- **Uitspraak "je", niet "u".** De oude site sprak "u" aan. Gekozen: "je",
  omdat het past bij een warme, toegankelijke merkstem. Alternatief: "u" terug
  zetten in de teksten (zoek op "je" en "jouw").
- **Geen getekende illustraties.** De oude SVG-scènes (skyline, kaart,
  doorsnede, bakkersklok) zijn verwijderd. Alternatief: terugzetten als
  decoratie, maar dan niet als blikvanger.
- **Bezoek-route typografisch.** De kaart-illustratie is vervangen door drie
  stappen met iconen. Alternatief: een echte kaart (Leaflet of OpenStreetMap
  embed) als de eigenaar dat wil.
- **Bodoni Moda + Hanken Grotesk** in plaats van Fraunces + Instrument Sans,
  zodat de site visueel duidelijk anders is dan de oude.
- **Drie reviews groot, acht als losse quotes.** Alleen positieve reviews uit de
  bron, grammatica licht aangepast waar nodig. Google-reviewlink voor de rest.
- **Formulieren via mailto.** De site heeft geen server, dus het formulier opent
  een voorgevuld e-mailbericht. Alternatief: een formulierdienst (Formspree,
  Netlify Forms) of het eigen Mettafel-systeem, zodra de eigenaar dat wil.
- **Eigen design voor de lunchroom-kaart** (`.bordkaart`) in plaats van een
  lijst, zodat de menu-achtige tabel de lunchroom-sectie draagt.

## Gebruikte bronnen

Adres, uren, telefoon, e-mail, betaalwijze, reviewscore en de tekst zijn
overgenomen uit de bestaande bosschebollen.nl-pagina's en de briefing:

- Di–wo en vr 08:00–18:00, do 08:00–21:00, za 08:00–17:00, zo en ma gesloten.
- Alleen pin, contant betalen niet mogelijk.
- 100 plaatsen over twee verdiepingen.
- Lunchproeverij 12:30–15:00 op reservering; high tea op reservering.
- Opgericht 1938, ±50 medewerkers (uit de briefing).
- Google-score 4,7 met 6.235+ reviews.

Beeld: `assets/bakkerij-verse-bollen.jpg` (bakker met een plaat bollen) en
`assets/winkel-stationsweg.webp` (de monumentale pui). Beide komen van de
bestaande site. Geen stockfoto's gebruikt.

## Draaien

```bash
node server.js        # http://localhost:8052
```

Of via de launch-config `jandegroot-website` (poort 8052). De site is volledig
statisch: geen build-stap, geen dependencies.

## Uitrollen

Upload de hele map, zonder `server.js` (dat is alleen lokale preview), naar een
statische host. `vercel.json` zet `cleanUrls` aan, zodat `/bezoek` werkt zonder
`.html`. Het sitemap-domein staat op `https://www.bosschebollen.nl/`; pas dat
aan als de site op een ander adres komt.

## Open punten (de eigenaar bevestigt of levert aan)

- **Productfoto's ontbreken.** Er is nu één bakkersfoto en één winkelfoto. Eigen
  foto's van de bol (macro), de Bossche Kus, de Likorette en het lunchroom-
  interieur maken de site sterker.
- **Prijzen** zijn bewust niet genoemd, omdat ze niet openbaar zijn.
- **Verzending.** De site meldt dat bollen in dozen mee naar huis gaan. Er is
  geen verzending gevonden. Klopt dat?
- **Tegenstrijdigheid in de lunchroom-tijden.** De bron zegt "dagelijks 12:30 –
  15:00" en tegelijk "zo en ma gesloten". Nu staat er "op openingsdagen, za en
  vakanties in overleg". Bevestig de juiste tijden.
- **Productteksten controleren.** De beschrijvingen van de Bossche Kus (vulling,
  brandewijn, hazelnoot) en de Likorette, en de zin over op bestelling
  (mini's, super-bollen, taarten), zijn overgenomen van de oude site. Controleer
  ze op juistheid.
- **Google-reviewlink.** De links gaan naar de zoekpagina voor de zaak. Zet
  daar de exacte Google Business-link in zodra die bekend is.
- **Reviewnamen** ontbreken in de bron. De quotes staan zonder naam ("Google-review").
- **Vacature-zin** ("We zoeken regelmatig versterking") komt uit de oude site.
  Bevestig dat die nog klopt.
- **Lettertypen zelf hosten.** Nu via Google Fonts. Voor de AVG en snelheid kan
  dat naar `assets/fonts/`.
- **Beeld optimaliseren.** De winkelfoto is 1200 px breed. Voor scherpe weergave
  op grote schermen is een grotere versie beter.
- **`js/marmer-hero.js` verwijderen.** Het bestand is van de vorige versie en
  wordt niet meer geladen.
