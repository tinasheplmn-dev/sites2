/* Dunya Döner: menu, openstatus en actiebalk. Alles fail-open:
   zonder JavaScript staat de vaste openingstijdenregel er gewoon. */
(function () {
  'use strict';

  /* ---------- openingstijden (Google-profiel, te bevestigen door de zaak) ----------
     ma t/m do en zo: 16.00 tot 02.00, vr en za: 16.00 tot 03.00.
     Sluiting valt ná middernacht, dus het venster van "gisteren" telt mee. */
  window.DUNYA_UREN = function (dag) {
    /* dag: 0=zo .. 6=za; tot > 24 betekent: de volgende dag */
    return { van: 16, tot: (dag === 5 || dag === 6) ? 27 : 26 };
  };

  function uurTekst(u) { if (u > 24) u -= 24; return String(u).padStart(2, '0') + '.00'; }
  function status(nu) {
    var d = nu.getDay();
    var uurNu = nu.getHours() + nu.getMinutes() / 60;
    var gister = (d + 6) % 7;
    var g = window.DUNYA_UREN(gister);
    if (g.tot > 24 && uurNu < g.tot - 24) {
      return { open: true, tot: uurTekst(g.tot) };
    }
    var v = window.DUNYA_UREN(d);
    if (uurNu >= v.van && uurNu < v.tot) {
      return { open: true, tot: uurTekst(v.tot) };
    }
    if (uurNu < v.van) return { open: false, vanavond: uurTekst(v.van) };
    return { open: false, morgen: uurTekst(window.DUNYA_UREN((d + 1) % 7).van) };
  }

  document.querySelectorAll('[data-openstatus]').forEach(function (chip) {
    var s = status(new Date());
    var stip = chip.querySelector('.stip');
    var tekst = chip.querySelector('[data-openstatus-tekst]');
    if (!tekst) return;
    if (s.open) {
      tekst.textContent = 'Nu geopend, tot ' + s.tot + ' uur';
    } else if (s.vanavond) {
      if (stip) stip.classList.add('dicht');
      tekst.textContent = 'Vanavond open vanaf ' + s.vanavond + ' uur';
    } else {
      if (stip) stip.classList.add('dicht');
      tekst.textContent = 'Nu gesloten, morgen open vanaf ' + s.morgen + ' uur';
    }
  });

  /* rij van vandaag markeren in de openingstijdentabel */
  var vandaag = new Date().getDay();
  document.querySelectorAll('.tijden-tabel tr[data-dag]').forEach(function (rij) {
    var dagen = rij.getAttribute('data-dag').split(',').map(Number);
    if (dagen.indexOf(vandaag) !== -1) rij.classList.add('nu');
  });

  /* ---------- mobiel menu ---------- */
  var knop = document.querySelector('[data-menu-knop]');
  var menu = document.getElementById('mobiel-menu');
  if (knop && menu) {
    function zet(open) {
      menu.classList.toggle('open', open);
      knop.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.body.style.overflow = open ? 'hidden' : '';
    }
    knop.addEventListener('click', function () { zet(!menu.classList.contains('open')); });
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a') || e.target.closest('[data-menu-sluit]')) zet(false);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') zet(false);
    });
  }

  /* ---------- vaste actiebalk op mobiel: tonen zodra de hero uit beeld is ---------- */
  var balk = document.querySelector('.actiebalk');
  var hero = document.querySelector('[data-hero]');
  var voet = document.querySelector('.voet');
  if (balk) {
    var toon = function () {
      var naHero = !hero || hero.getBoundingClientRect().bottom < 0;
      var bijVoet = voet && voet.getBoundingClientRect().top < window.innerHeight;
      balk.classList.toggle('zichtbaar', naHero && !bijVoet);
    };
    window.addEventListener('scroll', toon, { passive: true });
    window.addEventListener('resize', toon);
    toon();
  }
})();
