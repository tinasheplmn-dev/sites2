# A L'eau website

Vernieuwde site voor A L'eau Zwembaden & Wellness (Stephan Van Woensel, Nijlen en Schilde), nu op zwembadaanleg.be. Gebouwd in de nacht van 12 op 13 nov 2026.

## Concept
**Waar anderen stoppen, zoeken wij verder.** Letterlijk uit de review van Wim De Booser, en de rode draad door alle 25 reviews: A L'eau vindt lekken die andere bedrijven missen, en klanten blijven daarna tien, vijftien zomers. Precisie en vakmanschap: koel licht, diep marine uit het logo, cyaan als water en scan, dunne meetlijnen met maatstreepjes, scherpe hoeken.

- **Hero:** het overloopzwembad (6016 px, eigen foto) full-bleed, met een zachte sonarpuls op het water en een peillat aan de rand. Vier bullets: lek zonder leeg te maken, liner en rolluik, vaste vakman, LPW met 30 jaar waarborg.
- **USP's:** drie "rapporten" met meetlat onder de foto en per kaart een citaat uit een review.
- **Signatuur, de lekzoeker:** donkere sectie met een bovenaanzicht van een zwembad. Terwijl je scrolt trekt een scanring langs leidingen, inlaten, lamp en bodemafvoer, tot het lek bij de skimmer oplicht. De vijf stappen ernaast lichten mee op (letterlijk hun aanpak: leidingen testen, bad testen zonder leeg te maken, duiker indien nodig, opsporen en herstellen). Op mobiel speelt hij één keer af; bij minder beweging staat de eindstand.
- **Diensten** als genummerde rijen met beeld dat kleur krijgt bij hover.
- **Trouwe klanten:** 14 zomers, 10+ jaar, 5-6 jaar, elk met de klant die het zei.
- **LPW-maatkiezer:** zes pakketten; elk bad wordt op schaal getekend met maten, trap, prijs en wat inbegrepen is.
- Reviews (uitgelicht plus doorschuifbare rij), werkwijze bij een probleem met reviewcitaten, slotband "Kom kijken in Nijlen".
- WhatsApp-widget op 0495 88 10 10, vaste actiebalk op mobiel.

## Keuzes
- **Typografie:** Castoro (koppen, met cursief voor nadruk), omdat hun logo een serif is; Sofia Sans voor tekst. Beide maar twee keer eerder gebruikt.
- **Kleur:** marine #0b1a36 en #13285c uit het logo, cyaan #0a9ec2 (hun huidige merkkleur, alleen als accent: als tekst haalt hij maar 3:1), lila van de grote "A", koraal alleen voor "lek gevonden".
- **Logo:** de oude site heeft alleen een JPG van 378 px op een blauw vlak. Het logo is daarom nagebouwd als één component in de huisletter (grote lila A achter "L'eau", cursief "zwembaden & wellness"), in `logo()` in `_bouw/bouw.mjs`. Een definitief logo vervang je daar in één keer.
- **Verschil met HVD Aqua en D-Max** (andere zwembadsites in deze reeks): serif in plaats van schreefloos, scherpe hoeken, bovenaanzicht met scan in plaats van doorsnede of stijgend water, en een verhaal over vinden en blijven.
- "Wellness" staat alleen in de naam: de oude site heeft geen wellnessaanbod, dus er is niets bij verzonnen.

## Pagina's
`index.html`, `lekdetectie.html` (waarom snel, lekzoeker, verzekering, reviews over lekken), `renovatie.html` (liner voor/tijdens/na, Alkorplan, rolluik, polyester, techniek), `onderhoud-en-techniek.html` (winter/zomerklaar, zes technieken, afdekkingen), `nieuw-zwembad.html` (LPW-kiezer met prijzen, werkwijze in vijf stappen, overloopbad in beton), `over-a-leau.html` (verhaal, erkenningen, alle 25 reviews), `contact.html` (formulier met onderwerp, twee vestigingen met de routebeschrijving voor Nijlen, FAQ met FAQPage-JSON-LD).

Alle pagina's komen uit `_bouw/bouw.mjs`; daarna `node _bouw/bouw.mjs`.

## Beeld
- Eigen beeld van zwembadaanleg.be in `_bouw/bron-beeld/`. Slechts drie echte hoge-resolutiefoto's (overloopbad, demozwembad Nijlen, bakstenen woning); de rest zijn WhatsApp-foto's van 1024 px, die alleen klein gebruikt worden. De "highdef"-bestanden van de oude site zijn opgeschaald en worden niet groot getoond.
- Stockbeeld (Unsplash) alleen voor sfeer en detail, nooit als realisatie: zie `_bouw/stock/bronnen.md`.
- Productrenders van robots en lorem-ipsumpagina's van de oude site zijn niet overgenomen.

## Draaien en uitrollen
```
node server.js            # http://localhost:8681
```
Staat in `.claude/launch.json` als `aleau-website`. De server (Mettafel) bewaart aanvragen in `_data/aanvraag.json` en toont ze op `/beheer?token=...` (zet `BEHEER_TOKEN` in productie, optioneel `MELDING_URL`). Bij een storing biedt het formulier WhatsApp en bellen aan.

`vercel.json` bevat `cleanUrls` en 301-redirects van de oude adressen (`/pool/...`, `/product/...`, `/technieken/...`, `/services/lekdetectie/`, `/adres/`, enz.).

## Keuring
`keuring.mjs --streng`: 0 fouten. Gerepareerd na de browsercontrole: verwisselde cursieve en rechte Castoro-bestanden, een hoofdkop die op drie regels liep, onzichtbare cursieve woorden in donkere secties, kleine tikdoelen in de contactkaart, een te lange paginatitel. Resterende meldingen zijn bewust: tekst op foto's (het meetscript ziet de overlay niet), "jarenlange ervaring" staat in een klantreview.

## Open punten
- **Google-score en aantal reviews** (nu alleen vijf sterren met link naar Google).
- **Vestiging Schilde**: huisnummer op de Kasteeldreef en of bezoek daar mogelijk is (alleen gevonden op de zustersites).
- **LPW-prijzen** komen van de oude site (ca. 2022-2023): bevestigen. De Batibouw-actie (gratis warmtepomp) is weggelaten omdat de datum onbekend is.
- **Prijzen lekdetectie en winter/zomerklaar**: nu "forfait, vraag de prijs".
- **Foto van Stephan en het team**: er is nog geen portret; dat zou de pagina Over ons sterker maken.
- **Herkomst foto bakstenen woning** (`21.jpg`, stond los in hun uploads) bevestigen.
- **Definitief logo** in vector, als dat bestaat.
- **YouTube-kanaal** (genoemd op de zustersites): link aanleveren, dan komt het in de footer.
- De zustersites (lekzwembad.be, zwembadliner.be, zwembadrolluikherstelling.be) kunnen naar de nieuwe pagina's doorverwijzen.
