/* ============================================================
   BAZEN VAN DE RING — eventconfiguratie
   Wijzig hier de eventgegevens; datum/locatie/countdown op
   alle pagina's worden hieruit gevuld.
   ============================================================ */
window.BVDR = {
  // Eventdatum (ISO). Aanvangstijd is een aanname — pas aan zodra bekend.
  eventDate: '2027-12-11T12:00:00',
  eventDateText: 'Zaterdag 11 december 2027',
  eventDateTextEn: 'Saturday 11 December 2027', // voor en/index.html
  eventDateShort: '11.12.2027',
  location: 'Sporthal De Schutskamp',
  city: 'Den Bosch',

  // TICKETLINK: nog aan te leveren door de opdrachtgever.
  // Leeg = koopknoppen vallen terug op e-mail naar Ling Ho Gym.
  ticketUrl: '',

  tickets: [
    { name: 'Early Bazen', price: '€40', status: 'uitverkocht' },
    { name: 'Regular Bazen', price: '€45', status: 'beschikbaar' },
    { name: 'Late Bazen', price: '€50', status: 'later' },
    { name: 'VIP Bazen', price: 'Op aanvraag', status: 'aanvraag' },
  ],

  organisator: 'Ling Ho Gym',
  address: 'Helftheuvelweg 11, Den Bosch',
  phone: '06 11079072',
  phoneHref: 'tel:+31611079072',
  email: 'info@linghogym.com',
  instagram: 'https://www.instagram.com/bazenvandering',
};
