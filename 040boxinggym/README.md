# 040 Boxing Gym, nieuwe website

Boksschool van Patrick Mesters aan de Geldropseweg 67 in Eindhoven. Gebouwd 5 november 2026 met de website-bouwen-skill.

## Concept
**De zaal zelf.** In de zaal hangen spandoeken aan de ringtouwen ("Believe", "Discipline beats motivation", "Consistency is the secret") en vlaggen van leden aan alle wanden. De site neemt die twee dingen over:

- **Signatuur: de ringtouwen.** Drie touwen (rood, wit, rood) lopen als scheiding door de site, met de echte spandoeken eraan. Ze buigen door en veren terug op je scrollsnelheid (`js/main.js`, veer op `data-touwen`). Ook de drie USP-kaarten hangen aan een touw en zwaaien mee.
- **De vlaggenwand** draagt de vijf kernwaarden (Respect, Veiligheid, Betrokkenheid, Discipline, Plezier).
- Kernbelofte: echt leren boksen bij een oud-topbokser, zes dagen per week, voor één lage maandprijs, veilig voor iedereen.

## Ontwerp
- Kleur: inkt `#121214`, canvas `#f0efeb` / `#e5e3dd`, merkrood `#d8232f` (de knoppen), rood-diep `#b5121f` (rode tekst op licht), rood-licht `#ff5560` (accent op donker).
- Het rood is de eigen merkkleur van de huidige site (`#ec3642`), iets dieper gemaakt zodat witte knoptekst leesbaar blijft. De variatiecontrole meldt dat rood vaak voorkomt in het archief: bewust laten staan, het is de klantkleur. Het onderscheid zit in de touwen en de spandoeken.
- Type: Encode Sans (variabele breedte, smal en zwaar voor koppen, breed voor labels) en Host Grotesk voor tekst. Eerst Hubot Sans geprobeerd, maar die tekent de nul met een streep (€3θ): voor prijzen te verwarrend.
- Logo: het echte ronde zegel (`_bouw/bron/logo.png`), plus een omgekeerde versie voor donker (`assets/img/logo-wit.webp`). Vervangen kan op één plek: `logo()` in `_bouw/bouw.mjs`.
- Iconen: eigen set in `assets/iconen.svg`, scherpe hoeken, één familie.

## Beeld
Alles is eigen materiaal, geen stockfoto's:
- Bijlage "Boxing 040 content.zip": header (schaduwboksen voor het spandoek), negen foto's van de shoot en drie reels (verkleind tot `assets/video/reel-1..3.mp4`, zonder geluid, met posterbeeld).
- Huidige site: vijf foto's (zaal met vlaggen, kickboksen, jeugd, sparren, les in de ring) en het logo.

## Pagina's
`index.html`, `lessen.html` (vijf vormen, trainingstijden), `tarieven.html`, `club.html` (Patrick, missie, kernwaarden), `proefles.html` (de proeflesplanner), `contact.html` (gegevens, route, vraagformulier dat een kant-en-klare mail opent).

Alle pagina's komen uit `_bouw/bouw.mjs`. Gegevens, tijden, prijzen en reviews staan bovenaan dat bestand. Na een wijziging:

```bash
node _bouw/bouw.mjs
```

Stijl aanpassen in `_bouw/site.css`, daarna `_bouw/css.sh` (plakt site.css en motion.css samen tot `css/style.css`).

## Ronde 2 (8 december 2026)
- **Header.** "Leer echt boksen" is vervangen door **"De leukste boksschool van Eindhoven"** (letterlijk uit twee reviews, gekozen door de eigenaar op 8 december). Afgevallen: "Leer boksen van een oud-topbokser", "Word fit en sterk met boksen" en "Zes dagen per week boksen vanaf €30". De kop past op twee regels, ook op 390 breed; op mobiel is hij ongeveer 29 px.
- **Hero** staat hoog en links, de vier bullets onder elkaar.
- **Trainingstijden**: foto met het weekrooster als bord ernaast. Alle regels in één lettergrootte, "vandaag" gemarkeerd, de prijs als gewone regel in plaats van een groot getal.
- **Huisregels**: zes gelijke kaders (één inleiding plus vijf regels), alle tekst valt binnen het kader.
- **Koppen**: alle sectiekoppen en paginatitels staan op één regel, op 1440 en 390 breed.
- **Reviews**: score bovenaan, en naast "Lees alle reviews" een knop "Plaats een review" die rechtstreeks naar het schrijfscherm van Google gaat (place-id `ChIJQ5xt1HLZxkcRISCSdNxr158`, gecontroleerd in Google Maps).
- Overal heet het nu "gratis proefles".

## De proeflesplanner (alleen de voorkant)
`proefles.html` met `js/proefles.js`. Er draait geen server achter: het account en de proefles staan in `localStorage` van de browser, er gaan geen mails uit. Onderaan de planner staat daarom een regel "Voorbeeld". Die verdwijnt met `DEMO = false` in `bouw.mjs`.

Wat de bezoeker doet:
1. **Ronde 1, gegevens**: voornaam, e-mail, mobiel (niet verplicht), leeftijdsgroep en ervaring. Het account ontstaat hier, zonder wachtwoord (inloggen gaat straks met een link in de mail). Formulier eerst, tijd daarna: zo heeft de club de aanmelding ook als iemand halverwege afhaakt.
2. **Ronde 2, dag en tijd**: eerst de les (boksen, conditieboksen, jeugd of kickboksen), daarna alleen de trainingen van díe les in de komende twee weken. Wissel je van les, dan wisselen de tijden mee. De roosters per les staan in `LESROOSTER` bovenin `bouw.mjs`. Optie "ik neem iemand mee".
3. **Ronde 3, bevestigen**: samenvatting en één vinkje (fit genoeg, huisregels).
4. **Mijn proefles**: een ticket met datum en tijd, knoppen voor agenda (echt `.ics`-bestand met herinnering), route, verplaatsen en annuleren, de lijst "dit neem je mee", en een voorbeeld van de vier automatische mails (direct, 24 uur vooraf, 2 uur vooraf, de dag erna met het abonnement dat bij de leeftijd past). Bellen of mailen met de club staat eronder.
- Eén gratis proefles per persoon: wie er een heeft staan, kan alleen verplaatsen of annuleren. In het menu staat dan "Mijn proefles".

Waar dit op is gebaseerd (onderzoek 8 dec 2026, bronnen zijn softwareleveranciers, dus richtinggevend):
- 9Round: korte gastaanvraag, maximaal 7 dagen vooruit, alleen nieuwe bezoekers (9round.com/free-workout).
- PushPress: formulier eerst en dan de tijd; berichten direct, 24 uur vooraf, 2 tot 3 uur vooraf en na afloop; vriend meenemen in de 24-uursherinnering (help.pushpress.com).
- Glofox: no-show bij proeflessen vaak 20 tot 40 procent, lager met herinneringen en een persoonlijk bericht; kans op lid worden het grootst in de eerste 48 tot 72 uur (glofox.com/blog/gym-no-show-rate).
- Een knop om zelf te verplaatsen vond ik bij geen van de systemen bevestigd: dat is hier een eigen toevoeging.

Wat er nodig is om hem echt te maken (nog niet gebouwd):
- Een kleine achterkant die accounts en proeflessen opslaat en de vier mails verstuurt (Mettafel-patroon uit de skill).
- Een lijst voor de club: wie komt er vanavond, afvinken wie er was, en automatische opvolging bij niet komen opdagen.
- Sms of WhatsApp naast de mail, en een maximum per training als de club dat wil.

## Draaien en uitrollen
- Lokaal: `node server.js` (poort 8510).
- Live: `~/sites-deploy/publiceer.sh 040boxinggym`, daarna op `https://tinasheplmn-dev.github.io/sites/040boxinggym/`.

## Keuring
- `keuring.mjs`: 0 fouten. Waarschuwing "geen duidelijke knop in de hero" klopt niet (twee knoppen staan er, de controle leest de hero te kort). Variatie: rood is de klantkleur (zie boven).
- In de browser op 1440 en 390: contrast schoon op alle pagina's, behalve het grote omlijnde lesnummer op `lessen.html` (decoratief, `aria-hidden`). "Onzichtbare inhoud" is het dichte mobiele menu. Op `contact.html` tellen de visueel verborgen keuzerondjes als kleine tikdoelen; het klikbare label eromheen is 48 px.

## Open punten
1. **Trainingstijden**: site zegt ma t/m vr 19.00-20.30 en za 10.00-11.30, Google zegt "opent 18.30". Welke klopt?
2. **Kickboksen**: op welke twee avonden? Nu staat er alleen "tweemaal per week".
3. **Prijzen** (€30 / €35 / €40, kickboksen €30) komen van de huidige site: bevestigen voor livegang. Inschrijfgeld en opzegtermijn zijn onbekend.
4. **Selena**: rol, achternaam en of ze op de clubpagina mag. Ze komt nu voor via reviews (lessen, clinic voor een voetbalteam).
5. **Drie generaties familie Mesters**: staat in een review, nu als "leden vertellen" verwoord. Bevestigen of uitbreiden.
6. **Patrick**: titels, jaartallen en licenties ontbreken. Met concrete prestaties wordt het verhaal sterker.
7. **WhatsApp**: werkt 06 46 80 81 25 ook via WhatsApp? Dan komt er een WhatsApp-knop bij.
8. **KvK-nummer** voor de footer.
9. **Google**: 5,0 uit 16 reviews. Onder de 20 tonen we alleen de score; bij meer reviews kan het aantal erbij.
10. **Clinics voor teams**: alleen bekend uit een review. Aanbieden als dienst?
11. **Planner, dagen per les**: alleen boksen volgt de echte trainingstijden. De dagen van conditieboksen, jeugd en kickboksen zijn een voorbeeldindeling binnen die tijden (de huidige site noemt ze niet). De club vult de echte dagen in `LESROOSTER` in.
11b. **Planner, aannames die de club moet bevestigen**: tien minuten eerder komen, meetrainen met de groep, verplaatsen tot twee uur vooraf, één proefles per persoon, iemand meenemen.
