/* Site-eigen gedrag: WhatsApp-widget, menu sluiten, carrouselpijlen,
   lange lijsten op mobiel inklappen. Alles fail-open. */
(function () {
  'use strict';

  /* WhatsApp-widget: kaartje open en dicht */
  var wa = document.querySelector('[data-wa]');
  if (wa) {
    var knop = wa.querySelector('[data-wa-knop]');
    var kaart = wa.querySelector('#wa-kaart');
    var zet = function (open) {
      kaart.hidden = !open;
      knop.setAttribute('aria-expanded', String(open));
      knop.setAttribute('aria-label', open ? 'WhatsApp sluiten' : 'WhatsApp openen');
    };
    knop.addEventListener('click', function () { zet(kaart.hidden); });
    wa.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); knop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kaart.hidden) zet(false); });
  }

  /* Sluitknop in het mobiele menu */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });
  document.querySelectorAll('.mobiel-menu nav a').forEach(function (a) {
    a.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k && k.getAttribute('aria-expanded') === 'true') k.click(); });
  });

  /* Actiebalk en WhatsApp-knop mogen elkaar niet overlappen */
  var balk = document.querySelector('[data-mobielcta]');
  if (balk && 'MutationObserver' in window) {
    new MutationObserver(function () { document.body.classList.toggle('actiebalk-aan', balk.classList.contains('zichtbaar')); }).observe(balk, { attributes: true, attributeFilter: ['class'] });
  }

  /* Op mobiel: zwevende WhatsApp-knop pas na de hero, zodat hij geen knoppen afdekt */
  var heroEl = document.querySelector('[data-hero]');
  if (heroEl && 'IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { document.body.classList.toggle('hero-in-beeld', e[0].isIntersecting); }, { threshold: 0.25 }).observe(heroEl);
  }

  /* Carrouselpijlen (alleen zichtbaar op mobiel) */
  document.querySelectorAll('[data-pijlen]').forEach(function (p) {
    var rij = document.getElementById(p.getAttribute('data-pijlen'));
    if (!rij) return;
    var stap = function (r) { var k = rij.firstElementChild; rij.scrollBy({ left: r * (k ? k.getBoundingClientRect().width + 16 : 300), behavior: 'smooth' }); };
    p.querySelector('[data-terug]').addEventListener('click', function () { stap(-1); });
    p.querySelector('[data-verder]').addEventListener('click', function () { stap(1); });
  });

  /* Op mobiel: open uitklappers (behalve de eerste) dichtklappen */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('.vragen').forEach(function (lijst) {
      lijst.querySelectorAll('details[open]').forEach(function (d, n) { if (n > 0) d.removeAttribute('open'); });
    });
  }

  /* Hero-video: alleen afspelen als er geen voorkeur voor minder beweging is */
  var vid = document.querySelector('[data-herovideo]');
  if (vid && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { vid.removeAttribute('autoplay'); vid.pause(); }
})();
