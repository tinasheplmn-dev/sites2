/* Efendys FoodBar: header, mobiel menu, live openstatus, actiebalk. */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* sticky header krijgt een rand zodra er gescrold is */
  var header = document.querySelector('header.site');
  var opScroll = function () {
    if (header) header.classList.toggle('vast', window.scrollY > 24);
  };
  window.addEventListener('scroll', opScroll, { passive: true });
  opScroll();

  /* mobiel menu */
  var knop = document.querySelector('.menu-knop');
  var menu = document.getElementById('mobiel-menu');
  if (knop && menu) {
    var zet = function (open) {
      menu.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', String(open));
      document.body.style.overflow = open ? 'hidden' : '';
    };
    knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('.menu-sluit') || e.target.closest('a')) zet(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') zet(false);
    });
  }

  /* live openstatus: wo t/m zo 17:00-22:00, keuken sluit 20:30; ma en di gesloten.
     Fail-open: zonder JavaScript staat de vaste regel al in de HTML. */
  var OPEN_DAGEN = [0, 3, 4, 5, 6]; /* zo, wo, do, vr, za */
  var DAGNAAM = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  document.querySelectorAll('[data-openstatus]').forEach(function (chip) {
    var nu = new Date();
    var dag = nu.getDay();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var tekstEl = chip.querySelector('[data-openstatus-tekst]') || chip;
    var stip = chip.querySelector('.stip');
    var open = OPEN_DAGEN.indexOf(dag) !== -1;
    var tekst;
    if (open && uur >= 17 && uur < 22) {
      tekst = 'Nu geopend, tot 22.00 uur';
    } else if (open && uur < 17) {
      tekst = 'Vanavond geopend vanaf 17.00 uur';
    } else {
      /* dicht (gesloten dag, of open dag na sluitingstijd): eerstvolgende open dag zoeken */
      var v = 1;
      while (OPEN_DAGEN.indexOf((dag + v) % 7) === -1) v++;
      var wanneer = v === 1 ? 'morgen' : DAGNAAM[(dag + v) % 7];
      tekst = (open && uur >= 22 ? 'Voor vandaag gesloten, ' : 'Vandaag gesloten, ') + wanneer + ' weer open vanaf 17.00 uur';
      if (stip) stip.classList.add('dicht');
    }
    tekstEl.textContent = tekst;
  });

  /* lange lijsten: op mobiel klapt alles behalve de eerste groep dicht (fail-open:
     zonder JavaScript, op desktop en voor zoekmachines staat alles open in de HTML) */
  if (window.matchMedia('(max-width: 860px)').matches) {
    var eerste = true;
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) {
      if (!d.hasAttribute('open')) return;
      if (eerste) { eerste = false; return; }
      d.removeAttribute('open');
    });
  }

  /* mobiele actiebalk: zichtbaar zodra de hero uit beeld is, weg bij de footer */
  var balk = document.querySelector('.actiebalk');
  if (balk) {
    var hero = document.querySelector('.hero, .paginakop');
    var voet = document.querySelector('footer.site');
    var toon = function () {
      var na = true;
      if (hero) na = hero.getBoundingClientRect().bottom < 0;
      var bijVoet = false;
      if (voet) bijVoet = voet.getBoundingClientRect().top < window.innerHeight;
      balk.classList.toggle('zichtbaar', na && !bijVoet);
    };
    window.addEventListener('scroll', toon, { passive: true });
    toon();
  }
})();
