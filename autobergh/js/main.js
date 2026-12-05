/* Autobedrijf Van den Bergh: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var sluit = document.querySelector('[data-menusluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); });

  /* showroom: de foto's wisselen, het dashboard eronder wisselt mee */
  var dias = [].slice.call(document.querySelectorAll('[data-hero-dia-auto]'));
  if (dias.length > 1 && !kalm) {
    var veld = function (s) { return document.querySelector('[data-dia-' + s + ']'); };
    var stappen = [].slice.call(document.querySelectorAll('.dia-stappen i'));
    var nu = 0;
    setInterval(function () {
      if (document.hidden) return;
      dias[nu].classList.remove('aan');
      nu = (nu + 1) % dias.length;
      var d = dias[nu];
      if (d.loading === 'lazy') d.loading = 'eager';
      d.classList.add('aan');
      stappen.forEach(function (s, i) { s.classList.toggle('aan', i === nu); });
      [veld('link'), veld('link2')].forEach(function (a) { if (a) a.href = d.dataset.href; });
      if (veld('link')) veld('link').setAttribute('aria-label', 'Bekijk ' + d.dataset.naam);
      ['naam', 'prijs', 'soort', 'specs'].forEach(function (k) { var el = veld(k); if (el) el.textContent = d.dataset[k]; });
    }, 4500);
  }

  /* voorraad: filteren, zoeken en sorteren. Zonder JavaScript staat alles gewoon onder elkaar. */
  var raster = document.querySelector('[data-voorraad]');
  if (raster) {
    var kaarten = [].slice.call(raster.children);
    var origineel = kaarten.slice();
    var knoppen = [].slice.call(document.querySelectorAll('[data-filter]'));
    var zoek = document.querySelector('[data-zoek]');
    var sorteer = document.querySelector('[data-sorteer]');
    var teller = document.querySelector('[data-teller]');
    var leeg = document.querySelector('[data-leeg]');
    var filter = 'alles';
    var toepassen = function () {
      var q = (zoek && zoek.value || '').trim().toLowerCase();
      var n = 0;
      kaarten.forEach(function (k) {
        var ok = (filter === 'alles' || k.dataset.soort === filter) && (!q || k.dataset.zoek.indexOf(q) !== -1);
        k.hidden = !ok; if (ok) n++;
      });
      if (teller) teller.textContent = n + (n === 1 ? ' voertuig' : ' voertuigen');
      if (leeg) leeg.hidden = n > 0;
    };
    var kies = function (f) {
      filter = f;
      knoppen.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.filter === f)); });
      toepassen();
    };
    knoppen.forEach(function (b) {
      b.addEventListener('click', function () {
        kies(b.dataset.filter);
        history.replaceState(null, '', b.dataset.filter === 'alles' ? location.pathname : '#' + b.dataset.filter);
      });
    });
    if (zoek) zoek.addEventListener('input', toepassen);
    if (sorteer) sorteer.addEventListener('change', function () {
      var v = sorteer.value;
      var getal = function (k, s) { return parseFloat(k.dataset[s]) || 0; };
      var lijst = v === 'standaard' ? origineel.slice() : kaarten.slice().sort(function (a, b) {
        if (v === 'prijs-op') return getal(a, 'prijs') - getal(b, 'prijs');
        if (v === 'prijs-af') return getal(b, 'prijs') - getal(a, 'prijs');
        if (v === 'jaar-af') return getal(b, 'jaar') - getal(a, 'jaar');
        if (v === 'km-op') return (getal(a, 'km') || 1e9) - (getal(b, 'km') || 1e9);
        return 0;
      });
      lijst.forEach(function (k) { raster.appendChild(k); });
      kaarten = lijst;
    });
    var hash = location.hash.replace('#', '');
    if (knoppen.some(function (b) { return b.dataset.filter === hash; })) kies(hash);
  }

  /* galerij op de detailpagina */
  var galerij = document.querySelector('[data-galerij]');
  if (galerij) {
    var beeld = galerij.querySelector('[data-galerij-beeld]');
    var duimen = [].slice.call(galerij.querySelectorAll('.duim'));
    var tel = galerij.querySelector('[data-galerij-teller]');
    var huidig = 0;
    var toon = function (i) {
      huidig = (i + duimen.length) % duimen.length;
      beeld.src = duimen[huidig].dataset.src;
      beeld.alt = beeld.alt.replace(/foto \d+/, 'foto ' + (huidig + 1));
      duimen.forEach(function (d, n) { if (n === huidig) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (tel) tel.textContent = (huidig + 1) + ' / ' + duimen.length;
    };
    duimen.forEach(function (d, i) { d.addEventListener('click', function () { toon(i); }); });
    var v = galerij.querySelector('[data-galerij-vorige]'); var w = galerij.querySelector('[data-galerij-volgende]');
    if (v) v.addEventListener('click', function () { toon(huidig - 1); });
    if (w) w.addEventListener('click', function () { toon(huidig + 1); });
    var startX = null;
    beeld.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    beeld.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) toon(huidig + (dx < 0 ? 1 : -1));
      startX = null;
    });
  }

  /* review-carrousel op mobiel */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var sectie = rij.closest('section');
    var stap = function (r) { var k = rij.firstElementChild; rij.scrollBy({ left: r * (k ? k.getBoundingClientRect().width + 16 : 300), behavior: 'smooth' }); };
    var t = sectie && sectie.querySelector('[data-carrousel-terug]');
    var v2 = sectie && sectie.querySelector('[data-carrousel-verder]');
    if (t) t.addEventListener('click', function () { stap(-1); });
    if (v2) v2.addEventListener('click', function () { stap(1); });
  });

  /* kenteken: hoofdletters, en meegenomen van de homepage */
  document.querySelectorAll('.plaat-veld input').forEach(function (inp) {
    inp.addEventListener('input', function () { var p = inp.selectionStart; inp.value = inp.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); inp.setSelectionRange(p, p); });
  });
  var veld = document.querySelector('[data-kenteken-veld]');
  var meegegeven = new URLSearchParams(location.search).get('kenteken');
  if (veld && meegegeven) { veld.value = meegegeven.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 10); var m = document.getElementById('v-merk'); if (m) m.focus({ preventScroll: true }); }

  /* formulieren: Mettafel-backend, met e-mail als vangnet */
  document.querySelectorAll('[data-formulier]').forEach(function (form) {
    var soort = form.dataset.formulier;
    var melding = form.querySelector('.melding');
    var zeg = function (s, t) { melding.hidden = false; melding.className = 'melding ' + s; melding.textContent = t; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var leeg = [].slice.call(form.querySelectorAll('[required]')).filter(function (el) { return !el.value.trim(); });
      if (leeg.length) { leeg[0].focus(); return zeg('fout', 'Vul de velden met een * in, dan kunnen we je bereiken.'); }
      var mail = form.querySelector('[type=email]');
      if (mail && mail.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value)) { mail.focus(); return zeg('fout', 'Dat e-mailadres lijkt niet te kloppen.'); }
      var fd = new FormData(form);
      var bestanden = form.querySelector('[type=file]');
      if (bestanden && bestanden.files.length > 8) return zeg('fout', "Kies maximaal 8 foto's.");
      var knop = form.querySelector('[type=submit]');
      knop.disabled = true;
      var opties = bestanden ? { method: 'POST', body: fd } : (function () {
        var data = {}; fd.forEach(function (v, k) { data[k] = v; });
        return { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) };
      })();
      fetch('/api/' + soort, opties)
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(j.fout || 'mislukt'); return j; }); })
        .then(function (j) {
          form.querySelectorAll('input:not([type=hidden]), textarea').forEach(function (el) { el.value = ''; });
          zeg('ok', 'Dank je! Je bericht ' + j.id + ' is binnen. We nemen zo snel mogelijk contact met je op.');
        })
        .catch(function () {
          var regels = []; fd.forEach(function (v, k) { if (typeof v === 'string' && v) regels.push(k + ': ' + v); });
          zeg('ok', "Je mailprogramma opent met je bericht ingevuld. Verstuur hem en we nemen contact met je op." + (bestanden && bestanden.files.length ? " Voeg je foto's daar als bijlage toe." : ''));
          location.href = 'mailto:info@autobergh.nl?subject=' + encodeURIComponent({ inkoop: 'Auto te koop aangeboden', interesse: 'Vraag over een voertuig', contact: 'Bericht via de website' }[soort] || 'Bericht') + '&body=' + encodeURIComponent(regels.join('\n'));
        })
        .then(function () { knop.disabled = false; });
    });
  });
})();
