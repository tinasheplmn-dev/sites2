/* Kaart met verkochte woningen per straat, powered by Mettafel. Gegevens: js/data.js. Kaart: BRT van het Kadaster via PDOK. */
(function () {
  'use strict';
  var el = document.querySelector('[data-verkocht-kaart]'), D = window.BH_DATA; if (!el || !D) return;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plat(s) { return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ''); }
  function w(n) { return n + (n === 1 ? ' woning' : ' woningen'); }
  var rustig = matchMedia('(prefers-reduced-motion: reduce)').matches, smal = matchMedia('(max-width: 860px)');
  var uit = document.querySelector('[data-straat-uitkomst]'), form = document.querySelector('[data-straat-zoek]'), veld = form.straat, lijst = document.getElementById('vk-lijst'), kaart = null, punten = [], actief = -1;

  if (window.L) {
    kaart = L.map(el, { scrollWheelZoom: false, zoomControl: false, minZoom: 9, maxZoom: 18, attributionControl: true });
    L.control.zoom({ position: 'topright', zoomInTitle: 'Inzoomen', zoomOutTitle: 'Uitzoomen' }).addTo(kaart);
    kaart.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer('https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png', { maxZoom: 18, maxNativeZoom: 19, attribution: 'Kaart: &copy; Kadaster, PDOK' }).addTo(kaart);
    if (smal.matches) kaart.dragging.disable(); /* op een telefoon moet je kunnen scrollen; knijpen en de knoppen werken wel */
    D.straten.forEach(function (s) {
      var m = L.circleMarker([s.lat, s.lon], { radius: 6 + Math.sqrt(s.n) * 3, color: '#fff', weight: 2, fillColor: '#972338', fillOpacity: .88 }).addTo(kaart);
      m.bindTooltip('<b>' + esc(s.straat) + '</b>' + w(s.n) + ' verkocht', { direction: 'top', offset: [0, -8], className: 'vk-tip' });
      m.on('click', function () { kies(s, true); }); punten.push(m); s.m = m;
    });
    var kantoor = L.marker([51.6784, 5.4021], { keyboard: false, icon: L.divIcon({ className: 'vk-kantoor', html: '<span></span>', iconSize: [46, 46], iconAnchor: [23, 46] }) }).addTo(kaart);
    kantoor.bindTooltip('<b>Ons kantoor</b>Kerkwijk 1, Berlicum', { direction: 'top', offset: [0, -44], className: 'vk-tip' });
    ga([51.6792, 5.4005], 14, true);
  }
  /* het paneel ligt over de kaart: schuif het midden op zodat de stip vrij ligt */
  function ga(plek, zoom, direct) {
    if (!kaart) return; if (!smal.matches) { var p = kaart.project(plek, zoom); p.x -= Math.min(240, el.clientWidth * .18); plek = kaart.unproject(p, zoom); }
    if (direct || rustig) kaart.setView(plek, zoom, { animate: false }); else kaart.flyTo(plek, zoom, { duration: 1.1 });
  }
  function kies(s, vanKaart) {
    punten.forEach(function (m) { m.setStyle({ fillColor: '#972338', weight: 2 }); });
    if (s.m) { s.m.setStyle({ fillColor: '#213a38', weight: 4 }).bringToFront(); if (!vanKaart) ga([s.lat, s.lon], 16); s.m.openTooltip(); }
    veld.value = s.straat; dicht();
    uit.innerHTML = '<p class="vk-getal"><b>' + s.n + '</b><span>' + (s.n === 1 ? 'woning verkocht' : 'woningen verkocht') + '<br>' + esc(s.straat) + ', ' + esc(s.plaats) + '</span></p><a class="knop knop-vol" href="verkopen.html#waardebepaling">Waardebepaling aanvragen</a>';
  }
  function treffers(t) { t = plat(t).trim(); if (t.length < 2) return []; return D.straten.filter(function (s) { return plat(s.straat).indexOf(t) > -1; }).sort(function (a, b) { return (plat(b.straat).indexOf(t) === 0) - (plat(a.straat).indexOf(t) === 0) || b.n - a.n; }).slice(0, 6); }
  function dicht() { lijst.hidden = true; actief = -1; veld.setAttribute('aria-expanded', 'false'); veld.removeAttribute('aria-activedescendant'); }
  function teken() {
    var t = treffers(veld.value); if (!t.length) return dicht();
    lijst.innerHTML = t.map(function (s, i) { return '<li role="option" id="vk-o' + i + '" aria-selected="' + (i === actief) + '" data-i="' + D.straten.indexOf(s) + '">' + esc(s.straat) + ' <small>' + esc(s.plaats) + '</small><b>' + s.n + '</b></li>'; }).join('');
    lijst.hidden = false; veld.setAttribute('aria-expanded', 'true'); if (actief > -1) veld.setAttribute('aria-activedescendant', 'vk-o' + actief);
  }
  veld.addEventListener('input', function () { actief = -1; teken(); });
  veld.addEventListener('keydown', function (e) {
    var n = lijst.hidden ? 0 : lijst.children.length;
    if (e.key === 'ArrowDown' && n) { e.preventDefault(); actief = (actief + 1) % n; teken(); } else if (e.key === 'ArrowUp' && n) { e.preventDefault(); actief = (actief - 1 + n) % n; teken(); } else if (e.key === 'Escape') dicht();
  });
  lijst.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (li) { e.preventDefault(); kies(D.straten[+li.dataset.i]); } });
  veld.addEventListener('blur', function () { setTimeout(dicht, 120); });
  form.addEventListener('submit', function (e) {
    e.preventDefault(); var t = treffers(veld.value), s = t[Math.max(0, actief)]; dicht(); if (s) return kies(s);
    uit.innerHTML = veld.value.trim().length < 2 ? '<p>Typ minstens twee letters van je straat.</p>' : '<p>In deze straat hebben we nog geen verkochte woning op onze site. Zullen we met die van jou beginnen?</p><a class="knop knop-vol" href="verkopen.html#waardebepaling">Waardebepaling aanvragen</a>';
  });
  var P = [['Berlicum', [51.6792, 5.4005], 14], ['Rosmalen', [51.7165, 5.366], 13], ["'s-Hertogenbosch", [51.7035, 5.305], 13], ['Heeswijk-Dinther', [51.652, 5.4686], 14], ['Sint-Michielsgestel', [51.652, 5.361], 13]], vak = document.querySelector('[data-plaatsen]');
  vak.innerHTML = P.map(function (p, i) { var n = D.straten.reduce(function (t, s) { return t + (s.plaats === p[0] ? s.n : 0); }, 0); return '<button type="button" data-p="' + i + '">' + p[0] + ' <b>' + n + '</b></button>'; }).join('');
  vak.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) { ga(P[+b.dataset.p][1], P[+b.dataset.p][2]); if (smal.matches) el.scrollIntoView({ behavior: rustig ? 'auto' : 'smooth', block: 'start' }); } });
})();
