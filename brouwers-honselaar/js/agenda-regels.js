/* Agendaregels van Brouwers Honselaar, powered by Mettafel.
   Eén bestand voor de server en de browser, zodat beide precies dezelfde vrije tijden berekenen.
   Aanpassen? Alleen INSTELLING hieronder. */
(function (root, maak) {
  if (typeof module === 'object' && module.exports) module.exports = maak(); else root.BHAgenda = maak();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var INSTELLING = {
    makelaars: 2,               /* Jacques en George: twee afspraken tegelijk kan */
    dagenVooruit: 21,
    zone: 'Europe/Amsterdam',
    /* starttijden binnen de openingstijden 9.00-12.30 en 13.30-17.30 */
    tijden: ['09:00', '09:45', '10:30', '11:15', '13:30', '14:15', '15:00', '15:45', '16:30'],
    duur: { bezichtiging: 30, keukentafel: 45 }
  };
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  function vandaag(nu) { /* JJJJ-MM-DD in Nederland, ongeacht waar de server staat */
    return new Intl.DateTimeFormat('en-CA', { timeZone: INSTELLING.zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(nu || new Date());
  }
  function d(iso) { var p = iso.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
  function iso(x) { return x.toISOString().slice(0, 10); }
  function plus(isoDatum, n) { var x = d(isoDatum); x.setUTCDate(x.getUTCDate() + n); return iso(x); }
  function pasen(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, e = Math.floor(b / 4), f = b % 4, g = Math.floor((b + 8) / 25), h = Math.floor((b - g + 1) / 3);
    var i = (19 * a + b - e - h + 15) % 30, k = Math.floor(c / 4), l = c % 4, m = (32 + 2 * f + 2 * k - i - l) % 7, n = Math.floor((a + 11 * i + 22 * m) / 451);
    var mnd = Math.floor((i + m - 7 * n + 114) / 31), dag = ((i + m - 7 * n + 114) % 31) + 1;
    return iso(new Date(Date.UTC(j, mnd - 1, dag)));
  }
  function feestdagen(j) {
    var p = pasen(j), konings = d(j + '-04-27').getUTCDay() === 0 ? j + '-04-26' : j + '-04-27';
    var f = {};
    f[j + '-01-01'] = 'Nieuwjaarsdag'; f[plus(p, 1)] = 'Tweede paasdag'; f[konings] = 'Koningsdag';
    f[plus(p, 39)] = 'Hemelvaartsdag'; f[plus(p, 50)] = 'Tweede pinksterdag'; f[j + '-12-25'] = 'Eerste kerstdag'; f[j + '-12-26'] = 'Tweede kerstdag';
    return f;
  }
  function werkdag(isoDatum) { var w = d(isoDatum).getUTCDay(); return w > 0 && w < 6 && !feestdagen(+isoDatum.slice(0, 4))[isoDatum]; }
  function bezet(a) { return a.status !== 'geannuleerd'; }

  /* afspraken: [{datum,tijd,woning,status}], blokkades: [{datum,tijd}] waarbij tijd 'dag' de hele dag is */
  function isVrij(datum, tijd, soort, woning, afspraken, blokkades) {
    if ((blokkades || []).some(function (b) { return b.datum === datum && (b.tijd === 'dag' || b.tijd === tijd); })) return false;
    var op = (afspraken || []).filter(function (a) { return bezet(a) && a.datum === datum && a.tijd === tijd; });
    if (op.length >= INSTELLING.makelaars) return false;
    return !(soort === 'bezichtiging' && op.some(function (a) { return a.woning === woning; }));
  }
  function dagen(opt) {
    var start = vandaag(opt.nu), uit = [];
    for (var i = 1; i <= INSTELLING.dagenVooruit; i++) {
      var datum = plus(start, i);
      if (!werkdag(datum)) continue;
      uit.push({ datum: datum, tijden: INSTELLING.tijden.map(function (t) { return { tijd: t, vrij: isVrij(datum, t, opt.soort, opt.woning, opt.afspraken, opt.blokkades) }; }) });
    }
    return uit;
  }
  function magBoeken(a, opt) {
    var start = vandaag(opt.nu);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(a.datum || '') || INSTELLING.tijden.indexOf(a.tijd) === -1) return 'Kies een dag en een tijd.';
    if (a.datum <= start || a.datum > plus(start, INSTELLING.dagenVooruit) || !werkdag(a.datum)) return 'Deze dag kan niet gekozen worden.';
    if (!isVrij(a.datum, a.tijd, a.soort, a.woning, opt.afspraken, opt.blokkades)) return 'Dit moment is net bezet. Kies een andere tijd.';
    return '';
  }
  function lang(isoDatum) { var x = d(isoDatum); return DAGEN[x.getUTCDay()] + ' ' + x.getUTCDate() + ' ' + MAANDEN[x.getUTCMonth()]; }
  function kort(isoDatum) { var x = d(isoDatum); return { dag: DAGEN[x.getUTCDay()].slice(0, 2), nr: x.getUTCDate(), maand: MAANDEN[x.getUTCMonth()].slice(0, 3) }; }
  function punt(t) { return t.replace(/^0/, '').replace(':', '.'); }

  /* lokale tijd in Nederland naar UTC, met zomertijd */
  function utc(datum, tijd, plusMin) {
    var basis = Date.parse(datum + 'T' + tijd + ':00Z');
    var delen = {}; new Intl.DateTimeFormat('en-GB', { timeZone: INSTELLING.zone, hour: '2-digit', minute: '2-digit', hour12: false, day: '2-digit' }).formatToParts(new Date(basis)).forEach(function (p) { delen[p.type] = p.value; });
    var verschil = (+delen.hour * 60 + +delen.minute) - (+tijd.slice(0, 2) * 60 + +tijd.slice(3));
    return new Date(basis - verschil * 60000 + (plusMin || 0) * 60000).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  }
  function icsTekst(s) { return String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function ics(lijst, kantoor) {
    var r = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Brouwers Honselaar//Agenda powered by ServeMore.nl//NL', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:' + (kantoor ? 'Afspraken via de website' : 'Brouwers Honselaar')];
    lijst.filter(bezet).forEach(function (a) {
      var bez = a.soort === 'bezichtiging', plek = bez ? a.woning : (a.adres || '');
      var titel = kantoor ? (bez ? 'Bezichtiging ' : 'Waardebepaling ') + plek + ' · ' + (a.naam || '') : (bez ? 'Bezichtiging ' + plek : 'Jacques of George komt langs');
      r.push('BEGIN:VEVENT', 'UID:' + a.id + '@brouwershonselaar.nl', 'DTSTAMP:' + utc(vandaag(), '08:00'), 'DTSTART:' + utc(a.datum, a.tijd), 'DTEND:' + utc(a.datum, a.tijd, INSTELLING.duur[a.soort] || 30),
        'SUMMARY:' + icsTekst(titel), 'LOCATION:' + icsTekst(plek), 'STATUS:' + (a.status === 'bevestigd' ? 'CONFIRMED' : 'TENTATIVE'),
        'DESCRIPTION:' + icsTekst(kantoor ? [a.id, a.naam, a.telefoon, a.email, a.opmerking].filter(Boolean).join('\n') : 'Afspraak ' + a.id + ' bij Brouwers Honselaar Makelaars. Verzetten? Bel 073 503 2062.'), 'END:VEVENT');
    });
    return r.concat('END:VCALENDAR', '').join('\r\n');
  }
  return { INSTELLING: INSTELLING, vandaag: vandaag, plus: plus, feestdagen: feestdagen, werkdag: werkdag, dagen: dagen, isVrij: isVrij, magBoeken: magBoeken, lang: lang, kort: kort, punt: punt, ics: ics };
});
