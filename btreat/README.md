# BTREAT, nieuwe website (one-pager met eigen boekingssysteem + cadeaupagina)

Feetials, store en beauty essentials. Snellestraat 7, 's-Hertogenbosch.
Nieuwe site ter vervanging van btreat.nl (WordPress/Salient plus Salonized).

## Concept (herbouw 07-12-2026)

One-pager met ankernavigatie plus een eigen cadeaupagina. Licht, fris, zacht en crème.

- **Signatuur: de nagel.** Elk icoon staat in een boogvormpje (rond van boven, recht van
  onder, de vorm van een verzorgde nagel). Dezelfde boog komt terug in de fotovensters
  (USP-kaarten, portret van Babette, cadeaupagina). Kaarten hebben een zachte
  verloop-omlijning van zand naar karamel.
- **Typografie:** Tenor Sans (display, zelf gehost) plus Inter. Geen schreefletter en geen
  cursieve accentwoorden meer: het accentwoord krijgt alleen de karamelkleur (feedback van
  7 dec 2026: schreef met cursief oogt "AI-achtig"). Prata is vervallen.
- **Kleuren:** crème #fdfbf6, zacht crème #f6efe4, zand #e6dccd, warm donker #2a221b,
  logo-bruinrood #330a0a, karamel #6f4427 als knopkleur (7,6:1 met wit).
- **Iconen:** eigen set in `assets/iconen.svg` (dunne ronde lijn). Geen vinkjes als bullet:
  elk punt heeft zijn eigen teken (hart: persoonlijke zorg, voetafdruk: jouw voeten,
  prijskaartje: prijs vooraf, agenda: online een tijd kiezen, enzovoort).

Volgorde van de homepage:

1. Topbalk en header (ongewijzigd van opzet; menu-item "De Feetial" erbij).
2. **Hero, full-bleed.** Het portret van Babette staat over de volle hoogte tegen de
   rechterrand en loopt vloeiend over in het crème (masker op de linkerrand van de foto).
   Kop op twee regels ("Jouw selfcare, / mijn expertise", keuze eigenaar), vier bullets met
   eigen iconen, grote knoppen (64 px), en twee chips: de Google-score en een live
   openstatus ("Nu open tot 18.00 uur", anders wanneer de salon weer opengaat). Mobiel: het
   portret bovenaan over de volle breedte, de tekst schuift er zacht overheen.
3. **Waarom BTREAT:** drie kaarten met een boogvenster (eigen foto's van Babette en van de
   voeten, plus één sfeerfoto), elk met een eigen icoon op de rand van de foto.
4. **Zo verloopt je Feetial:** het ritueel als drie fotokaarten met een nummer (voetbad,
   peeling, moisturizer), verbonden met een stippellijn. De getekende lijn van de vorige
   versie is weg (geen getekende animaties meer).
5. **Boek je Feetial:** het nieuwe boekingssysteem, zie hieronder.
6. **Maak kennis met Babette:** portret in een boog, quote-kaart, drie feiten met icoon.
7. **Dit zeggen klanten:** één uitgelichte review groot en donker, twee kaarten ernaast,
   Google-bronicoon per review en een scorebord. Het aantal reviews staat bewust nergens in
   zichtbare tekst (zeven is te weinig om mee te pronken); in de JSON-LD staat het wel.
8. **Merken in de boutique:** vier merkkaarten.
9. **Goed om te weten:** veelgestelde vragen naast een hulpkaart met appknop.
10. Footer met de uitnodiging "Tijd voor jouw moment".

Extra: zwevende WhatsApp-knop rechtsonder met een klein kaartje (desktop en tablet; op
mobiel doet de actiebalk onderaan dat werk).

Motion: de standaardset uit `css/motion.css` (secties zweven omhoog met stagger,
hero-opening, zwevende quote-kaart, hover op alles wat klikbaar is) en als scroll-gekoppeld
effect het portret van Babette dat in zijn boog meeademt (P12). Alles fail-open.

## Boekingssysteem, powered by Mettafel (geheel herbouwd op 07-12-2026)

Eigen systeem, geen Salonized. Drie stappen in `#boeken`, met rechts een afsprakenkaart die
zich vult terwijl je kiest (behandeling, extra, dag en tijd, duur, totaal; met een
scheurrand boven het totaal). Op mobiel is dat een vaste balk onderaan.

1. **Behandeling.** Vier tabbladen (Feetials, Feetial + Coat, Coat en verwijderen, Relax);
   alleen het eerste staat open. Elke behandeling is een kaart met naam, toelichting, duur
   en prijs. Dit is tegelijk de prijslijst van de site. Daaronder verschijnen na de keuze de
   **extra's** (Wax Toes, gelcolor of BIAB verwijderen vooraf): aanvinken telt duur en prijs
   op. De add-ons zijn dus geen losse behandelingen meer.
2. **Dag en tijd.** Een kalender met alleen de dagen dat de salon open is (di t/m za), vier
   weken vooruit. Na de dagkeuze de vrije starttijden, gegroepeerd in ochtend en middag,
   berekend op de totale duur inclusief extra's. Bezette tijden komen van de server.
   Vandaag boeken kan tot een half uur van tevoren.
3. **Gegevens.** Naam, telefoon, e-mail, opmerking. Daarna de bevestiging met
   boekingsnummer (A-2026-0001), een knop **Zet in je agenda** (.ics-bestand) en de route.

Fail-open: zonder JavaScript staan de vier groepen onder elkaar als gewone prijslijst met
een bel- en appknop erboven. Kan de agenda niet worden opgehaald, dan toont de site alle
tijden met een melding; de server weigert een dubbele boeking alsnog (409) en de site stuurt
de bezoeker dan terug naar de tijden.

**Demomodus:** `js/demo-api.js` vangt de api-aanroepen op als er geen server draait (zoals
op GitHub Pages). Boeken en de cadeaubon zijn dan gewoon te proberen; de gegevens blijven
in de browser van de bezoeker. Met `server.js` erbij gaat alles naar de echte backend.

Getest op 07-12-2026 in de browser: keuze met extra (65 min, 99 euro), kalender, tijden,
validatie van de velden, boeking 201 met nummer, dubbele boeking 409, agenda-download.

Techniek (`server.js`, kopie van `assets/mettafel-backend.js` uit de skill):

- `POST /api/boeking` met JSON `{naam, telefoon, email, opmerking, behandeling, behandeling_id,
  duur, prijs, datum, tijd}`. Verplicht: naam, telefoon, behandeling, datum, tijd. Statussen:
  nieuw, bevestigd, afgerond, geannuleerd.
- `GET /api/beschikbaar?datum=JJJJ-MM-DD`: publiek, geeft alleen `[{tijd, duur}]` van de bezette
  sloten terug, nooit persoonsgegevens.
- `GET /api/boeking?token=...` lijst, `POST /api/boeking/<id>/status?token=...` status wijzigen.
- `GET /beheer?token=...`: beheerpagina met tabs per soort (Boekingen en Cadeaubonnen). Bij boeking
  per regel behandeling, datum, tijd en duur, met dagfilter (Alles, Vandaag, Komende 7 dagen, of een
  datum kiezen); bij cadeaubon bedrag, van, voor, boodschap en e-mail. Nieuwe inzendingen krijgen een
  rode rand. Vernieuwt elke 30 seconden.
- Opslag in `_data/boeking.json` en `_data/cadeaubon.json` (staan niet in git; maak een back-up bij verhuizen).
- Cadeaubon (sinds 12-09-2026): eigen bestelflow op de eigen pagina `cadeau.html` (korte, warme
  opbouw: kop, één zin, de flow, de bel- en appknop als vangnet; eigen title, meta description,
  canonical en WebPage-JSON-LD, staat in de sitemap). Zelfde backend als het boeken; `js/cadeau.js`
  wordt alleen op cadeau.html geladen, index.html laadt hem niet meer.
  Soort `cadeaubon` (prefix C, verplicht bedrag/van/voor/email, statussen nieuw, betaald, verstuurd,
  geannuleerd). `POST /api/cadeaubon` met JSON `{bedrag, van, voor, boodschap, email}`; bedrag moet
  tussen 10 en 150 euro liggen (anders 400 in gewone taal). De bezoeker kiest een bedrag (chips
  25/50/75/100 of een vrij bedrag), van en voor wie, een optionele boodschap en het e-mailadres waar
  de bon naartoe mag. Bevestiging met bonnummer (C-2026-xxxx): Babette maakt de bon op en stuurt hem
  naar het opgegeven e-mailadres, betalen in de winkel of op afspraak (exacte afhandeling nog te
  bevestigen door de eigenaar). Subtiel "Cadeaubonnen powered by Mettafel". Zonder JavaScript blijft
  een nette tekst met de bel- en appknop staan (CADEAU_HREF naar WhatsApp).

Getest met curl (09-09-2026): geldige boeking 201 met nummer, ontbrekend veld 400 met veldnaam,
overlappende tijd 409, ongeldige tijd 400, `/api/beschikbaar` toont het bezette slot en laat het
vrij na annuleren, lijst zonder token 401 en met token 200, `/beheer` laadt, `/_data/` en
`/_bouw/` zijn afgeschermd.

## Bouwen en draaien

- `node server.js` en open http://localhost:8109 (in .claude/launch.json als `btreat-website`).
  Beheer: http://localhost:8109/beheer?token=mettafel (standaardwachtwoord, alleen lokaal).
- Pagina's genereren: bewerk `_bouw/paginas/index.html`, `_bouw/paginas/cadeau.html` of
  `_bouw/bouw.mjs` en draai `node _bouw/bouw.mjs` (schrijft ook sitemap.xml).
  Nooit de output-HTML rechtstreeks bewerken.
- Prijzen, duur of openingstijden aanpassen: bovenin `_bouw/bouw.mjs` (`BEHANDELINGEN` en
  `OPENING`), daarna opnieuw bouwen. Stap 1 van het boeken (de prijslijst) en de tijdsloten
  volgen vanzelf.
- Controle: `node ~/.claude/skills/website-bouwen/scripts/controle.mjs websites/btreat-website`.

## Uitrollen

De site heeft een Node-host nodig (Railway, Render, Fly.io of een VPS), geen puur statische host:
`server.js` bedient de pagina's én de boekingsroutes. Vercel werkt dus niet voor het boeken.

1. Zet de map op de host en start met `node server.js` (Node 18 of hoger, geen npm install nodig).
2. Omgevingsvariabelen:
   - `PORT`: de poort die de host geeft (standaard 8109).
   - `BEHEER_TOKEN`: verplicht. Het wachtwoord van de beheerpagina en de API-lijst. Kies iets
     lang en willekeurigs; zonder deze variabele staat het standaardwachtwoord `mettafel` aan.
   - `MELDING_URL` (optioneel): een webhook-URL (Zapier, Make, n8n, Slack) die bij elke nieuwe
     boeking een JSON-bericht krijgt `{bedrijf, soort, item}`. Zonder deze variabele werkt alles,
     alleen zonder push-melding; Babette kijkt dan op /beheer.
3. Zorg dat `_data/` op een persistente schijf staat (volume), anders verdwijnen boekingen bij een
   herstart of nieuwe deploy.
4. Geef Babette de link `https://btreat.nl/beheer` en het wachtwoord.

## Oude URL's

feetials.html, founder.html en contact.html bestaan nog als kleine doorverwijspagina's
(meta refresh + knop) naar de juiste sectie-ankers (`#boeken`, `#babette`, `#contact`), zodat
oude links niet breken. Ze staan op noindex en bewust niet in de sitemap; de
controle-waarschuwingen daarover zijn bedoeld. Het anker `#behandelingen` van de vervallen
prijslijst bestaat nog als leeg element boven `#boeken`.

## Bronnen en beeld

- Teksten: de huidige site (volledig uitgelezen), founderdeel grotendeels verbatim.
- Prijzen en duur: uit de Salonized-API van de zaak (gezien 31-08-2026).
- Reviews: aangeleverd door de opdrachtgever; komen overeen met de echte Google-reviews
  (profiel: 5,0 bij 7 reviews, gezien 31-08-2026).
- Beeld: logo-SVG, founderportret (twee crops: 4:5 voor de hero, 1:1 voor de foundersectie),
  behandelfoto (4:5) en merkbeelden van de huidige site, lokaal als webp met srcset op maat.

## Bewust geschrapt

- Salonized: widget, links en cadeaubon-koppeling. Vervangen door het eigen systeem.
- BLOTT: pagina, menu-item en boekcategorie (wens opdrachtgever).
- De band met het grote merkwoord "Feetial" (eigenaar vond hem niet mooi).
- Het mailto-contactformulier van de eerste versie.

## Stockbeeld

Drie foto's bij het ritueel en twee sfeerfoto's komen van Unsplash; bronnen in
`_bouw/stock/bronnen.md`. Ze vervangen door eigen foto's kan door hetzelfde bestand te
overschrijven in `assets/img/stock/`.

## Keuring (07-12-2026)

- `keuring.mjs`: 0 fouten. De waarschuwingen horen bij de drie doorverwijspagina's (bewust
  zonder og:image, JSON-LD en sitemapvermelding).
- In de browser op 1440 en 390: contrast schoon (alles minimaal 7:1), alle sectiekoppen op
  één regel en de hero-kop op twee, elke bullet op één regel, geen horizontale scroll,
  tikdoelen minimaal 44 px op mobiel. Reveals gecontroleerd met de animaties aan.
- Gerepareerd tijdens de controle: het boekingspaneel liep op mobiel buiten de kaart
  (min-width), de extra-rij in de afsprakenkaart bleef zichtbaar zonder extra, de maandkop
  van de kalender, de volgorde binnen een behandelkaart met label.

## Open punten voor de eigenaar

1. Bevestigingstermijn: hoe snel bevestigt Babette een online boeking? Nu staat er "persoonlijk,
   per telefoon of e-mail" zonder termijn.
2. Minimale aanlooptijd: nu kan iemand tot 30 minuten voor sluitingstijd nog voor vandaag boeken
   (alleen tijden die nog niet voorbij zijn). Wil Babette bijvoorbeeld minimaal een dag vooruit,
   dan is dat één regel in `js/boeken.js` (`bouwDagen`).
3. Feestdagen: de kalender biedt elke open weekdag aan, dus ook eerste kerstdag of
   nieuwjaarsdag als die op di t/m za valt. Sluitingsdagen kunnen als lijst in
   `_bouw/bouw.mjs` worden toegevoegd zodra Babette ze doorgeeft.
4. E-mail naar de klant bij bevestiging is nog niet geautomatiseerd (geen mail-API gekozen);
   `MELDING_URL` geeft wel een melding aan Babette.
5. Eigen foto's van de salon en van de behandeling gewenst; nu staan er bij het ritueel
   en op twee sfeerplekken stockfoto's (zie Stockbeeld).
6. KvK- en btw-nummer stonden niet op de oude site; aanleveren voor de footer is netjes.
7. Maandag en zondag zijn als gesloten aangenomen; bevestigen. Wijzigen kan in `OPENING`.
8. Hygiene, sterilisatie en eventuele diploma's: sterk vertrouwenspunt, graag aanleveren.
9. WhatsApp aangenomen op 06 31 54 08 48.
10. De prijzen komen uit Salonized (gezien 31-08-2026); check of ze actueel zijn.
