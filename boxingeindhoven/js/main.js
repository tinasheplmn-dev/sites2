/* Ali & van Es Boxing: site-eigen gedrag. motion.js doet reveals, menu, tellers en actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };
  var muis = window.matchMedia('(pointer: fine)').matches;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu sluiten met het kruisje */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* vandaag markeren in het rooster */
  document.querySelectorAll('.dag[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var h = el.querySelector('h3');
    if (h && !h.querySelector('small')) { var s = document.createElement('small'); s.textContent = 'vandaag'; h.appendChild(s); }
  });
  var week = document.getElementById('week');
  if (week && window.matchMedia('(max-width: 860px)').matches) {
    var vd = week.querySelector('.vandaag');
    if (vd) week.scrollLeft = vd.offsetLeft - week.offsetLeft - 20;
  }

  /* de eerstvolgende training */
  var chips = document.querySelectorAll('[data-volgende-les]');
  var R = window.AVE_ROOSTER;
  if (chips.length && R) {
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
      var wanneer = gevonden.bezig ? 'nu bezig' : gevonden.i === 0 ? 'vandaag ' + gevonden.start : gevonden.i === 1 ? 'morgen ' + gevonden.start : DAGEN[gevonden.d] + ' ' + gevonden.start;
      chips.forEach(function (chip) {
        chip.innerHTML = '<span class="stip' + (gevonden.i === 0 ? '' : ' dicht') + '" aria-hidden="true"></span><span>Volgende training: <strong>' + gevonden.naam + '</strong>, ' + wanneer + '</span>';
      });
    }
  }

  /* vechtkaart: de foto zweeft mee met de muis */
  var lijst = document.querySelector('[data-lijst]');
  var zweef = document.querySelector('.partij-zweef');
  if (lijst && zweef && muis && !kalm) {
    var foto = zweef.querySelector('img');
    var sectie = lijst.closest('section');
    sectie.style.position = 'relative';
    var x = 0, y = 0, tx = 0, ty = 0, loopt = false;
    var stap = function () {
      x += (tx - x) * .18; y += (ty - y) * .18;
      zweef.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (Math.abs(tx - x) > .5 || Math.abs(ty - y) > .5) requestAnimationFrame(stap); else loopt = false;
    };
    lijst.addEventListener('pointermove', function (e) {
      var r = sectie.getBoundingClientRect();
      tx = e.clientX - r.left + 30; ty = e.clientY - r.top - 120;
      if (!loopt) { loopt = true; requestAnimationFrame(stap); }
    });
    lijst.querySelectorAll('a[data-beeld]').forEach(function (a) {
      a.addEventListener('pointerenter', function () {
        if (foto.getAttribute('src') !== a.dataset.beeld) foto.src = a.dataset.beeld;
        zweef.classList.add('aan');
      });
    });
    lijst.addEventListener('pointerleave', function () { zweef.classList.remove('aan'); });
  }

  /* carrousel-pijlen */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      if (rij.scrollWidth <= rij.clientWidth + 4) { rij.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var kind = rij.children[1] || rij.firstElementChild;
      var b = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b * (+knop.dataset.richting), behavior: 'smooth' });
    });
  });

  /* FAQ: op mobiel alleen de eerste open */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('.faq details').forEach(function (d, k) { if (k > 0) d.open = false; });
  }
})();
