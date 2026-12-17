/* Demomodus voor statische hosting (bijv. GitHub Pages), powered by Mettafel.
   Draait de site zonder server.js, dan beantwoordt dit script de /api-aanroepen
   zelf, zodat bestellen, reserveren en het contactformulier toch te proberen zijn.
   Gegevens blijven dan alleen in deze browser (localStorage). Met server.js
   erbij gaat alles gewoon naar de echte backend. */
(function () {
  'use strict';
  var echt = window.fetch.bind(window);
  var PREFIX = { bestelling: 'B', reservering: 'R', aanvraag: 'V', contact: 'V' };
  var CAPACITEIT = 20;

  function lees(soort) { try { return JSON.parse(localStorage.getItem('den-bosch-shoarma-pizzeria-demo-' + soort)) || []; } catch (e) { return []; } }
  function schrijf(soort, lijst) { try { localStorage.setItem('den-bosch-shoarma-pizzeria-demo-' + soort, JSON.stringify(lijst)); } catch (e) {} }
  function gasten(r) { return parseInt(r.personen || r.gasten, 10) || 0; }
  function antwoord(status, data) {
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
  }

  function nep(url, opties) {
    var u = new URL(url, location.href);
    var pad = u.pathname.replace(/^.*\/api\//, '');
    if (pad === 'beschikbaarheid') {
      var datum = u.searchParams.get('datum'), bezet = {};
      lees('reservering').forEach(function (r) {
        if (r.datum === datum && r.status !== 'wachtlijst') bezet[r.tijd] = (bezet[r.tijd] || 0) + gasten(r);
      });
      return antwoord(200, { ok: true, datum: datum, capaciteitPerSlot: CAPACITEIT, bezet: bezet, demo: true });
    }
    if (!PREFIX[pad]) return antwoord(404, { ok: false, fout: 'onbekend' });
    var item = {};
    try { item = JSON.parse((opties && opties.body) || '{}') || {}; } catch (e) { item = {}; }
    var lijst = lees(pad);
    item.status = 'nieuw';
    if (pad === 'reservering') {
      var som = lijst.filter(function (r) { return r.datum === item.datum && r.tijd === item.tijd && r.status !== 'wachtlijst'; })
        .reduce(function (s, r) { return s + gasten(r); }, 0);
      if (som + gasten(item) > CAPACITEIT) {
        if (item.wachtlijst !== true && item.wachtlijst !== 'ja') {
          return antwoord(409, { ok: false, vol: true, fout: 'Dit tijdstip is vol. Kies een andere tijd, of laat je op de wachtlijst zetten.' });
        }
        item.status = 'wachtlijst';
      }
    }
    item.id = PREFIX[pad] + '-' + new Date().getFullYear() + '-' + String(lijst.length + 1).padStart(4, '0');
    lijst.unshift(item);
    schrijf(pad, lijst);
    return antwoord(201, { ok: true, id: item.id, status: item.status, demo: true });
  }

  window.fetch = function (invoer, opties) {
    var url = typeof invoer === 'string' ? invoer : (invoer && invoer.url) || '';
    if (!/^\/?api\//.test(url.replace(location.origin, ''))) return echt(invoer, opties);
    return echt(invoer, opties).then(function (r) {
      var type = r.headers.get('content-type') || '';
      return type.indexOf('application/json') === -1 ? nep(url, opties) : r;
    }, function () { return nep(url, opties); });
  };
})();
