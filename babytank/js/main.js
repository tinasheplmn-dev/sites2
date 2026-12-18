/* main.js: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var html = document.documentElement;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- De band: groeit mee met de pagina en verdient zijn kleur ----------
     Wit, blauw, paars, bruin, zwart. Onderaan krijgt de zwarte band zijn strepen. */
  var band = document.querySelector('.band-voortgang');
  if (band) {
    var KLEUREN = ['var(--b-wit)', 'var(--b-blauw)', 'var(--b-paars)', 'var(--b-bruin)', 'var(--b-zwart)'];
    var NAMEN = ['witte', 'blauwe', 'paarse', 'bruine', 'zwarte'];
    var NAMEN_EN = ['white', 'blue', 'purple', 'brown', 'black']; /* en/index.html */
    var vorige = -1;
    var tik = function () {
      var max = html.scrollHeight - html.clientHeight;
      var p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      band.style.setProperty('--scroll', p.toFixed(4));
      var stap = Math.min(4, Math.floor(p * 5));
      if (stap !== vorige) {
        band.style.setProperty('--band-kleur', KLEUREN[stap]);
        band.setAttribute('title', html.lang === 'en' ? 'You are at ' + NAMEN_EN[stap] + ' belt' : 'Je bent bij de ' + NAMEN[stap] + ' band');
        vorige = stap;
      }
      band.style.setProperty('--strepen', p > 0.97 ? 1 : 0);
    };
    var bezig = false;
    window.addEventListener('scroll', function () {
      if (bezig) return; bezig = true;
      requestAnimationFrame(function () { bezig = false; tik(); });
    }, { passive: true });
    window.addEventListener('resize', tik);
    tik();
  }

  /* ---------- Rooster: markeer vandaag ---------- */
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var vandaag = dagen[new Date().getDay()];
  document.querySelectorAll('[data-dag="' + vandaag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var nu = el.querySelector('[data-nu]');
    if (nu) nu.hidden = false;
  });

  /* ---------- Carrouselknoppen ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (knoppen) {
    var rij = document.getElementById(knoppen.getAttribute('data-carrousel'));
    if (!rij) return;
    knoppen.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
        rij.scrollBy({ left: b.dataset.richting === 'terug' ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---------- Kortingscode kopiëren ---------- */
  document.querySelectorAll('[data-kopieer]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var tekst = knop.getAttribute('data-kopieer');
      var klaar = function () { var oud = knop.textContent; knop.textContent = 'Gekopieerd'; setTimeout(function () { knop.textContent = oud; }, 1800); };
      if (navigator.clipboard) navigator.clipboard.writeText(tekst).then(klaar, function () {});
    });
  });

  /* ---------- Lange vragenlijsten op mobiel ingeklapt ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }
})();
