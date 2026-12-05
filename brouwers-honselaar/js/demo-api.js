/* Demomodus voor statische hosting, powered by Mettafel. Zonder server.js beantwoordt dit script de
   /api-aanroepen zelf (localStorage), zodat de formulieren te proberen zijn. Met server.js gaat alles naar de backend. */
(function () {
  'use strict';
  var echt = window.fetch.bind(window);
  var PREFIX = { waardebepaling: 'W', zoekopdracht: 'Z', bezichtiging: 'B', aanvraag: 'V' };
  function lees(s) { try { return JSON.parse(localStorage.getItem('bh-demo-' + s)) || []; } catch (e) { return []; } }
  function schrijf(s, l) { try { localStorage.setItem('bh-demo-' + s, JSON.stringify(l)); } catch (e) {} }
  function antwoord(status, data) { return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } }); }
  function nep(url, opties) {
    var pad = new URL(url, location.href).pathname.replace(/^.*\/api\//, '');
    if (!PREFIX[pad]) return antwoord(404, { ok: false });
    var item = {}; try { item = JSON.parse((opties && opties.body) || '{}'); } catch (e) {}
    var lijst = lees(pad);
    item.id = PREFIX[pad] + '-' + new Date().getFullYear() + '-' + String(lijst.length + 1).padStart(4, '0');
    item.status = 'nieuw'; lijst.unshift(item); schrijf(pad, lijst);
    return antwoord(201, { ok: true, id: item.id, status: 'nieuw', demo: true });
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
