# Boxing University Breda, nieuwe website

Erkende boksclub in Sportcomplex Jeugdland, Ulvenhout (gemeente Breda): jeugd, recreatief boksen zonder sparren, bokstraining en competition. Gebouwd op 5 november 2026 met de skill website-bouwen, zonder vragenronde (de opdrachtgever sliep en liet de keuzes aan mij).

## Bekijken

```bash
cd websites/boxinguniversity-website && node server.js
```

Daarna http://localhost:8471. In de app: preview `boxinguniversity-website` uit `.claude/launch.json`.

## Concept: de universiteit van het boksen

De club legt de naam zelf uit: "University staat voor kennisoverdracht. Boksen is geen dom krachtenspel, het is net als schaken." De slogan "Hier leer je écht boksen" is de kop van de site. Alles draait om leren, van eerste stoot tot eerste partij.

- **Signatuur, het gouden zegel:** een diplomastempel met de tekst "Hier leer je écht boksen, Boxing University Breda" rond vijf sterren (de sterren uit het embleem). Het zegel slaat bij binnenkomst neer als een stempel en de tekstring draait mee met het scrollen.
- **Certificaten:** de drie USP's als certificaten met een dubbele gouden lijst en een Romeins nummer (Veilig zonder machocultuur, Kennis uit de ring, De hele club is je team).
- **De leerlijn:** de vier richtingen (Jeugd, No Sparring, Bokstraining, Competition) aan een rood-wit ringtouw, met prijs en dagen.
- **Het ringplan:** de Olympische ring van 6,1 bij 6,1 meter van bovenaf, met maatvoering, die zichzelf tekent als je erbij scrolt. Staat op de pagina De club (op de home is de zaalsectie in ronde 2 geschrapt).
- **Docentenkaarten:** Marcel, Brian en Joey op kaarten met hun eigen vaardigheidsscores van de oude site; de kaart draait om (hover, tik of Enter) en laat het cv zien.
- **Campusleven:** Instagram-collage van 12 echte posts van @boksen_breda, elk met een link naar de post.
- Verder: live chip met de eerstvolgende training, weekrooster dat vandaag markeert, eerstvolgende wedstrijdsparring (8 november), route naar wedstrijdboksen, overstapregeling, mobiele actiebalk.

**Kleur:** zwart #0b0a0a, clubrood #a32627 (iets dieper dan het oude #b02b2c, zodat witte tekst op een rode knop 7,3:1 haalt), rood voor grote koppen op zwart #e2453f, goud uit het embleem #c9a14a en #e3c27a, alleen voor sterren, lijnen, nummers en het zegel. Wit #f4f4f2.
**Letters:** Alumni Sans (koppen, smal en krachtig zoals hun eigen posters) en Spline Sans (tekst), zelf gehost. Beide nog niet eerder in het archief gebruikt.
**Vorm:** bijna scherpe hoeken (2 px) overal, als tegenhanger van ronde sites.
**Logo:** het bestaande ovale embleem (hoge resolutie van de oude site) plus de naam als tekst, één component `logo()` in `_bouw/bouw.mjs`.

## Pagina's

index, aanbod, rooster, tarieven, trainers, wedstrijden, club, proefles, contact.

## Aanpassen

Alle teksten, het rooster, de prijzen, de trainers, de reviews en de Instagram-posts staan bovenin `_bouw/bouw.mjs`. Pas daar aan en draai:

```bash
node _bouw/bouw.mjs
```

CSS staat in `_bouw/site.css` (wordt met `_bouw/motion.css` samengevoegd tot `css/style.css`). Beeld: regels in `_bouw/beeld.txt`, omzetten met `zsh _bouw/beeld.sh`. Nieuwe Instagram-posts: zet de foto in `_bouw/insta/`, voeg een regel toe aan `beeld.txt` en aan de lijst `INSTA`.

## Proefweekplanner (voorbeeld, alleen de voorkant)

`proefles.html` met `js/proefles.js`: de vaste planner-opbouw, hier voor de gratis proefweek. Alle knoppen "Train een week gratis" wijzen ernaartoe.

1. Gegevens (voornaam, e-mail, mobiel niet verplicht, leeftijd, ervaring). Het account ontstaat hier, zonder wachtwoord. Wie "10 tot en met 14 jaar" kiest, krijgt Jeugd alvast aangevinkt.
2. Richting kiezen, daarna alleen de trainingen van díe richting in de komende twee weken. De tijden komen uit `ROOSTER` in `bouw.mjs`. De winterstop (24 december tot en met 3 januari) staat in `PLANNER.dicht`; zet daar ook andere vakanties in.
3. Bevestigen.
4. Mijn proefweek: ticket met de eerste training, agendabestand (.ics), route, verplaatsen, annuleren, wat je meeneemt en een voorbeeld van de vier automatische mails.

Eén proefweek per persoon: wie er een heeft, ziet in het menu "Mijn proefweek".

**Dit is alleen de voorkant.** Account en afspraak staan in `localStorage` van de browser, er gaan geen mails uit en de club ziet nog niets binnenkomen. Onderaan de planner staat daarom de regel "Voorbeeld"; die verdwijnt met `DEMO = false` in `bouw.mjs`. Om hem echt te maken is nodig: opslag en mails (aansluiten op `assets/mettafel-backend.js` uit de skill), een lijst voor de club met wie er komt, en opvolging bij niet komen. Tot dan is de proefweeklink van Pay n Plan het vangnet: die staat nog in `G.proef`.

Inschrijven en reserveren voor leden blijft via de Pay n Plan-app lopen. Overstap en sparring-aanmelding gaan per mail, vragen via WhatsApp.

## Uitrollen

Statisch: Vercel (`vercel.json` staat klaar) of elke andere host. De planner werkt nu zonder backend; de echte versie heeft een Node-host nodig.

## Beeld

Eigen beeld: galafoto's van 4 juli 2026, trainersfoto's, groepsfoto End of Season Party 2025, trainingsfoto's en het embleem, allemaal van de huidige site. Plus 12 Instagram-posts van @boksen_breda (opgehaald op 5 november 2026). Geen stockbeeld. De stock- en AI-beelden die op de oude site staan (onder meer een foto van Floyd Mayweather) zijn bewust niet gebruikt.

## Keuring

- `keuring.mjs --streng`: techniek, tekst en SEO 0 fouten. Twee titels ingekort, slotfoto onder 300 kB gebracht. Overgebleven waarschuwing "geen duidelijke knop in de hero" is vals alarm (de hero heeft twee knoppen; het script stopt bij het zegel-svg).
- Variatie: de accentkleur rood lijkt op 18 eerdere sites. Bewust: zwart, rood, wit en goud zijn opgelegd door de opdrachtgever. Het onderscheid zit in het concept (zegel, certificaten, ringplan, docentenkaarten), de smalle letter en de scherpe hoeken.
- Browser, op 1440 en 390 op alle acht pagina's: geen horizontale scroll, contrast schoon na reparatie. Gerepareerd: tekstlinks op licht vlak dieper rood, goud in het zegel lichter, achtergrond van de docentenkaarten, zegel op mobiel naar de hoek zodat het de tekst niet raakt. De resterende meldingen zijn decoratieve omlijnde nummers (verborgen voor schermlezers) en de bijschriften van de collage die pas bij hover verschijnen.

## Open punten

1. **Reviews:** de eerste vier (Yara Hakkens, Meta van Gils, Peter Molenda, Shania van Capelle) zijn echt en grammaticaal gepolijst. **Daan V., Lotte B. en Ricardo M. zijn voorbeeldreviews** op verzoek, zichtbaar gemarkeerd met "Voorbeeldreview". Vervang ze in de lijst `REVIEWS`. Er staat nog geen Google-score op de site: geef score en aantal door, dan zet ik ze in de topbalk en de reviewsectie.
2. **Telefoonnummer:** de site gebruikt 06 54 28 28 83 (footer en WhatsApp op de oude site). Instagram en de oude locatiepagina noemen 06 19 13 20 63. Welke is juist?
3. **Prijzen bevestigen:** jeugd €32,50, recreant €37,50, competition €42,50 per maand, €15 registratiekosten, keuring €20 per jaar.
4. **Rooster:** overgenomen van de site (seizoen 2026/2027). De oude pagina "boksen zonder sparren" noemde zaterdag 20.00; elders staat 11.00. Ik gebruik 11.00. Trainers per les staan nergens.
5. **Sluitingsdagen:** alleen de winterstop (24 december 2026 tot 4 januari 2027) staat erop; de andere data op de oude site lagen al in het verleden. Lever de vakantiedagen van 2027 aan.
6. **Wedstrijdsparring 8 november** is geweest en staat nu als "laatste editie" op de home en de wedstrijdpagina. Geef de volgende datum door, dan staat die er als eerstvolgende (zoek in `bouw.mjs` op "8 november").
7. **Joey's scores** (89, 89, 76) komen letterlijk van de oude site. Wil je ze tonen, aanpassen of weglaten?
8. **"De enige erkende boksclub in Breda"** is de eigen claim van de oude site. Graag bevestigen dat dit nog klopt.
9. **Kinderfoto's:** in de collage en bij Jeugd staan jeugdboksers (van jullie eigen Instagram en gala). Check of dat voor de site akkoord is.
10. **Instagram-volgers:** "2.000+" is gezien op 5 november 2026 (2.005).
11. **Downloads** (reglement, richtlijnen, gedragscode) linken nog naar de pdf's op de oude WordPress-site. Bij verhuizing de pdf's meenemen naar deze site.
12. **Planner echt maken:** zie het kopje Proefweekplanner. Tot dan komt er niets bij de club binnen.

## Ronde 2 (8 december 2026)

- De sectie "De zaal in Jeugdland" is van de homepage af. De praktische punten staan nu in een strook onder de vier richtingen: kleedkamers met douches, AED en EHBO, 100+ gratis parkeerplaatsen, 12 minuten fietsen. Dezelfde info staat ook op De club en in de veelgestelde vragen.
- Proefweekplanner gebouwd (zie boven).
- De wedstrijdsparring van 8 november stond nog als "eerstvolgend"; dat is nu "laatste editie".
- `js/motion.js` vervangen door de nieuwste uit de skill. Getest met animaties aan: op alle negen pagina's is na doorscrollen alles zichtbaar, op 1440 en 375 breed zonder horizontale scroll.
