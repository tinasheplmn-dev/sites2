/* 040 Boxing Gym: site-eigen gedrag. motion.js doet reveals, menu, kantelen en actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var EN = document.documentElement.lang === 'en'; /* en/index.html: teksten in het Engels, paden een map hoger */
  var PAD = EN ? '../' : '';
  var DAGEN = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var tijd = function (t) { return EN ? t.replace('.', ':') : t; };
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };

  /* menu sluiten met het kruisje */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* vandaag markeren in de weekbalk en de tijdenlijst */
  document.querySelectorAll('.rooster-rij[data-dag="' + dag + '"], .tijden li[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    if (el.classList.contains('rooster-rij') && !el.querySelector('.rooster-nu')) { var n = document.createElement('span'); n.className = 'rooster-nu'; n.textContent = EN ? 'Today' : 'Vandaag'; el.appendChild(n); }
  });

  /* wie al een proefles heeft gepland, ziet "Mijn proefles" in het menu */
  try {
    var pl = JSON.parse(localStorage.getItem('g040-proefles'));
    if (pl && pl.account && pl.boeking) document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = EN ? 'My trial class' : 'Mijn proefles'; });
  } catch (e) {}

  /* chip: is er vanavond training? */
  var T = window.G040_TIJDEN || {};
  var chips = document.querySelectorAll('[data-vanavond]');
  if (chips.length) {
    var tekst, open = false;
    var vandaag = T[dag];
    if (vandaag) {
      var s = naarMin(vandaag.split('-')[0]), e = naarMin(vandaag.split('-')[1]);
      if (minuten < s) { tekst = (EN ? 'Training today at ' : 'Vandaag training om ') + tijd(vandaag.split('-')[0]); open = true; }
      else if (minuten < e) { tekst = (EN ? 'Training now, until ' : 'Nu training, tot ') + tijd(vandaag.split('-')[1]); open = true; }
    }
    if (!tekst) {
      for (var i = 1; i < 8; i++) {
        var d = (dag + i) % 7;
        if (T[d]) { tekst = EN ? 'Next training ' + (i === 1 ? 'tomorrow' : DAGEN[d]) + ' at ' + tijd(T[d].split('-')[0]) : (i === 1 ? 'Morgen' : DAGEN[d].charAt(0).toUpperCase() + DAGEN[d].slice(1)) + ' weer training om ' + T[d].split('-')[0]; break; }
      }
    }
    if (tekst) chips.forEach(function (c) { c.innerHTML = '<span class="stip' + (open ? '' : ' dicht') + '" aria-hidden="true"></span><span>' + tekst + '</span>'; });
  }

  /* ---------- De ringtouwen: buigen door en veren terug op scrollsnelheid ---------- */
  var sets = [].slice.call(document.querySelectorAll('[data-touwen]'));
  var uspRij = document.querySelector('.usp-rij');
  if (sets.length && !kalm) {
    var zichtbaar = new Set();
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) { if (it.isIntersecting) zichtbaar.add(it.target); else zichtbaar.delete(it.target); });
    }, { rootMargin: '80px 0px' });
    sets.forEach(function (s) { io.observe(s); });

    var vorigeY = window.scrollY, doel = 0, buig = 0, snel = 0, loopt = false;
    var Y = [10, 30, 50], F = [.75, 1, 1.25];
    var teken = function () {
      zichtbaar.forEach(function (set) {
        var paden = set.querySelectorAll('.touw');
        for (var k = 0; k < paden.length; k++) {
          var c = Y[k] + 2 * buig * F[k];
          paden[k].setAttribute('d', 'M0 ' + Y[k] + ' Q500 ' + c.toFixed(2) + ' 1000 ' + Y[k]);
        }
        set.querySelectorAll('.doek').forEach(function (dk) {
          var x = +dk.dataset.doekX;
          dk.style.setProperty('--buig', (buig * 4 * x * (1 - x)).toFixed(2) + 'px');
          dk.style.setProperty('--zwiep', (buig * (x - .5) * -.5).toFixed(2) + 'deg');
        });
      });
      if (uspRij) uspRij.style.setProperty('--zwiep', (buig * .12).toFixed(2) + 'deg');
    };
    var stap = function () {
      doel *= .86;
      snel += (doel - buig) * .14;
      snel *= .8;
      buig += snel;
      teken();
      if (Math.abs(snel) > .02 || Math.abs(buig) > .05 || Math.abs(doel) > .05) requestAnimationFrame(stap);
      else { buig = 0; snel = 0; teken(); loopt = false; }
    };
    window.addEventListener('scroll', function () {
      var y = window.scrollY, v = y - vorigeY;
      vorigeY = y;
      doel = Math.max(-22, Math.min(22, doel + v * .35));
      if (!loopt) { loopt = true; requestAnimationFrame(stap); }
    }, { passive: true });
  }

  /* ---------- Reels: spelen als ze in beeld zijn ---------- */
  var reels = [].slice.call(document.querySelectorAll('[data-reel]'));
  if (reels.length && 'IntersectionObserver' in window) {
    var icoon = function (knop, pauze) {
      knop.innerHTML = '<svg class="ikoon" aria-hidden="true"><use href="' + PAD + 'assets/iconen.svg#' + (pauze ? 'i-pauze' : 'i-play') + '"/></svg>';
      knop.setAttribute('aria-label', EN ? (pauze ? 'Pause video' : 'Play video') : (pauze ? 'Video pauzeren' : 'Video afspelen'));
    };
    reels.forEach(function (v) {
      var knop = v.parentElement.querySelector('[data-reelknop]');
      v.dataset.handmatig = kalm ? 'uit' : '';
      if (knop) {
        icoon(knop, false);
        knop.addEventListener('click', function () {
          if (v.paused) { v.dataset.handmatig = ''; v.play().catch(function () {}); icoon(knop, true); }
          else { v.dataset.handmatig = 'uit'; v.pause(); icoon(knop, false); }
        });
        v.addEventListener('play', function () { icoon(knop, true); });
        v.addEventListener('pause', function () { icoon(knop, false); });
      }
    });
    var rio = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting && v.dataset.handmatig !== 'uit') v.play().catch(function () {});
        else if (!it.isIntersecting) v.pause();
      });
    }, { threshold: .45 });
    reels.forEach(function (v) { rio.observe(v); });
  }

  /* ---------- Carrousel-pijlen ---------- */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      var kind = rij.children[1] || rij.firstElementChild;
      var b = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b * (+knop.dataset.richting), behavior: 'smooth' });
    });
  });

  /* ---------- FAQ: op mobiel alleen de eerste open ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('.faq-lijst').forEach(function (l) { l.querySelectorAll('details').forEach(function (d, k) { if (k > 0) d.open = false; }); });
  }

  /* ---------- Weekbalk op mobiel: niets te doen, staat als lijst ---------- */

  /* ---------- Contact: maakt een kant-en-klare mail met de vraag ---------- */
  var form = document.querySelector('[data-vraag]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = new FormData(form);
      var naam = (f.get('naam') || '').toString().trim();
      var vraag = (f.get('bericht') || '').toString().trim();
      var melding = form.querySelector('[data-formmelding]');
      if (!naam || !vraag) {
        form.querySelector(naam ? '#bericht' : '#naam').focus();
        if (melding) melding.textContent = naam ? 'Typ je vraag in het vak hierboven.' : 'Vul even je naam in.';
        return;
      }
      var regels = ['Hoi Patrick,', '', vraag, '', 'Naam: ' + naam, 'Telefoon: ' + ((f.get('telefoon') || '').toString().trim() || '-')];
      window.location.href = 'mailto:bestuur040boxinggym@gmail.com?subject=' + encodeURIComponent('Vraag van ' + naam) + '&body=' + encodeURIComponent(regels.join('\n'));
      if (melding) melding.innerHTML = 'Je mailprogramma opent met je vraag. Opent er niets? Bel <a href="tel:+31646808125">06 46 80 81 25</a>.';
    });
  }
})();
