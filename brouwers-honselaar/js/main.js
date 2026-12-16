/* Brouwers Honselaar: site-eigen gedrag. Motion zit in motion.js.
   Openstatus (met lunchpauze), aanbodfilter, bezichtiging voorinvullen, mobiel menu sluiten. */
(function () {
  'use strict';

  /* ---------- openstatus: ma t/m vr 9.00-12.30 en 13.30-17.30 ---------- */
  function nu() {
    try {
      var f = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
      var d = {}; f.formatToParts(new Date()).forEach(function (p) { d[p.type] = p.value; });
      var dag = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'].indexOf(d.weekday.replace('.', '').slice(0, 2));
      return { dag: dag < 0 ? new Date().getDay() : dag, min: parseInt(d.hour, 10) * 60 + parseInt(d.minute, 10) };
    } catch (e) { var n = new Date(); return { dag: n.getDay(), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function openStatus() {
    var t = nu(), werkdag = t.dag >= 1 && t.dag <= 5, open = false, tekst;
    if (werkdag && t.min >= 540 && t.min < 750) { open = true; tekst = 'Kantoor nu open, tot 12.30 uur'; }
    else if (werkdag && t.min >= 810 && t.min < 1050) { open = true; tekst = 'Kantoor nu open, tot 17.30 uur'; }
    else if (werkdag && t.min >= 750 && t.min < 810) tekst = 'Lunchpauze, om 13.30 uur weer open';
    else if (werkdag && t.min < 540) tekst = 'Kantoor vandaag open vanaf 9.00 uur';
    else if (t.dag === 5 || t.dag === 6) tekst = 'Maandag weer open, daarbuiten op afspraak';
    else tekst = 'Morgen weer open vanaf 9.00 uur';
    return { open: open, tekst: tekst };
  }
  window.BHOpen = openStatus;
  document.querySelectorAll('[data-open-status]').forEach(function (chip) {
    var s = openStatus();
    chip.innerHTML = '<span class="stip' + (s.open ? '' : ' dicht') + '" aria-hidden="true"></span> ' + s.tekst;
  });

  /* ---------- aanbodfilter: status, plaats, prijs, soort, slaapkamers, label en volgorde ----------
     De keuze staat in de url (aanbod.html?plaats=Rosmalen), zodat je een selectie kunt delen of terug kunt gaan. */
  var filter = document.querySelector('[data-filter]');
  if (filter) {
    var lijst = document.querySelector('[data-aanbod-lijst]'), kaarten = [].slice.call(lijst.querySelectorAll('.woning')), teller = document.querySelector('[data-teller]'), chips = document.querySelector('[data-chips]'), leeg = document.querySelector('[data-leeg]'), open = filter.querySelector('[data-filter-open]'), velden = filter.querySelector('[data-velden]');
    var VELD = ['plaats', 'prijs', 'soort', 'slaap', 'label'], staat = { status: 'te-koop', sorteer: '' };
    var past = {
      status: function (d, v) { return v === 'alles' || d.status === v; }, plaats: function (d, v) { return d.plaats === v; }, soort: function (d, v) { return d.type === v; },
      prijs: function (d, v) { return d.prijs && +d.prijs <= +v; }, slaap: function (d, v) { return +d.slaap >= +v; }, label: function (d, v) { return d.label && (v === 'A' ? d.label[0] === 'A' : d.label[0] <= v); }
    };
    var VOLGORDE = { laag: function (a, b) { return (a.prijs || 1e9) - (b.prijs || 1e9); }, hoog: function (a, b) { return (b.prijs || 0) - (a.prijs || 0); }, groot: function (a, b) { return b.woon - a.woon; } };
    var toonbaar = function (d, zonder) { return ['status'].concat(VELD).every(function (k) { return k === zonder || !staat[k] || (k === 'prijs' && staat.status === 'verkocht') || past[k](d, staat[k]); }); };
    var veldVan = function (k) { return filter.querySelector('select[name="' + k + '"]'); };
    var werkBij = function (stil) {
      var volg = VOLGORDE[staat.sorteer], rij = volg ? kaarten.slice().sort(function (a, b) { return volg(a.dataset, b.dataset); }) : kaarten, n = 0;
      rij.forEach(function (k) { var t = toonbaar(k.dataset); k.hidden = !t; if (t) n++; lijst.appendChild(k); });
      /* bij elke keuze staat hoeveel huizen er overblijven; zonder resultaat is hij niet te kiezen */
      VELD.forEach(function (k) { [].forEach.call(veldVan(k).options, function (o) {
        if (!o.value) return; if (!o.dataset.naam) o.dataset.naam = o.textContent;
        var m = kaarten.filter(function (x) { return toonbaar(x.dataset, k) && past[k](x.dataset, o.value); }).length; o.textContent = o.dataset.naam + ' (' + m + ')'; o.disabled = !m && staat[k] !== o.value;
      }); veldVan(k).value = staat[k] || ''; veldVan(k).parentNode.classList.toggle('actief', !!staat[k]); });
      veldVan('sorteer').value = staat.sorteer; veldVan('prijs').disabled = staat.status === 'verkocht';
      filter.querySelectorAll('[data-status]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.status === staat.status)); });
      teller.innerHTML = '<b>' + n + '</b> ' + (n === 1 ? 'woning' : 'woningen') + ({ 'te-koop': ' te koop', verkocht: ' verkocht', alles: '' })[staat.status];
      var aan = VELD.filter(function (k) { return staat[k] && !(k === 'prijs' && staat.status === 'verkocht'); });
      chips.innerHTML = aan.map(function (k) { var o = veldVan(k).selectedOptions[0]; return '<button type="button" data-weg="' + k + '" aria-label="Verwijder filter ' + o.dataset.naam + '">' + o.dataset.naam + '<span aria-hidden="true">&times;</span></button>'; }).join('') + (aan.length ? '<button type="button" class="wis" data-weg="alles">Wis filters</button>' : '');
      open.querySelector('b').textContent = aan.length || ''; leeg.hidden = n > 0;
      if (!stil) { var q = new URLSearchParams(); ['status'].concat(VELD, 'sorteer').forEach(function (k) { if (staat[k] && !(k === 'status' && staat[k] === 'te-koop')) q.set(k, staat[k]); }); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + '#woningen'); }
    };
    filter.addEventListener('change', function (e) { if (e.target.name) { staat[e.target.name] = e.target.value; werkBij(); } });
    document.addEventListener('click', function (e) {
      var st = e.target.closest('[data-filter] [data-status]'), weg = e.target.closest('[data-weg]');
      if (st) { staat.status = st.dataset.status; werkBij(); }
      if (weg) { VELD.forEach(function (k) { if (weg.dataset.weg === 'alles' || weg.dataset.weg === k) staat[k] = ''; }); werkBij(); }
    });
    open.addEventListener('click', function () { var aan = velden.classList.toggle('open'); open.setAttribute('aria-expanded', String(aan)); });
    var vooraf = new URLSearchParams(location.search);
    ['status'].concat(VELD, 'sorteer').forEach(function (k) {
      var v = vooraf.get(k); if (!v) return;
      if (k === 'status') { if (/^(te-koop|verkocht|alles)$/.test(v)) staat.status = v; return; }
      var waarden = [].map.call(veldVan(k).options, function (o) { return o.value; });
      if (k === 'prijs' && waarden.indexOf(v) === -1) v = waarden.find(function (x) { return +x >= +v; }) || ''; /* 625000 wordt de eerstvolgende grens */
      if (waarden.indexOf(v) > -1) staat[k] = v;
    });
    /* een link naar een verkochte woning: toon dan alles */
    var doel = location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (doel && doel.dataset.status === 'verkocht') staat.status = 'alles';
    werkBij(true); if (doel && doel.classList.contains('woning')) doel.scrollIntoView();
  }

  /* ---------- film: pas laden als iemand op afspelen klikt ---------- */
  document.querySelectorAll('[data-film]').forEach(function (b) {
    b.addEventListener('click', function () { var f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/' + b.dataset.film + '?autoplay=1&rel=0'; f.title = b.dataset.titel; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; b.replaceWith(f); f.focus(); });
  });

  /* ---------- bezichtiging: woning voorinvullen in de agenda ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-woning]:not([data-planner])');
    var el = document.querySelector('[data-planner]');
    if (!a || !el || !el.bhPlanner) return;
    e.preventDefault(); el.bhPlanner.woning(a.dataset.woning);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- adresbalk: adres meenemen naar het aanvraagformulier ---------- */
  document.querySelectorAll('[data-adresbalk]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      try { sessionStorage.setItem('bh-adres', JSON.stringify({ postcode: f.postcode.value.trim(), nummer: f.nummer.value.trim() })); } catch (err) {}
      location.href = f.getAttribute('action');
    });
  });

  /* ---------- woningpagina: foto of luchtfoto ---------- */
  document.querySelectorAll('[data-beeldkeuze]').forEach(function (el) {
    var knoppen = el.querySelectorAll('button'), beelden = el.querySelectorAll('.wp-beeld');
    knoppen.forEach(function (k, i) { k.addEventListener('click', function () { knoppen.forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); beelden[j].hidden = i !== j; }); }); });
  });

  /* ---------- mobiel menu: sluitknop ---------- */
  var sluit = document.querySelector('[data-menu-sluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); });
})();
