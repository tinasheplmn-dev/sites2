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

/* ===== Amarque: site-eigen interactie (na motion.js) ===== */
(function () {
  'use strict';
  var euro = function (n) { return '€ ' + n.toLocaleString('nl-NL'); };

  /* menu sluiten-knop in het mobiele menu */
  var sluitKnop = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitKnop && menuKnop) sluitKnop.addEventListener('click', function () { menuKnop.click(); menuKnop.focus(); });

  /* live bereikbaarheid (ma-vr 08.00-17.00), fail-open: de vaste tekst staat in de HTML */
  var open = document.querySelector('[data-open-tekst]');
  if (open) {
    var nu = new Date(), dag = nu.getDay(), uur = nu.getHours() + nu.getMinutes() / 60;
    var werkdag = dag >= 1 && dag <= 5;
    var stip = document.querySelector('[data-open] .hero-stip');
    if (werkdag && uur >= 8 && uur < 17) open.textContent = 'Nu bereikbaar, tot 17.00 uur';
    else {
      if (stip) stip.classList.add('dicht');
      var morgen = (dag + 1) % 7;
      if (werkdag && uur < 8) open.textContent = 'Vandaag bereikbaar vanaf 08.00 uur';
      else if (morgen >= 1 && morgen <= 5 && !(dag === 5)) open.textContent = 'Morgen weer bereikbaar vanaf 08.00 uur';
      else open.textContent = 'Maandag weer bereikbaar vanaf 08.00 uur';
    }
  }

  /* baden-panelen: openen bij hover of focus */
  document.querySelectorAll('[data-baden]').forEach(function (rij) {
    var panelen = rij.querySelectorAll('.bad');
    var zet = function (p) { panelen.forEach(function (x) { x.classList.toggle('open', x === p); }); };
    panelen.forEach(function (p) {
      p.addEventListener('mouseenter', function () { zet(p); });
      p.addEventListener('focusin', function () { zet(p); });
      p.addEventListener('click', function (e) { if (!p.classList.contains('open')) { e.preventDefault(); zet(p); } });
    });
  });

  /* prijsbouwer */
  document.querySelectorAll('[data-bouwer]').forEach(function (form) {
    var totaalEl = form.querySelector('[data-totaal]');
    var regelsEl = form.querySelector('[data-regels]');
    var keuzesEl = form.querySelector('[data-keuzes]');
    var vast = [].slice.call(regelsEl.querySelectorAll('li')).map(function (li) { return li.outerHTML; }).join('');
    var basis = 32000;
    var reken = function (tik) {
      var som = basis, regels = [], namen = [];
      form.querySelectorAll('input[data-prijs]:checked').forEach(function (inp) {
        var p = Number(inp.dataset.prijs);
        if (!p) return;
        som += p;
        regels.push('<li><span>' + inp.dataset.naam + '</span><b>' + euro(p) + '</b></li>');
        namen.push(inp.dataset.naam);
      });
      regelsEl.innerHTML = vast + regels.join('');
      totaalEl.textContent = euro(som);
      keuzesEl.value = namen.join(', ') + ' (indicatie vanaf ' + euro(som) + ', 4 x 8 m)';
      if (tik) { totaalEl.classList.remove('tik'); void totaalEl.offsetWidth; totaalEl.classList.add('tik'); }
      try { sessionStorage.setItem('amarque-bouwer', keuzesEl.value); } catch (e) {}
    };
    form.addEventListener('change', function () { reken(true); });
    form.addEventListener('submit', function () { reken(false); });
    reken(false);
  });

  /* filters (projecten, kennisbank) */
  document.querySelectorAll('[data-filters]').forEach(function (groep) {
    var lijst = groep.nextElementSibling;
    groep.addEventListener('click', function (e) {
      var knop = e.target.closest('button'); if (!knop) return;
      var f = knop.dataset.filter;
      groep.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === knop)); });
      [].forEach.call(lijst.children, function (el) {
        var waarde = el.dataset.soort || el.dataset.cat;
        el.hidden = !(f === 'alle' || waarde === f);
      });
    });
  });

  /* lichtbak voor projectgalerijen */
  document.querySelectorAll('[data-galerij]').forEach(function (gal) {
    var links = [].slice.call(gal.querySelectorAll('[data-licht]'));
    var bak, beeld, i = 0;
    var toon = function () { beeld.src = links[i].getAttribute('href'); beeld.alt = links[i].querySelector('img').alt; };
    var sluit = function () { if (bak) { bak.remove(); bak = null; document.body.style.overflow = ''; } };
    var stap = function (d) { i = (i + d + links.length) % links.length; toon(); };
    links.forEach(function (a, n) {
      a.addEventListener('click', function (e) {
        e.preventDefault(); i = n;
        bak = document.createElement('div'); bak.className = 'lichtbak'; bak.setAttribute('role', 'dialog'); bak.setAttribute('aria-modal', 'true'); bak.setAttribute('aria-label', 'Foto vergroot');
        bak.innerHTML = '<img alt=""><button class="sluit" aria-label="Sluiten"><svg class="i" aria-hidden="true"><use href="assets/iconen.svg#i-sluit"/></svg></button><button class="vorige" aria-label="Vorige foto"><svg class="i" aria-hidden="true"><use href="assets/iconen.svg#i-pijlL"/></svg></button><button class="volgende" aria-label="Volgende foto"><svg class="i" aria-hidden="true"><use href="assets/iconen.svg#i-pijl"/></svg></button>';
        document.body.appendChild(bak); document.body.style.overflow = 'hidden';
        beeld = bak.querySelector('img'); toon();
        bak.querySelector('.sluit').addEventListener('click', sluit);
        bak.querySelector('.vorige').addEventListener('click', function () { stap(-1); });
        bak.querySelector('.volgende').addEventListener('click', function () { stap(1); });
        bak.addEventListener('click', function (ev) { if (ev.target === bak) sluit(); });
        bak.querySelector('.sluit').focus();
      });
    });
    document.addEventListener('keydown', function (e) { if (!bak) return; if (e.key === 'Escape') sluit(); if (e.key === 'ArrowRight') stap(1); if (e.key === 'ArrowLeft') stap(-1); });
  });

  /* formulieren: valideren, versturen naar /api, terugval naar e-mail */
  function valideer(velden) {
    var ok = true;
    velden.forEach(function (inp) {
      var veld = inp.closest('.veld'), fout = veld && veld.querySelector('.fout');
      var goed = inp.value.trim() !== '' && (inp.type !== 'email' || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(inp.value.trim()));
      if (veld) veld.classList.toggle('mis', !goed);
      if (fout) fout.hidden = goed;
      if (!goed && ok) { inp.focus(); ok = false; }
    });
    return ok;
  }
  function verstuur(form, soort, klaar) {
    var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
    var mailFallback = function () {
      var tekst = Object.keys(data).filter(function (k) { return data[k]; }).map(function (k) { return k + ': ' + data[k]; }).join('\n');
      location.href = 'mailto:info@amarque.nl?subject=' + encodeURIComponent((soort === 'offerte' ? 'Offerteaanvraag' : 'Bericht') + ' via de website') + '&body=' + encodeURIComponent(tekst);
      klaar();
    };
    fetch('/api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
      .then(function (r) { if (!r.ok) throw new Error(r.status); klaar(); })
      .catch(mailFallback);
  }

  var offerte = document.querySelector('[data-offerte]');
  if (offerte) {
    var stappen = [].slice.call(offerte.querySelectorAll('[data-stap]'));
    var balk = [].slice.call(document.querySelectorAll('[data-stapnr]'));
    var huidig = 0;
    var ga = function (n) {
      huidig = n;
      stappen.forEach(function (s, i) { s.hidden = i !== n; });
      balk.forEach(function (b, i) { b.classList.toggle('actief', i === n); b.classList.toggle('gedaan', i < n); });
      var eerste = stappen[n].querySelector('input:not([type=radio]), select, textarea, input');
      offerte.closest('.offerte-kaart').scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (eerste && n > 0) setTimeout(function () { eerste.focus({ preventScroll: true }); }, 350);
    };
    offerte.querySelectorAll('[data-volgende]').forEach(function (b) { b.addEventListener('click', function () { ga(huidig + 1); }); });
    offerte.querySelectorAll('[data-terug]').forEach(function (b) { b.addEventListener('click', function () { ga(huidig - 1); }); });
    /* voorinvullen: ?soort=onderhoud of keuzes uit de prijsbouwer */
    var q = new URLSearchParams(location.search);
    var soortMap = { onderhoud: 's-onderhoud', renovatie: 's-renovatie', wellness: 's-wellness', poolhouse: 's-poolhouse', totaal: 's-totaal' };
    if (soortMap[q.get('soort')]) { var r = document.getElementById(soortMap[q.get('soort')]); if (r) r.checked = true; }
    var keuzes = q.get('keuzes'); try { keuzes = keuzes || sessionStorage.getItem('amarque-bouwer'); } catch (e) {}
    if (keuzes) {
      var vv = offerte.querySelector('[data-bouwerveld]'); vv.hidden = false; vv.querySelector('textarea').value = keuzes;
      var t = document.getElementById('o-type'); if (t) t.value = 'Bouwkundig';
      var l = document.getElementById('o-lengte'), br = document.getElementById('o-breedte'); if (l && !l.value) l.value = 8; if (br && !br.value) br.value = 4;
    }
    offerte.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!valideer([].slice.call(offerte.querySelectorAll('[data-stap="3"] [required]')))) return;
      verstuur(offerte, 'offerte', function () {
        offerte.hidden = true; document.querySelector('.stappenbalk').hidden = true;
        var b = document.querySelector('[data-bedankt]'); b.hidden = false; b.scrollIntoView({ behavior: 'smooth', block: 'center' });
        try { sessionStorage.removeItem('amarque-bouwer'); } catch (er) {}
      });
    });
  }

  var contact = document.querySelector('[data-contact]');
  if (contact) contact.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!valideer([].slice.call(contact.querySelectorAll('[required]')))) return;
    verstuur(contact, 'contact', function () { contact.hidden = true; document.querySelector('[data-bedankt]').hidden = false; });
  });
})();
