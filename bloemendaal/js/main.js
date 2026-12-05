/* Bloemendaal Classic & Sportscars: site-eigen gedrag.
   motion.js regelt reveals, header, menu en de mobiele actiebalk. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Hero: de film schuift in een lijst ----------
     --l loopt van 0 (film schermvullend) naar 1 (film ingelijst) terwijl je
     door de eerste schermhoogte scrolt. Geen scroll-overname: de pagina scrolt
     gewoon, het podium plakt alleen even. */
  var hero = document.querySelector('[data-lijst]');
  if (hero && !kalm) {
    var plan = false;
    var zet = function () {
      plan = false;
      var r = hero.getBoundingClientRect();
      var ruimte = Math.max(1, r.height - window.innerHeight);
      var l = Math.min(1, Math.max(0, -r.top / ruimte));
      hero.style.setProperty('--l', l.toFixed(3));
    };
    var vraag = function () { if (!plan) { plan = true; requestAnimationFrame(zet); } };
    window.addEventListener('scroll', vraag, { passive: true });
    window.addEventListener('resize', vraag, { passive: true });
    zet();
  }

  /* ---------- Video: lichte versie op mobiel, pauze buiten beeld ----------
     Speelt altijd af (stil, herhalend). Bij "minder beweging" start hij niet
     vanzelf; de pauzeknop laat iedereen hem stoppen of starten. */
  document.querySelectorAll('video[data-bron]').forEach(function (v) {
    var mobiel = window.matchMedia('(max-width: 860px)').matches;
    var bespaar = navigator.connection && navigator.connection.saveData;
    var knop = document.querySelector('[data-videoknop]');
    var gestopt = !!bespaar;
    v.muted = true; v.defaultMuted = true; v.setAttribute('muted', '');
    v.src = mobiel ? v.dataset.bronMobiel : v.dataset.bron;
    v.load();
    function speel() { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function stand() { if (knop) { knop.setAttribute('aria-pressed', v.paused ? 'true' : 'false'); knop.setAttribute('aria-label', v.paused ? 'Film afspelen' : 'Film pauzeren'); } }
    v.addEventListener('play', stand); v.addEventListener('pause', stand);
    if (!gestopt) { speel(); v.addEventListener('canplay', function () { if (!gestopt && v.paused) speel(); }, { once: true }); }
    if (knop) knop.addEventListener('click', function () { if (v.paused) { gestopt = false; speel(); } else { gestopt = true; v.pause(); } });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        e.forEach(function (x) { if (x.isIntersecting) { if (!gestopt) speel(); } else v.pause(); });
      }).observe(v);
    }
    stand();
  });

  /* ---------- Galerij op de lotpagina ---------- */
  var g = document.querySelector('[data-galerij]');
  if (g) {
    var hoofd = g.querySelector('.hoofd img'), knoppen = [].slice.call(g.querySelectorAll('.duimen button')), teller = g.querySelector('[data-teller]'), idx = 0;
    var kies = function (i) {
      if (!knoppen.length) return;
      idx = (i + knoppen.length) % knoppen.length;
      var k = knoppen[idx];
      hoofd.src = k.dataset.groot; hoofd.alt = k.querySelector('img').alt;
      knoppen.forEach(function (b, j) { b.setAttribute('aria-current', j === idx ? 'true' : 'false'); });
      if (teller) teller.textContent = (idx + 1) + ' / ' + knoppen.length;
      k.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: kalm ? 'auto' : 'smooth' });
    };
    knoppen.forEach(function (b, i) { b.addEventListener('click', function () { kies(i); }); });
    var vo = g.querySelector('.vorige'), vn = g.querySelector('.volgende');
    if (vo) vo.addEventListener('click', function () { kies(idx - 1); });
    if (vn) vn.addEventListener('click', function () { kies(idx + 1); });
    document.addEventListener('keydown', function (e) {
      if (e.target.closest && e.target.closest('input,textarea,select')) return;
      if (e.key === 'ArrowLeft') kies(idx - 1);
      if (e.key === 'ArrowRight') kies(idx + 1);
    });
    var sx = null, vlak = g.querySelector('.hoofd');
    vlak.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    vlak.addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) kies(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* ---------- Register: filteren op merk, sorteren ---------- */
  var lijst = document.querySelector('[data-collectie]');
  if (lijst) {
    var kaarten = [].slice.call(lijst.children);
    var knop = [].slice.call(document.querySelectorAll('[data-merk]'));
    var sel = document.querySelector('[data-sorteer]');
    var tel = document.querySelector('[data-aantal]');
    var merk = 'alle';
    var pas = function () {
      var n = 0;
      kaarten.forEach(function (k) { var ok = merk === 'alle' || k.dataset.merk === merk; k.hidden = !ok; if (ok) n++; });
      if (sel) {
        var v = sel.value.split('-'), sleutel = v[0], r = v[1] === 'op' ? 1 : -1;
        kaarten.slice().sort(function (a, b) {
          if (sleutel === 'nieuw') return (+a.dataset.volgorde - +b.dataset.volgorde);
          var x = +a.dataset[sleutel] || 0, y = +b.dataset[sleutel] || 0;
          if (sleutel === 'prijs') { if (!x) return 1; if (!y) return -1; }
          return (x - y) * r;
        }).forEach(function (k) { lijst.appendChild(k); });
      }
      if (tel) tel.textContent = n === 1 ? 'Eén klassieker' : n + ' klassiekers';
    };
    knop.forEach(function (b) {
      b.addEventListener('click', function () {
        merk = b.dataset.merk;
        knop.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        pas();
      });
    });
    if (sel) sel.addEventListener('change', pas);
    var m = /[?&]merk=([^&]+)/.exec(location.search);
    if (m) { var doel = document.querySelector('[data-merk="' + decodeURIComponent(m[1]) + '"]'); if (doel) doel.click(); }
  }

  /* ---------- Formulieren maken een nette mail klaar ---------- */
  document.querySelectorAll('form[data-mail]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!f.reportValidity()) return;
      var regels = [];
      [].slice.call(f.elements).forEach(function (el) {
        if (!el.name || el.type === 'submit') return;
        var label = f.querySelector('label[for="' + el.id + '"]');
        if (el.value) regels.push((label ? label.textContent.replace(/\s*\*$/, '') : el.name) + ': ' + el.value);
      });
      location.href = 'mailto:info@bloemendaalcs.nl?subject=' + encodeURIComponent(f.dataset.mail) + '&body=' + encodeURIComponent(regels.join('\n') + '\n\nVia bloemendaalcs.nl');
      var bedankt = f.parentNode.querySelector('.bedankt');
      if (bedankt) { bedankt.hidden = false; bedankt.focus(); }
    });
  });

  /* ---------- Carrouselpijlen ---------- */
  document.querySelectorAll('[data-carrousel-pijlen]').forEach(function (p) {
    var doel = document.getElementById(p.dataset.carrouselPijlen);
    if (!doel) return;
    p.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var stap = doel.firstElementChild ? doel.firstElementChild.getBoundingClientRect().width + 16 : 300;
        doel.scrollBy({ left: (b.dataset.richting === 'terug' ? -1 : 1) * stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }
})();

/* ---------- Inhoudsopgave: beeld volgt het hoofdstuk ---------- */
(function () {
  var toc = document.querySelector('[data-toc]');
  if (!toc) return;
  var beelden = toc.querySelectorAll('.doek img'), nr = toc.querySelector('[data-toc-nr]'), links = toc.querySelectorAll('[data-toc-i]');
  var romein = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'];
  function zet(i) {
    beelden.forEach(function (b, j) { b.classList.toggle('aan', j === i); if (j === i) b.loading = 'eager'; });
    links.forEach(function (l, j) { l.classList.toggle('aan', j === i); });
    if (nr) nr.textContent = romein[i];
  }
  links.forEach(function (l) {
    var i = +l.dataset.tocI;
    l.addEventListener('mouseenter', function () { zet(i); });
    l.addEventListener('focus', function () { zet(i); });
  });
})();

/* ---------- Archief: zoeken in het register ---------- */
(function () {
  var veld = document.querySelector('[data-archief-zoek]');
  if (!veld) return;
  var kaarten = [].slice.call(document.querySelectorAll('[data-archief] .merkkaart'));
  var teller = document.querySelector('[data-archief-teller]'), leeg = document.querySelector('[data-archief-leeg]');
  var basis = teller ? teller.textContent : '';
  veld.addEventListener('input', function () {
    var q = veld.value.trim().toLowerCase(), totaal = 0;
    kaarten.forEach(function (k) {
      var merk = k.querySelector('.merk').textContent.toLowerCase(), n = 0;
      k.querySelectorAll('li').forEach(function (li) {
        var ok = !q || merk.indexOf(q) > -1 || li.textContent.toLowerCase().indexOf(q) > -1;
        li.hidden = !ok; if (ok) n++;
      });
      k.hidden = n === 0;
      k.open = !!q && n > 0 && n <= 12;
      totaal += n;
    });
    if (teller) teller.textContent = q ? (totaal === 1 ? '1 auto gevonden' : totaal + " auto's gevonden") : basis;
    if (leeg) leeg.hidden = totaal > 0;
  });
})();
