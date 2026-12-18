/* Boxing Breda: site-eigen gedrag. motion.js doet reveals, menu, tellers en actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var EN = document.documentElement.lang === 'en'; /* en/index.html: Engelse teksten, paden een map hoger */
  var PAD = EN ? '../' : '';
  var DAGEN = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var LES_EN = { 'Boksles': 'Boxing class', 'Bokszak en kettlebell circuit': 'Punch bag and kettlebell circuit', 'Circuittraining': 'Circuit training', 'Circuittraining (45 min)': 'Circuit training (45 min)', 'Kickboksen': 'Kickboxing', 'Leer boksen in 8 weken': 'Learn to box in 8 weeks', 'Yoga: stretch en relax': 'Yoga: stretch and relax' };
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };
  var muis = window.matchMedia('(pointer: fine)').matches;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* wie al een proefles heeft staan, ziet in het menu "Mijn proefles" */
  try {
    var pl = JSON.parse(localStorage.getItem('boxingbreda-proefles'));
    if (pl && pl.account && pl.boeking) document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = EN ? 'My trial class' : 'Mijn proefles'; });
  } catch (e) {}

  /* menu sluiten met het kruisje */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* vandaag markeren in het rooster, en op mobiel daar beginnen */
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

  /* de eerstvolgende les */
  var chip = document.querySelector('[data-volgende-les]');
  var R = window.BB_ROOSTER;
  if (chip && R) {
    var gevonden = null;
    for (var i = 0; i < 7 && !gevonden; i++) {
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
      if (EN) {
        var tijdEn = gevonden.start.replace('.', ':');
        wanneer = gevonden.bezig ? 'happening now' : gevonden.i === 0 ? 'today ' + tijdEn : gevonden.i === 1 ? 'tomorrow ' + tijdEn : DAGEN[gevonden.d] + ' ' + tijdEn;
      }
      chip.innerHTML = '<span class="stip" aria-hidden="true"></span><span>' + (EN ? 'Next class: <strong>' + (LES_EN[gevonden.naam] || gevonden.naam) : 'Volgende les: <strong>' + gevonden.naam) + '</strong>, ' + wanneer + '</span>';
    }
  }

  /* het weer bij de Sporttuin (Open-Meteo, geen sleutel, geen persoonsgegevens).
     Zonder antwoord blijft de vaste tekst staan: altijd buiten, altijd overdekt. */
  var weerChips = document.querySelectorAll('[data-weer]');
  var plek = window.BB_PLEK;
  if (weerChips.length && plek && window.fetch) {
    var regenCodes = [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 99];
    var ctrl = window.AbortController ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 4000);
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + plek[0] + '&longitude=' + plek[1] + '&current=temperature_2m,precipitation,weather_code&timezone=Europe%2FAmsterdam', ctrl ? { signal: ctrl.signal } : {})
      .then(function (r) { if (!r.ok) throw new Error(); return r.json(); })
      .then(function (data) {
        var c = data && data.current;
        if (!c || typeof c.temperature_2m !== 'number') return;
        var t = Math.round(c.temperature_2m);
        var regen = c.precipitation > 0 || regenCodes.indexOf(c.weather_code) > -1;
        var zin = EN ? (regen ? 'rain? you train dry' : t < 8 ? 'chilly, you will warm up fast' : t > 24 ? 'summer under the canopy' : 'lovely weather to train outside')
          : (regen ? 'regen? jij traint droog' : t < 8 ? 'fris, je hebt het snel warm' : t > 24 ? 'zomer onder het doek' : 'heerlijk buiten trainen');
        var icoon = regen ? 'i-regen' : (c.weather_code <= 1 ? 'i-zon' : 'i-tent');
        weerChips.forEach(function (el) {
          el.innerHTML = '<svg class="ikoon" aria-hidden="true"><use href="' + PAD + 'assets/iconen.svg#' + icoon + '"/></svg><span>' + (EN ? 'Now' : 'Nu') + ' <span class="temp">' + t + '°</span> ' + (EN ? 'at the Sporttuin' : 'bij de Sporttuin') + '<span class="weer-zin">, ' + zin + '</span></span>';
        });
        var kaart = document.querySelector('[data-weerkaart] span');
        if (kaart) kaart.innerHTML = EN ? '<b>Now ' + t + '° in Breda</b>' + (regen ? 'it is raining, the canopy keeps you dry' : 'rain or shine, you just keep training')
          : '<b>Nu ' + t + '° in Breda</b>' + (regen ? 'het regent, het doek houdt je droog' : 'regen of zon, je traint gewoon door');
      })
      .catch(function () { /* vaste tekst blijft staan */ });
  }

  /* line-up: de foto zweeft mee met de muis */
  var lijst = document.querySelector('[data-lineup]');
  var zweef = document.querySelector('.lineup-zweef');
  if (lijst && zweef && muis && !kalm) {
    var foto = zweef.querySelector('img');
    var sectie = lijst.closest('section');
    var x = 0, y = 0, tx = 0, ty = 0, loopt = false;
    var stap = function () {
      x += (tx - x) * .18; y += (ty - y) * .18;
      zweef.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (Math.abs(tx - x) > .5 || Math.abs(ty - y) > .5) requestAnimationFrame(stap); else loopt = false;
    };
    lijst.addEventListener('pointermove', function (e) {
      var r = sectie.getBoundingClientRect();
      tx = e.clientX - r.left + 28; ty = e.clientY - r.top - 120;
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

  /* WhatsApp-knop op mobiel pas na de hero */
  var markeer = function () { document.body.classList.toggle('gescrold', window.scrollY > 480); };
  window.addEventListener('scroll', markeer, { passive: true }); markeer();

  /* carrousel-pijlen */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      if (rij.scrollWidth <= rij.clientWidth + 4) { rij.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      var kind = rij.children[1] || rij.firstElementChild;
      var stapB = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stapB * (+knop.dataset.richting), behavior: 'smooth' });
    });
  });

  /* WhatsApp-widget */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zet = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', String(open)); };
    waKnop.addEventListener('click', function () { zet(waKaart.hidden); });
    document.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) zet(false); });
  }

})();
