/* Huisgegevens uit het Kadaster (BAG en percelen, via PDOK, geen sleutel nodig), powered by Mettafel.
   BHKadaster.zoek(postcode, nummer, keuze) geeft { huis } of { keuzes: [...] } of { niets: true }.
   Gebruikt door het aanvraagformulier voor de waardebepaling en door de assistent. Er komt nergens een prijs uit. */
(function () {
  'use strict';
  var R = 6378137;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function merc(p) { return [R * p[0] * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + p[1] * Math.PI / 360))]; }
  function kaal(s) { return String(s).toUpperCase().replace(/[^A-Z0-9]/g, ''); }

  function lees(postcode, nummer) {
    var pc = kaal(postcode), m = String(nummer).trim().match(/^(\d+)\s*[-\s]?\s*([A-Za-z0-9]*)$/);
    return /^[1-9]\d{3}[A-Z]{2}$/.test(pc) && m ? { pc: pc, nr: m[1], toev: m[2] } : null;
  }
  function zoek(postcode, nummer, keuze) {
    var a = lees(postcode, nummer); if (!a) return Promise.resolve({ niets: true });
    return J('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=40&fq=type:adres&fq=postcode:' + a.pc + '&fq=huisnummer:' + a.nr + '&fl=straatnaam,huis_nlt,postcode,woonplaatsnaam,centroide_ll,adresseerbaarobject_id,gekoppeld_perceel&q=' + a.pc + '%20' + a.nr).then(function (j) {
      var docs = j.response.docs; if (!docs.length) return { niets: true };
      var wens = kaal(keuze || a.nr + a.toev), d = docs.find(function (x) { return kaal(x.huis_nlt) === wens; });
      if (!d || (docs.length > 1 && !a.toev && !keuze)) return { keuzes: docs.sort(function (p, q) { return p.huis_nlt.localeCompare(q.huis_nlt, 'nl', { numeric: true }); }).map(function (x) { return { nummer: x.huis_nlt, naam: x.straatnaam + ' ' + x.huis_nlt }; }) };
      return haal(d).then(function (h) { return { huis: h }; });
    });
  }
  function haal(d) {
    var c = d.centroide_ll.match(/[\d.]+/g).map(Number), huis = { straat: d.straatnaam, nr: d.huis_nlt, postcode: d.postcode.replace(/(\d{4})(\w{2})/, '$1 $2'), plaats: d.woonplaatsnaam };
    huis.adres = huis.straat + ' ' + huis.nr + ', ' + huis.postcode + ' ' + huis.plaats;
    return J('https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items?f=json&identificatie=' + d.adresseerbaarobject_id).then(function (v) {
      var p = v.features[0].properties, h = p['pand.href']; h = Array.isArray(h) ? h[0] : h; huis.woon = p.oppervlakte;
      return J(h + (h.indexOf('?') > 0 ? '&' : '?') + 'f=json');
    }).then(function (p) {
      huis.bouwjaar = p.properties.bouwjaar; huis.appartement = p.properties.aantal_verblijfsobjecten > 2;
      var g = p.geometry; huis.ring = (g.type === 'MultiPolygon' ? g.coordinates[0] : g.coordinates)[0];
      if (huis.appartement || !d.gekoppeld_perceel) return null;
      var e = .0012; return J('https://api.pdok.nl/kadaster/brk-kadastrale-kaart/ogc/v1/collections/perceel/items?f=json&limit=400&bbox=' + [c[0] - e, c[1] - e, c[0] + e, c[1] + e].join(',')).catch(function () { return null; });
    }).then(function (k) {
      if (k) { var som = 0; [].concat(d.gekoppeld_perceel).forEach(function (n) { var s = n.split('-'); k.features.forEach(function (f) { var q = f.properties; if (q.akr_kadastrale_gemeente_code_waarde === s[0] && q.sectie === s[1] && String(q.perceelnummer) === s[2]) som += q.kadastrale_grootte_waarde; }); }); huis.perceel = som || null; }
      return huis;
    });
  }
  /* luchtfoto met het huis omlijnd */
  function lucht(huis) {
    var lo = huis.ring.map(function (p) { return p[0]; }), la = huis.ring.map(function (p) { return p[1]; }), x1 = Math.min.apply(0, lo), x2 = Math.max.apply(0, lo), y1 = Math.min.apply(0, la), y2 = Math.max.apply(0, la);
    var mid = [(x1 + x2) / 2, (y1 + y2) / 2], maat = Math.max((x2 - x1) * 69100, (y2 - y1) * 111200), hb = Math.max(58, maat * 2.2) / Math.cos(mid[1] * Math.PI / 180) / 2, hh = hb / 2, m = merc(mid), b = [m[0] - hb, m[1] - hh, m[0] + hb, m[1] + hh];
    var punten = huis.ring.map(function (p) { var q = merc(p); return ((q[0] - b[0]) / (b[2] - b[0]) * 900).toFixed(0) + ',' + ((b[3] - q[1]) / (b[3] - b[1]) * 450).toFixed(0); }).join(' ');
    return '<div class="kd-lucht"><img alt="Luchtfoto van ' + esc(huis.adres) + '" width="900" height="450" src="https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&amp;version=1.3.0&amp;request=GetMap&amp;layers=Actueel_orthoHR&amp;styles=&amp;crs=EPSG:3857&amp;format=image/jpeg&amp;width=900&amp;height=450&amp;bbox=' + b.join(',') + '"><svg viewBox="0 0 900 450" aria-hidden="true"><polygon class="omtrek" pathLength="1" points="' + punten + '"/></svg><span class="bronregel">Luchtfoto: PDOK (CC BY 4.0)</span></div>';
  }
  function feiten(huis) {
    return [['Bouwjaar', huis.bouwjaar], ['Wonen', huis.woon ? huis.woon + ' m²' : ''], ['Perceel', huis.perceel ? huis.perceel + ' m²' : '']].filter(function (f) { return f[1]; });
  }
  function kaart(huis) {
    return lucht(huis) + '<div class="kd-tekst"><p><b>' + esc(huis.straat + ' ' + huis.nr) + '</b><span>' + esc(huis.postcode + ' ' + huis.plaats) + '</span></p><dl>' + feiten(huis).map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl></div>';
  }
  window.BHKadaster = { lees: lees, zoek: zoek, kaart: kaart, samenvatting: function (h) { return 'Kadaster: ' + feiten(h).map(function (f) { return f[0].toLowerCase() + ' ' + f[1]; }).join(', '); } };
})();
