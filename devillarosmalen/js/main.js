/* De Villa Rosmalen: site-eigen interactie. motion.js doet reveals, header, menu en actiebalk.
   Alles fail-open: zonder JavaScript staat alle inhoud er gewoon. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (/[?&]shot=1/.test(location.search)) document.documentElement.classList.add('shot');

  /* ---------- Guestplan: reserveren en cadeaubon ----------
     Elke knop is een echte link (naar contact). Is de widget geladen, dan opent hij die. */
  function gp(fn) {
    var g = window._gstpln;
    if (g && typeof g[fn] === 'function') {
      var host = document.getElementById('gstpln-widget-host');
      if (host) host.setAttribute('data-villa-open', '');
      g[fn]();
      return true;
    }
    return false;
  }
  /* De site heeft eigen reserveerknoppen (kop, actiebalk, secties). Het zwevende
     Guestplan-knopje zou daar dubbel overheen liggen, dus dat verbergen we. Het
     reserveerscherm zelf blijft van Guestplan. */
  var verbergFab = function () {
    var host = document.getElementById('gstpln-widget-host');
    if (!host || !host.shadowRoot) return false;
    if (!host.shadowRoot.querySelector('[data-villa]')) {
      var st = document.createElement('style');
      st.setAttribute('data-villa', '');
      /* Het paneel klapt bij Guestplan vanzelf open na het laden. Dat dekt de
         pagina af, dus we tonen het pas als de bezoeker zelf op reserveren klikt. */
      st.textContent = '.gp-widget--fab{display:none!important}:host(:not([data-villa-open])) .gp-widget--body{display:none!important}';
      host.shadowRoot.appendChild(st);
    }
    return true;
  };
  if (!verbergFab() && 'MutationObserver' in window) {
    var mo = new MutationObserver(function () { if (verbergFab()) mo.disconnect(); });
    mo.observe(document.body, { childList: true, subtree: false });
    setTimeout(function () { mo.disconnect(); }, 15000);
  }
  document.addEventListener('click', function (e) {
    var r = e.target.closest('[data-reserveer]');
    if (r && gp('openBookingWidget')) { e.preventDefault(); return; }
    var c = e.target.closest('[data-cadeaubon]');
    if (c && gp('openGiftCardWidget')) { e.preventDefault(); }
  });

  /* ---------- Openingstijden en live status ---------- */
  // 0 = zondag. Lunch 12.00-15.30 (dinsdag dicht). Diner ma, wo-vr 16.30, za-zo 16.00, tot 23.00.
  var lunch = { 0: [720, 930], 1: [720, 930], 3: [720, 930], 4: [720, 930], 5: [720, 930], 6: [720, 930] };
  var diner = { 0: [960, 1380], 1: [990, 1380], 3: [990, 1380], 4: [990, 1380], 5: [990, 1380], 6: [960, 1380] };
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function tijd(m) { return Math.floor(m / 60) + '.' + String(m % 60).padStart(2, '0'); }
  function status() {
    var nu = new Date(), d = nu.getDay(), m = nu.getHours() * 60 + nu.getMinutes();
    var l = lunch[d], dn = diner[d];
    if (l && m >= l[0] && m < l[1]) return { open: true, tekst: 'Nu open voor lunch, tot ' + tijd(l[1]) + ' uur' };
    if (dn && m >= dn[0] && m < dn[1]) return { open: true, tekst: 'Nu open, keuken tot ' + (d === 5 || d === 6 ? '22.15' : '21.45') + ' uur' };
    if (l && m < l[0]) return { open: false, tekst: 'Vandaag open vanaf ' + tijd(l[0]) + ' uur' };
    if (dn && m < dn[0]) return { open: false, tekst: 'Vanavond open vanaf ' + tijd(dn[0]) + ' uur' };
    for (var i = 1; i < 8; i++) {
      var nd = (d + i) % 7, start = lunch[nd] || diner[nd];
      if (start) return { open: false, tekst: (i === 1 ? 'Morgen' : 'Weer open ' + dagen[nd]) + ' vanaf ' + tijd(start[0]) + ' uur' };
    }
    return null;
  }
  var s = status();
  document.querySelectorAll('[data-openstatus]').forEach(function (el) {
    if (!s) return;
    el.querySelector('.tekst').textContent = s.tekst;
    var stip = el.querySelector('.stip');
    if (stip) stip.classList.toggle('dicht', !s.open);
  });
  var vandaag = new Date().getDay();
  document.querySelectorAll('[data-dag="' + vandaag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
  });

  /* ---------- Hero: slideshow met kamerwijzer ---------- */
  var dias = [].slice.call(document.querySelectorAll('.dia'));
  var kamers = [].slice.call(document.querySelectorAll('.kamer'));
  if (dias.length > 1) {
    var huidig = 0, duur = 6500, klok = null;
    document.documentElement.style.setProperty('--dia-duur', duur / 1000 + 's');
    var toonDia = function (n) {
      var oud = dias[huidig];
      dias.forEach(function (d) { d.classList.remove('vorige'); });
      oud.classList.remove('aan');
      oud.classList.add('vorige');
      setTimeout(function () { oud.classList.remove('vorige'); }, 1700);
      if (kamers[huidig]) { kamers[huidig].classList.remove('aan'); kamers[huidig].setAttribute('aria-current', 'false'); }
      huidig = (n + dias.length) % dias.length;
      var img = dias[huidig].querySelector('img');
      if (img && img.loading === 'lazy') img.loading = 'eager';
      dias[huidig].classList.add('aan');
      if (kamers[huidig]) {
        var k = kamers[huidig];
        k.classList.add('aan'); k.setAttribute('aria-current', 'true');
      }
    };
    var start = function () { if (kalm) return; clearInterval(klok); klok = setInterval(function () { toonDia(huidig + 1); }, duur); };
    document.querySelector('.dias').classList.add('loopt');
    dias[0].classList.add('aan');
    if (kamers[0]) kamers[0].classList.add('aan');
    // laat de tweede dia alvast laden zodra de eerste staat
    window.addEventListener('load', function () { dias.forEach(function (d) { var i = d.querySelector('img'); if (i) i.loading = 'eager'; }); });
    kamers.forEach(function (k, i) { k.addEventListener('click', function () { toonDia(i); start(); }); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(klok); else start(); });
    start();
  }

  /* ---------- Tabs (keuken op home, kaarten op menukaart) ---------- */
  document.querySelectorAll('[data-tabs]').forEach(function (groep) {
    var tabs = [].slice.call(groep.querySelectorAll('[role="tab"]'));
    var beelden = document.querySelectorAll('[data-tabbeeld]');
    var kies = function (tab, focus) {
      tabs.forEach(function (t) {
        var aan = t === tab;
        t.setAttribute('aria-selected', String(aan));
        t.tabIndex = aan ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !aan;
      });
      var id = tab.getAttribute('aria-controls');
      beelden.forEach(function (b) { b.classList.toggle('aan', b.getAttribute('data-tabbeeld') === id); });
      if (focus) tab.focus();
      if (groep.hasAttribute('data-hash')) history.replaceState(null, '', '#' + id);
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { kies(t); });
      t.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowRight') kies(tabs[(i + 1) % tabs.length], true);
        if (e.key === 'ArrowLeft') kies(tabs[(i - 1 + tabs.length) % tabs.length], true);
      });
    });
    if (groep.hasAttribute('data-hash') && location.hash) {
      var doel = groep.querySelector('[aria-controls="' + location.hash.slice(1) + '"]');
      if (doel) kies(doel);
    }
  });

  /* ---------- Carrousel-pijlen ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var id = rij.id;
    document.querySelectorAll('[data-schuif="' + id + '"]').forEach(function (k) {
      k.addEventListener('click', function () {
        var kaart = rij.firstElementChild;
        var stap = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
        rij.scrollBy({ left: k.dataset.richting === 'terug' ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
      });
    });
  });

  /* ---------- Lange lijsten: op mobiel dichtklappen (open in HTML) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    var groepen = new Map();
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) {
      var ouder = d.parentElement, n = groepen.get(ouder) || 0;
      if (n > 0) d.open = false;
      groepen.set(ouder, n + 1);
    });
  }

  /* ---------- Lichtbak voor de sfeergalerij ---------- */
  var galerij = document.querySelector('[data-galerij]');
  var bak = document.querySelector('[data-lichtbak]');
  if (galerij && bak) {
    var links = [].slice.call(galerij.querySelectorAll('a'));
    var beeld = bak.querySelector('img'), tel = bak.querySelector('.teller'), nu = 0, vorigeFocus = null;
    var open = function (i) {
      nu = (i + links.length) % links.length;
      beeld.src = links[nu].getAttribute('href');
      beeld.alt = links[nu].querySelector('img').alt;
      tel.textContent = (nu + 1) + ' / ' + links.length;
      if (!bak.classList.contains('open')) { vorigeFocus = document.activeElement; bak.classList.add('open'); document.body.style.overflow = 'hidden'; bak.querySelector('.sluit').focus(); }
    };
    var sluit = function () { bak.classList.remove('open'); document.body.style.overflow = ''; if (vorigeFocus) vorigeFocus.focus(); };
    links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
    bak.querySelector('.sluit').addEventListener('click', sluit);
    bak.querySelector('.vorige').addEventListener('click', function () { open(nu - 1); });
    bak.querySelector('.volgende').addEventListener('click', function () { open(nu + 1); });
    bak.addEventListener('click', function (e) { if (e.target === bak) sluit(); });
    document.addEventListener('keydown', function (e) {
      if (!bak.classList.contains('open')) return;
      if (e.key === 'Escape') sluit();
      if (e.key === 'ArrowRight') open(nu + 1);
      if (e.key === 'ArrowLeft') open(nu - 1);
    });
  }

  /* ---------- Contactformulier: opent een ingevulde mail ---------- */
  var form = document.querySelector('[data-mailformulier]');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var f = new FormData(form);
      var tekst = f.get('bericht') + '\n\n' + f.get('naam') + '\n' + f.get('telefoon') + '\n' + f.get('email');
      location.href = 'mailto:info@devillarosmalen.nl?subject=' + encodeURIComponent('Vraag via de website') + '&body=' + encodeURIComponent(tekst);
    });
  }
})();
