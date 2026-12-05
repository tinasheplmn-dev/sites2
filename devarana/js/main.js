/* Devarana: site-eigen gedrag. motion.js doet reveals, header, menu en actiebalk.
   Alles fail-open: zonder JavaScript werkt het formulier gewoon en staan alle sauna's onder elkaar. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu sluiten met het kruisje ---------- */
  var sluitKnop = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitKnop && menuKnop) sluitKnop.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- openstatus: elke dag 11-22, 31 dec tot 18, 1 jan dicht ---------- */
  function openStatus() {
    var nu = new Date(), d = nu.getDate(), m = nu.getMonth() + 1, uur = nu.getHours() + nu.getMinutes() / 60;
    var open = 11, dicht = (m === 12 && d === 31) ? 18 : 22, tekst, isOpen = false;
    if (m === 1 && d === 1) tekst = 'Vandaag gesloten, morgen weer open om 11.00';
    else if (uur < open) tekst = 'Vandaag open van 11.00 tot ' + dicht + '.00';
    else if (uur < dicht) { tekst = 'Nu geopend, tot ' + dicht + '.00 uur'; isOpen = true; }
    else tekst = (m === 12 && d === 31) ? 'Gesloten, 2 januari weer open' : 'Gesloten, morgen open vanaf 11.00';
    document.querySelectorAll('[data-open-tekst]').forEach(function (el) { el.textContent = tekst; });
    document.querySelectorAll('.open-stip').forEach(function (el) { el.classList.toggle('dicht', !isOpen); });
  }
  openStatus();

  /* ---------- reserveerwidget ---------- */
  var form = document.querySelector('[data-reserveer]');
  if (form) {
    var soort = form.querySelector('[data-soort]'), datum = form.querySelector('[data-datum]');
    var aantalEl = form.querySelector('[data-aantal]'), pVeld = form.querySelector('[data-p]'), dVeld = form.querySelector('[data-d]');
    var prijsEl = form.querySelector('[data-prijs]'), uitleg = form.querySelector('[data-prijs-uitleg]');
    var min = form.querySelector('[data-min]'), plus = form.querySelector('[data-plus]');
    var aantal = 2;
    var TARIEF = { se: [53, 54.5, 'dagentree'], sek: [40.5, 42.5, 'kort bezoek'], ae: [43, 47, 'avondentree'] };
    var iso = function (dt) { return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); };
    var vandaag = new Date();
    datum.min = iso(vandaag);
    datum.value = iso(vandaag);
    var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ','); };
    var reken = function () {
      pVeld.value = aantal;
      aantalEl.textContent = aantal;
      min.disabled = aantal <= 1; plus.disabled = aantal >= 4;
      var dt = datum.value ? new Date(datum.value + 'T12:00') : vandaag;
      dVeld.value = dt.getDate() + '-' + (dt.getMonth() + 1) + '-' + dt.getFullYear(); /* formaat van hun eigen widget */
      var t = soort.value, weekend = dt.getDay() === 0 || dt.getDay() >= 5;
      var kerst = dt.getMonth() === 11 && (dt.getDate() === 25 || dt.getDate() === 26);
      var wie = aantal === 1 ? '1 persoon' : aantal + ' personen';
      if (TARIEF[t]) {
        var pp = TARIEF[t][weekend || kerst ? 1 : 0] + (kerst ? 10 : 0);
        prijsEl.textContent = euro(pp * aantal);
        uitleg.textContent = TARIEF[t][2] + ' voor ' + wie + (kerst ? ', incl. kersttoeslag' : (weekend ? ', weekendtarief' : ''));
      } else if (t === 'sa') {
        prijsEl.textContent = 'vanaf € 99,00'; uitleg.textContent = 'per persoon, inclusief behandeling';
      } else {
        prijsEl.textContent = 'Op je kaart'; uitleg.textContent = 'je badenkaart voor ' + wie;
      }
    };
    min.addEventListener('click', function () { if (aantal > 1) { aantal--; reken(); } });
    plus.addEventListener('click', function () { if (aantal < 4) { aantal++; reken(); } });
    soort.addEventListener('change', reken);
    datum.addEventListener('change', reken);
    reken();
  }

  /* ---------- warmte-kiezer ---------- */
  var kiezer = document.querySelector('[data-warmte]');
  if (kiezer) {
    var kaartenBox = kiezer.querySelector('[data-kaarten]');
    var kaarten = [].slice.call(kiezer.querySelectorAll('[data-kaart]'));
    var schuif = kiezer.querySelector('[data-schuif]');
    var tempEl = kiezer.querySelector('[data-temp]');
    var knoppen = [].slice.call(kiezer.querySelectorAll('[data-kies]'));
    kaartenBox.classList.add('actief');
    var huidigeTemp = parseInt(tempEl.textContent, 10);
    var telNaar = function (doel) {
      if (kalm) { tempEl.textContent = doel; huidigeTemp = doel; return; }
      var start = huidigeTemp, t0 = null;
      var stap = function (t) {
        if (!t0) t0 = t;
        var p = Math.min((t - t0) / 420, 1);
        tempEl.textContent = Math.round(start + (doel - start) * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(stap); else huidigeTemp = doel;
      };
      requestAnimationFrame(stap);
    };
    var kies = function (i) {
      var k = kaarten[i]; if (!k) return;
      kaarten.forEach(function (x) { x.classList.toggle('aan', x === k); });
      knoppen.forEach(function (b, n) { b.setAttribute('aria-pressed', String(n === i)); });
      var temp = parseInt(k.getAttribute('data-temp-waarde'), 10);
      telNaar(temp);
      schuif.value = i;
      schuif.setAttribute('aria-valuetext', k.getAttribute('data-naam') + ', ' + temp + ' graden');
      kiezer.style.setProperty('--w', ((temp - 30) / 65).toFixed(2));
    };
    schuif.addEventListener('input', function () { kies(parseInt(schuif.value, 10)); });
    knoppen.forEach(function (b) { b.addEventListener('click', function () { kies(parseInt(b.getAttribute('data-kies'), 10)); }); });
    /* opent een sauna via #sauna-x in de url */
    var hash = location.hash.replace('#sauna-', '');
    var start = kaarten.findIndex(function (k) { return k.id === 'sauna-' + hash; });
    kies(start >= 0 ? start : parseInt(schuif.value, 10));
  }

  /* ---------- sfeerfilm: speelt alleen als hij in beeld is ---------- */
  var film = document.querySelector('[data-film]');
  var filmKnop = document.querySelector('[data-film-knop]');
  if (film && filmKnop) {
    var gepauzeerd = kalm;
    var zetKnop = function () {
      filmKnop.innerHTML = '<svg aria-hidden="true"><use href="assets/iconen.svg#' + (film.paused ? 'i-speel' : 'i-pauze') + '"/></svg>';
      filmKnop.setAttribute('aria-label', film.paused ? 'Film afspelen' : 'Film pauzeren');
    };
    filmKnop.addEventListener('click', function () {
      if (film.paused) { gepauzeerd = false; film.play().catch(function () {}); } else { gepauzeerd = true; film.pause(); }
    });
    film.addEventListener('play', zetKnop); film.addEventListener('pause', zetKnop);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting && !gepauzeerd) { film.preload = 'auto'; film.play().catch(function () {}); }
        else if (!e[0].isIntersecting) film.pause();
      }, { threshold: 0.25 }).observe(film);
    }
    zetKnop();
  }

  /* ---------- carrouselpijlen (mobiel) ---------- */
  document.querySelectorAll('[data-vorige],[data-volgende]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = document.getElementById(b.getAttribute('data-vorige') || b.getAttribute('data-volgende'));
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b.hasAttribute('data-vorige') ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* ---------- lange uitklaplijsten op mobiel dicht, behalve de eerste ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    var groepen = {};
    document.querySelectorAll('details.vouw[open]').forEach(function (d) {
      var ouder = d.parentElement;
      if (groepen[ouder.dataset.vouwId || (ouder.dataset.vouwId = Math.random())]) d.removeAttribute('open');
      groepen[ouder.dataset.vouwId] = true;
    });
  }
})();
