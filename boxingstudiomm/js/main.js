/* Boxingstudio MM: site-eigen gedrag. motion.js doet reveals, menu, kantelen, parallax,
   --sectie-p (de muur schildert daarop) en de actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };

  /* menu sluiten met het kruisje */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* vandaag markeren in rooster en openingstijden */
  document.querySelectorAll('.rooster-dag[data-dag="' + dag + '"], .tijden li[data-dag="' + dag + '"]').forEach(function (el) { el.classList.add('vandaag'); });
  var rooster = document.getElementById('rooster');
  if (rooster && window.matchMedia('(max-width: 860px)').matches) {
    var vd = rooster.querySelector('.vandaag');
    if (vd) rooster.scrollLeft = vd.offsetLeft - rooster.offsetLeft - 20;
  }

  /* open-status: alleen op afspraak, dus we zeggen tot hoe laat je kunt boeken */
  var O = window.MM_OPEN || {};
  var chips = document.querySelectorAll('[data-openstatus]');
  if (chips.length && O[dag]) {
    var tekst, open = false;
    var s = naarMin(O[dag][0]), e = naarMin(O[dag][1]);
    var en = document.documentElement.lang === 'en';
    var tijd = function (t) { return en ? t.replace('.', ':') : t; };
    if (minuten >= s && minuten < e) { tekst = en ? 'Open today until ' + tijd(O[dag][1]) + ', by appointment' : 'Vandaag open tot ' + O[dag][1] + ', op afspraak'; open = true; }
    else if (minuten < s) { tekst = en ? 'Open today from ' + tijd(O[dag][0]) + ', by appointment' : 'Vandaag open vanaf ' + O[dag][0] + ', op afspraak'; open = true; }
    else { var m = (dag + 1) % 7; tekst = en ? 'Open tomorrow from ' + tijd(O[m][0]) + ', by appointment' : 'Morgen open vanaf ' + O[m][0] + ', op afspraak'; }
    chips.forEach(function (c) { c.innerHTML = '<span class="stip' + (open ? '' : ' dicht') + '" aria-hidden="true"></span><span>' + tekst + '</span>'; });
  }

  /* carrousel-pijlen */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      var kind = rij.children[1] || rij.firstElementChild;
      var b = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b * (+knop.dataset.richting), behavior: 'smooth' });
    });
  });

  /* FAQ: op mobiel alleen de eerste open */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('.faq-lijst').forEach(function (l) { l.querySelectorAll('details').forEach(function (d, k) { if (k > 0) d.open = false; }); });
  }
})();
