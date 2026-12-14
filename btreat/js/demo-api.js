/* Demomodus voor statische hosting (bijv. GitHub Pages), powered by Mettafel.
   Draait de site zonder server.js, dan beantwoordt dit script de api-aanroepen zelf,
   zodat boeken en de cadeaubon toch te proberen zijn. Gegevens blijven dan alleen in
   deze browser (localStorage). Met server.js erbij gaat alles gewoon naar de echte backend. */
(function () {
  'use strict';
  var echt = window.fetch.bind(window);
  var PREFIX = { boeking: 'A', cadeaubon: 'C' };

  function lees(soort) { try { return JSON.parse(localStorage.getItem('btreat-demo-' + soort)) || []; } catch (e) { return []; } }
  function schrijf(soort, lijst) { try { localStorage.setItem('btreat-demo-' + soort, JSON.stringify(lijst)); } catch (e) {} }
  function antwoord(status, data) {
    return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } });
  }
  function minuten(t) { var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1]); }

  function nep(url, opties) {
    var u = new URL(url, location.href);
    var pad = u.pathname.replace(/^.*\/api\//, '');
    if (pad === 'beschikbaar') {
      var datum = u.searchParams.get('datum');
      var bezet = lees('boeking').filter(function (b) { return b.datum === datum; })
        .map(function (b) { return { tijd: b.tijd, duur: Number(b.duur) || 60 }; });
      return antwoord(200, { ok: true, datum: datum, bezet: bezet, demo: true });
    }
    if (PREFIX[pad]) {
      var item = {};
      try { item = JSON.parse((opties && opties.body) || '{}'); } catch (e) {}
      var lijst = lees(pad);
      if (pad === 'boeking') {
        var a1 = minuten(item.tijd), a2 = a1 + (Number(item.duur) || 60);
        var botst = lijst.some(function (b) {
          if (b.datum !== item.datum) return false;
          var b1 = minuten(b.tijd), b2 = b1 + (Number(b.duur) || 60);
          return a1 < b2 && b1 < a2;
        });
        if (botst) return antwoord(409, { ok: false, bezet: true, fout: 'Die tijd is net bezet. Kies een andere tijd.' });
      }
      item.status = 'nieuw';
      item.id = PREFIX[pad] + '-' + new Date().getFullYear() + '-' + String(lijst.length + 1).padStart(4, '0');
      lijst.unshift(item);
      schrijf(pad, lijst);
      return antwoord(201, { ok: true, id: item.id, status: item.status, demo: true });
    }
    return antwoord(404, { ok: false });
  }

  window.fetch = function (invoer, opties) {
    var url = typeof invoer === 'string' ? invoer : (invoer && invoer.url) || '';
    if (!/(^|\/)api\//.test(url.replace(location.origin, ''))) return echt(invoer, opties);
    return echt(invoer, opties).then(function (r) {
      var type = r.headers.get('content-type') || '';
      if (type.indexOf('application/json') === -1 || r.status === 404 || r.status === 405) return nep(url, opties);
      return r;
    }, function () { return nep(url, opties); });
  };
})();
