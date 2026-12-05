/* motion.js: de motion- en interactielaag. Uitbreiding op reveal.js.
   Kopieer dit naar js/main.js en bouw er de site-eigen dingen omheen.
   Hoort bij assets/motion.css.

   Wat erin zit (alles vanilla, alles fail-open, alles uit bij reduced motion):
   - de vier vangnetten voor reveals uit reveal.js, met een slimmer vierde
   - stagger voor kinderen ([data-stagger], zet --i per kind)
   - scroll-voortgang: --scroll op <html>, --sectie-p per [data-sectie-p]
   - muis-parallax ([data-parallax] met [data-laag]-kinderen), alleen pointer: fine
   - 3D-kantel op hover ([data-kantel]), alleen pointer: fine
   - zwevende lagen ([data-zweef]) met een eigen fase per element
   - hero-opening ([data-hero]) en crossfade ([data-hero-dia])
   - header-schaduw en header die zich terugtrekt, mobiel menu, tellers,
     mobiele actiebalk, accordeon (ongewijzigd uit reveal.js)

   Uitgangspunt: zichtbaarheid hangt nooit van één mechanisme af.
   Gaat JavaScript stuk, dan staat er gewoon een complete, leesbare site. */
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
     verborgen), dan zet .klaar alles zichtbaar. Liever een gemiste animatie
     dan een onzichtbare kop. */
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
  var vorigeY = 0;
  function balkStand() {
    if (!balk) return;
    var y = window.scrollY;
    balk.classList.toggle('zweeft', y > 10);
    /* trekt zich terug bij scrollen omlaag voorbij 700 px, komt terug bij omhoog */
    if (balk.hasAttribute('data-balk-verstopt')) {
      var menuOpen = document.body.classList.contains('menu-open');
      balk.classList.toggle('verstopt', y > 700 && y > vorigeY && !menuOpen);
    }
    vorigeY = y;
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
    menu.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', sluit);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') sluit();
    });
  }

  /* ---------- Tellers ----------
     De eindwaarde staat in de HTML. De animatie telt er alleen naartoe,
     dus draait de animatie niet, dan staat het juiste getal er gewoon. */
  function tel(el) {
    if (el.dataset.geteld) return;
    el.dataset.geteld = '1';
    var doelTekst = el.dataset.tel;
    var doel = parseFloat(doelTekst.replace(',', '.'));
    if (isNaN(doel)) return;
    var komma = doelTekst.indexOf(',') !== -1;
    if (kalm) { el.textContent = doelTekst; return; }
    var start = null;
    var duur = 1600;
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

  /* ---------- Stagger: --i per kind ----------
     De CSS vertraagt elk kind met --i keer --stap. Hier alleen nummeren. */
  document.querySelectorAll('[data-stagger]').forEach(function (ouder) {
    [].slice.call(ouder.children).forEach(function (kind, i) {
      kind.style.setProperty('--i', i);
    });
  });
  document.querySelectorAll('[data-hero]').forEach(function (hero) {
    hero.querySelectorAll('[data-hero-item]').forEach(function (item, i) {
      if (!item.style.getPropertyValue('--i')) item.style.setProperty('--i', i);
    });
  });

  /* ---------- Reveals, fail-open ----------
     Vier vangnetten:
     1. controle direct bij laden (alles binnen beeld verschijnt meteen)
     2. controle bij scroll, resize, load en pageshow
     3. IntersectionObserver waar beschikbaar
     4. een waakhond: elke 800 ms een rect-controle (vangt gemiste
        scroll-events), en na 1,2 s de toets of iets dat in beeld hoort te
        zijn nog verborgen is. Zo ja, dan geeft het script op en toont
        .klaar alles.

     Verschil met reveal.js: dat toonde na 1,2 s hoe dan ook ALLES, ook
     onder de vouw, waardoor daar niets meer bewoog bij het scrollen. */
  var wachtend = [].slice.call(document.querySelectorAll('[data-rev]'));

  /* Na de reveal (600 ms plus maximaal 560 ms stagger) zet .af de
     reveal-transitie uit, zodat .lift en [data-kantel] hun eigen korte
     transitie terugkrijgen. */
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

    /* Vangnet 4a: waakhond */
    var waakhond = setInterval(function () {
      controleer();
      if (!wachtend.length) clearInterval(waakhond);
    }, 800);

    /* Vangnet 4b: na 1,2 s mag niets dat in beeld staat nog verborgen zijn.
       Is dat toch zo, dan is er iets mis en tonen we alles. */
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

  /* ---------- Hero-opening ----------
     .in binnen twee frames, en hoe dan ook na 400 ms. */
  var hero = document.querySelector('[data-hero]');
  if (hero) {
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { hero.classList.add('in'); });
    });
    setTimeout(function () { hero.classList.add('in'); }, 400);
    rondAf(hero);

    /* crossfade van meerdere hero-beelden: het eerste staat al .aan in de HTML */
    var dias = hero.querySelectorAll('[data-hero-dia]');
    if (dias.length > 1 && !kalm) {
      var huidig = 0;
      dias[0].classList.add('aan');
      setInterval(function () {
        dias[huidig].classList.remove('aan');
        huidig = (huidig + 1) % dias.length;
        dias[huidig].classList.add('aan');
      }, 5000);
    }
  }

  /* ---------- Scroll-voortgang: --scroll en --sectie-p ----------
     --scroll (0 tot 1) op <html>: voor de voortgangsbalk.
     --sectie-p (0 tot 1) per [data-sectie-p]: 0 als de bovenkant net
     onderin beeld komt, 1 als de onderkant net bovenaan verdwijnt.
     Formule uit Bazen: (vh - top) / (vh + hoogte). */
  var secties = [].slice.call(document.querySelectorAll('[data-sectie-p]'));
  var balkje = document.querySelector('.scroll-balk');
  if (!kalm && (secties.length || balkje)) {
    var voortgang = function () {
      var vh = window.innerHeight;
      if (balkje) {
        var max = html.scrollHeight - html.clientHeight;
        html.style.setProperty('--scroll', max > 0 ? (html.scrollTop / max).toFixed(4) : 0);
      }
      secties.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;   /* ver buiten beeld: overslaan */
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

  /* ---------- Muis-parallax (alleen met muis) ----------
     Zet --mx en --my (van -1 tot 1) op de container. De CSS vermenigvuldigt
     per laag met --laag. De waarde loopt met een lerp van 0,08 achter de
     muis aan (Bazen) en de loop stopt zichzelf als hij stilstaat. */
  if (muis && !kalm) {
    document.querySelectorAll('[data-parallax]').forEach(function (zone) {
      var dx = 0, dy = 0, x = 0, y = 0, raf = null;
      var loop = function () {
        x += (dx - x) * 0.08;
        y += (dy - y) * 0.08;
        zone.style.setProperty('--mx', x.toFixed(3));
        zone.style.setProperty('--my', y.toFixed(3));
        if (Math.abs(dx - x) > 0.002 || Math.abs(dy - y) > 0.002) raf = requestAnimationFrame(loop);
        else raf = null;
      };
      var tik = function () { if (!raf) raf = requestAnimationFrame(loop); };
      zone.addEventListener('pointermove', function (e) {
        var r = zone.getBoundingClientRect();
        dx = ((e.clientX - r.left) / r.width) * 2 - 1;
        dy = ((e.clientY - r.top) / r.height) * 2 - 1;
        tik();
      });
      zone.addEventListener('pointerleave', function () { dx = 0; dy = 0; tik(); });
    });
  }

  /* ---------- 3D-kantel op hover (alleen met muis) ----------
     Maximaal --kantel-max graden (standaard 6). Tijdens het volgen staat
     .kantelt aan (korte transition), bij verlaten valt hij zacht terug. */
  if (muis && !kalm) {
    document.querySelectorAll('[data-kantel]').forEach(function (el) {
      var max = parseFloat(el.dataset.kantel) || 6;
      var raf = null, ex = 0, ey = 0;
      var zet = function () {
        raf = null;
        var r = el.getBoundingClientRect();
        var px = (ex - r.left) / r.width;      /* 0 tot 1 */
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

  /* ---------- Zwevende lagen ----------
     Elk [data-zweef] krijgt .zweef plus een eigen fase en duur, zodat
     meerdere zwevers nooit in de maat bewegen. Deterministisch op index,
     dus bij elke lading hetzelfde. */
  if (!kalm) {
    document.querySelectorAll('[data-zweef]').forEach(function (el, i) {
      var afstand = parseFloat(el.dataset.zweef);
      if (!isNaN(afstand)) el.style.setProperty('--zweef-afstand', (-Math.abs(afstand)) + 'px');
      el.style.setProperty('--zweef-fase', (-(i * 1.3) % 6).toFixed(2) + 's');
      el.style.setProperty('--zweef-duur', (5.5 + (i % 3) * 0.8).toFixed(1) + 's');
      el.classList.add('zweef');
    });
  }

  /* ---------- Vaste actiebalk op mobiel ----------
     Verschijnt zodra de hero uit beeld is, verdwijnt bij de footer. */
  var actiebalk = document.querySelector('[data-mobielcta]');
  if (actiebalk && hero) {
    var toon = function () {
      var voorbij = hero.getBoundingClientRect().bottom < 0;
      var footer = document.querySelector('footer');
      var bijFooter = footer && footer.getBoundingClientRect().top < window.innerHeight;
      actiebalk.classList.toggle('zichtbaar', voorbij && !bijFooter);
    };
    window.addEventListener('scroll', perFrame(toon), { passive: true });
    window.addEventListener('resize', perFrame(toon), { passive: true });
    toon();
  }

  /* ---------- Accordeon (veelgestelde vragen) ---------- */
  document.querySelectorAll('[data-vouw]').forEach(function (kop) {
    kop.addEventListener('click', function () {
      var open = kop.getAttribute('aria-expanded') === 'true';
      kop.setAttribute('aria-expanded', String(!open));
      var paneel = document.getElementById(kop.getAttribute('aria-controls'));
      if (paneel) paneel.hidden = open;
    });
  });
})();

/* ---------- Coudewater: site-eigen gedrag. Alles fail-open. ---------- */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (/[?&]foto=1/.test(location.search)) document.querySelectorAll('img[loading="lazy"]').forEach(function (i) { i.loading = 'eager'; });
  var DAGEN = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var MAANDEN = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];
  var DAGEN_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];

  function gesloten(d) { var m = d.getMonth(), dag = d.getDate(); return (m === 11 && dag === 25) || (m === 0 && dag === 1); }
  function weekend(d) { return d.getDay() === 0 || d.getDay() === 6; }
  function zomer(d) { var m = d.getMonth(); return m >= 3 && m <= 9; }
  function gastTekst(d) {
    if (gesloten(d)) return 'Baan, range en clubhuis zijn gesloten';
    return weekend(d) ? 'De hele dag open voor gasten' : 'Open voor gasten vanaf 16.00 uur';
  }

  /* openstatus-chip in de hero */
  var chip = document.querySelector('[data-gastenchip]');
  if (chip) {
    var nu = new Date();
    var stip = chip.querySelector('.stip');
    var tekst;
    if (gesloten(nu)) { tekst = 'Vandaag gesloten'; stip.classList.add('dicht'); }
    else if (weekend(nu)) tekst = 'Vandaag de hele dag open voor gasten';
    else if (nu.getHours() >= 16) tekst = 'Nu open voor gasten';
    else tekst = 'Vandaag open voor gasten vanaf 16.00';
    chip.lastChild.textContent = ' ' + tekst;
  }

  /* starttijdkaart: dag kiezen, spelers, informatie per dag */
  document.querySelectorAll('[data-starttijd]').forEach(function (form) {
    var houder = form.querySelector('[data-dagen]');
    var datumveld = form.querySelector('[data-datum]');
    var uit = form.querySelector('[data-spelers-uit]');
    var info = form.querySelector('[data-starttijd-info]');
    var spelers = 2, gekozen = new Date();
    var vandaag = new Date(); vandaag.setHours(0, 0, 0, 0);
    var knoppen = [];
    for (var i = 0; i < 7; i++) {
      var d = new Date(vandaag); d.setDate(vandaag.getDate() + i);
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dag';
      b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.innerHTML = '<b>' + (i === 0 ? 'Vandaag' : i === 1 ? 'Morgen' : DAGEN[d.getDay()]) + '</b><i>' + d.getDate() + '</i>';
      b.setAttribute('aria-label', DAGEN_LANG[d.getDay()] + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()]);
      b._datum = d;
      b.addEventListener('click', function () { kies(this._datum, this); });
      houder.insertBefore(b, houder.lastElementChild);
      knoppen.push(b);
    }
    if (datumveld) {
      var max = new Date(vandaag); max.setDate(vandaag.getDate() + 6);
      var iso = function (x) { return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
      datumveld.min = iso(vandaag); datumveld.max = iso(max);
      datumveld.parentNode.setAttribute('hidden', '');
    }
    function kies(d, knop) {
      gekozen = d;
      knoppen.forEach(function (k) { k.setAttribute('aria-pressed', k === knop ? 'true' : 'false'); });
      toon();
    }
    function toon() {
      var d = gekozen;
      var prijs = zomer(d) ? '9 holes <strong>€ 32,50</strong> · 18 holes <strong>€ 52,50</strong>' : '9 holes <strong>€ 25,00</strong>';
      var totaal = zomer(d) ? 32.5 * spelers : 25 * spelers;
      info.innerHTML = '<span><svg class="ic" aria-hidden="true"><use href="#i-klok"/></svg> ' + DAGEN_LANG[d.getDay()].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ' + d.getDate() + ' ' + MAANDEN[d.getMonth()] + ': <strong>' + gastTekst(d) + '</strong></span>' +
        '<span><svg class="ic" aria-hidden="true"><use href="#i-euro"/></svg> Greenfee p.p. ' + prijs + '</span>' +
        '<span><svg class="ic" aria-hidden="true"><use href="#i-spelers"/></svg> ' + spelers + (spelers === 1 ? ' speler' : ' spelers') + ', 9 holes samen <strong>€ ' + totaal.toFixed(2).replace('.', ',') + '</strong></span>' +
        '<span><svg class="ic" aria-hidden="true"><use href="#i-info"/></svg> Je kiest je tijd in TeeControl, het boekingssysteem van de club</span>';
    }
    form.querySelectorAll('[data-spelers]').forEach(function (k) {
      k.addEventListener('click', function () {
        spelers = Math.min(4, Math.max(1, spelers + Number(k.getAttribute('data-spelers'))));
        uit.textContent = spelers; toon();
      });
    });
    toon();
  });

  /* de baankaart: route tekent zich per hole op scroll */
  var kaart = document.querySelector('[data-baankaart]');
  if (kaart) {
    var holesLijst = [].slice.call(kaart.querySelectorAll('.hole'));
    var vlaggen = [].slice.call(kaart.querySelectorAll('[data-vlag]'));
    var svg = kaart.querySelector('svg');
    var teken = function () {
      var r = svg.getBoundingClientRect(), vh = window.innerHeight;
      var p = kalm ? 1 : Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height * .9 + vh * .15)));
      var stand = p * 9;
      for (var i = 0; i < 9; i++) {
        var deel = Math.min(1, Math.max(0, stand - i));
        kaart.style.setProperty('--d' + i, (1 - deel).toFixed(3));
        vlaggen[i].classList.toggle('geplant', deel >= .98);
        if (holesLijst[i]) holesLijst[i].classList.toggle('gespeeld', deel >= .98);
      }
    };
    teken();
    var bezig = false;
    window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(function () { bezig = false; teken(); }); } }, { passive: true });
    window.addEventListener('resize', teken);

    var tip = kaart.querySelector('[data-kaart-tip]');
    var figuur = kaart.querySelector('.kaartblad');
    var data = {};
    holesLijst.forEach(function (li) {
      data[li.getAttribute('data-hole')] = li.querySelector('.hpar').textContent + ' · ' + (li.querySelector('.hm') ? li.querySelector('.hm').textContent : '') + ' · ' + li.querySelector('small').textContent;
    });
    var markeer = function (n, aan, evt) {
      kaart.querySelectorAll('[data-hole="' + n + '"]').forEach(function (el) { el.classList.toggle('actief', aan); });
      if (!tip) return;
      if (aan) {
        var g = kaart.querySelector('g[data-hole="' + n + '"] circle');
        var fr = figuur.getBoundingClientRect(), gr = g.getBoundingClientRect();
        tip.textContent = 'Hole ' + n + ' · ' + data[n];
        tip.style.left = (gr.left - fr.left + gr.width / 2) + 'px';
        tip.style.top = (gr.top - fr.top) + 'px';
        tip.classList.add('toon');
      } else tip.classList.remove('toon');
    };
    kaart.querySelectorAll('[data-hole]').forEach(function (el) {
      var n = el.getAttribute('data-hole');
      el.addEventListener('pointerenter', function () { markeer(n, true); });
      el.addEventListener('pointerleave', function () { markeer(n, false); });
      el.addEventListener('focus', function () { markeer(n, true); });
      el.addEventListener('blur', function () { markeer(n, false); });
    });
  }

  /* menu sluiten met de sluitknop */
  var sluit = document.querySelector('[data-menusluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () {
    var menu = document.querySelector('[data-menu]');
    menu.classList.remove('open'); document.body.classList.remove('menu-open');
    menuknop.setAttribute('aria-expanded', 'false'); menuknop.focus();
  });

  /* WhatsApp-widget */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zet = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', open ? 'true' : 'false'); };
    waKnop.addEventListener('click', function () { zet(waKaart.hidden); });
    document.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zet(false); });
  }

  /* carrouselpijlen voor reviews */
  document.querySelectorAll('[data-schuif]').forEach(function (k) {
    k.addEventListener('click', function () {
      var rij = k.closest('section').querySelector('.reviews-rij');
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stap * Number(k.getAttribute('data-schuif')), behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* lange vouwlijsten op mobiel dichtklappen, behalve de eerste */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('[data-mobiel-dicht]').forEach(function (d, i, alle) {
      if (d.previousElementSibling && d.previousElementSibling.matches('[data-mobiel-dicht]')) d.open = false;
    });
  }
})();
