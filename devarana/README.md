# Sauna & Beauty Resort Devarana: website

Nieuwe site voor Devarana in Den Bosch. Platte HTML, CSS en JS zonder framework. Pagina's komen uit `_bouw/bouw.mjs`.

## Concept
**Een avond in duizend-en-een-nacht.** Donker nachtgroen (hun eigen groen #2d7363, veel dieper), goud (hun #b48826, lichter zodat het op donker leest) en koele "zout"-secties als ademruimte. Beeld staat in bogen met een gouden lijn, opsommingen krijgen een achtpuntige gouden ster als icoondrager.

- **Hero:** full-bleed foto van de Aufguss Kelo-sauna met langzaam opstijgende stoom, en de **direct-reserveren-widget** erop: soort bezoek, datum, aantal personen en een live prijs (doordeweeks/weekend/kersttoeslag).
- **Signatuur: de warmte-kiezer.** Alle sauna's op één schaal van 30 tot 95 graden; schuiven of kiezen toont foto, niveau, capaciteit en materiaal.
- Drie gethematiseerde USP-kaarten (boogvorm, gradient-rand), sfeerfilm, baden/tuin in boogtegels, arrangementen, Instagram-wand die op scroll tegen elkaar in beweegt, reviews (4,3 uit 1.390 Google-reviews), praktisch, slot-CTA.
- Typografie: Bellefair (koppen) en Afacad (tekst), beide nieuw in het archief.

Pagina's: home, sauna's, arrangementen (incl. alle massages en rituelen), tarieven, je bezoek (tijden, eten, huisregels, FAQ, route), contact.

## Reserveren
Devarana heeft een eigen reserveringssysteem (hamaka) op saunadevarana.nl/reserveren/. Dat is overgenomen, niet nagebouwd:
- De hero-widget verstuurt exact wat het formulier op hun huidige homepage verstuurt: `GET https://www.saunadevarana.nl/r/directreserveren` met `t` (se, sek, ae, sa, bk, bks), `d` (dag-maand-jaar, zelfde formaat als hun eigen datumkiezer) en `p` (1-4).
- Arrangementen en behandelingen linken diep naar `/r/arrangement/{id}` en `/r/behandeling/{id}` (ID's uit de huidige site).
- Zonder JavaScript werkt het formulier gewoon (dan zonder datum).

Geen WhatsApp-widget: Devarana heeft geen 06-nummer en is bewust niet telefonisch bereikbaar.

## Draaien en uitrollen
- Lokaal: `node server.js` (poort 8690), ook als `devarana` in `.claude/launch.json`.
- Opnieuw bouwen: `node _bouw/bouw.mjs` (overschrijft alle html, sitemap en robots). Stijl staat in `css/style.css`, gedrag in `js/main.js`, de motion-laag in `css/motion.css` en `js/motion.js`.
- Beeld opnieuw maken: `python3 -P _bouw/beeld.py`. Sfeerfilm opnieuw knippen: `zsh _bouw/video.sh`.
- Vercel: statisch, `vercel.json` met cleanUrls staat klaar.
- `_bouw/bron/`, `_bouw/insta/` en andere ruwe bestanden staan in `.gitignore` (ruim 200 MB).

## Beeld
- Hero en sfeerbanden: grote beelden van de huidige site (opgieting.jpg 2048 px, sfeerbeelden 1600 px).
- Instagram (@saunaresortdevarana): 34 foto's als schermopname uit het profiel (720 px breed), gekoppeld aan sauna's en ruimtes op basis van hun eigen bijschriften (Tuli, Koi Panorama, Stein, Filmsauna, Kleurentherapie, whirlpool, hammam, rasul).
- Overige sauna- en faciliteitfoto's: van de huidige site, daar maar 350 px breed; twee keer opgeschaald en verscherpt.
- Sfeerfilm: 6 shots (20 s, 2 MB) uit hun Vimeo-sfeervideo, letterbox weggesneden.
- Geen stock en geen AI-beeld. Logo: er is geen vectorlogo; het woordmerk is nagebouwd in Bellefair (schuin, zoals hun eigen logo) als één component in `_bouw/bouw.mjs` (`logo()`).

## Controle
- `keuring.mjs`: 0 fouten. Waarschuwingen bewust laten staan: accentkleur goud lijkt op eerdere sites (komt uit hun huisstijl, het onderscheid zit in het donkere palet en de bogen); radius 4px komt vaak voor (de signatuur is de boog).
- In de browser gemeten op 1440 en 375 breed, alle pagina's: geen horizontale scroll, geen contrastproblemen. Tikdoelen op mobiel naar 44 px gebracht, kop op mobiel op twee regels gezet, een hero-bullet ingekort tot één regel.
- Bewust laten staan: "onzichtbare inhoud" telt de verborgen kaarten van de warmte-kiezer, dichte uitklappers en het mobiele menu; ruim 1.100 DOM-elementen op de home door de dertien saunakaarten.

## Open punten
1. **Prijzen** (entree, badenkaarten, huur, arrangementen, massages) zijn overgenomen van de huidige site op 13 november 2026. Graag bevestigen, en of de "vanaf"-prijzen van arrangementen de entree bevatten.
2. **Reserveerwidget testen:** de huidige site stuurt dezelfde parameters, maar hun server stuurt door naar /reserveren/ zonder de parameters in de URL. Controleer in hun systeem of datum en aantal goed doorkomen. De prijs in de widget rekent met weekend en kerst; schoolvakanties en feestdagen kent hij niet, dus het is een indicatie.
3. **Hotstone Experience:** geen eigen reserveerlink gevonden; de knop gaat naar de algemene reserveerpagina.
4. **Beautymenu met prijzen** en **menukaart** staan niet online (de oude beautypagina's geven een 404). Graag aanleveren.
5. **Opgietschema:** niet online; nu staat er "vraag bij de receptie". Opgietmeester Rob en zijn NK-titel (2019) graag bevestigen.
6. **Zomersluiting 2027:** data onbekend; er staat alleen "elke zomer twee weken".
7. **Beeld:** de saunafoto's van de site zijn klein. De originelen (bestandsnamen wijzen op een fotoshoot uit 2018) of de Instagram-originelen geven een flink scherper resultaat. De sfeerfilm is 720p; een hogere versie kan ook als hero.
8. **Google-score** 4,3 uit 1.390 reviews, gezien op 13 november 2026. Periodiek bijwerken in `_bouw/bouw.mjs` (`SCORE`).
9. **Logo als vector** (svg) aanleveren, dan vervangt het in één keer het nagebouwde woordmerk.
10. De Finse etagesauna noemde zowel twee als vier etages; er staat nu geen aantal.
