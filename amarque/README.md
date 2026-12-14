# Amarque Leisure Solutions: nieuwe website

Complete vernieuwing van amarque.nl: 201 pagina's, gegenereerd uit de volledige inhoud van de huidige site.

## Concept

**Avondlicht aan het water.** Een donkere, rustige site waarin echte Amarque-baden de hoofdrol spelen. Kernbelofte: *een zwembad op maat waar u jaren van geniet, omdat hetzelfde vaste team het ontwerpt, bouwt en elk seizoen onderhoudt.* Die belofte komt rechtstreeks uit de Google-reviews: klanten met baden uit 2011 en 2015 die nog steeds door Raymond, Kevin en Riny worden onderhouden.

- **Signatuur 1, de waterlijn:** bij het openen vult de hero zich als een bad (de foto stijgt op met een golvende waterrand). Over donkere vlakken speelt een zacht lichtnet van water-caustics dat de muis volgt. De textuur `assets/img/caustic.webp` is wiskundig berekend (geen foto, geen AI-beeld van iets echts) en naadloos herhaalbaar.
- **Signatuur 2, de prijsbouwer:** de eigen prijslijst van Amarque (4 x 8 meter) als interactief rekenblad. Bezoekers kiezen afwerking, trap, afdekking en verlichting, zien direct een "vanaf"-bedrag en nemen hun keuzes met één klik mee naar het offerteformulier. Dat is de centrale CTA: **offerte aanvragen**.
- **Vorm:** overal rechte hoeken, als een natuursteenrand. Kaarten met een verloop-omlijning van travertin naar turquoise.
- **Iconen:** eigen set in `assets/iconen.svg` (trap, lamellendak, overloop, filter, stoom, enzovoort). Bullets krijgen een golfje in een turquoise cirkel.

## Ontwerpkeuzes

| | Waarde | Waarom |
|---|---|---|
| Grondtoon | `#0c1416` nachtwater | De huidige site is al donker (aubergine-zwart `#19171c`). Ik hield het donker maar verschoof naar blauwzwart, dat bij water hoort. |
| Accent | `#5dc8da` turquoise | De bestaande merkkleur, ongewijzigd. Op licht onleesbaar als tekst (2,0:1), dus daar de diepe variant `#0d5a66` (7,4:1). |
| Steen | `#cbbd9f` travertin | Labels en randen; verwijst naar de natuursteenranden in de projectfoto's. |
| Licht | `#eef2f1` | Koel gebroken wit, bewust geen crème. |
| Koppen | Gilda Display | Klassieke contrastrijke serif, past bij het hogere segment. Nog maar één keer eerder gebruikt in het archief. |
| Tekst | Epilogue | Helder, geometrisch werkpaard. |
| Aanspreekvorm | **u** | Afwijking van de skill (die "je" voorschrijft). Amarque spreekt klanten in alle 150 pagina's eigen content consequent met u aan, en de doelgroep (maatwerk vanaf € 40.000) verwacht dat. Eén stem op de hele site weegt zwaarder dan de standaard. |

Fonts staan lokaal in `assets/fonts/`. Bewust anders dan de parallel gebouwde zwembadsites (D-Max: Saira/Inter, lichtblauw; ZwembadPro: Chivo/Didact Gothic, wit/blauw).

## Pagina's

- `index.html`, `zwembaden.html`, `prijzen.html`, `projecten.html`, `wellness.html`, `onderhoud.html`, `werkwijze.html`, `over-ons.html`, `werken-bij.html`, `ervaringen.html`, `kennisbank.html`, `offerte.html`, `contact.html`
- 56 projectpagina's `project-<plaats>.html` met alle kenmerken (afmeting, trap, filter, pomp, afdekking) en tot 8 foto's in een lichtbak
- 82 kennisbankartikelen `kennis-<slug>.html` (alle blogberichten, letterlijk overgenomen, met filter per onderwerp)
- 59 informatiepagina's uit de huidige site (alle zwembadsoorten, modellen, techniek, wellness), letterlijk overgenomen in het nieuwe ontwerp

Niets is weggelaten: alle pagina's uit de sitemap van amarque.nl komen terug. `vercel.json` bevat 301-doorverwijzingen van alle oude URL's (`/projects/...`, `/zwembaden/...`, blogslugs) naar de nieuwe, zodat Google-posities behouden blijven.

## Beeld

- Eigen beeld van amarque.nl: hero, homepagetegels, teamfoto's, 442 projectfoto's (`_bouw/projecten.json`, `_bouw/beeld-kern.json`).
- 8 klantfoto's uit de bijlage (Google-reviews), in de fotowand op home en ervaringen.
- Teamfoto Raymond en Brigit (`Ray-en-Bri.jpg`) en een duofoto uit de mediabibliotheek.
- Stockbeeld (Unsplash) alleen voor wellness, licht bijgekleurd: zie `_bouw/stock/bronnen.md`.

## Draaien

```bash
node server.js            # http://localhost:8670
node _bouw/bouw.mjs       # na een wijziging in _bouw/ de site opnieuw genereren
```

Teksten, prijzen en projecten staan in `_bouw/*.json` en `_bouw/*.mjs`; `css/style.css` en `js/main.js` worden gegenereerd uit `_bouw/stijl*.css`, `_bouw/site.js` en de motion-bestanden van de skill.

## Uitrollen

Het offerte- en contactformulier versturen naar `/api/offerte` en `/api/contact` (eigen aanvraagsysteem, powered by Mettafel). Daarvoor is een Node-host nodig (Railway, Render, Fly): `server.js` is die host.

- Zet `BEHEER_TOKEN` (verplicht) en optioneel `MELDING_URL` (webhook voor een melding bij elke aanvraag).
- Beheerpagina: `/beheer?token=...` met alle aanvragen, nieuwste bovenaan, status per aanvraag.
- Op een puur statische host (Vercel) werkt de site ook: de formulieren vallen dan terug op een vooraf ingevulde e-mail naar info@amarque.nl.

## Keuring

`scripts/keuring.mjs`: 0 fouten. Opgelost tijdens de bouw: 33 dubbele paginatitels (projecten kregen plaats en afmeting in de titel), 2 dubbele meta-omschrijvingen, 3 te zware beelden. Resterende waarschuwingen, bewust gelaten:

- 21x "holle zin" (zoals "jarenlange ervaring"): staan in de letterlijk overgenomen teksten van de huidige site. Herschrijven kan, maar dan wijkt de inhoud af van wat Amarque zelf schreef.
- Een paar kennisbanktitels zijn langer dan 60 tekens: het zijn de eigen artikeltitels.

## Open punten voor Amarque

1. **Google-score bevestigen.** Op de huidige site staat 4,9 uit 65 recensies (Trustindex), maar de JSON-LD zegt 5,0 uit 26. Ik gebruik 4,9 uit 65. Graag het actuele aantal en de link naar het Google-profiel.
2. **Logo.** Er is alleen een PNG van 176 px. Ik heb een woordmerk in de huisstijl gezet (`merkteken()` in `_bouw/lib.mjs`, één plek om te vervangen). Graag een SVG of grote PNG van het echte logo.
3. **Prijzen bevestigen** voor livegang (basisprijzen en de prijslijst 4 x 8 meter zijn één-op-één overgenomen; whirlpools vanaf € 7.500).
4. **"25 jaar expertise"** staat op de huidige site; Raymond is eigenaar sinds 2013. Ik noem op de nieuwe site alleen 2013. Klopt het oprichtingsjaar?
5. **Teamfoto's** zijn op de huidige site 200 x 300 pixels. Ze staan nu klein in het team-overzicht; nieuwe portretten (minimaal 800 px breed) zouden de over-ons-pagina flink sterker maken.
6. **Socials:** geen gevonden. Heeft Amarque Instagram of YouTube? Dan komen ze in de footer.
7. **KvK- en btw-nummer, privacy- en cookieverklaring:** op de huidige site zijn dat lege links. Graag aanleveren.
8. Drie "klantervaringen" op de oude homepage hadden identieke tekst onder drie namen; die zijn niet overgenomen. De nieuwe site gebruikt alleen de 34 echte Google-reviews uit de bijlage.
9. Wellness gebruikt stockbeeld (whirlpool, sauna, hottub, jacuzzi). Eigen foto's van geplaatste wellness vervangen die graag.
