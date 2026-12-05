/* main.js: Praktijk Beethoven
   1. Live bereikbaarheid (Europe/Amsterdam): hero-kaart, topbalk, dagbalk, weekrooster, spoedknoppen
   2. Mobiele actiebalk
   3. Lange lijsten op mobiel inklappen
   4. Zijnavigatie: actieve sectie
   5. Klachtenformulier (Mettafel-backend, fail-open)
   Alles is fail-open: zonder JavaScript staat de vaste tekst in de HTML. */
(function () {
  'use strict';

  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var PRAKTIJK = 'tel:+31134551416';
  var POST = 'tel:+31855360300';
  var BEGIN = 480, EIND = 1020; // 8.00 en 17.00 in minuten

  /* ---------- tijd in Tilburg, ongeacht de klok van het apparaat ----------
     Testen kan met ?tijd=2-10:15 (dag 1-7, maandag = 1) */
  function nu() {
    var test = /[?&]tijd=([1-7])-(\d{1,2}):(\d{2})/.exec(location.search);
    if (test) return { dag: +test[1] % 7, min: +test[2] * 60 + +test[3] };
    try {
      var delen = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var d = {}, i;
      for (i = 0; i < delen.length; i++) d[delen[i].type] = delen[i].value;
      return { dag: DAGEN.indexOf(String(d.weekday).toLowerCase()), min: (+d.hour % 24) * 60 + +d.minute };
    } catch (e) {
      var x = new Date();
      return { dag: x.getDay(), min: x.getHours() * 60 + x.getMinutes() };
    }
  }

  function klok(min) { return Math.floor(min / 60) + '.' + ('0' + (min % 60)).slice(-2); }
  function volgende(dag) { return dag === 5 || dag === 6 ? 'Maandag' : 'Morgen'; }

  function stand(t) {
    var werkdag = t.dag >= 1 && t.dag <= 5, m = t.min;
    if (!werkdag) {
      return { stand: 'dicht', overdag: false, kort: 'Gesloten, ' + volgende(t.dag).toLowerCase() + ' vanaf 8.00',
        titel: 'Weekend: de praktijk is gesloten',
        uitleg: 'Spoed? Bel de huisartsenpost: 085 536 0300. ' + volgende(t.dag) + ' vanaf 8.00 uur zijn we weer bereikbaar.' };
    }
    if (m < BEGIN) return { stand: 'dicht', overdag: false, kort: 'Vanaf 8.00 uur bereikbaar',
      titel: 'De praktijk opent om 8.00 uur', uitleg: 'Spoed vóór 8.00 uur? Bel de huisartsenpost: 085 536 0300.' };
    if (m < 630) return { stand: 'open', overdag: true, kort: 'Assistente aan de lijn tot 10.30',
      titel: 'De assistente is nu aan de lijn', uitleg: 'Bel 013-4551416, tot 10.30 uur. De balie is open.' };
    if (m < 660) return { stand: 'digitaal', overdag: true, kort: 'Assistente weer vanaf 11.00',
      titel: 'Om 11.00 uur is de assistente weer aan de lijn', uitleg: 'Spoed? Bel 013-4551416 en kies toets 1.' };
    if (m < 705) return { stand: 'open', overdag: true, kort: 'Assistente aan de lijn tot 11.45',
      titel: 'De assistente is nu aan de lijn',
      uitleg: 'Bel 013-4551416, tot 11.45 uur.' + (m < 690 ? ' Het telefonisch spreekuur van de artsen loopt nu.' : '') };
    if (m < EIND) return { stand: 'digitaal', overdag: true, kort: 'Digitaal bereikbaar tot 17.00',
      titel: 'Nu bereikbaar via de digitale assistente',
      uitleg: 'Luister het bandje helemaal af en kies toets 9 voor een terugbelverzoek. De assistente belt u terug in het afgesproken tijdvak.' };
    return { stand: 'dicht', overdag: false, kort: 'Gesloten, ' + volgende(t.dag).toLowerCase() + ' vanaf 8.00',
      titel: 'De praktijk is gesloten',
      uitleg: 'Spoed? Bel de huisartsenpost: 085 536 0300. ' + volgende(t.dag) + ' vanaf 8.00 uur zijn we weer bereikbaar.' };
  }

  function zet(el, tekst) { if (el && el.textContent !== tekst) el.textContent = tekst; }

  function bijwerken() {
    var t = nu();
    if (t.dag < 0) return;
    var s = stand(t);
    var dagNaam = DAGEN[t.dag];

    /* topbalk */
    document.querySelectorAll('[data-status-kort]').forEach(function (el) {
      el.querySelector('.stip').setAttribute('data-stand', s.stand);
      zet(el.querySelector('[data-status-tekst]'), s.kort);
    });

    /* hero-kaart */
    var kaart = document.querySelector('[data-bereik]');
    if (kaart) {
      zet(kaart.querySelector('[data-klok]'), dagNaam + ' ' + klok(t.min));
      kaart.querySelector('[data-stip]').setAttribute('data-stand', s.stand);
      zet(kaart.querySelector('[data-titel]'), s.titel);
      zet(kaart.querySelector('[data-uitleg]'), s.uitleg);
      var rij = kaart.querySelector('[data-spoed-rij]');
      var postRij = kaart.querySelector('[data-post-rij]');
      if (rij) {
        rij.setAttribute('href', s.overdag ? PRAKTIJK : POST);
        zet(rij.querySelector('[data-spoed-titel]'), s.overdag ? 'Spoed: bel en kies toets 1' : 'Spoed: bel de huisartsenpost');
        zet(rij.querySelector('[data-spoed-uitleg]'), s.overdag ? '013-4551416, de hele dag tot 17.00 uur' : '085 536 0300, Lage Witsiebaan 2a');
        if (postRij) postRij.hidden = !s.overdag;
      }
    }

    /* spoedknoppen: overdag de praktijk, daarbuiten de huisartsenpost */
    document.querySelectorAll('[data-spoed-link]').forEach(function (a) {
      a.setAttribute('href', s.overdag ? PRAKTIJK : POST);
      a.setAttribute('aria-label', s.overdag ? 'Spoed: bel de praktijk, kies toets 1' : 'Spoed: bel de huisartsenpost');
      zet(a.querySelector('[data-spoed-label]'), s.overdag ? 'Spoed, toets 1' : 'Huisartsenpost');
    });

    /* dagbalk */
    document.querySelectorAll('[data-balk-dag]').forEach(function (balk) {
      var werkdag = t.dag >= 1 && t.dag <= 5;
      var binnen = werkdag && t.min >= BEGIN && t.min <= EIND;
      var label = document.querySelector('[data-dag-label]');
      if (label) zet(label, werkdag ? 'Vandaag, ' + dagNaam + (binnen ? '' : ' (buiten praktijktijd)') : 'Vandaag is het weekend: de praktijk is gesloten');
      balk.classList.toggle('heeft-nu', binnen);
      balk.querySelectorAll('.blok-tijd').forEach(function (b) {
        b.classList.toggle('actief', binnen && t.min >= +b.dataset.van && t.min < +b.dataset.tot);
      });
      if (binnen) {
        balk.style.setProperty('--nu', ((t.min - BEGIN) / (EIND - BEGIN)).toFixed(4));
        zet(balk.querySelector('[data-nu-label]'), 'Nu ' + klok(t.min));
      }
    });

    /* weekrooster */
    document.querySelectorAll('[data-week] [data-dag]').forEach(function (d) {
      d.classList.toggle('vandaag', +d.dataset.dag === t.dag);
    });
  }

  bijwerken();
  setInterval(bijwerken, 30000);

  /* menuknop: label volgt de stand */
  var menuknop = document.querySelector('[data-menuknop]');
  if (menuknop && 'MutationObserver' in window) {
    new MutationObserver(function () {
      menuknop.setAttribute('aria-label', menuknop.getAttribute('aria-expanded') === 'true' ? 'Menu sluiten' : 'Menu openen');
    }).observe(menuknop, { attributes: true, attributeFilter: ['aria-expanded'] });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) bijwerken(); });

  /* weekrooster op mobiel: vandaag als eerste in beeld, zonder de pagina te laten springen */
  var week = document.querySelector('[data-week]');
  if (week) {
    var vandaag = week.querySelector('.vandaag');
    if (vandaag && week.scrollWidth > week.clientWidth) week.scrollLeft = vandaag.offsetLeft - week.offsetLeft - parseFloat(getComputedStyle(week).paddingLeft || 0);
  }

  /* ---------- mobiele actiebalk: na de opening zichtbaar, bij de footer weg ---------- */
  var balk = document.querySelector('[data-actiebalk]');
  if (balk) {
    var start = document.querySelector('.hero, .paginakop');
    var voet = document.querySelector('.voet');
    var check = function () {
      var y = window.scrollY, h = window.innerHeight;
      var voorbij = start ? start.getBoundingClientRect().bottom < 0 : y > 300;
      var voetIn = voet ? voet.getBoundingClientRect().top < h - 40 : false;
      balk.classList.toggle('zichtbaar', voorbij && !voetIn);
    };
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    check();
  }

  /* ---------- lange lijsten: op mobiel dichtklappen (open staat in de HTML) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.removeAttribute('open'); });
  }

  /* ---------- zijnavigatie: actieve sectie ---------- */
  var links = [].slice.call(document.querySelectorAll('.opdeze a[href^="#"]'));
  if (links.length && 'IntersectionObserver' in window) {
    var doelen = links.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); }).filter(Boolean);
    var spy = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        if (!it.isIntersecting) return;
        links.forEach(function (a) { a.classList.toggle('actief', a.getAttribute('href') === '#' + it.target.id); });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    doelen.forEach(function (d) { spy.observe(d); });
  }

  /* ---------- klachtenformulier ---------- */
  var form = document.querySelector('[data-klachtform]');
  if (form) {
    var melding = document.querySelector('[data-klacht-ok]');
    var mislukt = document.querySelector('[data-klacht-mislukt]');
    var knop = form.querySelector('button[type="submit"]');
    var veldFout = function (naam, tekst) {
      var veld = form.querySelector('[name="' + naam + '"]').closest('.veld');
      var p = veld.querySelector('.fout-tekst');
      veld.classList.toggle('fout', !!tekst);
      if (p) { p.textContent = tekst || ''; p.hidden = !tekst; }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      if (data.website) return; // honeypot
      var ok = true;
      veldFout('achternaam', data.achternaam ? '' : 'Vul uw achternaam in.');
      veldFout('klacht', data.klacht ? '' : 'Beschrijf kort waar uw klacht over gaat.');
      if (!data.achternaam || !data.klacht) ok = false;
      if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) { veldFout('email', 'Dit e-mailadres lijkt niet te kloppen.'); ok = false; } else veldFout('email', '');
      if (!ok) { var eerste = form.querySelector('.veld.fout input, .veld.fout textarea'); if (eerste) eerste.focus(); return; }
      delete data.website;
      data.naam = ((data.voornaam || '') + ' ' + data.achternaam).trim();
      knop.disabled = true; knop.textContent = 'Bezig met versturen...';
      fetch('/api/klacht', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) {
          if (!x.r.ok || !x.j.ok) throw new Error('mislukt');
          form.hidden = true;
          melding.hidden = false;
          var nr = melding.querySelector('[data-klacht-nr]');
          if (nr) nr.textContent = x.j.id;
          melding.focus();
        })
        .catch(function () {
          mislukt.hidden = false;
          knop.disabled = false; knop.textContent = 'Klacht versturen';
          mislukt.focus();
        });
    });
  }
})();
