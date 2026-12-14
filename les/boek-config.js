'use strict';
/* Instellingen van het reserveringssysteem van Le's Barbershop.
   Pas hier openingstijden, behandelingen en prijzen aan; de site en de
   beheerpagina volgen vanzelf. Uren en prijzen: nog te bevestigen door Les. */
module.exports = {
  zaak: { naam: "Le's Barbershop", adres: "Snellestraat 17a, 5211 EM 's-Hertogenbosch", telefoon: '+31655307514', telefoonTekst: '06 55 30 75 14', domein: 'lesbarbershop.nl' },
  /* 0 = zondag ... 6 = zaterdag; [open, sluit] in uren */
  tijden: { 2: [9, 17], 3: [9, 17], 4: [9, 17], 5: [9, 17], 6: [9, 16] },
  dicht: [],                 /* losse dichte dagen, bijvoorbeeld '2026-12-25' */
  stap: 30,                  /* om de hoeveel minuten een afspraak kan beginnen */
  minVooraf: 20,             /* minuten vooraf dat vandaag nog te boeken is */
  vooruit: 28,               /* aantal dagen vooruit */
  standaard: 'knippen',      /* staat al gekozen als iemand de pagina opent */
  woorden: { wie: 'kapper', afspraak: 'reservering' },
  boekPagina: 'reserveren.html',
  herhaal: true,             /* vaste afspraak: om de zoveel weken, zelfde tijd */
  reeksAantal: 6,
  drukte: true,              /* de drukte-knop: /drukte?token=... */
  drukteMinuten: 60,         /* zo lang blijft een stand op de site staan */
  reviewUrl: '',             /* vul de Google-reviewlink in zodra die bekend is */
  beheerKleur: '#9e1226',
  behandelingen: [
    { id: 'knippen', naam: 'Knippen', oms: 'Heren en dames, wassen en in model', prijs: 25, duur: 30 },
    { id: 'kids', naam: 'Kids knippen', oms: 'Tot en met 12 jaar', prijs: 21, duur: 30 },
    { id: 'baard', naam: 'Baard', oms: 'Trimmen en in model', prijs: 17, duur: 30 },
  ],
  mensen: [{ id: 'les', naam: 'Les', rol: 'Kapper en eigenaar' }],
};
