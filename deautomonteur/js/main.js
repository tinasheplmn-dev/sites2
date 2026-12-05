/* De AutoMonteur: site-eigen gedrag. Alles fail-open: zonder dit script
   staan de vaste openingstijden, alle stappen en het formulier er gewoon. */
(function () {
  'use strict';

  /* ---------- Live openstatus ----------
     Ma t/m vr 08.30-17.30, pauze 12.00-13.00. Feestdagen kent het script
     niet; daarvoor staat de noot bij de openingstijden. */
  var DAGEN = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  function status() {
    var nu = new Date();
    var dag = nu.getDay();
    var min = nu.getHours() * 60 + nu.getMinutes();
    var werkdag = dag >= 1 && dag <= 5;
    var open = werkdag && min >= 510 && min < 1050;
    var tekst;
    if (open && min >= 720 && min < 780) tekst = 'Nu pauze, om 13.00 uur weer bereikbaar';
    else if (open) tekst = 'Nu open, tot 17.30 uur';
    else if (werkdag && min < 510) tekst = 'Vandaag open vanaf 08.30 uur';
    else {
      var volgende = dag === 5 || dag === 6 ? 1 : (dag + 1) % 7;
      if (dag === 0) volgende = 1;
      tekst = 'Gesloten, ' + (volgende === (dag + 1) % 7 ? 'morgen' : DAGEN[volgende]) + ' weer open vanaf 08.30 uur';
    }
    document.querySelectorAll('[data-status]').forEach(function (el) {
      el.classList.toggle('dicht', !open);
      var s = el.querySelector('span');
      if (s) s.textContent = tekst;
    });
    document.querySelectorAll('[data-tijden] [data-dag="' + dag + '"]').forEach(function (el) { el.classList.add('vandaag'); });
  }
  status();

  /* ---------- Werkwijze: de moer telt mee ----------
     De rotatie zelf loopt via --sectie-p (motion.js). Hier alleen welke
     stap actief is, op basis van welke stap het midden van het scherm passeert. */
  var stappen = [].slice.call(document.querySelectorAll('[data-stap]'));
  var teller = document.querySelector('[data-moer-stap]');
  if (stappen.length && teller) {
    var bezig = false;
    var kies = function () {
      bezig = false;
      var midden = window.innerHeight * 0.55;
      var actief = stappen[0];
      stappen.forEach(function (s) { if (s.getBoundingClientRect().top < midden) actief = s; });
      stappen.forEach(function (s) { s.classList.toggle('actief', s === actief); });
      teller.textContent = actief.getAttribute('data-stap');
      var t = document.querySelector('[data-moer-stap-tekst]'); if (t) t.textContent = actief.getAttribute('data-stap');
    };
    window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(kies); } }, { passive: true });
    kies();
  }


  /* ---------- Route: de oranje lijn vult zich, stappen worden "bereikt" ----------
     Fail-open: zonder script staat de lijn vol (--route-p 1 in CSS) en zijn alle kaarten leesbaar. */
  var route = document.querySelector('[data-route]');
  if (route) {
    var rStappen = [].slice.call(route.querySelectorAll('[data-route-stap]'));
    var lijst = route.querySelector('.route-stappen');
    var rBezig = false;
    var rMeet = function () {
      rBezig = false;
      var vh = window.innerHeight;
      if (window.innerWidth > 1020) {
        var top = lijst.getBoundingClientRect().top;
        var p = Math.max(0, Math.min(1, (vh * 0.9 - top) / (vh * 0.5)));
        route.style.setProperty('--route-p', p.toFixed(3));
        rStappen.forEach(function (st, i) { st.classList.toggle('bereikt', p >= i / 3 - 0.001 && p > 0.02); });
      } else {
        route.style.setProperty('--route-p', '1');
        rStappen.forEach(function (st) { st.classList.toggle('bereikt', st.getBoundingClientRect().top < vh * 0.72); });
      }
    };
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      rStappen.forEach(function (st) { st.classList.add('bereikt'); });
    } else {
      var rVraag = function () { if (!rBezig) { rBezig = true; requestAnimationFrame(rMeet); } };
      window.addEventListener('scroll', rVraag, { passive: true });
      window.addEventListener('resize', rVraag, { passive: true });
      rMeet();
    }
  }

  /* ---------- Carrousel-pijlen (mobiel) ---------- */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var sectie = knop.closest('section');
      var rij = sectie && sectie.querySelector('[data-carrousel]');
      if (!rij) return;
      var kaart = rij.querySelector('figure:not(.ervaring-groot)') || rij.querySelector('figure');
      var stap = kaart ? kaart.getBoundingClientRect().width + 16 : rij.clientWidth * 0.8;
      rij.scrollBy({ left: stap * Number(knop.getAttribute('data-schuif')), behavior: 'smooth' });
    });
  });

  /* ---------- Jaartal ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Afspraakformulier: bouwt een nette mail op ---------- */
  var form = document.querySelector('[data-afspraak]');
  if (form) {
    var dag = form.querySelector('#dag');
    if (dag) dag.min = new Date().toISOString().slice(0, 10);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var goed = true;
      ['kenteken', 'naam', 'telefoon'].forEach(function (id) {
        var veld = form.querySelector('#' + id);
        var fout = veld.parentNode.querySelector('.fout');
        var leeg = !veld.value.trim();
        if (fout) fout.hidden = !leeg;
        veld.setAttribute('aria-invalid', leeg ? 'true' : 'false');
        if (leeg && goed) { veld.focus(); goed = false; }
      });
      if (!goed) return;
      var waarde = function (n) { var v = form.querySelector('[name="' + n + '"]'); return v ? v.value.trim() : ''; };
      var diensten = [].slice.call(form.querySelectorAll('[name="dienst"]:checked')).map(function (c) { return c.value; });
      var leen = form.querySelector('[name="leen"]:checked');
      var kenteken = waarde('kenteken').toUpperCase();
      var regels = [
        'Hallo De AutoMonteur,',
        '',
        'Ik wil graag een afspraak maken.',
        '',
        'Kenteken: ' + kenteken,
        'Waarvoor: ' + (diensten.length ? diensten.join(', ') : 'nog niet ingevuld'),
        'Voorkeursdag: ' + (waarde('dag') ? new Date(waarde('dag')).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) : 'geen voorkeur'),
        'Leenvervoer: ' + (leen ? leen.value : 'Geen'),
        'Toelichting: ' + (waarde('toelichting') || '-'),
        '',
        'Naam: ' + waarde('naam'),
        'Telefoon: ' + waarde('telefoon'),
      ];
      var link = 'mailto:info@deautomonteur.nl?subject=' + encodeURIComponent('Afspraak aanvragen: ' + kenteken) + '&body=' + encodeURIComponent(regels.join('\n'));
      window.location.href = link;
      var bev = form.querySelector('[data-bevestiging]');
      if (bev) { bev.classList.add('zichtbaar'); bev.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    });
  }
})();
