# Boxing Breda, nieuwe website

Boksen, circuittraining, kickboksen en yoga in de buitenlucht, in de Sporttuin Breda (Markkade 50). Gebouwd op 5 november 2026 met de skill website-bouwen, zonder vragenronde (de opdrachtgever sliep en liet de keuzes aan mij).

## Bekijken

```bash
cd websites/boxingbreda-website && node server.js
```

Daarna http://localhost:8470. In de app: preview `boxingbreda-website` uit `.claude/launch.json`.

## Concept: het festival onder het doek

Boxing Breda noemt zichzelf "een gezellige, festival-achtige plek", traint altijd buiten maar altijd overdekt onder een zwart stretchtent, en draait er een lekkere plaat bij. Dat is de as van de site.

- **Signatuur, de tentrand:** het golvende doek van een stretchtent met een snoer lampjes. In de hero spant het doek zich bij het laden en gaan de lampjes één voor één aan, precies boven het echte tentdoek op de foto. Hetzelfde doek vormt de overgang van donkere naar lichte secties.
- **Live weerchip:** "Nu 5° bij de Sporttuin, fris, je hebt het snel warm" (Open-Meteo, geen sleutel, geen persoonsgegevens). Bij regen: "regen? jij traint droog". Zonder antwoord blijft "Altijd buiten, altijd overdekt" staan.
- **USP's als festivalpassen:** de slogan van de zaak in drie backstagepassen aan een groen koord: Leuke mensen, Lekkere muziek (met een equalizer die meebeweegt), Géén blauwe plekken.
- **De line-up van de week:** de lessen als festival-line-up, met dagen en trainers uit het rooster. Op desktop zweeft de foto van de les mee met de muis.
- **Proefmaand als ticket:** een geperforeerd entreebewijs van €25.
- **Mark zet de plaat op:** achter zijn foto draait een langspeelplaat (zijn liefde voor muziek komt uit zijn eigen tekst).
- Verder: weekrooster dat vandaag markeert en de volgende les toont, reviewsectie met uitgelichte review, WhatsApp-widget met de foto van Mark, mobiele actiebalk.

**Kleur:** grafiet #29282d (het huidige merk) met diep #1b1a1e, het groen #50e267 exact zoals op de shirts, groen als tekst op licht #0b5021, papier #f6f7f3. De Bootstrap-kleuren van de oude Mobirise-site zijn vervallen. Alles haalt 7:1 voor gewone tekst.
**Letters:** Syne (koppen, breed en geometrisch zoals het logo) en Reddit Sans (tekst), zelf gehost. Beide nog niet eerder in het archief gebruikt.
**Logo:** het woordmerk "BOXING / BREDA" is opgebouwd in Syne (één component `logo()` in `_bouw/bouw.mjs`). Het originele logo staat alleen als kleine webp (406 px) op de oude site. Lever een vector aan, dan vervang ik het op één plek.

## Pagina's

index, lessen, rooster, tarieven, mental-boxing (met coaching), over, reviews, proefles, contact.

## Aanpassen

Alle teksten, het rooster, de prijzen en de reviews staan bovenin `_bouw/bouw.mjs`. Pas daar aan en draai:

```bash
node _bouw/bouw.mjs
```

CSS staat in `_bouw/site.css` (wordt met `_bouw/motion.css` samengevoegd tot `css/style.css`). Beeld: regels in `_bouw/beeld.txt`, omzetten met `zsh _bouw/beeld.sh`.

## Proeflesplanner (voorbeeld, alleen de voorkant)

`proefles.html` met `js/proefles.js`: de vaste planner-opbouw. Alle knoppen "Plan je gratis proefles" wijzen ernaartoe.

1. Gegevens (voornaam, e-mail, mobiel niet verplicht, ervaring). Het account ontstaat hier, zonder wachtwoord.
2. Les kiezen, daarna alleen de trainingen van díe les in de komende twee weken (minstens twee uur vooruit). De tijden komen uit het rooster in `bouw.mjs` (`ROOSTER`), per les afgeleid in `LESROOSTER`.
3. Bevestigen.
4. Mijn proefles: ticket met datum, agendabestand (.ics), route, verplaatsen, annuleren, wat je meeneemt en een voorbeeld van de vier automatische mails.

Eén proefles per persoon: wie er een heeft, ziet in het menu "Mijn proefles" en kan alleen verplaatsen of annuleren.

**Dit is alleen de voorkant.** Account en afspraak staan in `localStorage` van de browser, er gaan geen mails uit en Mark ziet nog niets binnenkomen. Onderaan de planner staat daarom de regel "Voorbeeld"; die verdwijnt met `DEMO = false` in `bouw.mjs`. Om hem echt te maken is nodig: opslag en mails (aansluiten op `assets/mettafel-backend.js` uit de skill), een lijst voor Mark met wie er komt, en opvolging bij niet komen. Tot dan is de echte proeflesplanner van Sportbit het vangnet: de link staat nog in `G.proefles`.

Proefmaand, lid worden en de introductiecursus lopen nog steeds via Sportbit (`?r=9` en `?r=15`). Voor 1-op-1, Mental Boxing, coaching en clinics opent WhatsApp met een voorgevulde vraag.

## Uitrollen

Statisch: Vercel (`vercel.json` staat klaar) of elke andere host. De planner werkt nu zonder backend; de echte versie heeft een Node-host nodig.

## Beeld

Alle foto's komen van de huidige site (VanZwolFotografie, shoot 17 mei 2025; credit in de footer). Geen stockbeeld: het eigen materiaal is sterk. De oude mobiele headerfoto had het logo in de foto gebrand en is daarom niet gebruikt.

## Keuring

- `keuring.mjs --streng`: techniek, tekst en SEO 0 fouten. Variatie: 0 fouten, één waarschuwing over de hoekradius (26 px kaarten), bewust: zachte kaarten passen bij het doek en de passen, knoppen zijn volle pillen.
- Gerepareerd na de keuring: headerfoto van 506 naar 287 kB, circuitfoto onder 300 kB.
- Browser, op 1440 en 390 op alle acht pagina's: contrast 0 problemen, geen horizontale scroll. Gerepareerd: groene eyebrows op licht vlak (nu donkergroen), groen op de donkere adreskaart, achtergrond van de uitgelichte prijskaart, tikdoelen in topbalk, footer, kruimelpad en tekstlinks (nu 44 px), een draaiende plaat en het tentdoek die op mobiel buiten beeld staken, DOM-omvang (sterren als één element, minder lampjes).
- `meten.js` meldt nog "letterspatiëring kop" (-0,02em op Syne is bewust; het script verwacht dat bij een grotesk), "onzichtbare inhoud" (het dichte mobiele menu, de WhatsApp-kaart en de zwevende line-upfoto) en "leesbreedte" in de smalle kaarten.

## Open punten

1. **Reviewscore:** 5,0 uit 51 is overgenomen van de opdrachtgever; niet zelf in Google kunnen verifiëren.
2. **Prijzen bevestigen.** Overgenomen van de site op 5-11-2026: proefmaand €25, flex €45/€55, 10-rittenkaart €140, jaar €40/€48. Prijzen voor 1-op-1, Mental Boxing, coaching en clinics staan nergens; de site verwijst naar Mark.
3. **Rooster:** overgenomen uit Sportbit, week 45. De oude site zei "zondagochtend yoga om 09.00 uur", het rooster zegt 10.00-11.00 (Joy). Ik volg het rooster.
4. **Introductiecursus:** de laatste reeks liep tot 2 november 2026. De site vraagt nu via WhatsApp naar de volgende reeks; geef de nieuwe data door, dan zet ik ze erop. In het rooster staat hij nog op maandag 18.00.
5. **"Je slaat op pads en zakken, niet op elkaar"** is mijn uitleg van "géén blauwe plekken". Graag bevestigen dat er niet gesparrd wordt.
6. **Urban Sports Club:** Boxing Breda staat erop (venue "Boxing Breda - Sporttuin Breda"). In de FAQ genoemd; klopt dat nog?
7. **Team:** Shanna, Steve en Joy staan alleen als naam in het rooster. Lever per trainer een foto en een zin aan voor de teamsectie.
8. **Mark bij Monné Zorg en Beweging:** overgenomen uit de oude tekst; even checken of dit nog actueel is.
9. **Socials:** er zijn geen Instagram- of Facebook-links gevonden. Bestaan ze, dan komen ze in de footer.
10. **Logo** als vector (svg of pdf), zie boven.
11. **Planner:** "Dit neem je mee" (sportkleding voor buiten, water, tien minuten eerder) is mijn invulling. Klopt dat, en kunnen mensen handschoenen lenen?
12. **Planner echt maken:** zie het kopje Proeflesplanner. Tot dan komt er niets bij Mark binnen.

## Ronde 2 (8 december 2026)

- Het woord "buitenlucht" in de headertitel viel weg tegen de groene haag op de foto. Het accentwoord staat nu donker op een groen vlak, in de home-hero en op alle paginakoppen.
- Proeflesplanner gebouwd (zie boven).
- `js/motion.js` vervangen door de nieuwste uit de skill (met het vangnet voor rijen die anders onzichtbaar blijven). Getest met animaties aan: op alle negen pagina's is na doorscrollen alles zichtbaar, op 1440 en 375 breed zonder horizontale scroll.
