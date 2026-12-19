# Boxingstudio MM, nieuwe website

Personal en smallgroup boxing van Mourad Chentouf, Willemstraat 17, Eindhoven. Gebouwd 5 november 2026 met de website-bouwen-skill.

## Concept
**De gele muur.** In de nieuwe studio staan zwarte bokszakken met BOXINGSTUDIO MM tegen een gele muur met geschilderde motto's: "Prove them wrong", "Never give up", "There is no easy way".

- **Signatuur: de geschilderde motto's.** In de hero schildert "Prove them wrong" zich bij het openen, en de motto's komen terug in de slotband en de gele band boven de footer. De aparte gele muur-sectie op de homepage is in ronde 2 geschrapt (zie hieronder).
- **De USP's zijn bokszakken**: drie kaarten in de vorm van een zak, aan een ketting, die nazwaaien als je erover gaat.
- Kernbelofte: een eigen motivator die je verder duwt dan je zelf zou gaan, 1-op-1 of in een kleine groep, zeven dagen per week, midden in Eindhoven.

## Ontwerp
- Kleur: inkt `#0f0f0e` / `#191917`, geel `#f6b915`, krijtwit `#f4f1e8`. Donker zoals de zaal op Instagram, geel als de muur.
- Het geel is de huisstijl van MM (Instagram, rooster, nieuwe zaal, en de opdracht). De variatiecontrole meldt dat geel/oranje vaker voorkomt: bewust laten staan. De huidige site meet koraal en groen, maar dat zijn standaardkleuren van het Avada-thema, geen merk.
- Type: Sofia Sans Extra Condensed (koppen), Afacad (tekst), Permanent Marker alleen voor de geschilderde motto's. Drie lettertypen is één meer dan de skill wil; de marker is de signatuur en komt nergens anders voor.
- Logo: het echte logo, opnieuw vrijstaand gemaakt uit `_bouw/bron/logo-full.png` (wit voor donker, zwart voor geel). De oude transparante PNG was kapot (wit vlak). Vervangen kan op één plek: `logo()` in `_bouw/bouw.mjs`.
- Iconen: eigen set in `assets/iconen.svg`, ronde lijnen, één familie.

## Ronde 2 (8 december 2026)
- **Gele muur-sectie weg** van de homepage, en het gele vlak op de teampagina is vervangen door de echte foto van de muur in de studio ("We build strong mindsets").
- **De vier feiten** uit die sectie (5,0 uit 211 reviews, 7 dagen open, 30 minuten per groepsles, 1-op-1 of met een vriend) staan nu als strook onder de drie bokszakken.
- **Reviewsectie opnieuw**: uitgelichte review naast een gele scorekaart, daaronder drie kolommen van twee reviews die samen een gesloten blok vormen (geen lege hoek meer). Elke review heeft een Google-icoon.
- **Knop "Plaats een review"** op de scorekaart, rechtstreeks naar het schrijfscherm van Google (place-id `ChIJ9a7i3ajZxkcR05aBEUsBp5s`, gecontroleerd in Google Maps).
- **Koppen** op één regel, op 1440 en 390 breed; de uitleg staat in het regeltje erboven.

## Beeld
- Header: de aangeleverde foto van de gele studio (1672 breed).
- Trainers: de zwart-witportretten van de huidige site (Mourad, Silvia, Aida).
- Instagram: de twaalf nieuwste beelden van @boxingstudiomm, lokaal opgeslagen (geen hotlinks). Ze zijn maximaal 640 px hoog; ze staan daarom alleen klein (collage, tegels).
- Geen stockfoto's: de stockbeelden van de oude site zijn eruit.

## Pagina's
`index.html`, `personal-training.html`, `groepslessen.html` (smallgroup, women-only, kids), `rooster-en-prijzen.html`, `team.html`, `contact.html` (WhatsApp-keuzes per les).

Alle pagina's komen uit `_bouw/bouw.mjs`. Gegevens, rooster, prijzen, team en reviews staan bovenaan. Na een wijziging:

```bash
node _bouw/bouw.mjs
```

Stijl aanpassen in `_bouw/site.css`, daarna `_bouw/css.sh`.

## Draaien en uitrollen
- Lokaal: `node server.js` (poort 8511).
- Live: `~/sites-deploy/publiceer.sh boxingstudiomm`, daarna op `https://tinasheplmn-dev.github.io/sites/boxingstudiomm/`.

## Keuring
- `keuring.mjs`: 0 fouten. "Geen duidelijke knop in de hero" klopt niet (twee knoppen, de controle leest de hero te kort). Variatie: geel is de klantkleur.
- In de browser op 1440 en 390: contrast schoon op alle pagina's. Tikdoelen van tekstlinks vergroot tot 44 px.

## Open punten
1. **Rooster**: overgenomen van het roosterbeeld op de huidige site (juni 2024). Daarop staan nog Geldropseweg 67 en WhatsApp 06-25256161. Klopt het rooster nog op de Willemstraat?
2. **Prijzen** staan sinds juni 2024 op de site: bevestigen voor livegang. De membershipkorting staat er dubbel (€10 op elke sessie, €20 bij 60 minuten); nu getoond als €10 op 30 en €20 op 60 minuten.
3. **Leeftijd**: de FAQ zegt minimaal 16 jaar, maar er is een kidsles. Weggelaten tot het duidelijk is.
4. **Team**: Sem en Wim komen alleen in reviews voor, zonder foto. Aida: welke lessen geeft zij? Wie geeft de kidsles? Is "Motivator Mo" Mourad?
5. **Headerfoto**: is dit de nieuwe zaal? Instagram toont een zwarte zaal met gele ringtouwen.
6. **Vrij trainen en Pilates**: staan op het roosterbeeld, niet in de prijzen. Inbegrepen bij een abonnement?
7. **KvK, voorwaarden en privacyverklaring** ontbreken.
8. **Google**: 5,0 uit 211 reviews (5 nov 2026). Aantal bijwerken als het groeit (`G.aantal` in bouw.mjs).

## Engelse homepage (18 dec 2026)
- `en/index.html` is de Engelse homepage. Alleen de homepage; subpagina's blijven Nederlands (links vanuit EN gaan naar `../`).
- Hij wordt gebouwd uit de Nederlandse `index.html` door `_bouw/vertaal_en.py` (lijst met NL/EN-paren). Na elke wijziging: `node _bouw/bouw.mjs && python3 _bouw/vertaal_en.py`. Het script stopt als een Nederlandse zin niet meer gevonden wordt; werk dan het paar bij.
- Taalknop NL | EN staat in de kop naast het menu (ook op mobiel, naast de menuknop); alleen op de homepage. Bron: `kop()` in `bouw.mjs`, stijl `.taal` in `_bouw/site.css`. hreflang-links in `head()`.
- De open-status-chip (`js/main.js`) toont Engels als `<html lang="en">`.

## Try-out boeken en betalen (19 dec 2026)
- `proefles.html` is de planner: stap 1 gegevens (voornaam, e-mail, ervaring, taal), stap 2 training en moment, stap 3 afrekenen met iDEAL (bankkeuze als knoppen), daarna de eindkaart "Betaald, je try-out staat" met agenda-bestand (.ics), route, meenemen en WhatsApp/bellen.
- Alle knoppen "Boek je try-out" (kop, mobiel menu, hero, paginakoppen, slotband, actiebalk, "Probeer een les") gaan naar `proefles.html`; vanaf personal training en groepslessen met `?les=` voorgekozen. Contact houdt WhatsApp en bellen als extra weg.
- Alleen front-end: `js/proefles.js` bewaart alles in localStorage, er gaat niets naar een server en de betaling wordt alleen afgebeeld. Voor livegang: een betaalprovider (bijv. Mollie of Stripe) en bevestigingsmails aansluiten op dezelfde gegevens.
- Bron: blok "TRY-OUT PLANNER" in `_bouw/bouw.mjs` (`PLANNER`, `BANKEN`), stijl onder "TRY-OUT PLANNER" in `_bouw/site.css`.
- Groepslessen komen uit `ROOSTER`. **Open punt:** personal training is op afspraak; `PT_MOMENTEN` (werkdagen 07.30, 12.30, 20.00; weekend 10.00, 14.00) is een aanname tot de studio zijn vrije momenten doorgeeft. Ook de try-outprijs van €15 geldt nu voor elke training, ook women-only en kids: bevestigen.
