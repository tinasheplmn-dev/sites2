/* Waardecheck van Brouwers Honselaar, powered by Mettafel.
   Adres -> gegevens uit het Kadaster (BAG en percelen, via PDOK, geen sleutel) -> bandbreedte op basis van de eigen
   vraagprijzen van het kantoor (model uit _bouw/model.mjs, in js/data.js) -> meteen een gesprek inplannen.
   Er wordt niets opgeslagen of verstuurd tot iemand zelf een afspraak maakt. */
(function () {
  'use strict';
  var el = document.querySelector('[data-waardecheck]'); if (!el) return;
  var D = window.BH_DATA, M = D.model, huis = null;
  var R = 6378137;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ik(id) { return '<svg class="ikoon" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; }
  function euro(n) { return '€ ' + Math.round(n).toLocaleString('nl-NL'); }
  function rond(n) { return Math.round(n / 5000) * 5000; }
  function J(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  var stappen = el.querySelectorAll('[data-stap]'), tik = el.querySelectorAll('.wc-stappen li');
  function toon(n, stil) {
    stappen.forEach(function (s) { s.hidden = +s.dataset.stap !== n; });
    tik.forEach(function (t, i) { t.classList.toggle('nu', i === n - 1); t.classList.toggle('gedaan', i < n - 1); if (i === n - 1) t.setAttribute('aria-current', 'step'); else t.removeAttribute('aria-current'); });
    if (stil) return;
    var kop = el.querySelector('[data-stap="' + n + '"] [data-focus]'); if (kop) { kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
    var top = el.getBoundingClientRect().top; if (top < 70 || top > innerHeight * .6) window.scrollTo({ top: scrollY + top - 110, behavior: 'smooth' });
  }
  function merc(p) { return [R * p[0] * Math.PI / 180, R * Math.log(Math.tan(Math.PI / 4 + p[1] * Math.PI / 360))]; }

  /* ---------- stap 1: het adres ---------- */
  var f1 = el.querySelector('[data-adres]'), knop1 = f1.querySelector('button[type="submit"]'), fout1 = f1.querySelector('.fout'), toev = f1.querySelector('[data-toevoegingen]');
  function meld(f, t) { f.innerHTML = t || ''; f.hidden = !t; }
  f1.addEventListener('submit', function (e) { e.preventDefault(); zoek(); });
  function zoek(keuze) {
    var pc = f1.postcode.value.replace(/\s/g, '').toUpperCase(), m = f1.nummer.value.trim().match(/^(\d+)\s*[-\s]?\s*([A-Za-z0-9]*)$/);
    meld(fout1); if (!keuze) { toev.hidden = true; toev.innerHTML = ''; }
    if (!/^[1-9]\d{3}[A-Z]{2}$/.test(pc) || !m) { meld(fout1, 'Vul je postcode in, bijvoorbeeld 5258 KA, en je huisnummer.'); return; }
    var tekst = knop1.textContent; knop1.disabled = true; knop1.textContent = 'Je huis opzoeken...';
    J('https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?rows=40&fq=type:adres&fq=postcode:' + pc + '&fq=huisnummer:' + m[1] + '&fl=straatnaam,huis_nlt,postcode,woonplaatsnaam,gemeentenaam,centroide_ll,adresseerbaarobject_id,gekoppeld_perceel&q=' + pc + '%20' + m[1]).then(function (j) {
      var docs = j.response.docs; if (!docs.length) { meld(fout1, 'Dit adres staat niet in het Kadaster. Kloppen je postcode en huisnummer?'); return; }
      var wens = (keuze || m[1] + m[2]).toUpperCase().replace(/[^A-Z0-9]/g, '');
      var d = docs.find(function (x) { return x.huis_nlt.toUpperCase().replace(/[^A-Z0-9]/g, '') === wens; });
      if (!d || (docs.length > 1 && !m[2] && !keuze)) {
        toev.innerHTML = '<legend>Welk huis is het?</legend><div class="keuzes">' + docs.sort(function (a, b) { return a.huis_nlt.localeCompare(b.huis_nlt, 'nl', { numeric: true }); }).map(function (x) { return '<button type="button" data-nlt="' + esc(x.huis_nlt) + '">' + esc(x.straatnaam + ' ' + x.huis_nlt) + '</button>'; }).join('') + '</div>'; toev.hidden = false; return;
      }
      return haal(d);
    }).catch(function () { meld(fout1, 'Het Kadaster geeft even geen antwoord. Probeer het zo nog eens, of <a href="tel:+31735032062">bel 073 503 2062</a>.'); })
      .then(function () { knop1.disabled = false; knop1.textContent = tekst; });
  }
  toev.addEventListener('click', function (e) { var b = e.target.closest('[data-nlt]'); if (b) zoek(b.dataset.nlt); });

  function haal(d) {
    var c = d.centroide_ll.match(/[\d.]+/g).map(Number);
    huis = { straat: d.straatnaam, nr: d.huis_nlt, postcode: d.postcode.replace(/(\d{4})(\w{2})/, '$1 $2'), plaats: d.woonplaatsnaam, lon: c[0], lat: c[1] };
    huis.adres = huis.straat + ' ' + huis.nr + ', ' + huis.plaats;
    return J('https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items?f=json&identificatie=' + d.adresseerbaarobject_id).then(function (v) {
      var p = v.features[0].properties, h = p['pand.href']; h = Array.isArray(h) ? h[0] : h; huis.woon = p.oppervlakte; huis.woonfunctie = /woonfunctie/.test(p.gebruiksdoel);
      return J(h + (h.indexOf('?') > 0 ? '&' : '?') + 'f=json');
    }).then(function (p) {
      huis.bouwjaar = p.properties.bouwjaar; huis.appartement = p.properties.aantal_verblijfsobjecten > 2;
      var g = p.geometry; huis.ring = (g.type === 'MultiPolygon' ? g.coordinates[0] : g.coordinates)[0];
      if (huis.appartement || !d.gekoppeld_perceel) return null;
      var e = .0012; return J('https://api.pdok.nl/kadaster/brk-kadastrale-kaart/ogc/v1/collections/perceel/items?f=json&limit=400&bbox=' + [c[0] - e, c[1] - e, c[0] + e, c[1] + e].join(',')).catch(function () { return null; });
    }).then(function (k) {
      if (k) { var som = 0; [].concat(d.gekoppeld_perceel).forEach(function (n) { var s = n.split('-'); k.features.forEach(function (f) { var q = f.properties; if (q.akr_kadastrale_gemeente_code_waarde === s[0] && q.sectie === s[1] && String(q.perceelnummer) === s[2]) som += q.kadastrale_grootte_waarde; }); }); huis.perceel = som || null; }
      toonHuis();
    });
  }

  /* ---------- stap 2: klopt dit? ---------- */
  var f2 = el.querySelector('[data-gegevens]'), fout2 = f2.querySelector('.fout');
  function toonHuis() {
    var lo = huis.ring.map(function (p) { return p[0]; }), la = huis.ring.map(function (p) { return p[1]; }), mid = [(Math.min.apply(0, lo) + Math.max.apply(0, lo)) / 2, (Math.min.apply(0, la) + Math.max.apply(0, la)) / 2];
    var maat = Math.max((Math.max.apply(0, lo) - Math.min.apply(0, lo)) * 69100, (Math.max.apply(0, la) - Math.min.apply(0, la)) * 111200), k = 1 / Math.cos(mid[1] * Math.PI / 180), hb = Math.max(58, maat * 2.2) * k / 2, hh = hb * 2 / 3, m = merc(mid), b = [m[0] - hb, m[1] - hh, m[0] + hb, m[1] + hh];
    var punten = huis.ring.map(function (p) { var q = merc(p); return ((q[0] - b[0]) / (b[2] - b[0]) * 900).toFixed(0) + ',' + ((b[3] - q[1]) / (b[3] - b[1]) * 600).toFixed(0); }).join(' ');
    el.querySelector('[data-lucht]').innerHTML = '<img alt="Luchtfoto van ' + esc(huis.adres) + '" width="900" height="600" src="https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0?service=WMS&amp;version=1.3.0&amp;request=GetMap&amp;layers=Actueel_orthoHR&amp;styles=&amp;crs=EPSG:3857&amp;format=image/jpeg&amp;width=900&amp;height=600&amp;bbox=' + b.join(',') + '"><svg viewBox="0 0 900 600" aria-hidden="true"><polygon class="omtrek" pathLength="1" points="' + punten + '"/></svg><span class="bronregel">Luchtfoto: PDOK, Beeldmateriaal Nederland (CC BY 4.0)</span>';
    el.querySelector('[data-adresregel]').textContent = huis.straat + ' ' + huis.nr;
    el.querySelector('[data-plaatsregel]').textContent = huis.postcode + ' ' + huis.plaats + ' · gebouwd in ' + huis.bouwjaar;
    f2.reset();
    f2.woon.value = huis.woon || ''; f2.perceel.value = huis.perceel || '';
    if (huis.appartement) f2.querySelector('[name="type"][value="appartement"]').checked = true;
    wissel(); meld(fout2); toon(2);
  }
  function type() { var c = f2.querySelector('[name="type"]:checked'); return c ? c.value : ''; }
  function wissel() { f2.querySelector('[data-perceel]').hidden = type() === 'appartement'; }
  f2.addEventListener('change', wissel);
  el.querySelectorAll('[data-terug]').forEach(function (b) { b.addEventListener('click', function () { toon(+b.dataset.terug); }); });

  /* ---------- stap 3: de uitkomst ---------- */
  f2.addEventListener('submit', function (e) {
    e.preventDefault(); meld(fout2);
    var app = type() === 'appartement';
    huis.type = type(); huis.m2 = parseInt(f2.woon.value, 10); huis.grond = app ? 0 : parseInt(f2.perceel.value, 10); huis.label = f2.label.value;
    var mist = []; if (!huis.type) mist.push('het soort woning'); if (!huis.m2) mist.push('de woonoppervlakte'); if (!app && !huis.grond) mist.push('de grootte van het perceel');
    if (mist.length) return meld(fout2, 'Vul nog in: ' + mist.join(' en ') + '.');
    uitkomst(); toon(3);
  });
  function uitkomst() {
    var app = huis.type === 'appartement', label = huis.label || (huis.bouwjaar >= 1992 ? 'B' : huis.bouwjaar >= 1975 ? 'C' : 'D'), geschat = !huis.label;
    var slecht = { A: 0, B: 0, C: .5 }[label[0]]; if (slecht === undefined) slecht = 1;
    var buiten = M.plaatsen.indexOf(huis.plaats) === -1, maat = huis.m2 < M.woon[0] - 10 || huis.m2 > M.woon[1] * 1.2 || huis.grond > M.perceelMax * 1.25;
    var c = M.coef, p = Math.exp(c[0] + c[1] * Math.log(huis.m2 / 115) + (app ? c[3] : c[2] * Math.log(huis.grond / 250)) + (huis.type === 'vrijstaand' ? c[4] : 0) + c[5] * slecht);
    var kan = !buiten && !maat && huis.woonfunctie, uit = el.querySelector('[data-uitkomst]'), html;
    huis.band = kan ? euro(rond(p * (1 - M.smal))) + ' tot ' + euro(rond(p * (1 + M.smal))) : '';
    if (kan) {
      var l1 = rond(p * (1 - M.breed)), l2 = rond(p * (1 - M.smal)), h2 = rond(p * (1 + M.smal)), h1 = rond(p * (1 + M.breed)), pos = function (n) { return ((n - l1) / (h1 - l1) * 100).toFixed(1); };
      html = '<p class="eyebrow">Grove indicatie voor ' + esc(huis.straat + ' ' + huis.nr) + '</p><p class="wc-prijs" data-focus>' + euro(l2) + ' <span>tot</span> ' + euro(h2) + '</p>'
        + '<div class="wc-balk" role="img" aria-label="Bandbreedte van ' + euro(l1) + ' tot ' + euro(h1) + ', met het middendeel van ' + euro(l2) + ' tot ' + euro(h2) + '"><i style="left:' + pos(l2) + '%;right:' + (100 - pos(h2)).toFixed(1) + '%"></i><span>' + euro(l1) + '</span><span>' + euro(h1) + '</span></div>'
        + '<p class="wc-eerlijk"><b>Hoe goed is dit?</b> We toetsten de rekenregel op ' + M.n + ' woningen uit ons eigen aanbod van dit najaar. Bij ' + M.nSmal + ' daarvan lag de vraagprijs binnen het donkere deel, bij ' + M.nBreed + ' binnen de hele balk. Het gaat om vraagprijzen, niet om wat er uiteindelijk is betaald.' + (geschat ? ' Je energielabel weten we niet, daarom rekenen we op basis van het bouwjaar met label ' + label + '.' : '') + '</p>';
    } else {
      html = '<p class="eyebrow">' + esc(huis.straat + ' ' + huis.nr) + '</p><p class="wc-prijs klein" data-focus>Dit huis rekenen we liever zelf uit</p><p class="wc-eerlijk">' + (!huis.woonfunctie ? 'Volgens het Kadaster is dit geen gewone woning.' : buiten ? 'Online rekenen we alleen in ' + M.plaatsen.slice(0, -1).join(', ') + ' en ' + M.plaatsen.slice(-1) + ', omdat we daar genoeg eigen vraagprijzen hebben.' : 'Je huis is zo veel ' + (huis.m2 < M.woon[0] ? 'kleiner' : 'groter') + ' dan de woningen waarmee we vergelijken, dat een getal van de computer hier niets zegt.') + ' Jacques of George komt graag langs en geeft je gratis een onderbouwde waarde.</p>';
    }
    /* vergelijkbare woningen uit het eigen aanbod */
    var soortgelijk = D.woningen.filter(function (w) { return w.prijs && w.woon && (w.type === 'appartement') === app && w.plaats !== 'Eindhoven'; }).map(function (w) { return { w: w, d: Math.abs(Math.log(w.woon / huis.m2)) * 2 + (app ? 0 : Math.abs(Math.log((w.perceel || 100) / huis.grond)) * .6) + (w.type === huis.type ? 0 : .35) + (w.plaats === huis.plaats ? 0 : .3) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 3);
    if (kan) html += '<div class="wc-vergelijk"><h3>Hiermee vergelijken we</h3><ul>' + soortgelijk.map(function (x) { var w = x.w, in_ = '<img src="' + w.beeld + '" alt="" width="640" height="427" loading="lazy"><span><b>' + esc(w.adres) + '</b><small>' + w.woon + ' m² wonen' + (w.perceel ? ', ' + w.perceel + ' m² grond' : '') + (w.label ? ', label ' + w.label : '') + '</small></span><strong>' + euro(w.prijs) + '<small>vraagprijs</small></strong>'; return '<li>' + (w.pagina ? '<a href="' + w.pagina + '">' + in_ + '</a>' : '<div>' + in_ + '</div>') + '</li>'; }).join('') + '</ul></div>';
    var s = D.straten.find(function (x) { return x.plaats === huis.plaats && x.straat.toLowerCase() === huis.straat.toLowerCase(); });
    if (s) html += '<p class="wc-straat">' + ik('i-marker') + '<span><b>' + esc(s.straat) + ':</b> hier verkochten wij al ' + s.n + (s.n === 1 ? ' woning' : ' woningen') + '.</span></p>';
    uit.innerHTML = html;
    var pl = el.querySelector('[data-wc-planner]'), nieuw = document.createElement('div'); nieuw.setAttribute('data-wc-planner', ''); pl.replaceWith(nieuw);
    window.BHPlanner.maak(nieuw, { soort: 'keukentafel', adres: huis.adres, titel: 'Wanneer komen we langs?', extra: function () { return 'Waardecheck: ' + huis.type + ', ' + huis.m2 + ' m² wonen' + (huis.grond ? ', ' + huis.grond + ' m² grond' : '') + ', bouwjaar ' + huis.bouwjaar + (huis.label ? ', label ' + huis.label : '') + (huis.band ? '. Indicatie ' + huis.band : '. Geen online indicatie'); } });
  }

  toon(1, true);
  /* vanaf de homepage, een dorpspagina of de assistent: het adres komt via sessionStorage, niet via de url */
  try { var h = JSON.parse(sessionStorage.getItem('bh-adres') || 'null'); sessionStorage.removeItem('bh-adres'); if (h && h.postcode) { f1.postcode.value = h.postcode; f1.nummer.value = h.nummer || ''; if (h.nummer) zoek(); } } catch (e) {}
})();
