# Ali & van Es Boxing, nieuwe website

Boksschool in Eindhoven van Amar Mohamed Ali en Roel van Es, allebei oud-Nederlands kampioen. Gebouwd op 5 november 2026.

## Bekijken

```bash
node server.js
```

Daarna http://localhost:8490. Uitrollen: de map zoals hij is naar Vercel of een andere statische host; `vercel.json` zet nette URL's aan. `_bouw/` en `_meet/` horen niet online.

Pagina's opnieuw genereren na een wijziging in rooster, prijzen, lessen of reviews: `node _bouw/bouw.mjs` (alles staat bovenaan dat bestand). Beeld opnieuw maken: `zsh _bouw/beeld.sh` (regels in `_bouw/beeld.txt`).

## Concept

**Twee kampioenen in jouw hoek.** Van de huidige homepage: "Wil je jezelf tegenkomen in de ring, dan staan wij uiteraard in je hoek." Of je nu je eerste stoot zet of je eerste wedstrijd bokst, Roel en Amar staan in jouw hoek.

- **Hero:** de twee coaches op de rug gezien in hun Ali & van Es-jassen, kijkend naar de ring. Bij het openen slaat de oranje bliksem uit het logo in, met een korte flits.
- **USP's als rondekaarten:** de borden die tussen de rondes omhoog gaan (Ronde 1, 2, 3): twee trainers per les, op jouw niveau, voelt als familie.
- **De "&":** Amar en Roel naast elkaar met een groot ampersand dat meedraait met het scrollen, plus hun titels (NK 2011, 10 en 15 overwinningen op rij, sinds 2016 full focus).
- **De lessen als fotokaarten (bijgewerkt 8 december 2026):** vijf gelijke kaarten naast elkaar, elk met een vaste foto bovenin, de prijs, de lestijden en een link naar de les. De foto's die met de muis meezweefden zijn op verzoek verwijderd. Op mobiel schuif je door de kaarten.
- **Rode en blauwe hoek:** recreant en wedstrijdbokser naast elkaar.
- **Reviews als scorekaarten** van de jury.
- **Kleur:** inkt `#101114`, beton `#eceef0`, de oranje bliksem (`#ff6b3d`, iets lichter dan het oude `#f0523d` zodat inkt-tekst op een knop 7:1 haalt), het blauw van het embleem `#2b3fa0`. Kaarten krijgen een omlijning van oranje naar blauw: de rode en de blauwe hoek.
- **Type:** Anton (dicht bij de versleten blokletters van het logo) en Kumbh Sans. Zelf gehost.
- **Logo:** het echte logo en het embleem zijn vrijstaand gemaakt (wit en inkt, de bliksem blijft oranje). Bronbestanden in `_bouw/logo/`.

## Pagina's

index, lessen (vijf lessen met programma en voor wie), rooster (weekrooster, tarieven, FAQ), clinics (vitale werknemers, teambuilding, weerbaarheid, families), over-ons (vier trainers, het verhaal, de missie), club (waarom boksen, galerij, alle 23 reviews), contact (proefles online, Amar en Roel appen of bellen, inschrijfformulier, route, FAQ), proefles (de proeflesplanner).

## Beeld

Alle foto's komen van de huidige site, vooral de fotoshoot van Atelier Zoë (2025). Ze zijn allemaal omgezet naar zwart-wit met een koele staaltoon (het blauw van het embleem), zodat de iPhone-foto's van groepslessen en de professionele shoot één geheel vormen en de oranje bliksem het enige warme accent is. Geen stockbeeld gebruikt.

## Keuring

`keuring.mjs`: 0 fouten. Opgelost: vier te zware beelden, twee te lange titels. Blijft staan: "geen duidelijke knop in de hero" (vals alarm).
Op 8 december 2026 gevonden bij een controle met animaties aan en hersteld: het weekrooster op de roosterpagina bleef onzichtbaar (`data-stagger` zonder `data-rev`).
Browsermeting op 1440 en 375 breed op alle pagina's: geen horizontale scroll, koppen op hoogstens twee regels. Opgelost: oranje accentwoorden en kleine labels op lichte vlakken haalden geen 7:1 (nu donkerder of inktkleurig), knoppen van 6,7 naar 7,3:1, topbalk op mobiel liep over vier regels, hero-bullets en knoppen die op mobiel wrapten, de "&"-sectie op mobiel.

## Open punten (graag bevestigen vóór livegang)

1. **Prijzen:** de homepage van de oude site noemde €50 (boksen) en €45 (Boksfit), de aanbodpagina's €45/€50 en €40/€45. Op de site staan de bedragen van de aanbodpagina's. Opzegtermijn en inschrijfgeld stonden nergens.
2. **Privétraining:** "in overleg" (een oude pagina noemde €50 per uur).
3. **Rooster:** overgenomen van de contactpagina. Damesboksen (oude pagina) staat er niet meer in.
4. **WhatsApp:** de knoppen openen WhatsApp met het nummer van Amar (de oude site zei "bel of app"). Liever Roel, of beide?
5. **Telefoonnummer Roel:** 06 51 62 51 41 (de privétrainingpagina had 0651525141, waarschijnlijk een typfout).
6. **Trainers op de foto's:** Amar (foto-020), Roel (foto-021), Ahmad (foto-022) en Paulien (foto-023) zijn ingedeeld volgens de volgorde van de teampagina. De foto bij Kickfit is die van Paulien. Graag nakijken.
7. **Jaartal van Roels Nederlandse titel** ontbreekt; daarom staat bij 2011 alleen Amar.
8. **"Waarom boksen":** de claims "1000 calorieën per uur" en "uit onderzoek blijkt..." zijn niet overgenomen, omdat er geen bron bij stond.
9. **Inschrijven** gaat via het bestaande Google-formulier; het Squarespace-contactformulier is vervangen door WhatsApp, bellen en mail.
10. **Sponsors** (Bijster Care, ESE, EasySwift en anderen) staan niet op de site. Een sponsorbalk kan erbij als dat gewenst is.

## Engelse homepage (18 december 2026)
- `en/index.html` is de Engelse homepage, gebouwd uit de Nederlandse `index.html` door `_bouw/vertaal_en.py` (lijst met (nl, en)-paren; het script stopt als een Nederlandse zin niet meer gevonden wordt). Subpagina's blijven Nederlands; links ernaartoe krijgen `../`.
- Volgorde na een wijziging: `node _bouw/bouw.mjs`, daarna `python3 _bouw/vertaal_en.py`.
- De taalknop NL | EN staat in de kop van de homepage (`kop()` in `bouw.mjs`, alleen voor `index.html`), ook op mobiel naast de menuknop. Hreflang-links en de EN-url in `sitemap.xml` komen ook uit `bouw.mjs`. Onder 1200 px klapt het menu nu in, zodat de knop past. Stijl: `.taal` in `_bouw/site.css`.
- `js/main.js` zet op de EN-pagina de chip "Next training" (met Engelse lesnamen, `LES_EN`) en "today" in het Engels (`document.documentElement.lang === 'en'`). Het inschrijfformulier (Google Forms) blijft Nederlands.

## Proeflesplanner (19 december 2026)
- `proefles.html` met `js/proefles.js`: drie stappen in één kaart (wie komt er: voornaam, e-mail, ervaring; les en moment uit het echte rooster van de komende twee weken; bevestigen), daarna een eindkaart met datum, tijd, adres en ingang, wat je meeneemt, een agenda-bestand (.ics), route, verplaatsen en annuleren, en pas daar App Amar, Bel Roel en mail.
- Lessen en tijden komen uit `ROOSTER` en `LESSEN` in `bouw.mjs` (blok "PROEFLES (planner)", `window.AVE_PLANNER`). Groepsles boksen, Boksfit, Kickfit en jeugdboksen; privétraining gaat in overleg en staat er niet in. `proefles.html?les=kickfit` zet een les alvast aan (de knoppen op `lessen.html`).
- **Alleen de voorkant:** de proefles staat in localStorage van de browser; er gaat niets naar een server en er gaan geen mails uit. Echt maken vraagt opslag, een mailkoppeling en een overzicht voor Amar en Roel.
- Alle knoppen "Gratis proefles" / "Plan je proefles" (menu, hero, paginakoppen, slotband, hoeken, lessen, tarieven, actiebalk) gaan nu naar `proefles.html`. De contactpagina houdt App/Bel Amar en Roel als extra weg; de clinic-knoppen blijven WhatsApp; "Direct inschrijven" blijft het Google-formulier.
- De Engelse homepage linkt naar de Nederlandse planner (`../proefles.html`), net als naar de andere subpagina's.
