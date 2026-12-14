# Barbu, nieuwe website

Frans restaurant, Vughterstraat 102, 's-Hertogenbosch. Nieuwe site ter vervanging van
barbudenbosch.nl (Squarespace).

## Concept

High-end, luxe en clean (wens opdrachtgever): overwegend wit, veel lucht, een elegante
displayletter (Marcellus) en goud spaarzaam als lijn en accent. De signatuur is de kaart-esthetiek:
fijne gouden kaders en stippellijnen naar de prijs, met Franse hoofdstuklabels (L'apéritif,
Le déjeuner, La carte). Grootste inhoudelijke verbetering: de menukaart én de volledige
wijnkaart staan nu als leesbare HTML online (op de oude site was de wijnkaart een afbeelding),
en elke pagina heeft eigen SEO (alle oude pagina's heetten "Barbu").

- Kleuren: wit #fdfdfb, bijna-zwart #14130f, goud #bfae57 (verlicht vanaf het originele
  #af9d46 zodat donkere tekst erop 7:1 haalt), donker goud #564a17 voor kleine tekst op licht.
- Typografie: Marcellus (display, sinds dec 2026) + Manrope (body), beide zelf gehost.
- Zeven pagina's: home, menukaart, wijnkaart, fruits de mer, theehuis & binnentuin,
  vacatures, contact.

## Ronde december 2026 (header, iconen, Guestplan op de site)

Op verzoek van de opdrachtgever:

- **Header over de volle breedte.** De foto van de binnentuin ligt nu achter de hele header,
  met de tekst links en hoog. De foto staat in één bestand: `assets/img/hero.webp`
  (2000 px breed) en `assets/img/hero-smal.webp` (telefoon). De foto uit de bijlage van de
  opdrachtgever is niet aangekomen; zodra die er is, vervang je alleen deze twee bestanden.
- **Titel op twee regels:** "Franse delicatessen / aan de Dieze" (keuze opdrachtgever,
  7 dec 2026; "Frans restaurant aan de Dieze" vond hij te basis). Past op twee regels tot
  360 px breed.
- **Iconen in een gouden ruit.** Elke bullet heeft een eigen icoon in een ruit met dubbele
  gouden lijn (`.ruit`): de dubbele lijn is de kaart-esthetiek van de site, de ruit knipoogt
  naar het pand De Vier Azen. Geen vinkjes meer. Nieuwe iconen: cloche, parasol, wijnglas,
  haard, schelp, vis, krab, kom, brood. Gebruikt in de header, bij "Goed om te weten", op
  Fruits de Mer (elk gerecht zijn eigen icoon), op contact en in het reserveerblok.
- **Guestplan op de site zelf**, zie hieronder.
- **Lettertype.** Cormorant Garamond met cursieve accentwoorden is vervangen door Marcellus,
  rechtop, met het accentwoord alleen in goud (feedback opdrachtgever: klassieke schreef met
  cursief oogt "AI-achtig"). Body blijft Manrope.
- Menu in één woord: "Theehuis & tuin" heet nu "Ruimtes".
- Koppen ingekort zodat ze op 390 breed op één regel staan: "Modern klassiek Frans",
  "Reserveer of bel ons".
- Hersteld: de gouden kaderlijn om de foto's was vierkant in plaats van even hoog als de
  foto; en op telefoon liep het blok "Goed om te weten" buiten het scherm.

## Verbeterronde 31-08-2026 (keuzes eigenaar)

- Statband onder de hero verwijderd: herhaalde alleen informatie die elders staat. De drie
  reserveermomenten (lunch, borrel, diner) staan nu direct onder de hero. Bewuste afwijking
  van de standaard-bewijsstrook; de bewijsregel (scores) zit al in de hero zelf.
- Topbalk toegevoegd: links de plaatsende zin, rechts sterren + "4,6 · 180 reviews" (Google,
  gezien 31-08-2026) en het klikbare telefoonnummer. Wit met gouden haarlijn; tekst in donker
  goud (#564a17) en inkt, alles 7:1. Op mobiel vervalt de zin, score en bellen blijven.
- Menukaart en wijnkaart per categorie inklapbaar met native details/summary (werkt zonder
  JavaScript, volledige inhoud blijft in de HTML, eerste categorie open). Een ankerlink naar
  een categorie opent hem via een klein scriptje.
- Scroll-choreografie: zie de visuele ronde van 09-09-2026 hieronder (vervangt de eerste opzet).
- Sprite opgeschoond (fashion-restanten weg), menukaart-icoon in de mobiele actiebalk is nu
  een kaartje in plaats van een kledinghanger. Geen WhatsApp-widget: reserveren loopt via
  Guestplan.

## Visuele ronde 09-09-2026: naar benchmarkniveau

Doel: het compositie- en motionniveau van de drie benchmarks (Kickstart, Bazen van de Ring,
maxrijschool.nl), vertaald naar high-end Frans. Reserveren blijft via Guestplan.

- Motionlaag: de eigen reveal-code is vervangen door de motion.css/motion.js van de skill,
  ingevouwen in css/style.css en js/main.js. Elke sectie zweeft bij het scrollen omhoog
  (28 px, 600 ms), rasters met stagger (70 ms per kind: momenten, reviews, praktisch-kaartjes,
  contactkaarten, en elke categorie van de menu- en wijnkaart). Fail-open: verbergen alleen
  achter html.js:not(.klaar), vier vangnetten, ?foto=1 zet alles statisch. Het oude vangnet
  toonde na 1,2 s alles (ook onder de vouw), waardoor de site statisch aanvoelde; het nieuwe
  grijpt alleen in als er echt iets mis is.
- Signatuur (de kaart-esthetiek): elk beeldkader is nu een SVG-rect die zich als gouden lijn
  om de foto tekent (1,3 s) zodra het blok in beeld komt; de foto ligt op een zwevend vlak
  (zachte schaduw 0 34px 80px op 16%, plus een trage zweefbeweging van 5 px). De gouden
  streep onder koppen tekent zich mee.
- Het ene scroll-gekoppelde effect: kader en foto drijven bij het scrollen uit elkaar
  (kader 32 px omhoog, foto 14 px omlaag over de doorgang, via --sectie-p). Consequent op
  hero, over-Barbu, praktisch, theehuis, binnentuin, rode boekje en fruits de mer.
  Geen sticky secties, geen muis-parallax, geen kantel: te druk voor dit merk.
- Hero: eyebrow, kop, drie gastvoordelen (elk een regel op 390), knoppen en bewijsregel
  komen 90 ms na elkaar op; de foto zoomt in 9 s licht uit (Ken Burns); over de linkerhoek
  van de foto hangt een menukaartje met twee echte menu-regels (lunch 29, zondag 41),
  stippellijn naar de prijs, dat zacht zweeft.
- Compositie: in elk tweeluik schuift de tekst als witte kaart met dubbele gouden lijn over
  de foto heen (desktop 3 rem in het beeld, mobiel over de onderrand). De drie momenten zijn
  menukaart-kaarten met een prijsregel (2 gangen 29, kroketjes 12, steak grillée 29) en
  een binnenkader; hover: 6 px omhoog, diepere schaduw, foto zoomt 4%.
- Witruimte: sectiepadding verlaagd naar clamp(3.25rem, 7vw, 7rem) (100 px op 1440, 52 op
  390); tweeluik-beelden op 5:4 (3:2 bij korte tekst) zodat beeld en tekst even hoog zijn;
  afstand tussen kaartcategorieen verkleind; hero-beeld 4:5 in plaats van 3:4.
- Mobiel: momenten, reviews en de vier praktisch-kaartjes zijn op 860 en smaller een
  scroll-snap-carrousel (82% breed, stukje van de volgende zichtbaar); desktop blijft raster.
  Reviews op desktop nu 3 x 2 raster in plaats van een rail; de pijlen tonen alleen mobiel.
- Tekst: hero-lead vervangen door drie bullets; "Modern Frans, met respect voor het
  klassieke" is "Klassiek Frans, met een moderne blik"; "Praktisch" is "Goed om te weten";
  praktisch-punten zijn vier kaartjes (dieetwensen, groepen, parkeren, openingstijden).
- Laadsnelheid: kaartbeelden naar 720 px breed (aperitif 162 naar 82 kB, gerecht 198 naar
  93 kB), hero-variant service-640.webp voor mobiel via srcset, preload van het herobeeld,
  theehuis naar 1000 px, ongebruikte bar.webp verwijderd. Alle beelden hebben width/height.
- Iconen toegevoegd aan de sprite: i-blad, i-groep, i-auto (Lucide-vormen, eigen lijndikte).

## Reserveringssysteem: Guestplan, nu op de site zelf

Het bestaande Guestplan-account van Barbu is overgenomen (accessKey
45c69080eb65704a204bc9474eec35ed8f8e5240), niet nagebouwd. Sinds december 2026 opent het
reserveerscherm op de site zelf in plaats van in een nieuw tabblad:

1. **Dialoog.** Elke reserveerknop (`data-reserveer`, door de generator gezet) opent een
   venster met het Guestplan-scherm van Barbu erin, met drie tabs: Diner, Lunch en Borrel.
   De knop bij de lunch opent meteen de lunch, enzovoort. Op telefoon is het venster
   schermvullend.
2. **Kader onderaan elke pagina** (desktop): het blok "Reserveer je tafel" toont hetzelfde
   scherm in een kader met gouden lijn. Het wordt pas geladen als de bezoeker erbij is.
   Op telefoon staat daar een knop die de dialoog opent.
3. **Directe link:** `barbudenbosch.nl/#reserveer` (of `#reserveer-lunch`,
   `#reserveer-borrel`) opent het venster meteen. Handig voor Instagram of Google.
4. **Vangnet:** elke knop blijft een gewone link naar het gehoste scherm. Zonder JavaScript,
   of als het venster niet opent, komt de gast daar gewoon uit. In elk kader staat ook
   "Open in een nieuw tabblad".

De deeplinks zijn die van de oude site: algemeen/diner (CZKbxRi0...), lunch (SnBtVFn0...),
borrel (L5pCVBg0...), Fruits de Mer (HWkXrY0...&mid=mIUngRVmUxIF). De zwevende Guestplan-knop
blijft bewust weg: die legde op telefoon een open paneel over de header. Getest: het scherm
laadt in het kader en in de dialoog, de tabs wisselen, en de knoppen openen het juiste moment.
Niet getest: een reservering helemaal afronden (dat zou een echte boeking bij Barbu plaatsen)
en een eventuele aanbetaling via Mollie binnen het kader; lukt dat laatste niet, dan is
"Open in een nieuw tabblad" de uitweg.

## Bouwen en draaien

- `node server.js` en open http://localhost:8108 (in .claude/launch.json als `barbu-website`).
- Pagina's genereren: `node _bouw/bouw.mjs` (vanuit de projectmap).
- Menukaart en wijnkaart aanpassen: `_bouw/kaart.json` (de kaart wisselt elke 5 a 6 weken,
  dus dit bestand is bewust simpel gehouden), daarna opnieuw bouwen.

## Bronnen en beeld

- Alle teksten, prijzen, gerechten en wijnen komen letterlijk van de huidige site;
  de wijnkaart is getranscribeerd uit de kaart-afbeeldingen (mei 2026).
- Reviews: verbatim van Google (4,6 bij 180), Tripadvisor (4,6 bij 25) en TheFork
  (9,1 bij 51), alle gezien 31-08-2026, met bronvermelding per review.
- Beeld: de professionele fotoserie van Rosa Dorsman (2026) plus eigen foto's van de
  huidige site, lokaal als webp. Logo: originele wit-op-transparant PNG.

## Bewust geschrapt of aangepast

- Verborgen seizoenspagina's (kerst, pasen, carnaval, aspergeweekend, oliebollen):
  verouderd of nog niet actueel (kerstmenu "wordt in oktober gecommuniceerd").
  Terug te zetten zodra actueel; de teksten staan in het bouwdossier.
- De oude afhaal-instructiepagina en de lege Squarespace-winkelwagen.
- PragmataPro (betaald font van de oude site) is vervangen door een eigen fontkeuze.

## Keuring

December 2026:
- keuring.mjs: 0 fouten. Eén waarschuwing: de accentkleur lijkt op die van eerdere sites
  (het goud is de huisstijl van Barbu, dus bewust zo gelaten).
- Gemeten op alle 7 pagina's, 390 en 1440 breed: geen horizontale scroll, headertitel op
  twee regels, alle andere koppen op één regel, bullets op één regel, geen kapotte beelden,
  contrast zonder problemen. Tijdens de controle gerepareerd: contacttitel die op 390 brak,
  te lichte tekst in het lege reserveerkader, de vierkante kaderlijn en het blok dat op
  telefoon buiten beeld liep.
- Bewuste afwijkingen (ongewijzigd): de menukaart- en wijnkaartpagina gebruiken een smallere
  leeskolom (820px), zoals een echte carte.

## Open punten voor de eigenaar

1. Woensdag: de footer van de oude site zegt 15.00, de contactpagina 16.00.
   15.00 aangehouden (stond ook zo op Google); graag bevestigen.
2. Kaart en wijnkaart zijn een momentopname (gezien 31-08-2026); de kaart wisselt elke
   5 a 6 weken, dus bijwerken via _bouw/kaart.json.
3. KvK- en btw-nummer stonden nergens op de oude site.
4. Cadeaubonnen: bij dit segment een gemiste kans; als de zaak ze verkoopt, graag doorgeven.
5. Fruits de Mer (26 september) staat prominent; na het evenement de banner en pagina
   vervangen door het volgende evenement.
6. Seizoenspagina's (kerst enz.) terugzetten zodra de menu's bekend zijn.
7. **Headerfoto.** De foto uit de bijlage is niet aangekomen; nu staat de binnentuin erin.
   Nieuwe foto: vervang `assets/img/hero.webp` en `assets/img/hero-smal.webp`.
8. **Fruits de Mer is voorbij** (26 september): pagina, menu-item en band op de homepage
   vervangen door het volgende evenement, of weghalen.
9. Aanbetaling via Guestplan (als Barbu die gebruikt) even testen binnen het kader.
