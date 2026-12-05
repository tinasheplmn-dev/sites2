/* 3B Exclusief: site-eigen interactie. motion.js doet reveals, menu, header en actiebalk. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Klapbord in de hero: bouwjaar flipt mee met de getoonde auto ---------- */
  var vitrine = document.querySelector('[data-vitrine]');
  if (vitrine) {
    var beelden = [].slice.call(vitrine.querySelectorAll('[data-dia]'));
    var klappen = [].slice.call(vitrine.querySelectorAll('.klap span'));
    var naam = vitrine.querySelector('[data-vitrine-naam]');
    var feit = vitrine.querySelector('[data-vitrine-feit]');
    var merk = vitrine.querySelector('[data-vitrine-merk]');
    var link = vitrine.querySelector('[data-vitrine-link]');
    var nr = 0;
    var toon = function (i) {
      var b = beelden[i];
      beelden.forEach(function (x) { x.classList.toggle('aan', x === b); });
      var jaar = String(b.dataset.jaar || '').padStart(4, ' ');
      klappen.forEach(function (k, j) {
        if (k.textContent === jaar[j]) return;
        var vak = k.parentNode;
        vak.classList.remove('flip');
        void vak.offsetWidth;
        vak.classList.add('flip');
        setTimeout(function () { k.textContent = jaar[j]; }, 180);
      });
      if (naam) naam.textContent = b.dataset.naam;
      if (feit) feit.textContent = b.dataset.feit;
      if (merk) merk.textContent = b.dataset.merk;
      if (link) { link.href = b.dataset.href; link.setAttribute('aria-label', 'Bekijk de ' + b.dataset.naam); }
    };
    if (beelden.length > 1 && !kalm) {
      setInterval(function () { nr = (nr + 1) % beelden.length; toon(nr); }, 4800);
    }
  }

  /* ---------- Openstatus ---------- */
  document.querySelectorAll('[data-open]').forEach(function (el) {
    var tijden;
    try { tijden = JSON.parse(el.dataset.open); } catch (e) { return; }
    var namen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
    var nu = new Date();
    var dag = nu.getDay();
    var min = nu.getHours() * 60 + nu.getMinutes();
    var naarMin = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
    var mooi = function (t) { return t.replace(':', '.'); };
    var vandaag = tijden[dag];
    var tekst, open = false;
    if (vandaag && min >= naarMin(vandaag[0]) && min < naarMin(vandaag[1])) {
      open = true; tekst = 'Nu open, tot ' + mooi(vandaag[1]) + ' uur';
    } else if (vandaag && min < naarMin(vandaag[0])) {
      tekst = 'Vandaag open vanaf ' + mooi(vandaag[0]) + ' uur';
    } else {
      for (var i = 1; i <= 7; i++) {
        var d = (dag + i) % 7;
        if (tijden[d]) { tekst = 'Nu gesloten, ' + (i === 1 ? 'morgen' : namen[d]) + ' open vanaf ' + mooi(tijden[d][0]); break; }
      }
    }
    if (!tekst) return;
    var stip = el.querySelector('.stip');
    var span = el.querySelector('[data-open-tekst]');
    if (stip) stip.classList.toggle('dicht', !open);
    if (span) span.textContent = tekst;
    var rij = document.querySelectorAll('.tijden [data-dag="' + dag + '"]');
    rij.forEach(function (r) { r.classList.add('vandaag'); });
  });

  /* ---------- Collectie: filteren, zoeken, sorteren ---------- */
  var raster = document.querySelector('[data-raster]');
  if (raster) {
    var kaarten = [].slice.call(raster.children);
    var knoppen = [].slice.call(document.querySelectorAll('[data-filter]'));
    var zoek = document.querySelector('[data-zoek]');
    var sorteer = document.querySelector('[data-sorteer]');
    var leeg = document.querySelector('[data-leeg]');
    var teller = document.querySelector('[data-aantal]');
    var actief = 'alle';
    var pas = function () {
      var q = zoek ? zoek.value.trim().toLowerCase() : '';
      var n = 0;
      kaarten.forEach(function (k) {
        var groepen = (k.dataset.groep || '').split(' ');
        var ok = (actief === 'alle' || groepen.indexOf(actief) !== -1) && (!q || k.dataset.zoek.indexOf(q) !== -1);
        k.hidden = !ok;
        if (ok) n++;
      });
      if (leeg) leeg.hidden = n > 0;
      if (teller) teller.textContent = n;
    };
    knoppen.forEach(function (b) {
      b.addEventListener('click', function () {
        actief = b.dataset.filter;
        knoppen.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        pas();
      });
    });
    if (zoek) zoek.addEventListener('input', pas);
    if (sorteer) sorteer.addEventListener('change', function () {
      var v = sorteer.value;
      var sleutel = function (k) {
        if (v === 'prijs-op' || v === 'prijs-af') return +k.dataset.prijs || (v === 'prijs-op' ? 1e12 : -1);
        if (v === 'jaar-op' || v === 'jaar-af') return +k.dataset.jaar || 0;
        return +k.dataset.volgorde;
      };
      var omlaag = v === 'prijs-af' || v === 'jaar-af';
      kaarten.sort(function (a, b) { return omlaag ? sleutel(b) - sleutel(a) : sleutel(a) - sleutel(b); });
      kaarten.forEach(function (k) { raster.appendChild(k); });
    });
    /* filter uit de URL (#porsche of ?merk=porsche) */
    var uitUrl = (location.hash || '').replace('#', '') || new URLSearchParams(location.search).get('merk');
    if (uitUrl) {
      var b = knoppen.filter(function (x) { return x.dataset.filter === uitUrl; })[0];
      if (b) b.click();
    }
  }

  /* ---------- Galerij op de detailpagina ---------- */
  var galerij = document.querySelector('[data-galerij]');
  if (galerij) {
    var hoofd = galerij.querySelector('[data-hoofd]');
    var duimen = [].slice.call(galerij.querySelectorAll('[data-duim]'));
    var tel = galerij.querySelector('[data-teller]');
    var i = 0;
    var zet = function (n) {
      i = (n + duimen.length) % duimen.length;
      var d = duimen[i];
      hoofd.src = d.dataset.groot;
      hoofd.alt = d.querySelector('img').alt;
      duimen.forEach(function (x) { x.setAttribute('aria-current', String(x === d)); });
      if (tel) tel.textContent = (i + 1) + ' / ' + duimen.length;
    };
    duimen.forEach(function (d, n) { d.addEventListener('click', function () { zet(n); }); });
    var vorige = galerij.querySelector('[data-vorige]');
    var volgende = galerij.querySelector('[data-volgende]');
    if (vorige) vorige.addEventListener('click', function () { zet(i - 1); });
    if (volgende) volgende.addEventListener('click', function () { zet(i + 1); });
    /* vegen op touch */
    var x0 = null;
    hoofd.parentNode.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    hoofd.parentNode.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) zet(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
    document.addEventListener('keydown', function (e) {
      if (e.target.closest('input, textarea, select')) return;
      if (e.key === 'ArrowRight') zet(i + 1);
      if (e.key === 'ArrowLeft') zet(i - 1);
    });
  }

  /* ---------- WhatsApp-kaartje ---------- */
  var wa = document.querySelector('[data-wa]');
  var waKaart = document.querySelector('[data-wa-kaart]');
  if (wa && waKaart) {
    wa.addEventListener('click', function (e) {
      e.preventDefault();
      var open = waKaart.hidden;
      waKaart.hidden = !open;
      wa.setAttribute('aria-expanded', String(open));
    });
    waKaart.querySelector('[data-wa-sluit]').addEventListener('click', function () {
      waKaart.hidden = true; wa.setAttribute('aria-expanded', 'false'); wa.focus();
    });
  }

  /* ---------- Formulieren: naar de eigen backend, met e-mail als vangnet ---------- */
  document.querySelectorAll('form[data-soort]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var knop = form.querySelector('[type="submit"]');
      var data = {};
      new FormData(form).forEach(function (v, k) { if (typeof v === 'string') data[k] = v; });
      knop.disabled = true;
      var oud = knop.innerHTML;
      knop.textContent = 'Versturen...';
      var klaar = form.parentNode.querySelector('[data-klaar]');
      fetch('/api/' + form.dataset.soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (r) {
          form.hidden = true;
          if (klaar) {
            klaar.hidden = false;
            var nrEl = klaar.querySelector('[data-nr]');
            if (nrEl && r && r.id) nrEl.textContent = r.id;
            klaar.setAttribute('tabindex', '-1');
            klaar.focus();
          }
        })
        .catch(function () {
          /* geen server: open een ingevulde mail */
          var regels = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n');
          location.href = 'mailto:' + form.dataset.mail + '?subject=' + encodeURIComponent(form.dataset.onderwerp || 'Bericht via de website') + '&body=' + encodeURIComponent(regels);
          knop.disabled = false;
          knop.innerHTML = oud;
        });
    });
  });

  /* ---------- Sluitknop in het mobiele menu ---------- */
  var sluitMenu = document.querySelector('[data-menuknop-sluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () {
    if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click();
    menuKnop.focus();
  });

  /* ---------- Schuifrij met pijlknoppen ---------- */
  document.querySelectorAll('[data-schuif]').forEach(function (rij) {
    var id = rij.id;
    document.querySelectorAll('[data-schuif-knop="' + id + '"]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kaart = rij.firstElementChild;
        var stap = kaart ? kaart.getBoundingClientRect().width + 20 : 320;
        rij.scrollBy({ left: (b.dataset.richting === 'terug' ? -1 : 1) * stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---------- Op mobiel lange lijsten dichtklappen ---------- */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }
})();
