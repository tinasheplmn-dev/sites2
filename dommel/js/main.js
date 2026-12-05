/* Golfclub De Dommel: site-eigen gedrag. motion.js doet reveals, header, menu en actiebalk.
   Alles fail-open: zonder JavaScript staat er vaste tekst, werkt het formulier als mailto
   en toont de scorekaart hole 17 (of 1) met alle cijfers in de tabel. */
(function () {
  'use strict';
  var MAIL = 'info@gcdedommel.nl';
  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var maanden = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var tijd = function (u) { var h = Math.floor(u), m = Math.round((u - h) * 60); return (h < 10 ? '0' : '') + h + '.' + (m < 10 ? '0' : '') + m; };

  /* ---------- openingstijden clubhuis per seizoen ---------- */
  function tijdenOp(d) {
    var m = d.getMonth() + 1, wd = d.getDay();
    if (m >= 11 || m <= 2) return { open: 10, dicht: wd === 1 ? 17 : 18.5, keuken: wd === 1 ? null : [11, 18] };
    if (m === 10) return { open: 9, dicht: 21, keuken: [11, 20] };
    return { open: 9, dicht: 22, keuken: [11, 21] };
  }
  function openStatus() {
    var nu = new Date(), t = tijdenOp(nu), u = nu.getHours() + nu.getMinutes() / 60, isOpen = false, kort, lang, keuken;
    if (u < t.open) { kort = 'Clubhuis opent vandaag om ' + tijd(t.open); lang = 'Opent om ' + tijd(t.open); }
    else if (u < t.dicht) { kort = 'Clubhuis nu open, tot ' + tijd(t.dicht); lang = 'Nu open, tot ' + tijd(t.dicht); isOpen = true; }
    else {
      var morgen = new Date(nu.getTime() + 864e5), tm = tijdenOp(morgen);
      kort = 'Clubhuis gesloten, morgen open vanaf ' + tijd(tm.open); lang = 'Gesloten, morgen vanaf ' + tijd(tm.open);
    }
    if (!t.keuken) keuken = 'Keuken vandaag dicht';
    else if (nu.getDay() === 6) keuken = 'Keuken ' + tijd(t.keuken[0]) + ' tot de avond; zaterdagavond dicht';
    else keuken = 'Keuken ' + tijd(t.keuken[0]) + '-' + tijd(t.keuken[1]) + (t.keuken[1] <= 18 ? ', diner op reservering' : '');
    document.querySelectorAll('[data-open-tekst]').forEach(function (el) { el.textContent = kort; });
    document.querySelectorAll('[data-clubhuis-tekst]').forEach(function (el) { el.textContent = lang; });
    document.querySelectorAll('[data-keuken-tekst]').forEach(function (el) { el.textContent = keuken; });
    document.querySelectorAll('[data-open-stip]').forEach(function (el) { el.classList.toggle('dicht', !isOpen); });
  }
  openStatus();
  setInterval(openStatus, 60000);

  /* ---------- starttijd-aanvraag ---------- */
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function volgendeWerkdag(d) { var x = new Date(d); do { x.setDate(x.getDate() + 1); } while (x.getDay() === 0 || x.getDay() === 6); return x; }
  document.querySelectorAll('[data-starttijd]').forEach(function (form) {
    var datum = form.querySelector('[data-datum]'), uit = form.querySelector('[data-aantal]'), veld = form.querySelector('[data-spelers]');
    var dagdeel = form.querySelector('[data-dagdeel]'), melding = form.parentNode.querySelector('[data-st-melding]');
    var aantal = 2;
    datum.min = iso(volgendeWerkdag(new Date(Date.now() - 864e5)));
    datum.value = iso(volgendeWerkdag(new Date()));
    var zet = function (n) { aantal = Math.max(1, Math.min(4, n)); uit.textContent = aantal; veld.value = aantal; };
    form.querySelector('[data-min]').addEventListener('click', function () { zet(aantal - 1); });
    form.querySelector('[data-plus]').addEventListener('click', function () {
      if (aantal === 4) toon('Een flight is maximaal vier spelers. Met een groep van 12 of meer? Mail het secretariaat, dan regelen we het groepstarief.', false);
      zet(aantal + 1);
    });
    function toon(tekst, goed) {
      melding.hidden = false;
      melding.className = 'st-melding' + (goed ? '' : ' fout');
      melding.innerHTML = '<svg aria-hidden="true"><use href="assets/iconen.svg#' + (goed ? 'i-vlag' : 'i-klok') + '"/></svg><span></span>';
      melding.querySelector('span').textContent = tekst;
    }
    datum.addEventListener('change', function () {
      var d = new Date(datum.value + 'T12:00');
      if (d.getDay() === 0 || d.getDay() === 6) toon('Gasten spelen op werkdagen. Kies een dag van maandag tot en met vrijdag, of vraag naar de zondagregeling voor groepen.', false);
      else melding.hidden = true;
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!datum.value) { datum.focus(); toon('Kies eerst een datum.', false); return; }
      var d = new Date(datum.value + 'T12:00');
      if (d.getDay() === 0 || d.getDay() === 6) { toon('Gasten spelen op werkdagen. Kies een dag van maandag tot en met vrijdag.', false); datum.focus(); return; }
      var dagTekst = dagen[d.getDay()] + ' ' + d.getDate() + ' ' + maanden[d.getMonth()] + ' ' + d.getFullYear();
      var onderwerp = 'Starttijd aanvragen: ' + dagTekst + ', ' + aantal + (aantal === 1 ? ' speler' : ' spelers');
      var body = 'Beste secretariaat,\n\nIk wil graag een starttijd aanvragen voor 18 holes.\n\n' +
        'Datum: ' + dagTekst + '\nAantal spelers: ' + aantal + '\nVoorkeur: ' + dagdeel.value.toLowerCase() + '\n\n' +
        'Namen, handicaps en homeclub:\n1. \n' + (aantal > 1 ? '2. \n' : '') + (aantal > 2 ? '3. \n' : '') + (aantal > 3 ? '4. \n' : '') +
        '\nTelefoonnummer: \n\nMet vriendelijke groet,\n';
      window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(body);
      toon('Je aanvraag staat klaar in je mail. Vul namen en handicaps aan en verstuur hem; het secretariaat bevestigt je starttijd op werkdagen tussen 09.00 en 16.00.', true);
    });
  });

  /* ---------- de scorekaart ---------- */
  document.querySelectorAll('[data-scorekaart]').forEach(function (tabel) {
    var sectie = tabel.closest('.wrap');
    var data = JSON.parse(sectie.querySelector('[data-holes]').textContent);
    var detail = sectie.querySelector('[data-hole-detail]');
    var $ = function (s) { return detail.querySelector(s); };
    var act = tabel.querySelector('td.actief button'), huidig = act ? Number(act.dataset.hole) : 17;
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var scroller = tabel.closest('.sk-scroll');
    function kies(n, scroll) {
      huidig = ((n - 1 + 18) % 18) + 1;
      var x = data[huidig - 1];
      tabel.querySelectorAll('[data-k]').forEach(function (td) { td.classList.toggle('actief', Number(td.dataset.k) === huidig); });
      tabel.querySelectorAll('[data-hole]').forEach(function (b) { b.setAttribute('aria-pressed', String(Number(b.dataset.hole) === huidig)); });
      var foto = $('[data-d-foto]'), kaart = $('[data-d-kaart]');
      foto.style.opacity = 0;
      setTimeout(function () {
        foto.src = 'assets/img/hole-' + pad(huidig) + '.webp'; foto.alt = 'Hole ' + huidig + ' van De Dommel';
        kaart.src = 'assets/img/holekaart-' + pad(huidig) + '.webp'; kaart.alt = 'Plattegrond van hole ' + huidig;
        foto.onload = function () { foto.style.opacity = 1; };
        setTimeout(function () { foto.style.opacity = 1; }, 400);
      }, 160);
      $('[data-d-nr]').textContent = pad(huidig);
      $('[data-d-label]').textContent = huidig === 17 ? 'Signature hole' : 'Hole';
      $('[data-d-par]').textContent = x[1];
      $('[data-d-si]').textContent = x[2];
      $('[data-d-geel]').textContent = x[3] + ' m';
      $('[data-d-rood]').textContent = x[5] + ' m';
      $('[data-d-tip]').textContent = x[7];
      if (scroll && scroller) {
        var cel = tabel.querySelector('td.actief');
        if (cel) scroller.scrollTo({ left: Math.max(0, cel.offsetLeft - scroller.clientWidth / 2), behavior: 'smooth' });
      }
    }
    tabel.addEventListener('click', function (e) { var b = e.target.closest('[data-hole]'); if (b) kies(Number(b.dataset.hole)); });
    $('[data-vorige]').addEventListener('click', function () { kies(huidig - 1, true); });
    $('[data-volgende]').addEventListener('click', function () { kies(huidig + 1, true); });
    /* voorladen van de volgende foto's, rustig na het laden */
    window.addEventListener('load', function () { setTimeout(function () { data.forEach(function (x) { var i = new Image(); i.src = 'assets/img/hole-' + pad(x[0]) + '.webp'; }); }, 2500); });
  });

  /* ---------- carrousel-pijlen (reviews op mobiel) ---------- */
  document.querySelectorAll('[data-car-vorige], [data-car-volgende]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = knop.closest('section').querySelector('[data-carrousel]');
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: knop.hasAttribute('data-car-vorige') ? -stap : stap, behavior: 'smooth' });
    });
  });

  /* ---------- lange uitklappers op mobiel dicht, behalve de eerste ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('.uitklap[open]').forEach(function (d, i) {
      var groep = d.parentElement.querySelectorAll('.uitklap');
      if (groep[0] !== d) d.open = false;
    });
  }

  /* ---------- video: op mobiel met databesparing het stilstaande beeld ---------- */
  var v = document.querySelector('[data-hero-video]');
  if (v) {
    var zuinig = navigator.connection && navigator.connection.saveData;
    if (zuinig || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { v.removeAttribute('autoplay'); v.pause(); }
  }
})();
