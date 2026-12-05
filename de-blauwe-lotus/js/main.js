/* De Blauwe Lotus: site-eigen laag bovenop motion.js.
   1) Live openstatus (di t/m za 16.00-21.00, zo 12.00-21.00, ma gesloten).
      Zonder JavaScript blijft de vaste openingstijdenregel staan.
   2) Het signatuur-moment: de lotus bloeit. De bloembladen van het embleem
      openen zich bij het laden. Fail-open: zonder script staat de bloem
      gewoon open (de CSS verbergt alleen achter html.js:not(.klaar)).
   3) Mobiel menu en footer-vouw. */
(function () {
  'use strict';
  var el = document.querySelector('[data-open-status]');
  if (!el) return;
  var nu = new Date();
  var dag = nu.getDay(); /* 0 = zondag, 1 = maandag */
  var uur = nu.getHours() + nu.getMinutes() / 60;
  var vanaf = dag === 0 ? 12 : 16;
  var open = dag !== 1;
  var tekst, kleur;
  if (open && uur >= vanaf && uur < 21) {
    tekst = 'Nu geopend, tot 21.00 uur'; kleur = '#3f9d63';
  } else if (open && uur < vanaf) {
    tekst = 'Vandaag geopend vanaf ' + (vanaf === 12 ? '12.00' : '16.00') + ' uur'; kleur = '#3f9d63';
  } else {
    var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
    var d = new Date(nu); d.setDate(d.getDate() + 1);
    while (d.getDay() === 1) d.setDate(d.getDate() + 1);
    var morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1);
    var wanneer = d.toDateString() === morgen.toDateString() ? 'morgen' : DAGEN[d.getDay()];
    tekst = 'Vandaag gesloten, ' + wanneer + ' weer open'; kleur = '#c25f4a';
  }
  el.innerHTML = '<span class="stip" aria-hidden="true" style="width:9px;height:9px;border-radius:50%;display:inline-block;background:' + kleur + '"></span> ' + tekst;
})();

/* de lotus bloeit: bladen openen na het laden, met een kleine adempauze */
(function () {
  'use strict';
  var bloemen = document.querySelectorAll('.lotus[data-bloei]');
  if (!bloemen.length) return;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(function () {
    bloemen.forEach(function (b) { b.classList.add('bloeit'); });
  }, kalm ? 0 : 250);
})();

/* mobiel menu */
(function () {
  'use strict';
  var knop = document.querySelector('[data-menu-open]');
  var menu = document.querySelector('.mobiel-menu');
  if (!knop || !menu) return;
  function zet(open) {
    menu.classList.toggle('open', open);
    knop.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  }
  knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('[data-menu-sluit]') || e.target.closest('a')) zet(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menu.classList.contains('open')) zet(false);
  });
})();

/* footer-kolommen: open in de HTML (fail-open); op mobiel klappen ze dicht */
(function () {
  'use strict';
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = false; });
  }
})();
