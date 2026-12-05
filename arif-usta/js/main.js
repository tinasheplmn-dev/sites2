/* Arif Usta: site-eigen laag bovenop motion.js. Powered by Mettafel.
   1. Live openstatus (wo t/m ma 15.00-22.00, dinsdag gesloten)
   2. Lagenlijn onder de header (scroll-voortgang in de merkgradient)
   3. Herovideo: stil bij verminderde beweging of ?foto=1
   4. Vandaag uitlichten in de openingstijden-tabel
   5. Mobiele actiebalk tonen zodra de hero uit beeld is
   6. Pijlknoppen voor carrousels op mobiel
   Alles fail-open: zonder JavaScript staat er een complete site. */
(function () {
  'use strict';

  var kalm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var foto = /(\?|&)foto=1/.test(location.search);

  /* ---------- 1. live openstatus ---------- */
  var els = document.querySelectorAll('[data-open-status]');
  if (els.length) {
    var nu = new Date();
    var dag = nu.getDay(); /* 0 = zondag, 2 = dinsdag (gesloten) */
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var open = function (d) { return d !== 2; };
    var tekst, dicht = false;
    if (!open(dag)) {
      tekst = 'Vandaag gesloten, morgen weer open vanaf 15.00 uur';
      dicht = true;
    } else if (uur >= 15 && uur < 22) {
      tekst = 'Nu geopend, tot 22.00 uur';
    } else if (uur < 15) {
      tekst = 'Vandaag open vanaf 15.00 uur';
    } else {
      var morgen = (dag + 1) % 7;
      tekst = open(morgen) ? 'Nu gesloten, morgen weer open vanaf 15.00 uur' : 'Nu gesloten, woensdag weer open vanaf 15.00 uur';
      dicht = true;
    }
    els.forEach(function (el) {
      var stip = el.querySelector('.stip');
      if (stip) stip.classList.toggle('dicht', dicht);
      var knoop = el.lastChild;
      while (knoop && knoop.nodeType !== 3) knoop = knoop.previousSibling;
      if (knoop) knoop.textContent = ' ' + tekst;
      else el.appendChild(document.createTextNode(' ' + tekst));
    });
  }

  /* ---------- 2. lagenlijn (scroll-voortgang) ---------- */
  var lijn = document.querySelector('.lagenlijn i');
  if (lijn && !kalm) {
    var html = document.documentElement;
    var bezig = false;
    var zet = function () {
      bezig = false;
      var max = html.scrollHeight - html.clientHeight;
      lijn.style.transform = 'scaleX(' + (max > 0 ? (html.scrollTop / max).toFixed(4) : 0) + ')';
    };
    window.addEventListener('scroll', function () {
      if (bezig) return; bezig = true; requestAnimationFrame(zet);
    }, { passive: true });
    zet();
  }

  /* ---------- 3. herovideo rustig houden waar dat hoort ---------- */
  var video = document.querySelector('[data-hero-video]');
  if (video && (kalm || foto)) {
    video.removeAttribute('autoplay');
    video.pause();
  }

  /* ---------- 4. vandaag in de tijdentabel ---------- */
  var tabel = document.querySelector('[data-tijden-tabel]');
  if (tabel) {
    var rij = tabel.querySelector('[data-dag="' + new Date().getDay() + '"]');
    if (rij) rij.classList.add('vandaag');
  }

  /* ---------- 5. mobiele actiebalk ---------- */
  var balk = document.querySelector('[data-mobielcta]');
  if (balk) {
    document.body.classList.add('heeft-actiebalk');
    var voet = document.querySelector('.voet');
    var toon = function () {
      var y = window.scrollY;
      var bijVoet = voet && voet.getBoundingClientRect().top < window.innerHeight * .9;
      balk.classList.toggle('zichtbaar', y > window.innerHeight * .6 && !bijVoet);
    };
    window.addEventListener('scroll', toon, { passive: true });
    toon();
  }

  /* ---------- 6. carrousel-pijlen (mobiel) ---------- */
  document.querySelectorAll('[data-carrousel-pijlen]').forEach(function (wrap) {
    var doel = document.getElementById(wrap.getAttribute('data-carrousel-pijlen'));
    if (!doel) return;
    wrap.addEventListener('click', function (e) {
      var b = e.target.closest('[data-richting]');
      if (!b) return;
      doel.scrollBy({ left: Number(b.dataset.richting) * doel.clientWidth * .8, behavior: 'smooth' });
    });
  });

  /* ---------- jaartal ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
