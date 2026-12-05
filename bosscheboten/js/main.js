/* Bossche Boten: site-eigen gedrag. motion.js doet reveals, header, menu, hero-crossfade en actiebalk.
   Alles fail-open: zonder JavaScript zijn alle knoppen gewone links (Recras, wa.me, tel:, mailto:)
   en staat de volledige inhoud zichtbaar. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };

  /* menu sluiten met het kruisje */
  var sluitKnop = $('[data-menusluit]'), menuKnop = $('[data-menuknop]');
  if (sluitKnop && menuKnop) sluitKnop.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* hero: de tegelstippen volgen de crossfade */
  var stippen = $$('.hero-stippen i'), dias = $$('[data-hero-dia]');
  if (stippen.length && dias.length && 'MutationObserver' in window) {
    var volg = function () { dias.forEach(function (d, i) { if (stippen[i]) stippen[i].classList.toggle('aan', d.classList.contains('aan')); }); };
    dias.forEach(function (d) { new MutationObserver(volg).observe(d, { attributes: true, attributeFilter: ['class'] }); });
  }

  /* WhatsApp-widget */
  var waKnop = $('[data-wa-knop]'), waKaart = $('#wa-kaart');
  if (waKnop && waKaart) {
    var toon = function (aan) { waKaart.hidden = !aan; waKnop.setAttribute('aria-expanded', String(aan)); };
    waKnop.addEventListener('click', function () { toon(waKaart.hidden); });
    $('[data-wa-sluit]', waKaart).addEventListener('click', function () { toon(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) toon(false); });
  }

  /* carrouselpijlen */
  $$('[data-vorige],[data-volgende]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = document.getElementById(b.getAttribute('data-vorige') || b.getAttribute('data-volgende'));
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b.hasAttribute('data-vorige') ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* veelgestelde vragen op mobiel dicht, behalve de eerste */
  if (window.matchMedia('(max-width: 640px)').matches) {
    $$('.faq-lijst').forEach(function (g) { $$('details[open]', g).forEach(function (d, i) { if (i > 0) d.removeAttribute('open'); }); });
  }
})();
