/* Demomodus voor statische hosting, powered by Mettafel. Zonder server.js beantwoordt dit script de
   /api-aanroepen zelf (localStorage), met dezelfde agendaregels als de server. Met server.js gaat alles naar de backend. */
(function () {
  'use strict';
  var echt = window.fetch.bind(window);
  var PREFIX = { waardebepaling: 'W', zoekopdracht: 'Z', bezichtiging: 'B', aanvraag: 'V' };
  function lees(s) { try { return JSON.parse(localStorage.getItem('bh-demo-' + s)) || []; } catch (e) { return []; } }
  function schrijf(s, l) { try { localStorage.setItem('bh-demo-' + s, JSON.stringify(l)); } catch (e) {} }
  function antwoord(status, data) { data.demo = true; return new Response(JSON.stringify(data), { status: status, headers: { 'Content-Type': 'application/json' } }); }
  function nummer(letter, lijst) { return letter + '-' + new Date().getFullYear() + '-' + String(lijst.length + 1).padStart(4, '0'); }
  function nep(url, opties) {
    var u = new URL(url, location.href), pad = u.pathname.replace(/^.*\/api\//, ''), post = opties && opties.method === 'POST', A = window.BHAgenda;
    var body = {}; try { body = JSON.parse((opties && opties.body) || '{}'); } catch (e) {}
    var status = /^([a-z]+)\/([^/]+)\/status$/.exec(pad);
    if (status) {
      var l = lees(status[1]), it = l.find(function (x) { return x.id === status[2]; });
      if (!it) return antwoord(404, { ok: false });
      it.status = body.status; schrijf(status[1], l); return antwoord(200, { ok: true, item: it });
    }
    if (pad === 'agenda' && A) return antwoord(200, { ok: true, dagen: A.dagen({ soort: u.searchParams.get('soort'), woning: u.searchParams.get('woning'), afspraken: lees('afspraak'), blokkades: lees('blokkade') }) });
    if (pad === 'afspraak' && A && post) {
      var lijst = lees('afspraak'), fout = A.magBoeken(body, { afspraken: lijst, blokkades: lees('blokkade') });
      if (fout) return antwoord(409, { ok: false, fout: fout });
      body.id = nummer('A', lijst); body.status = 'gereserveerd'; body.ontvangen = new Date().toISOString(); lijst.unshift(body); schrijf('afspraak', lijst);
      return antwoord(201, { ok: true, id: body.id, status: body.status });
    }
    if (pad === 'blokkade' && post) {
      var b = lees('blokkade'), rest = b.filter(function (x) { return !(x.datum === body.datum && x.tijd === body.tijd); });
      if (rest.length === b.length) rest.push({ datum: body.datum, tijd: body.tijd });
      schrijf('blokkade', rest); return antwoord(200, { ok: true, items: rest });
    }
    if (!post && (PREFIX[pad] || pad === 'afspraak' || pad === 'blokkade')) return antwoord(200, { ok: true, items: lees(pad) });
    if (!PREFIX[pad]) return antwoord(404, { ok: false });
    var rij = lees(pad);
    body.id = nummer(PREFIX[pad], rij); body.status = 'nieuw'; body.ontvangen = new Date().toISOString(); rij.unshift(body); schrijf(pad, rij);
    return antwoord(201, { ok: true, id: body.id, status: 'nieuw' });
  }
  /* op statische hosting hoeft niet elke aanroep eerst langs het netwerk */
  var statisch = /\.github\.io$/.test(location.hostname) || location.protocol === 'file:';
  window.fetch = function (invoer, opties) {
    var url = typeof invoer === 'string' ? invoer : (invoer && invoer.url) || '';
    if (!/^(\.?\/)?api\//.test(url.replace(location.origin, ''))) return echt(invoer, opties);
    if (statisch) return Promise.resolve(nep(url, opties));
    return echt(invoer, opties).then(function (r) {
      var type = r.headers.get('content-type') || '';
      return type.indexOf('application/json') === -1 ? nep(url, opties) : r;
    }, function () { return nep(url, opties); });
  };
})();
