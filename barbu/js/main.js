/* Barbu - motion en interactie. Kern uit motion.js van de skill, plus de
   dingen die alleen deze site heeft (reviewpijlen, kaart-ankers, mailform).
   Zichtbaarheid hangt nooit van een mechanisme af: gaat JavaScript stuk,
   dan staat er gewoon een complete, leesbare site. */
(function () {
  'use strict';

  var html = document.documentElement;
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ?foto=1 zet alles statisch neer, handig voor screenshots. De js-klasse is
     de schakelaar: de verbergregels in CSS staan achter html.js:not(.klaar). */
  var foto = /[?&]foto=1/.test(location.search);
  if (!foto) html.classList.add('js');

  /* Geeft het script op, dan zet .klaar alles zichtbaar. Liever een gemiste
     animatie dan een onzichtbare kop. */
  function geefOp() { html.classList.add('klaar'); }
  window.addEventListener('error', geefOp);
  window.addEventListener('beforeprint', geefOp);

  /* rAF-throttle: een uitvoering per frame, hoe vaak het event ook vuurt */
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
    menu.querySelectorAll('nav a').forEach(function (a, i) {
      a.style.setProperty('--i', i);
    });
    var sluit = function () {
      knop.setAttribute('aria-expanded', 'false');
      menu.classList.remove('open');
      document.body.style.overflow = '';
    };
    knop.addEventListener('click', function () {
      var open = knop.getAttribute('aria-expanded') === 'true';
      if (open) { sluit(); return; }
      knop.setAttribute('aria-expanded', 'true');
      menu.classList.add('open');
      document.body.style.overflow = 'hidden';
    });
    menu.querySelectorAll('a, [data-sluit]').forEach(function (a) {
      a.addEventListener('click', sluit);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') sluit();
    });
  }

  /* ---------- Stagger: --i per kind ----------
     De CSS vertraagt elk kind met --i keer --stap. Hier alleen nummeren. */
  document.querySelectorAll('[data-stagger]').forEach(function (ouder) {
    [].slice.call(ouder.children).forEach(function (kind, i) {
      kind.style.setProperty('--i', i);
    });
  });
  document.querySelectorAll('[data-hero]').forEach(function (h) {
    h.querySelectorAll('[data-hero-item]').forEach(function (item, i) {
      item.style.setProperty('--i', i);
    });
  });

  /* ---------- Reveals, fail-open ----------
     Vier vangnetten: controle direct bij laden; bij scroll, resize, load en
     pageshow; IntersectionObserver; en een waakhond die elke 800 ms kijkt en
     na 1,2 s toetst of iets dat in beeld hoort te zijn nog verborgen is.
     Zo ja, dan geeft het script op en toont .klaar alles. Wat onder de vouw
     staat blijft wachten op de scroll: dat is het verschil met het oude
     vangnet, dat na 1,2 s alles toonde en de secties statisch maakte. */
  var wachtend = [].slice.call(document.querySelectorAll('[data-rev]'));

  function rondAf(el) {
    setTimeout(function () { el.classList.add('af'); }, 1300);
  }
  function onthul(el) {
    el.classList.add('in');
    rondAf(el);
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

  /* ---------- Het signatuur-effect: kader en foto drijven uit elkaar ----------
     --sectie-p (0 tot 1) per [data-sectie-p]: 0 als de bovenkant net onderin
     beeld komt, 1 als de onderkant net bovenaan verdwijnt. De CSS vertaalt
     dat naar een verschuiving van het gouden kader en de foto. */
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

  /* ---------- Zwevende vlakken: elk een eigen fase en duur ---------- */
  if (!kalm) {
    document.querySelectorAll('[data-zweef]').forEach(function (el, i) {
      var afstand = parseFloat(el.dataset.zweef);
      if (!isNaN(afstand)) el.style.setProperty('--zweef-afstand', (-Math.abs(afstand)) + 'px');
      el.style.setProperty('--zweef-fase', (-(i * 1.3) % 6).toFixed(2) + 's');
      el.style.setProperty('--zweef-duur', (5.5 + (i % 3) * 0.8).toFixed(1) + 's');
      el.classList.add('zweef');
    });
  }

  /* ---------- Vaste actiebalk op mobiel ---------- */
  var actiebalk = document.querySelector('[data-mobielcta]');
  if (actiebalk) {
    var toon = function () {
      var voorbij = hero ? hero.getBoundingClientRect().bottom < 0 : window.scrollY > 400;
      var voet = document.querySelector('footer.voet');
      var bijVoet = voet && voet.getBoundingClientRect().top < window.innerHeight;
      actiebalk.classList.toggle('zichtbaar', voorbij && !bijVoet);
    };
    window.addEventListener('scroll', perFrame(toon), { passive: true });
    window.addEventListener('resize', perFrame(toon), { passive: true });
    toon();
  }

  /* ---------- Reviewcarrousel (pijlen, alleen zichtbaar op mobiel) ---------- */
  document.querySelectorAll('[data-rail]').forEach(function (band) {
    var rail = band.querySelector('.reviewrail');
    if (!rail) return;
    var stap = function () {
      var kaart = rail.firstElementChild;
      return kaart ? kaart.getBoundingClientRect().width + 16 : 320;
    };
    band.querySelectorAll('[data-vorige]').forEach(function (b) {
      b.addEventListener('click', function () { rail.scrollBy({ left: -stap(), behavior: kalm ? 'auto' : 'smooth' }); });
    });
    band.querySelectorAll('[data-volgende]').forEach(function (b) {
      b.addEventListener('click', function () { rail.scrollBy({ left: stap(), behavior: kalm ? 'auto' : 'smooth' }); });
    });
  });

  /* ---------- Kaartcategorieen: een anker opent de juiste uitklapper ----------
     De categorieen zijn native details/summary (werken zonder JavaScript);
     dit zorgt alleen dat een link naar bijvoorbeeld #alacarte hem ook opent. */
  function openDoel() {
    if (!location.hash) return;
    var el = document.getElementById(location.hash.slice(1));
    if (!el) return;
    var doel = el.closest('details');
    if (doel) doel.setAttribute('open', '');
  }
  window.addEventListener('hashchange', openDoel);
  openDoel();

  /* ---------- Contactformulier: nette mailto ----------
     Zonder JavaScript werkt de gewone mailto-action van het formulier;
     met JavaScript bouwen we een leesbaar bericht op. */
  var mailform = document.querySelector('[data-mailform]');
  if (mailform) {
    mailform.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (naam) {
        var veld = mailform.querySelector('[name="' + naam + '"]');
        return veld ? veld.value.trim() : '';
      };
      var onderwerp = mailform.dataset.mailform || 'Bericht via de website';
      var tekst = 'Naam: ' + v('naam') + '\nBereikbaar op: ' + v('bereikbaar') + '\n\n' + v('vraag');
      location.href = 'mailto:info@barbudenbosch.nl?subject=' +
        encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(tekst);
    });
  }
})();
