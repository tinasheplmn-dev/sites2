/* FF Frietje: site-eigen laag bovenop motion.js.
   1. Live openstatus (elke dag 12.00-20.00): fail-open, zonder JavaScript
      staat de vaste openingstijdenregel er al.
   2. Het signatuur-effect: krijt-doodles op de bord-secties tekenen
      zichzelf zodra de sectie in beeld komt (stroke-dashoffset). Fail-open:
      zonder JavaScript is er geen html.js en staan alle doodles gewoon vol.
   3. Mobiel menu en kleinigheden. */
(function () {
  'use strict';

  /* ---------- live openstatus: ma t/m zo 12.00-20.00 ---------- */
  document.querySelectorAll('[data-open-status]').forEach(function (el) {
    var nu = new Date();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var tekst, kleur;
    if (uur >= 12 && uur < 20) {
      tekst = 'Nu geopend, tot 20.00 uur'; kleur = 'var(--ok)';
    } else if (uur < 12) {
      tekst = 'Vandaag geopend vanaf 12.00 uur'; kleur = 'var(--ok)';
    } else {
      tekst = 'Nu gesloten, morgen weer open vanaf 12.00 uur'; kleur = 'var(--dicht)';
    }
    el.innerHTML = '<span class="stip" aria-hidden="true" style="background:' + kleur + '"></span> ' + tekst;
  });

  /* ---------- krijt-doodles: lengte meten en tekenen bij binnenkomst ---------- */
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var borden = document.querySelectorAll('.bord-teken');
  if (borden.length) {
    borden.forEach(function (bord) {
      var i = 0;
      bord.querySelectorAll('.krijt-doodle [data-teken]').forEach(function (pad) {
        try {
          var lengte = Math.ceil(pad.getTotalLength()) + 2;
          pad.style.setProperty('--lengte', lengte);
        } catch (e) { /* geen meetbare lengte: laat hem staan */ }
        pad.style.setProperty('--td', i++);
      });
    });
    if (kalm) {
      borden.forEach(function (b) { b.classList.add('in'); });
    } else {
      var toon = function () {
        borden.forEach(function (b) {
          if (b.classList.contains('in')) return;
          var r = b.getBoundingClientRect();
          if (r.top < window.innerHeight * 0.85 && r.bottom > 0) b.classList.add('in');
        });
      };
      if ('IntersectionObserver' in window) {
        var kijker = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { e.target.classList.add('in'); kijker.unobserve(e.target); }
          });
        }, { threshold: 0.25 });
        borden.forEach(function (b) { kijker.observe(b); });
      }
      window.addEventListener('scroll', toon, { passive: true });
      toon();
      setTimeout(toon, 800);
      /* vangnet: na 4 s is alles hoe dan ook getekend zodra het in beeld komt
         via de scroll-controle; niets blijft ooit leeg (CSS verbergt alleen
         binnen .bord-teken:not(.in), en zonder JS bestaat html.js niet). */
    }
  }

  /* ---------- mobiel menu ----------
     motion.js regelt de eerste [data-menuknop] (openen/sluiten, escape,
     sluiten bij een link). Hier alleen de sluitknop BINNEN het paneel,
     die motion.js niet kent. */
  var menu = document.querySelector('[data-menu]');
  var hoofdknop = document.querySelector('[data-menuknop]');
  var sluitknop = menu ? menu.querySelector('[data-menuknop]') : null;
  if (menu && hoofdknop && sluitknop && sluitknop !== hoofdknop) {
    sluitknop.addEventListener('click', function () {
      hoofdknop.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
    });
  }

  /* ---------- header-schaduw na scroll ---------- */
  var balk = document.querySelector('[data-balk]');
  if (balk) {
    var zet = function () { balk.classList.toggle('vast', window.scrollY > 16); };
    window.addEventListener('scroll', zet, { passive: true });
    zet();
  }

  /* ---------- footer-kolommen: op mobiel dichtklappen (fail-open) ---------- */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = false; });
  }
})();
