/* Boxing University Breda: site-eigen gedrag. motion.js doet reveals, menu, tellers en actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var EN = document.documentElement.lang === 'en';
  var DAGEN = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };

  /* wie al een proefweek heeft staan, ziet in het menu "Mijn proefweek" */
  try {
    var pl = JSON.parse(localStorage.getItem('boxinguniversity-proefweek'));
    if (pl && pl.account && pl.boeking) document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = EN ? 'My trial week' : 'Mijn proefweek'; });
  } catch (e) {}

  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* vandaag in het rooster */
  document.querySelectorAll('.dag[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var h = el.querySelector('h3');
    if (h && !h.querySelector('small')) { var s = document.createElement('small'); s.textContent = EN ? 'today' : 'vandaag'; h.appendChild(s); }
  });
  var week = document.getElementById('week');
  if (week && window.matchMedia('(max-width: 860px)').matches) {
    var vd = week.querySelector('.vandaag');
    if (vd) week.scrollLeft = vd.offsetLeft - week.offsetLeft - 20;
  }

  /* de eerstvolgende training, in de hero en op het rooster */
  var R = window.BU_ROOSTER;
  var doelen = document.querySelectorAll('[data-volgende], [data-volgende-les]');
  if (R && doelen.length) {
    var gevonden = null;
    for (var i = 0; i < 8 && !gevonden; i++) {
      var d = (dag + i) % 7;
      var lessen = R[d] || [];
      for (var j = 0; j < lessen.length; j++) {
        var start = naarMin(lessen[j][1].split('-')[0]);
        var eind = naarMin(lessen[j][1].split('-')[1]);
        if (i > 0 || eind > minuten) { gevonden = { i: i, d: d, naam: lessen[j][0], start: lessen[j][1].split('-')[0], bezig: i === 0 && start <= minuten }; break; }
      }
    }
    if (gevonden) {
      var st = EN ? gevonden.start.replace('.', ':') : gevonden.start;
      var wanneer = EN
        ? (gevonden.bezig ? 'on now' : gevonden.i === 0 ? 'today ' + st : gevonden.i === 1 ? 'tomorrow ' + st : DAGEN[gevonden.d] + ' ' + st)
        : (gevonden.bezig ? 'nu bezig' : gevonden.i === 0 ? 'vandaag ' + st : gevonden.i === 1 ? 'morgen ' + st : DAGEN[gevonden.d] + ' ' + st);
      doelen.forEach(function (el) { el.innerHTML = '<span class="stip" aria-hidden="true"></span><span>' + (EN ? 'Next training: ' : 'Volgende training: ') + '<strong>' + gevonden.naam + '</strong>, ' + wanneer + '</span>'; });
    }
  }

  /* trainerkaarten: tikken of Enter draait de kaart om */
  document.querySelectorAll('[data-kaart]').forEach(function (k) {
    k.setAttribute('tabindex', '0');
    k.setAttribute('role', 'button');
    k.setAttribute('aria-pressed', 'false');
    var draai = function () { var om = k.classList.toggle('om'); k.setAttribute('aria-pressed', String(om)); };
    k.addEventListener('click', function (e) { if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) return; draai(); });
    k.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); draai(); } });
  });

  /* carrousel-pijlen */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      if (rij.scrollWidth <= rij.clientWidth + 4) { rij.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var kind = rij.children[1] || rij.firstElementChild;
      var stap = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stap * (+knop.dataset.richting), behavior: 'smooth' });
    });
  });
})();
