# Remy Bonjasky

Nieuwe site voor remybonjasky.com: Remy Bonjasky, The Flying Gentleman, drievoudig K-1 World Grand Prix-kampioen, spreker, trainer en oprichter van Bonjasky Academy. Zes pagina's, platte HTML/CSS/JS, één Node-bestand als server voor de preview en het boekingssysteem. Gebouwd 16 oktober 2026 met de website-bouwen-skill, op 19 oktober herzien (v2) na de feedbackronde, op 8 december (v3) na de tweede feedbackronde. Onderzoek en keuzes in `_bouw/dossier.md`.

## Het concept

**Kernbelofte:** drie keer wereldkampioen, nu in jouw hoek. Als spreker op je event, als trainer van je team (business workout, clinic, seminar, personal training, kinderfeestje), als hoofdtrainer van Bonjasky Academy en als corner coach in de workout-app.

**Het ene idee: de hoek.** Een kampioen heeft een hoek, nu staat hij in die van jou. Remy spreekt in de ik-vorm. Signatuur: **Remy in drie rollen** (de hero wisselt elke zes seconden met een langzame zoom tussen de ondernemer in pak, de kampioen in actie en de spreker op het podium; de bezoeker kiest zelf met de drie knoppen rechtsonder) en **de touwen** (drie lijnen in rood en wit die zich bij elke sectiekop van links naar rechts spannen, als de touwen van de ring). Daaromheen: de kop in drie regels met het rood op één regel, vier beloftes met merk-iconen, tellers voor de titels, filmstroken die tegen elkaar in schuiven, en foto's die **kleur krijgen bij het scrollen** (`.kleurt` met `data-sectie-p`, in het verhaal op de homepage en op de verhaalpagina).

**Nieuw in v2:** de socials-collage (Instagram-tegels uit eigen beeld en YouTube-thumbnails met titel, klik opent de video; links naar @remybonjasky en het YouTube-kanaal), de app-sectie met drie echte schermen in telefoonkaders, de belangrijkste functies en directe knoppen naar de App Store en Google Play, format-kaarten met icoonvlak, duurbadge en volgnummer, en een rijkere verhaalpagina (actiefoto's, erelijst, drie video's, na de ring).

**Kleur:** zwart `#070708` (dominant), met `#121214` en `#1c1c1f` als vlakken, wit `#f4f3f1` voor één lichte sectie (app en boek), rood `#e10600` als decor, `#b00400` voor knoppen met witte tekst (7,3:1), `#ff8a80` voor rood als tekst op zwart (8,8:1) en `#9a0400` op licht. Precies zwart, wit en rood, zoals gevraagd.

**Typografie:** Bebas Neue (koppen, kapitalen, letterspacing +0,02em) en Epilogue 300-700 (body), zelf gehost. Beide nieuw in het archief. Knoppen en badges hebben een afgesneden hoek (hoekvlag).

**Nieuw in v3 (8 december):**
- **Reveal-bug opgelost.** Zeven blokken hadden `data-stagger` zonder `data-rev` op dezelfde ouder (tellers, app-punten, logoband, tijdlijn, video's). De kinderen bleven dan op opacity 0 staan, waardoor "Elke rep telt" en "Sprak eerder voor" half leeg leken. Regel: `data-stagger` altijd samen met `data-rev`.
- **Het verhaal in het kort (home)** opnieuw opgezet als `.verhaalblok`: de foto vult de volledige kolomhoogte, rechts de tekst met vier compacte tellers en de drie wereldtitels als mijlpalen (2003, 2004, 2008) met jaartal in rood, plus twee knoppen. Geen witruimte meer.
- **Sprak eerder voor** als `.referentieraster`: kop "Van bankzaal tot kleedkamer", de vijf opdrachtgevers als tegels, drie rollen (Glory, Cupra, Jeugdfonds) met merk-iconen, en de quote groot over de volle hoogte van de rechterkolom.
- **Zo train je met mij (app)** als `.app-raster`: zes functietegels met icoon en rode onderstreep bij hover naast drie telefoons met gloed.
- **Abonnementen** opnieuw vormgegeven: drie gelijke witte kaarten (label, looptijd, grote prijs per maand, totaal en voordeel, vier vinkjes, knop), de middelste donker en iets omhoog als "Meest gekozen". Totalen: 6 x 9,99 = 59,94 (33% voordeel), 12 x 8,25 = 99,00 (45% voordeel) ten opzichte van 14,95 per maand.
- **Vertel ons wat je organiseert (boeken)**: links drie genummerde stappen (invullen, team belt, datum vast) en een mailkaartje naar pa@remybonjasky.com, rechts het formulier als kaart (`.formkaart`) met kop "Boek Remy" en rustigere keuzetegels. Het contactformulier kreeg dezelfde kaart.

## Pagina's

| Bestand | Doel |
|---|---|
| `index.html` | hero in drie rollen, titelband, de vier hoeken, het verhaal kort met tellers en kleurende foto, drie formats, filmstroken, Academy, app met schermen en winkelknoppen, socials-collage, referenties, slotband |
| `verhaal.html` | levensverhaal in de ik-vorm, erelijst als tijdlijn (1995 tot 2022), drie video's (klik laadt YouTube), trainer, ondernemer en ambassadeur |
| `boeken.html` | zes formats met icoon, duur en nummer (keynote, business workout, clinic, personal training, kinderfeestje, samenwerkingen) en het aanvraagformulier (powered by Mettafel) |
| `academy.html` | Almere en Hilversum met adressen, tijden en proefles-links, Champsprogram, tarieven Almere, Raw Diamonds, team |
| `app.html` | de workout-app: winkelknoppen in de kop, functies met drie schermen, vier schermen op een rij, drie Stripe-abonnementen, het kinderboek, de shop |
| `contact.html` | contactformulier, alle adressen en kanalen, vragen (FAQPage-JSON-LD) |

Pagina's worden gegenereerd uit `_bouw/sjabloon.html` en `_bouw/paginas/*.html`:

```bash
node websites/bonjasky-website/_bouw/bouw.mjs
```

## Het boekingssysteem

`server.js` (basis: `mettafel-backend.js`) serveert de site en twee API's: `POST /api/boeking` (format, naam, organisatie, telefoon, e-mail, datum, aantal, bericht; statussen nieuw, contact gehad, offerte gestuurd, geboekt, afgerond, geannuleerd) en `POST /api/aanvraag` (contactformulier). Beheerpagina op `/beheer?token=...` (standaard `bonjasky`). Zet in productie `BEHEER_TOKEN` en optioneel `MELDING_URL` (webhook naar bijvoorbeeld pa@remybonjasky.com via n8n of Zapier). Fail-open: zonder JavaScript posten de formulieren gewoon naar de API. De dode privéles-link van de oude site is hiermee vervangen.

## Beeld

Alle foto's komen van remybonjasky.com en bonjaskyacademy.com (48 stuks, originelen in `_bouw/site-oud/`), omgezet naar webp in 1800 en 900 px, plus twee aangeleverde foto's (`_bouw/bijlage/`): de zwart-witte actiefoto in de ring (`remy-actie`) en de keynote-foto (`remy-keynote`). Hero: LABFRESH (pak), actie en keynote. Verder de studio-serie van de app, de spreker-foto's, Glory en Men's Health, de Academy-interieurs en Champsday. De zeven app-schermen (`assets/img/app/scherm-1..7.webp`) zijn de aangeleverde screenshots uit de App Store. **De gebruiker controleert de rechten zelf en vervangt waar nodig**, zoals afgesproken. Stock (Pexels, `_bouw/stock/bronnen.md`) is binnengehaald maar niet nodig geweest. Videothumbnails komen van YouTube (lokaal in `assets/img/video/`, ids uit de RSS-feed van het kanaal). Favicon en OG-beeld zijn zelf gemaakt (RB-monogram, zwart-wit portret met rode balk).

App-links: App Store `apps.apple.com/nl/app/remy-bonjasky/id6754095500`, Google Play `com.fittarbv.remy` (Fittar B.V.).

## Draaien en uitrollen

```bash
node websites/bonjasky-website/server.js
```

Dan http://localhost:8211 (beheer: http://localhost:8211/beheer?token=bonjasky). Geregistreerd in `.claude/launch.json` als `bonjasky-website`. Uitrollen op een Node-host (Railway, Render, Fly, VPS) met `PORT`, `BEHEER_TOKEN` en eventueel `MELDING_URL`; houd `_data/` tussen deploys. Alleen statisch op Vercel kan ook (`vercel.json` staat klaar), dan werken de formulieren niet en moet de knop naar `mailto:pa@remybonjasky.com`.

## Keuring

`keuring.mjs` (v2, 19 oktober): 0 fouten. Waarschuwingen die bewust blijven: geen JSON-LD op verhaal (Person-data staat op de homepage, Service op boeken, SportsActivityLocation op academy, MobileApplication op app, FAQPage op contact); de hero-knopcheck herkent de knop niet; beelden rond 300 kB (hero-formaat). In de browser op 1440 en 390 gemeten met `contrast.js` en `meten.js` op alle zes pagina's: geen contrastmeldingen behalve de decoratieve reuzenwoorden en volgnummers (opacity, aria-hidden), geen horizontale scroll, alle koppen op hoogstens twee regels (de hero op drie, zoals gevraagd), tikdoelen op mobiel minimaal 44 px, de hero past op 1440 x 900 in beeld. Mobiel nagekeken: hero-bullets, rolknoppen, telefoons en collage (twee kolommen, de laatste drie tegels verborgen). Het formulier is getest tot en met de bevestiging en de beheerpagina; testdata opgeruimd.

Keuring v3 (8 december): 0 fouten, 4 waarschuwingen (dezelfde als v2). Nagekeken in headless Chrome via file:// op 1440 en in een 390-iframe (de gebruiker vroeg geen localhost te openen): verhaal, app-punten, abonnementen, aanvraag en referenties staan vol en zonder witruimte; iconen uit de sprite renderen niet in die file://-modus, in de browser wel.

## Live

Statisch op GitHub Pages: https://tinasheplmn-dev.github.io/sites/bonjasky/ (via `~/sites-deploy/publiceer.sh bonjasky`). Daar draait geen server, dus de formulieren posten niet; voor een werkende aanvraag moet `server.js` op een Node-host draaien.

## Open punten

1. **Record.** De site toont 109 gevechten, 99 overwinningen, 52 knock-outs en 10 nederlagen, overgenomen van remybonjasky.com. Wikipedia noemt andere cijfers (98 gevechten, 78 gewonnen, tabel incompleet). Laat Remy's team de juiste cijfers bevestigen; ze staan in `_bouw/paginas/index.html` en `verhaal.html`.
2. **Prijzen** van keynote, clinic, business workout, personal training en kinderfeestje staan nergens; de site zegt "op aanvraag".
3. **Telefoonnummer, postadres en KvK** van Remy's eigen bedrijf ontbreken; nu alleen de mailadressen en de Academy-nummers.
4. **Beeldrechten** controleren (zie Beeld).
5. **Openingstijden Almere op zaterdag**: de footer van bonjaskyacademy.com zegt 13.30, de roosterpagina 14.00. De site houdt 13.30 aan.
6. **Lesrooster Academy**: niet uitleesbaar (Virtuagym uit de lucht, Gymly vraagt JavaScript); de site linkt naar de Academy voor het rooster.
7. **Instagram-tegels** in de collage zijn eigen foto's die naar het Instagram-profiel linken; een echte feed vraagt de Instagram Graph API met een token van Remy's account. De YouTube-titels zijn uit de feed overgenomen en ingekort.
8. **Ik-vorm**: alle teksten spreken nu als Remy zelf; laat zijn team de citaten en het verhaal nalezen.
