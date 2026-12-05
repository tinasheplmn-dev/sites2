/* Brabant Auto's: site-eigen gedrag. motion.js doet reveals, header, menu en actiebalk. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Open of dicht, live ---------- */
  var tijden = { 1: [9, 18], 2: [9, 18], 3: [9, 18], 4: [9, 18], 5: [9, 18], 6: [9, 16], 0: null };
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function status() {
    var nu = new Date(), d = nu.getDay(), u = nu.getHours() + nu.getMinutes() / 60, t = tijden[d];
    if (t && u >= t[0] && u < t[1]) return { open: true, tekst: 'Nu open, tot ' + t[1] + '.00 uur' };
    if (t && u < t[0]) return { open: false, tekst: 'Vandaag open vanaf ' + t[0] + '.00 uur' };
    for (var i = 1; i <= 7; i++) {
      var nd = (d + i) % 7;
      if (tijden[nd]) return { open: false, tekst: 'Gesloten, ' + (i === 1 ? 'morgen' : dagen[nd]) + ' weer open vanaf ' + tijden[nd][0] + '.00 uur' };
    }
  }
  var s = status();
  document.querySelectorAll('[data-open]').forEach(function (el) {
    el.classList.toggle('dicht', !s.open);
    var t = el.querySelector('span');
    if (t) t.textContent = s.tekst;
  });
  var vandaag = document.querySelector('[data-dag="' + new Date().getDay() + '"]');
  if (vandaag) vandaag.classList.add('vandaag');

  /* ---------- De kentekenwisselaar ---------- */
  var w = document.querySelector('[data-wisselaar]');
  if (w) {
    var dias = [].slice.call(w.querySelectorAll('.dia'));
    var data = dias.map(function (d) { return { plaat: d.dataset.plaat, naam: d.dataset.naam, sub: d.dataset.sub, prijs: d.dataset.prijs, url: d.dataset.url }; });
    var tekens = w.querySelector('.plaat .tekens');
    var naam = w.querySelector('[data-w-naam]'), sub = w.querySelector('[data-w-sub]'), prijs = w.querySelector('[data-w-prijs]'), link = w.querySelector('a.dekkend');
    var dots = [].slice.call(w.querySelectorAll('.voortgang-dots i'));
    var nu = 0, klok = null;
    function zetPlaat(code, animeer) {
      tekens.innerHTML = '';
      code.split('').forEach(function (c, i) {
        var f = document.createElement('span');
        f.className = 'flap' + (c === '-' ? ' streep-teken' : '') + (animeer ? ' klap' : '');
        f.style.setProperty('--fd', (i * 45) + 'ms');
        var b = document.createElement('span');
        b.textContent = c;
        f.appendChild(b);
        tekens.appendChild(f);
      });
    }
    function toon(i) {
      nu = (i + dias.length) % dias.length;
      dias.forEach(function (d, j) { d.classList.toggle('aan', j === nu); });
      dots.forEach(function (d, j) { d.classList.toggle('aan', j === nu); });
      var x = data[nu];
      zetPlaat(x.plaat, !kalm);
      naam.textContent = x.naam; sub.textContent = x.sub; prijs.textContent = x.prijs;
      link.href = x.url; link.setAttribute('aria-label', 'Bekijk ' + x.naam);
    }
    function start() { if (!kalm) { stop(); klok = setInterval(function () { toon(nu + 1); }, 4200); } }
    function stop() { if (klok) clearInterval(klok); klok = null; }
    w.querySelector('[data-w-vorige]').addEventListener('click', function () { toon(nu - 1); start(); });
    w.querySelector('[data-w-volgende]').addEventListener('click', function () { toon(nu + 1); start(); });
    w.addEventListener('mouseenter', stop); w.addEventListener('mouseleave', start);
    w.addEventListener('focusin', stop);
    zetPlaat(data[0].plaat, false);
    start();
  }

  /* ---------- Galerij op de autopagina ---------- */
  var g = document.querySelector('[data-galerij]');
  if (g) {
    var hoofd = g.querySelector('.hoofd img'), knoppen = [].slice.call(g.querySelectorAll('.duimen button')), teller = g.querySelector('[data-teller]'), idx = 0;
    function kies(i) {
      idx = (i + knoppen.length) % knoppen.length;
      var k = knoppen[idx];
      hoofd.src = k.dataset.groot; hoofd.alt = k.querySelector('img').alt;
      knoppen.forEach(function (b, j) { b.setAttribute('aria-current', j === idx ? 'true' : 'false'); });
      teller.textContent = (idx + 1) + ' / ' + knoppen.length;
      k.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: kalm ? 'auto' : 'smooth' });
    }
    knoppen.forEach(function (b, i) { b.addEventListener('click', function () { kies(i); }); });
    g.querySelector('.vorige').addEventListener('click', function () { kies(idx - 1); });
    g.querySelector('.volgende').addEventListener('click', function () { kies(idx + 1); });
    var sx = null;
    g.querySelector('.hoofd').addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    g.querySelector('.hoofd').addEventListener('touchend', function (e) { if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) kies(idx + (dx < 0 ? 1 : -1)); sx = null; });
  }

  /* ---------- Filteren en sorteren ---------- */
  var lijst = document.querySelector('[data-voorraad]');
  if (lijst) {
    var kaarten = [].slice.call(lijst.children);
    var chips = [].slice.call(document.querySelectorAll('[data-filter]'));
    var sel = document.querySelector('[data-sorteer]');
    var tel = document.querySelector('[data-aantal]');
    var leeg = document.querySelector('[data-leeg]');
    var filter = 'alle';
    function pas() {
      var zichtbaar = 0;
      kaarten.forEach(function (k) {
        var ok = filter === 'alle' || (filter === 'tot2000' && +k.dataset.prijs <= 2000) || k.dataset.soort === filter;
        k.hidden = !ok; if (ok) zichtbaar++;
      });
      var v = sel.value.split('-'), sleutel = v[0], richting = v[1] === 'op' ? 1 : -1;
      kaarten.slice().sort(function (a, b) { return (a.dataset[sleutel] - b.dataset[sleutel]) * richting; }).forEach(function (k) { lijst.appendChild(k); });
      tel.textContent = zichtbaar === 1 ? '1 auto' : zichtbaar + " auto's";
      leeg.hidden = zichtbaar > 0;
    }
    chips.forEach(function (c) {
      c.addEventListener('click', function () {
        filter = c.dataset.filter;
        chips.forEach(function (x) { x.setAttribute('aria-pressed', x === c ? 'true' : 'false'); });
        pas();
      });
    });
    sel.addEventListener('change', pas);
  }

  /* ---------- Formulieren: maken een nette mail klaar ---------- */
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
      var onderwerp = f.dataset.mail;
      location.href = 'mailto:info@brabantautos.nl?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(regels.join('\n') + '\n\nVerstuurd via brabantautos.nl');
      var bedankt = f.parentNode.querySelector('.bedankt');
      if (bedankt) { bedankt.hidden = false; bedankt.focus(); }
    });
  });

  /* ---------- Carrouselpijlen (mobiel) ---------- */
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

  /* ---------- Lange lijsten op mobiel dichtklappen ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }
})();
