/* Den Bosch Fashion: motion en interactie.
   Basis: motion.js uit de bouwskill (reveals met vier vangnetten, stagger,
   hero-opening, scroll-voortgang, zweven, kantel, parallax), plus de
   site-eigen delen: mobiel menu, reviewcarrousel, prijslijst, WhatsApp-
   widget en de stiklijn die zich stikt op scrollvoortgang.

   Uitgangspunt: zichtbaarheid hangt nooit van een mechanisme af.
   Gaat JavaScript stuk, dan staat er gewoon een complete, leesbare site.
   Bij verminder-beweging (kalm) blijven de reveals meedraaien als zachte
   fades (de fade-variant in motion.css); alles wat verplaatst, wiegt,
   zweeft of parallaxt staat dan uit. Alleen ?foto=1 toont alles direct. */
(function () {
  'use strict';

  var html = document.documentElement;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var muis = window.matchMedia('(pointer: fine)').matches;

  /* ?foto=1 zet alles statisch neer, handig voor screenshots.
     De js-klasse is de schakelaar: zonder JavaScript blijft alles zichtbaar,
     want de verbergregels in CSS staan achter html.js:not(.klaar). */
  var foto = /[?&]foto=1/.test(location.search);
  if (!foto) html.classList.add('js');

  /* Geeft het script op (fout, of iets dat in beeld hoort te zijn blijft
     verborgen), dan zet .klaar alles zichtbaar. */
  function geefOp() { html.classList.add('klaar'); }
  window.addEventListener('error', geefOp);
  window.addEventListener('beforeprint', geefOp);

  /* rAF-throttle: één uitvoering per frame, hoe vaak het event ook vuurt */
  function perFrame(fn) {
    var bezig = false;
    return function () {
      if (bezig) return;
      bezig = true;
      requestAnimationFrame(function () { bezig = false; fn(); });
    };
  }

  /* ---------- Header ---------- */
  var balk = document.querySelector('[data-balk]');
  function balkStand() {
    if (balk) balk.classList.toggle('zweeft', window.scrollY > 10);
  }
  window.addEventListener('scroll', perFrame(balkStand), { passive: true });
  balkStand();

  /* ---------- Mobiel menu ---------- */
  var knop = document.querySelector('[data-menuknop]');
  var menu = document.querySelector('[data-menu]');
  if (knop && menu) {
    var sluit = function () {
      knop.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
    };
    knop.addEventListener('click', function () {
      var open = knop.getAttribute('aria-expanded') === 'true';
      if (open) { sluit(); return; }
      knop.setAttribute('aria-expanded', 'true');
      menu.classList.add('open');
      document.body.classList.add('menu-open');
      document.body.style.overflow = 'hidden';
    });
    menu.querySelectorAll('a, [data-sluit]').forEach(function (a) {
      a.addEventListener('click', sluit);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') sluit();
    });
  }

  /* ---------- Tellers ----------
     De eindwaarde staat in de HTML; de animatie telt er alleen naartoe. */
  function tel(el) {
    if (el.dataset.geteld) return;
    el.dataset.geteld = '1';
    var doelTekst = el.dataset.tel;
    var doel = parseFloat(doelTekst.replace(',', '.'));
    if (isNaN(doel)) return;
    var komma = doelTekst.indexOf(',') !== -1;
    if (kalm) { el.textContent = doelTekst; return; }
    var start = null;
    var duur = 1400;
    function stapje(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / duur, 1);
      var z = 1 - Math.pow(1 - p, 3);
      var n = doel * z;
      el.textContent = komma ? n.toFixed(1).replace('.', ',') : Math.round(n);
      if (p < 1) requestAnimationFrame(stapje);
      else el.textContent = doelTekst;
    }
    requestAnimationFrame(stapje);
  }

  /* ---------- Stagger: --i per kind ---------- */
  document.querySelectorAll('[data-stagger]').forEach(function (ouder) {
    [].slice.call(ouder.children).forEach(function (kind, i) {
      kind.style.setProperty('--i', i);
    });
  });
  document.querySelectorAll('[data-hero]').forEach(function (h) {
    h.querySelectorAll('[data-hero-item]').forEach(function (item, i) {
      if (!item.style.getPropertyValue('--i')) item.style.setProperty('--i', i);
    });
  });

  /* ---------- Reveals, fail-open ----------
     Vier vangnetten: directe controle, scroll/resize/load/pageshow,
     IntersectionObserver, en een waakhond die elke 800 ms controleert en
     na 1,2 s toetst of iets dat in beeld hoort te zijn nog verborgen is. */
  var wachtend = [].slice.call(document.querySelectorAll('[data-rev]'));

  function rondAf(el) {
    setTimeout(function () { el.classList.add('af'); }, 1300);
  }
  function onthul(el) {
    el.classList.add('in');
    rondAf(el);
    [].slice.call(el.querySelectorAll('[data-tel]')).forEach(tel);
    if (el.hasAttribute('data-tel')) tel(el);
  }
  function inBeeld(el, grens) {
    var r = el.getBoundingClientRect();
    return r.top < grens && r.bottom > -40;
  }
  function controleer() {
    if (!wachtend.length) return;
    var grens = window.innerHeight * 0.92;
    wachtend = wachtend.filter(function (el) {
      if (inBeeld(el, grens)) { onthul(el); return false; }
      return true;
    });
  }

  /* Bij verminder-beweging draaien de reveals gewoon mee: de CSS maakt er
     dan zachte fades zonder verplaatsing van (de fade-variant). Alleen
     ?foto=1 zet alles direct neer. */
  if (foto) {
    wachtend.forEach(onthul);
    wachtend = [];
    geefOp();
  } else {
    var vraagControle = perFrame(controleer);
    window.addEventListener('scroll', vraagControle, { passive: true });
    window.addEventListener('resize', vraagControle, { passive: true });
    window.addEventListener('load', vraagControle);
    window.addEventListener('pageshow', vraagControle);

    if ('IntersectionObserver' in window) {
      var kijker = new IntersectionObserver(function (items) {
        items.forEach(function (it) {
          if (!it.isIntersecting) return;
          var i = wachtend.indexOf(it.target);
          if (i !== -1) wachtend.splice(i, 1);
          onthul(it.target);
          kijker.unobserve(it.target);
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0 });
      wachtend.forEach(function (el) { kijker.observe(el); });
    }

    controleer();

    var waakhond = setInterval(function () {
      controleer();
      if (!wachtend.length) clearInterval(waakhond);
    }, 800);

    setTimeout(function () {
      var vast = [].slice.call(document.querySelectorAll('[data-rev]:not(.in)'))
        .some(function (el) { return inBeeld(el, window.innerHeight); });
      if (vast) {
        document.querySelectorAll('[data-rev]:not(.in)').forEach(onthul);
        wachtend = [];
        geefOp();
      }
    }, 1200);
  }

  /* ---------- Hero-opening: .in binnen twee frames, hoe dan ook na 400 ms ---------- */
  var hero = document.querySelector('[data-hero]');
  if (hero) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add('in'); });
    });
    setTimeout(function () { hero.classList.add('in'); }, 400);
    rondAf(hero);
  }

  /* ---------- Scroll-voortgang per sectie (--sectie-p) voor de parallax-beelden ---------- */
  var secties = [].slice.call(document.querySelectorAll('[data-sectie-p]'));
  if (!kalm && secties.length) {
    var voortgang = function () {
      var vh = window.innerHeight;
      secties.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        var p = (vh - r.top) / (vh + r.height);
        p = Math.max(0, Math.min(1, p));
        el.style.setProperty('--sectie-p', p.toFixed(4));
      });
    };
    var vraagVoortgang = perFrame(voortgang);
    window.addEventListener('scroll', vraagVoortgang, { passive: true });
    window.addEventListener('resize', vraagVoortgang, { passive: true });
    window.addEventListener('load', vraagVoortgang);
    voortgang();
  }

  /* ---------- 3D-kantel op hover (alleen met muis) ---------- */
  if (muis && !kalm) {
    document.querySelectorAll('[data-kantel]').forEach(function (el) {
      var max = parseFloat(el.dataset.kantel) || 6;
      var raf = null, ex = 0, ey = 0;
      var zet = function () {
        raf = null;
        var r = el.getBoundingClientRect();
        var px = (ex - r.left) / r.width;
        var py = (ey - r.top) / r.height;
        el.style.setProperty('--ry', ((px - 0.5) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((0.5 - py) * 2 * max).toFixed(2) + 'deg');
        el.style.setProperty('--gx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--gy', (py * 100).toFixed(1) + '%');
      };
      el.addEventListener('pointerenter', function () { el.classList.add('kantelt'); });
      el.addEventListener('pointermove', function (e) {
        ex = e.clientX; ey = e.clientY;
        if (!raf) raf = requestAnimationFrame(zet);
      });
      el.addEventListener('pointerleave', function () {
        el.classList.remove('kantelt');
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- Zwevende lagen: eigen fase per element ---------- */
  if (!kalm) {
    document.querySelectorAll('[data-zweef]').forEach(function (el, i) {
      var afstand = parseFloat(el.dataset.zweef);
      if (!isNaN(afstand)) el.style.setProperty('--zweef-afstand', (-Math.abs(afstand)) + 'px');
      el.style.setProperty('--zweef-fase', (-(i * 1.3) % 6).toFixed(2) + 's');
      el.style.setProperty('--zweef-duur', (5.5 + (i % 3) * 0.8).toFixed(1) + 's');
      el.classList.add('zweef');
    });
    /* hanglabels wiegen elk in een eigen tempo, nooit in de maat */
    document.querySelectorAll('.hanglabel').forEach(function (el, i) {
      el.style.setProperty('--wieg-fase', (-(i * 1.7) % 6).toFixed(2) + 's');
      el.style.setProperty('--wieg-duur', (5.2 + (i % 4) * 0.7).toFixed(1) + 's');
    });
  }

  /* ---------- Vaste actiebalk op mobiel ---------- */
  var actiebalk = document.querySelector('[data-mobielcta]');
  if (actiebalk) {
    var anker = hero || document.querySelector('.paginakop');
    var toon = function () {
      var voorbij = anker ? anker.getBoundingClientRect().bottom < 0 : window.scrollY > 400;
      var voet = document.querySelector('footer.voet');
      var bijVoet = voet && voet.getBoundingClientRect().top < window.innerHeight;
      actiebalk.classList.toggle('zichtbaar', voorbij && !bijVoet);
    };
    window.addEventListener('scroll', perFrame(toon), { passive: true });
    window.addEventListener('resize', perFrame(toon), { passive: true });
    toon();
  }

  /* ---------- Reviewcarrousel ---------- */
  document.querySelectorAll('[data-rail]').forEach(function (band) {
    var rail = band.querySelector('.reviewrail');
    if (!rail) return;
    var stap = function () {
      var kaart = rail.firstElementChild;
      return kaart ? kaart.getBoundingClientRect().width + 24 : 320;
    };
    band.querySelectorAll('[data-vorige]').forEach(function (b) {
      b.addEventListener('click', function () { rail.scrollBy({ left: -stap(), behavior: kalm ? 'auto' : 'smooth' }); });
    });
    band.querySelectorAll('[data-volgende]').forEach(function (b) {
      b.addEventListener('click', function () { rail.scrollBy({ left: stap(), behavior: kalm ? 'auto' : 'smooth' }); });
    });
  });

  /* ---------- Veelgestelde vragen ---------- */
  document.querySelectorAll('[data-vouw]').forEach(function (kop) {
    kop.addEventListener('click', function () {
      var open = kop.getAttribute('aria-expanded') === 'true';
      kop.setAttribute('aria-expanded', String(!open));
      var paneel = document.getElementById(kop.getAttribute('aria-controls'));
      if (paneel) paneel.hidden = open;
    });
  });

  /* ---------- Prijslijst: op mobiel dichtklappen ----------
     In de HTML staan alle groepen open (fail-open). Op een smal scherm
     klappen we ze dicht; de eerste categorie van elke lijst blijft open. */
  if (window.matchMedia('(max-width: 860px)').matches) {
    document.querySelectorAll('details.prijsgroep[open]').forEach(function (d) {
      if (d.id === 'kleding-0' || d.id === 'stomerij-0') return;
      d.removeAttribute('open');
    });
  }

  /* ---------- WhatsApp-widget ---------- */
  var widget = document.querySelector('[data-appwidget]');
  if (widget) {
    var appknop = widget.querySelector('[data-appknop]');
    var kaartje = widget.querySelector('.appkaartje');
    var zetOpen = function (open) {
      appknop.setAttribute('aria-expanded', String(open));
      kaartje.hidden = !open;
    };
    appknop.addEventListener('click', function () {
      zetOpen(appknop.getAttribute('aria-expanded') !== 'true');
    });
    widget.querySelectorAll('[data-appsluit]').forEach(function (b) {
      b.addEventListener('click', function () { zetOpen(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !kaartje.hidden) zetOpen(false);
    });
  }

  /* ---------- Signatuur: de stiklijn stikt zich op scrollvoortgang ----------
     Elke scheidingslijn tussen secties is een naadlijn. Terwijl hij het beeld
     in schuift, wordt hij van links naar rechts gestikt en loopt er een naald
     mee aan de kop van de draad. De voortgang is gekoppeld aan de scrollpositie:
     0 als de lijn onderin beeld komt, 1 als hij op 45% van de hoogte staat.
     Fail-open: zonder JavaScript staat elke lijn er volledig, zonder naald.
     Alleen lijnen die bij het laden nog onder de vouw staan doen mee. */
  if (!kalm && !foto) {
    var naden = [].slice.call(document.querySelectorAll('[data-stik]'))
      .map(function (svg) {
        var wrap = svg.closest('.stikdivider');
        var pad = svg.querySelector('path');
        var naald = wrap ? wrap.querySelector('.naald') : null;
        return { svg: svg, wrap: wrap, pad: pad, naald: naald, klaar: false };
      })
      .filter(function (n) {
        return n.wrap && n.pad && n.svg.getBoundingClientRect().top > window.innerHeight * 0.9;
      });
    if (naden.length) {
      naden.forEach(function (n) {
        n.lengte = n.pad.getTotalLength ? n.pad.getTotalLength() : 0;
        n.wrap.classList.add('stikt');
        n.svg.style.clipPath = 'inset(-8px 100% -8px 0)';
      });
      var stikStap = function () {
        var vh = window.innerHeight;
        naden = naden.filter(function (n) {
          var r = n.svg.getBoundingClientRect();
          var p = (vh - r.top) / (vh * 0.55);
          p = Math.max(0, Math.min(1, p));
          n.svg.style.clipPath = 'inset(-8px ' + ((1 - p) * 100).toFixed(2) + '% -8px 0)';
          if (n.naald && n.lengte) {
            var box = n.svg.viewBox.baseVal;
            var punt = n.pad.getPointAtLength(p * n.lengte);
            var x = (punt.x / box.width) * r.width;
            var y = (punt.y / box.height) * r.height;
            n.naald.style.transform = 'translate(' + x.toFixed(1) + 'px, ' + (y - r.height / 2).toFixed(1) + 'px) rotate(' + (-6 + Math.sin(p * 14) * 5).toFixed(1) + 'deg)';
          }
          if (p >= 1) {
            n.svg.style.clipPath = '';
            n.wrap.classList.remove('stikt');
            return false;
          }
          return true;
        });
      };
      var vraagStik = perFrame(stikStap);
      window.addEventListener('scroll', vraagStik, { passive: true });
      window.addEventListener('resize', vraagStik, { passive: true });
      stikStap();
      /* vangnet: na 8 s zonder scroll blijft er niets half gestikt onder de vouw hangen */
      setTimeout(function () { stikStap(); }, 8000);
    }
  }

  /* ---------- Prijslijst: zoekveld ---------- */
  var zoek = document.querySelector('[data-prijszoek]');
  if (zoek) {
    var alleGroepen = [].slice.call(document.querySelectorAll('details.prijsgroep'));
    var telUit = document.querySelector('[data-prijsteller]');
    zoek.addEventListener('input', function () {
      var q = zoek.value.trim().toLowerCase();
      var totaal = 0;
      alleGroepen.forEach(function (groep) {
        var raak = 0;
        groep.querySelectorAll('tbody tr').forEach(function (rij) {
          var past = !q || rij.textContent.toLowerCase().indexOf(q) !== -1;
          rij.style.display = past ? '' : 'none';
          if (past) raak++;
        });
        totaal += raak;
        groep.style.display = raak ? '' : 'none';
        if (q && raak) groep.setAttribute('open', '');
      });
      if (telUit) {
        telUit.textContent = q ? (totaal + ' ' + (totaal === 1 ? 'behandeling' : 'behandelingen') + ' gevonden') : '';
      }
    });
  }
})();
