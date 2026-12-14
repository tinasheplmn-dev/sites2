# Praktijk Beethoven, website

Nieuwe website voor Huisartsenpraktijk Beethoven, Beethovenlaan 334, Tilburg Noord. Gebouwd op 20 oktober 2026 met de skill `website-bouwen` op basis van `_bouw/dossier.md` en de volledige uitlezing van alle 25 pagina's van huisartsenbeethoven.praktijkinfo.nl.

## Concept

**Kernbelofte:** u weet binnen een paar seconden hoe u ons bereikt en wat u nu moet doen, ook als het spoed is.

**Het ene idee: het ritme van de praktijkdag.** Beethoven is muziek, maar zonder kitsch: de vijf lijnen van een notenbalk worden de dagbalk van 8.00 tot 17.00 uur. Elke lijn is een kanaal (assistente aan de lijn, spreekuur, telefonisch spreekuur, digitale assistente, spoedlijn). Een live nu-markering (Europe/Amsterdam-tijd) laat zien waar de dag staat, en het blok dat nu loopt kleurt donker. De notenbalk komt subtiel terug in de hero, de paginakoppen, de slotband, het OG-beeld en het lijst-merkteken (een kleine notenkop).

**Live bereikbaarheidskaart in de hero.** Zegt per moment: "De assistente is nu aan de lijn", "Om 11.00 uur is de assistente weer aan de lijn", "Nu bereikbaar via de digitale assistente" of "De praktijk is gesloten". De spoedregel wisselt mee: overdag 013-4551416 toets 1, daarbuiten de huisartsenpost. Ook de spoedknop in de mobiele actiebalk belt overdag de praktijk en daarbuiten de huisartsenpost. Alles fail-open: zonder JavaScript staat er de vaste tijdenregel en wijst de spoedknop naar `spoed.html`. Testen kan met `?tijd=2-10:15` (dag 1-7, maandag = 1).

**Weekrooster** onder de dagbalk: welke arts op welke dag spreekuur heeft en welk telefonisch spreekuur er is, met de keuzetoetsen. Vandaag krijgt een markering; op mobiel is het een carrousel die op vandaag opent.

## Pagina's

| Pagina | Inhoud |
|---|---|
| `index.html` | Hero met live status, takenrouter (6 taken, spoed als enige in rood), dagbalk, weekrooster, spoedband, nieuwbouw Nordèz, artsen, MijnGezondheid.net |
| `afspraak.html` | Afspraak maken (stappen, digitale assistente toets 9), spreekuren en werkdagen, 8 soorten spreekuur, telefonisch spreekuur met keuzetoetsen, beeldbellen (VIPLive), huisbezoek, handelingen bij de assistente, SOH, seksualiteit-, osteoporose- en allergiespreekuur, POH somatiek en GGZ, vragenlijsten, geen kosten |
| `recepten.html` | Herhaalservice Klijsen/Quirijnstok, afhaalautomaat, stroomschema huisarts of specialist (uit de pdf van PrimaCura/ETZ omgezet naar HTML), MijnGezondheid.net, Digispreekuur, e-consult, uitslagen, 4 prikposten Diagnovum plus ETZ |
| `spoed.html` | 112, overdag toets 1, huisartsenpost, SEH Elisabeth, Eerste Hart Hulp TweeSteden, Moet ik naar de dokter?, Thuisarts.nl |
| `team.html` | Alle 20 medewerkers per rol met foto, tekst en werkdagen (Lisa zonder foto: nette initiaal) |
| `praktijk.html` | Visie, nieuwbouw Nordèz, aanpak overgewicht, leefstijlcoaches, samenwerking Tilburg Noord, accreditatie en NPA-vragenlijsten, opleidingspraktijk, inschrijven (gesloten, behalve gezinsuitbreiding) |
| `vragen.html` | Veelgestelde vragen, [Ont]Regel de Zorg, elektronisch patiëntendossier (LSP) |
| `klachten.html` | Klachtenregeling (SKGE, geschilleninstantie) en klachtenformulier |
| `contact.html` | Adres, telefoon, e-mail, alle tijden, route (link naar Google Maps, geen API-key) |
| `privacy.html` | Privacyverklaring, opgeschoond (zonder de "Demopraktijk"-resten), plus een blok over deze website |

## Keuzes

- **Aanspreekvorm u.** De skill schrijft je voor; de praktijk gebruikt zelf u, en in een medische context met veel oudere patiënten past dat beter.
- **Telefoontijden** komen van de homepagina (8.00-10.30 en 11.00-11.45 met de assistente, daarna digitaal tot 17.00). De pagina "Afspraken" van de oude site zegt 8.00-11.30. Zie open punten.
- **Kleur**: marine `#0d2340` uit het logo als inkt, `#12315a` als knopkleur, koel wit `#f6f8fb`, `#eaf0f7` als sectiewissel. Rood `#9e0f24` uitsluitend voor spoed (iets donkerder dan het dossier voorstelde, zodat het overal 7:1 haalt). Het generieke templaterood van de oude site is vervallen.
- **Typografie**: Newsreader (koppen, rustige serif) en Atkinson Hyperlegible (tekst, ontworpen voor slechtzienden), zelf gehost als woff2. Body 18 px. Let op: Atkinson heeft bewust een doorgestreepte nul (0); dat is een leesbaarheidskeuze, geen fout.
- **Vorm**: bijna scherpe hoeken (2 px) op kaarten, pil-knoppen. Afgeweken van de 10 px uit het dossier omdat de variatiecontrole 5-10 px als sjabloongewoonte markeert, en omdat scherp beter past bij een informatieve, documentachtige site.
- **Logo**: het bestaande logo (banner.jpg, 1828x853) is opgeschoond tot een vrijstaande webp/png met echte transparantie (kleur-naar-alfa, zodat de grijze buste en de randen zonder witte halo blijven). Eén vervangbaar bestand: `assets/img/logo-beethoven.webp` (header en footer), `logo-beethoven.png` (JSON-LD). Gekozen boven een nieuw woordmerk omdat patiënten de buste en het woordmerk herkennen. De favicon is de "B" uit het logo, wit op marine.
- **Geen reviews, geen verkoopknoppen.** Wel duidelijke acties: bellen, spoed, huisartsenpost, inloggen MijnGezondheid.net.
- **Klachtenformulier** op het Mettafel-backendpatroon (`server.js`, soort `klacht`, verplicht achternaam en klacht). Alleen de velden van het oude formulier; bij de klacht staat dat medische gegevens alleen nodig zijn als ze de klacht verklaren. Fail-open: zonder JavaScript post het formulier naar `mailto:`; lukt verzenden niet, dan verschijnt een melding met e-mail en telefoon. Getest tot en met bevestiging (K-2026-0001) en beheerpagina; testdata is verwijderd.
- **Pdf's**: de vragenlijst suikerziekte/hart- en vaatziekten en het stroomschema herhaalrecept staan nu lokaal in `assets/docs/`. De astma- en COPD-vragenlijsten linken (zoals op de oude site) naar pdf's van andere praktijken.
- **Iconen**: eigen sprite `assets/iconen.svg` (lijnstijl op Lucide-basis). Betekenistoets: telefoon = bellen, telefoon met pijl = terugbelverzoek, headset = assistente aan de lijn, kruis = spoed, pil = recept, envelop = e-consult, kalender = afspraak/werkdagen, huis = huisbezoek, klembord = uitslag, druppel = bloedprikken, reageerbuis = labuitslag, stethoscoop = spreekuur, maan = avond/nacht (huisartsenpost), zon = overdag, sirene = 112, ziekenhuis = SEH/polikliniek, hart met hartslag = Eerste Hart Hulp, slot = inschrijving gesloten, schild = privacy, laptop met vinkje = online inloggen.
- **Motion**: `css/motion.css` en `js/motion.js` uit de skill, rustig ingezet (secties zweven op, stagger op rasters, hero-opening, gordijn-wipe op de nieuwbouwimpressie, zwevend label). Het signatuur-effect is de nu-markering die naar het huidige tijdstip schuift.
- **Mobiel**: vaste actiebalk (Bellen, Spoed, Recept), menu als overlay, weekrooster en artsen als carrousel, takenrouter compact, team als lijst met foto links.

## Beeld

Alle beeld komt van de huidige site (lokaal verwerkt, niets wordt gehotlinkt):
- Teamportretten (`assets/img/team-*.webp`), bijgesneden naar 4:5, 600 px breed (Tamara en de tweede Merel 480 px, kleinere bronnen; bij Merel zijn de zwarte balken weggesneden).
- `nieuwbouw-nordez.webp`: render van de nieuwbouw, 976 px (de grootste beschikbare versie).
- `og-beethoven.jpg` (1200x630) is zelf opgebouwd uit het logo, Newsreader en de notenbalk.
- Geen stockbeeld en geen AI-beeld.

Bewerkscripts staan buiten de projectmap; opnieuw draaien is niet nodig.

## Draaien

```bash
node server.js            # http://localhost:8221 (of PORT=xxxx node server.js)
```

In `.claude/launch.json` staat de configuratie "beethoven" (poort 8221). Tijdens de bouw zat er op 8221 een server van een andere chat; de controle is daarom op poort 8231 gedaan.

Teksten aanpassen: bewerk `_bouw/paginas/*.html` en draai `node _bouw/bouw.mjs`. Dat bouwt alle pagina's met de gedeelde kop, voet, metadata, JSON-LD, `sitemap.xml` en `robots.txt`. Domeinnaam staat bovenin `bouw.mjs` (`SITE`).

## Uitrollen

- **Alleen statisch (Vercel, Netlify, GitHub Pages)**: alles werkt, behalve het opslaan van klachten; het formulier valt dan terug op de melding met e-mail en telefoon. `vercel.json` staat klaar.
- **Met klachtenformulier**: host `server.js` op een Node-host (Railway, Render, Fly of een VPS). Zet `BEHEER_TOKEN` (verplicht, anders is het wachtwoord "mettafel") en optioneel `MELDING_URL` (webhook bij een nieuwe klacht). Beheer: `/beheer?token=...`. Klachten staan in `_data/klacht.json`; die map staat in `.gitignore` en hoort nooit in een repository.

## Controle

- Keuring (`keuring.mjs`): 0 fouten. Resterende waarschuwing: "accentkleur lijkt op 23 eerdere sites" is een misser van het script; het pakt `#a35c00`, de kleur van het statusstipje, als accent. Het echte accent is marine.
- Browser, alle 10 pagina's op 1440 en 390: contrast 0 meldingen (na het donkerder maken van het spoedrood), geen horizontale scroll, tikdoelen in orde. Melding "4 blokken onzichtbaar" op 390 is het dichtgeklapte mobiele menu (bedoeld).
- Hersteld na de eerste ronde: spoedrood van 6,8:1 naar 8:1, kopspatiëring op 0 (serif), leesbreedte, sectiepadding op subpagina's, tikdoelen van inline links en footer, smalle blokken in de dagbalk zonder afgekapte tekst, overlappende tijdlabels op mobiel, artsenprofielen over de volle breedte, mobiel menu onder de topbalk, dubbele huisartsenpost-regel in de weekendstand, tabelcellen met tijden niet meer afbreken.

## Open punten

1. **Telefoontijden**: assistente tot 11.45 uur (homepagina, aug 2026) of tot 11.30 uur (pagina Afspraken)? Ook: wat hoort een beller tussen 10.30 en 11.00 uur? De site zegt nu "om 11.00 uur weer aan de lijn, spoed toets 1".
2. **Domeinnaam** bevestigen; nu staat `https://www.mcbeethoven.nl` in canonical, sitemap en JSON-LD.
3. **Foto van Lisa** ontbreekt (initiaal als plaatsvervanger). Assistentes staan alleen met voornaam.
4. **Vrouwenspreekuur**: de oude site noemt zowel de doktersassistente als praktijkverpleegkundige Marlijn Roks. De site noemt Marlijn (haar eigen profieltekst).
5. **Osteoporosespreekuur** staat op naam van Aniek Meewis, die inmiddels praktijkmanager is en "bijna niet meer op het spreekuur" komt. Klopt dit nog?
6. **Imane**: profiel zegt "3 dagen per week", maar noemt 4 werkdagen. De site toont de 4 werkdagen.
7. **Bloedprikken**: de homepagina noemt de prikpost "locatie Apotheek Klijsen", de bloedprikpagina "Gezondheidscentrum Beethoven, Beethovenlaan 338" (zelfde tijden). Samengevoegd; graag bevestigen. Voor ETZ zegt de oude site zowel "zonder afspraak" als "eerst een afspraak maken".
8. **Vragenlijsten astma en COPD** linken naar pdf's van andere praktijken. Liever eigen versies aanleveren.
9. **Klachtenformulier**: wie leest de klachten en hoe snel? De bevestiging zegt nu dat de praktijk contact opneemt. Ook het mailadres voor meldingen instellen (`MELDING_URL`).
10. **Privacytekst** is opgeschoond en bevat een nieuw blok over deze website (geen cookies, geen statistieken). Laten nalezen door de praktijkmanager.
11. **Huisartsenpost "op afspraak"** komt uit het zijblok van de oude site; bevestigen.
12. **Nieuwbouw**: zodra er een definitieve foto of opleverdatum is, de impressie en tekst vervangen.

## Nacontrole (hoofdchat, 20 okt 2026)
- Hero omgezet naar marineblauw (donkerblauw en wit, zoals gevraagd) met de notenbalklijnen licht erin en een rij met
  de vier huisartsen die naar de teampagina linkt. Reden: de witte opening miste beeld en herkenning.
- Bereikbaarheidskaart krijgt een effen witte ondergrond zodat ook de contrastmeting hem goed leest.
- Lokale preview draait nu op poort 8321 (`PORT=8321 node server.js`), want 8221 was bezet door een andere site.

## Ronde 2 (21 okt 2026, feedback eigenaar)
- Nieuwe kop "Goede zorg, dichtbij huis." (uit de eigen visie van de praktijk) met drie informatietegels eronder.
- Alle 78 bullets hebben nu een eigen betekenisvol icoon (headset, pil, pleister, oor, spuit, dossier, slot, enz.)
  in een marineblauwe tegel met lichtblauw accent; op donker een witte tegel. Zeven iconen zijn bijgetekend.
- `server.js` ondersteunt nu Range-verzoeken (nodig voor video en pdf in Safari).

## Ronde 3 (8 dec 2026, feedback eigenaar)
- "Welke arts werkt wanneer" is nu één roostertabel: per zorgverlener een rij met foto, de vijf werkdagen als kolommen
  (vinkje of streepje), en de keuzetoets voor het telefonisch spreekuur erachter. Vandaag is gemarkeerd. Op mobiel wordt
  elke rij een kaart met vijf dagblokjes.
- Footer opnieuw opgezet: bovenaan drie blokken (Bel de praktijk, Spoed, Bezoekadres), daaronder drie linkkolommen
  (Regelen, Praktijk, Online) en de onderregel. Donkerblauw met witte blokken.
