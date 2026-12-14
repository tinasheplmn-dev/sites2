# Bossche Boten, nieuwe website

Gebouwd op 14 november 2026 met de website-bouwen skill. Platte HTML, CSS en JavaScript, geen dependencies.

## Bekijken en bouwen

```bash
node websites/bosscheboten-website/server.js
```

Daarna open je http://localhost:8831 (beheer: http://localhost:8831/beheer.html). De pagina's komen uit `_bouw/bouw.mjs` (alle arrangementen, prijzen, vragen, huisregels en reviews staan daar). Na een wijziging:

```bash
node websites/bosscheboten-website/_bouw/bouw.mjs
```

Beelden opnieuw verwerken: `python3 -P _bouw/beeld.py` (bron in `_bouw/bron`). Het favicon (een pixel-B op een rode tegel) is apart getekend en wordt door het script niet overschreven.

Uitrollen: zie "Hosten" bij het reserveringssysteem. Zonder Node-host werkt de site ook, maar gaat reserveren via WhatsApp.

## Concept

**Kernbelofte:** jij proost, de schipper vaart. Een feestje op het water waarbij alles geregeld is: kapitein, boot, eten en drinken.

**Het ene idee: de tegels uit het logo.** Het logo van Bossche Boten (en van Bossche Brouwers) is een rood tegelmozaïek met witte letters. Dat mozaïek draagt de hele site.

- In de hero legt de rode tegelplaat onder "de schipper vaart" zich tegel voor tegel neer.
- Een tegelrand scheidt de secties, labels beginnen met drie tegeltjes, bullets staan in kleine rode tegels.
- De drie USP's zijn bierviltjes met een mozaïekrand en een foto, licht scheef zoals viltjes op een tafel.
- Arrangementen zijn etiketten met een verlopende rand en een tegelstrook onder de foto.
- De slot-CTA is een rood mozaïekvlak met een donkere plaat erin, net als het logo.
- Boekingsopties zijn instapkaartjes met een geperforeerde stub.

**Huisstijl:** het rood van het logo (#e52520), voor kleine tekst en knoppen een dieper rood (#a8150e en #9a130c) zodat het contrast 7:1 haalt. Crème als papier, vaartgroen (#0e3a35) voor de donkere secties, amber als warm accent. Lettertypen: Bricolage Grotesque (koppen, smal gezet) en Manrope (tekst). Eigen iconenset met hoekige lijnen, passend bij het mozaïek.

## Pagina's

| Pagina | Doel |
|---|---|
| `index.html` | Belofte met wisselende hero, drie viltjes, top 3 arrangementen, salonboten, groepen, vaarroute, crew, reviews, drie manieren om te boeken |
| `arrangementen.html` | Alle 8 sloep-arrangementen met tarieven, pakketten, BBQ-menu en directe reserveerknop |
| `salonboten.html` | Admar en Sabine, 7 arrangementen op de salonboot, dinerboot met menu A en B, dagtocht naar Heusden |
| `groepen.html` | Vrijgezellenfeest, bedrijfsuitje, Bier Cruise, SUP en sloep, sloep en mountainbiken, bijlwerpen, cadeaubon |
| `praktisch.html` | Opstappen, parkeren, weer, annuleren, betalen, 13 vragen, 8 huisregels, zelf varen bij Hoteldebootel, voorwaarden, vacatures |
| `reserveren.html` | Eigen reserveringssysteem in drie stappen, plus offerteformulier |
| `beheer.html` | Beheer voor de eigenaar: planbord, lijst, aanvragen, blokkades (niet in de sitemap) |

## Eigen reserveringssysteem (powered by Mettafel)

Sinds 7 december 2026 reserveert de gast op de site zelf, zonder Recras. Het systeem is echt (opslag, beschikbaarheid, beheer), en staat in **demostand** tot mail en betaling zijn aangesloten.

**Voor de gast** (`reserveren.html`, drie stappen):
1. Vaartocht kiezen: sloep of salonboot, arrangement, variant en aantal personen (met kindertarief waar dat geldt).
2. Dag en tijd: kalender met kleur per dag (ruim vrij, bijna vol, vol) en alleen starttijden waarop er echt een boot vrij is.
3. Gegevens: naam, telefoon, e-mail, gelegenheid, allergieën, hond mee.

Rechts loopt een instapkaart mee met de prijsopbouw. Na het bevestigen krijgt de gast een reserveringsnummer, een agenda-item, een deelbericht voor de groep en een link om zelf kosteloos te annuleren tot 48 uur vooraf. Groepen boven de 12 krijgen automatisch meerdere sloepen. Offertes (bedrijven, dagtocht, dinerboot, cadeaubon) gaan via het formulier onderaan dezelfde pagina.

**Voor de eigenaar** (`beheer.html`, met beheercode):
- Planbord per dag: één rij per boot, elke vaart als blok, met omzet, gasten en openstaande betalingen.
- Lijst met zoeken en filters, per reservering: betaald markeren, annuleren, notitie voor de schipper, direct bellen, appen of mailen.
- Aanvragen (offertes) met status.
- Blokkades: een dag sluiten of boten uit de vaart halen; die tijden zijn dan direct niet meer te boeken.
- Ververst elke 20 seconden en meldt nieuwe reserveringen.

**Draaien en demo geven**

```bash
node websites/bosscheboten-website/_bouw/demo.mjs --vers
```

```bash
node websites/bosscheboten-website/server.js
```

Het eerste commando vult de agenda met verse demodata (verzonnen namen, adressen op example.com) rond de datum van vandaag. Draai het vlak voor een demo opnieuw. `--wis` haalt alleen de demodata weg. De beheercode voor lokaal en de demo staat bovenin `server.js` (`BEHEER_CODE`); zet in productie een eigen code via de omgeving.

**Waar staat wat**
- `_bouw/bouw.mjs`, blok `BOEKBAAR`, `VLOOT` en `TIJDEN`: alle boekbare arrangementen, prijzen, aantal boten en vaartijden. Wordt `aanbod.json`.
- `_server/kern.js`: de rekenregels (prijs, aantal boten, vrije tijden). `server.js`: de routes. `js/boeken.js` en `js/beheer.js`: de schermen.
- `_data/*.json`: reserveringen, aanvragen en blokkades.

**Hosten.** Het systeem heeft een Node-host nodig (Railway, Render of een VPS) met `server.js`. Omgeving: `BEHEER_CODE` (verplicht), `DEMO=0` (demolint uit), `MELDING_URL` (optioneel, webhook bij elke nieuwe reservering). Op een puur statische host blijft de site werken: de reserveermodule stuurt de aanvraag dan via WhatsApp naar Kapitein Tim.

**Nog nodig voor livegang** (bewust niet gebouwd zonder opdracht)
- Bevestigingsmail naar gast en eigenaar.
- Online betalen (Mollie, zoals nu via Recras).
- Bestaande Recras-reserveringen overzetten.

**Aannames in de instellingen, door de eigenaar te bevestigen**
- 5 sloepen (afgeleid van "maximaal 60 personen, 12 per sloep") en 2 salonboten.
- Starttijden van 10.00 tot 21.00 uur per half uur, 30 minuten wisseltijd, terug uiterlijk 23.30 uur.
- Minimaal 24 uur vooraf boeken, een jaar vooruit.
- Minimaal 6 personen per arrangement (de site noemt dit bij Varen en de salonboten; Koffieboot 4, Salonboot varen 2).
- Koffieboot: 1 uur varen (de site noemt geen duur).

**Terug naar Recras?** De oude Recras-nummers staan nog bij elk arrangement in `bouw.mjs` (`boek`, `form`).

## Beeld

Alles is eigen beeld van Bossche Boten (huidige site), warm gelijkgetrokken. De hero wisselt drie foto's af: de schipper met vlag voor de beschilderde silo's, een borrel aan boord en een schipper aan het roer. Geen stockbeeld gebruikt. Logo vrijstaand gemaakt uit `Bossche_boten_logo_1200.png`, ook in wit voor donkere vlakken.

## Bronnen en cijfers

- Inhoud: volledige uitlezing van alle 43 pagina's van bosscheboten.nl, zie `_bouw/onderzoek-site.md`.
- Google: 4,6 uit 69 reviews (gezien op 14 november 2026).
- Reviews: verbatim uit de aangeleverde bijlage, licht gepolijst, strekking ongewijzigd.

## Keuring

- `keuring.mjs`: 0 fouten. Waarschuwingen: og.jpg zonder webp (bewust), "geen duidelijke knop in de hero" (vals alarm), de beheerpagina zonder canonical en buiten de sitemap (bewust, hij is privé).
- Reserveren getest van begin tot eind: prijs (20 volwassenen en 2 kinderen op de BBQ-boot: € 1.301,50), 2 sloepen bij 22 personen, "vol" zodra de boten op zijn, een dubbele boeking wordt geweigerd, annuleren en het beheer.
- Ronde 2 (7 december 2026), na feedback: iconen kregen hun lijnstijl per icoon in plaats van in een stijlblok (Safari negeerde dat blok en toonde zwarte vlakken); elk lijstpunt een eigen icoon; de namen van de crew bleven onzichtbaar door een fout in de scroll-animatie, dat is hersteld. **De Safari-fix is niet in Safari zelf nagekeken**, alleen in de ingebouwde browser.

## Open punten

1. **Tegenstrijdige prijzen op de huidige site.** Wij namen de prijs van de detailpagina over en melden hier de rest:
   - Salonboot varen 1,5 uur: € 300 (prijzenoverzicht) of € 200 (salonbootpagina). Wij tonen € 300 / € 370 / € 440.
   - Drankjesboot: € 34,50 (sloep) en € 30 (salonboot, mogelijk met winterkorting). Beide staan er zo.
   - Borrelboot: € 47 in de kop, € 41,50 in de info. Wij tonen € 47.
   - BBQ-boot: € 62,50 in de kop, € 60 in de info. Wij tonen € 62,50.
2. **Winteractie 10%** liep tot 31 maart 2026 en staat er daarom niet op. Komt er een nieuwe winteractie?
3. **Erfgoed uit 1906.** De huidige site noemt "monumentaal varend erfgoed uit 1906", maar niet welke boot. Wij noemen het jaartal zonder naam. Is het Admar?
4. **Niet opgenomen, waarschijnlijk verouderd:** Borrel Cruise (€ 39,50), Biefstukboot (geen prijs), Prosecco Boot (link werkt niet), Watertaxi (pagina uit 2022) en de oude BBQ-prijzen uit 2021. Zijn deze nog actueel?
5. **Bereikbaarheid.** De voorwaarden zeggen telefonisch 10.00–18.00, de FAQ zegt WhatsApp 9.00–11.00 en niet telefonisch. De site noemt nu beide. Graag één lijn kiezen.
6. **Betaaltermijn.** De voorwaarden zeggen 14 dagen, elders staat "uiterlijk 48 uur voor aanvang". Wij noemen 48 uur.
7. **Muziek.** De FAQ noemt een bluetooth-speaker, de huisregels verbieden versterkte muziek. De site zegt: speaker aan boord, op een gezellig volume. Klopt dat?
8. **Crewfoto.** Er is geen goede foto van Kapitein Tim en de schippers. Een portret voor de crewsectie zou veel toevoegen.
9. **Dagtocht Heusden en cadeaubon:** geen prijzen bekend, nu "op aanvraag".
10. **Telefoonnummer op Google.** Het Google-profiel heeft geen telefoonnummer. Voeg 06 11 10 54 38 toe.
