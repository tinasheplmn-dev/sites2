# BrainBoxing, nieuwe website

Boksschool van Peter van der Louw in Oosterhout (Broeders sport en welzijn, Abdis van Thornstraat 40). Gebouwd op 5 november 2026 met de skill `website-bouwen`, zonder vragenronde (de opdrachtgever sliep en liet de keuzes aan mij).

## Bekijken

```bash
cd websites/brainboxing-website && node server.js
```

Daarna http://localhost:8480. In de app: preview `brainboxing-website` uit `.claude/launch.json`.

Pagina's aanpassen doe je in `_bouw/paginas/*.html` (header, footer en contactgegevens staan één keer in `_bouw/bouw.mjs`), daarna `node _bouw/bouw.mjs`.

Uitrollen: map uploaden naar Vercel (of elke statische host). `vercel.json` zet nette URL's aan; `.vercelignore` houdt `_bouw` en de server buiten de upload.

## Concept: sterker dan je denkt

Brain + boxing: je traint je lijf, en je hoofd traint mee. Dat is ook letterlijk hun aanbod (mentaal sterker, zelfvertrouwen bij kinderen, Parkinson boksen voor het brein).

- **Beeldtaal: inkt op een witte muur.** De zaal heeft witte wanden met zwarte inktportretten van boksiconen en een rood geschilderd ringcanvas. De site neemt dat over: krijtwit, inktzwart, alle foto's en de video in zwart-wit, en één rode penseelstreek (van het ringcanvas) onder het kernwoord van elke kop.
- **Hero:** de aangeleverde video, watermerk van de Oosterhout App weggepoetst, eindkaart eraf, zes fragmenten in zwart-wit. Breed op desktop, staand op mobiel. Het logo zweeft groot en transparant mee met de muis.
- **USP-kaarten:** drie fotokaarten met een verloop-omlijning (de strippenkaart-gaatjes zijn er na feedback uit gehaald: ze voegden niets toe).
- **Lessen als redactionele index:** zeven genummerde rijen; het grote zwart-witbeeld wisselt mee met de rij waar je overheen gaat.
- **"Wat één ronde met je hoofd doet":** een rustige, statische sectie (na feedback zonder animatie): links een zwart-witfoto, rechts de vijf effecten op een rij met een eigen icoon. De vijf effecten komen van hun eigen pagina "Boksen".
- **Peter:** zijn wedstrijdfoto uit Breda met het echte krantenknipsel "Souplesse wint van kracht" zwevend eroverheen.

**Kleur:** krijtwit #f0f0ed, inkt #111113, ringrood #a8111a (het rood van canvas en huidige site, een tint dieper zodat wit erop 7,6:1 haalt), lichtrood #ff7a6e alleen op donker.
**Typografie:** Hepta Slab (zware slab, als de krantenkoppen uit Peters knipsels) en Atkinson Hyperlegible Next (gemaakt voor maximale leesbaarheid, bewust voor de Parkinson-doelgroep). Beide zelf gehost.
**Iconen:** eigen set in `assets/iconen.svg` (handschoen, bitje, brein, strippenkaart, bel, enzovoort), vierkante lijnuiteinden als inkt.

## Pagina's

| Pagina | Doel |
|---|---|
| `index.html` | Overtuigen en naar de proefles |
| `lessen.html` | Alle zeven lessen met tijden, plus het weekrooster |
| `parkinson-boksen.html` | Eigen doelgroep en zoekterm, met FAQ |
| `tarieven.html` | Prijzen, huisregels en de volledige voorwaarden (inklapbaar) |
| `trainers.html` | Peter (tijdlijn, diploma's), Shawn, leden die de ring in stapten |
| `proefles.html` | De proeflesplanner, daaronder contact (vraagformulier via WhatsApp of mail) en FAQ |

Conversie: "Plan je gratis proefles" in header, hero, slotband en mobiele actiebalk (bellen, WhatsApp, proefles). Alle knoppen wijzen naar de planner.

## Proeflesplanner (alleen de voorkant)

Op `proefles.html`, script in `js/planner.js`, rooster en teksten in `PLANNER` bovenin `_bouw/bouw.mjs`.

1. Gegevens (voornaam, e-mail, ervaring): het account ontstaat hier, zonder wachtwoord.
2. Les kiezen, daarna alleen de trainingen van díe les in de komende twee weken (minstens twee uur vooruit).
3. Bevestigen.
4. Mijn proefles: kaartje met datum, agenda-bestand (.ics), route, verplaatsen, annuleren, wat je meeneemt en een voorbeeld van de vier automatische mails. In het menu staat dan "Mijn proefles".

Het is een voorbeeld: account en proefles staan in `localStorage` van de browser, er gaan geen mails uit. Voor de echte versie is nodig: opslag en mails (aansluiten op `assets/mettafel-backend.js` uit de skill), een lijst voor Peter met wie er komt, en opvolging bij niet komen. De regel "Voorbeeld" onder de planner gaat dan weg.

## Feedbackronde 8 december 2026

- Strippenkaart-bolletjes uit de USP-kaarten (en de tariefkaarten) gehaald.
- Hero-titel staat op elk scherm op precies twee regels (de lettergrootte rekent mee met de schermbreedte); hero-inhoud staat hoger.
- "Wat één ronde met je hoofd doet" opnieuw ingericht, zonder animatie.
- Titels van subpagina's ingekort en op één regel; bullets in subpagina-headers naast elkaar.
- Proeflesplanner ingebouwd.

## Beeld

- Video: aangeleverd (`AQOOU...mp4`, Oosterhout App). Verwerkt naar `assets/video/hero-breed.mp4` (2,8 MB) en `hero-staand.mp4` (1,5 MB).
- Foto's: originele uploads van brainboxing.nl, allemaal zwart-wit gemaakt. Bronbestanden in `_bouw/bron/`.
- Logo: de JPEG-favicon (lijntekening) vrijstaand gemaakt als `logo-inkt.png` en `logo-wit.png`; in de header als CSS-masker, dus de kleur volgt de tekst. Vervangen = één bestand.
- Niet gebruikt: de AI-beelden van de Parkinson-pagina (geen AI-beeld van echte mensen) en de oude stockfoto's.
- Er zijn geen klantfoto's bij de reviews meegeleverd, dus de reviews tonen initialen.

## Keuring

- `keuring.mjs`: 0 fouten op techniek, tekst en SEO. Waarschuwing "geen duidelijke knop in de hero" klopt niet (de hero heeft twee knoppen; het script herkent de opbouw niet).
- Variatie: rood lijkt op eerdere sites. Bewust gelaten: het is hun eigen ringrood. Het onderscheid zit in de zwart-witbeeldtaal, Hepta Slab en de rondeklok. Radius naar 2 px gezet na de melding.
- Browsermeting op 1440 en 375, alle zes pagina's: contrast schoon, geen horizontale scroll, alle bullets op één regel.
- Gerepareerd na de eerste ronde: rooster-kolom te smal, koppen over twee regels ingekort, rood logo op donkere footer, knoppen in subpagina-hero's onleesbaar (verkeerde kleurcontext), tikdoelen in topbalk en footer, prijs in de kaarten stond naast in plaats van onder de titel, rondeklok reageerde niet als animatieframes stilstaan (rekent nu direct op scroll).

## Open punten (voor Peter)

1. **Rooster bevestigen** (ook de basis van de proeflesplanner). Er staat geen rooster op de huidige site; de tijden komen uit de publieke Google Agenda (items uit 2022) plus de actuele tijden voor Parkinson (ma 10.00) en moeders (wo 09.00). Klopt het nog, ook Early Birds op zaterdag?
2. **Tarieven bevestigen** (overgenomen van de site, "vanaf 1 februari 2025"). Personal training en clinics staan op "op aanvraag".
3. **Google-profiel.** Score en aantal reviews niet gevonden, daarom alleen "Leden geven vijf sterren" met de reviews uit de bijlage. Graag de link naar het Google-profiel, dan komt de echte score erbij.
4. **Leenhandschoenen.** De slotband zegt "handschoenen te leen" (afgeleid van de huisregel over leenspullen). Klopt dat?
5. **Leeftijd jeugd.** Vanaf welke leeftijd mag de jeugd meedoen?
6. **Foto's van kinderen** (jeugdgroep, kind in de ring): toestemming van ouders voor gebruik op de site nagaan.
7. **Domein en KvK** in de footer als Peter dat wil; KvK stond niet op de oude site.
8. Een echt vectorlogo zou nog scherper zijn dan het vrijgemaakte JPEG-logo.
