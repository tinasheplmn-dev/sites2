/* BrainBoxing: site-eigen gedrag bovenop motion.js.
   Alles fail-open: zonder dit script staat alle inhoud er gewoon. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var muis = window.matchMedia('(pointer: fine)').matches;

  function perFrame(fn) {
    var bezig = false;
    return function () {
      if (bezig) return;
      bezig = true;
      requestAnimationFrame(function () { bezig = false; fn(); });
    };
  }

  /* ---------- Hero-video: bij minder beweging stil op de poster ---------- */
  var video = document.querySelector('[data-hero-video]');
  if (video) {
    if (kalm) { video.removeAttribute('autoplay'); video.pause(); }
    else {
      var p = video.play && video.play();
      if (p && p.catch) p.catch(function () {});
    }
    var staand = window.matchMedia('(max-width: 640px)');
    if (staand.matches) video.setAttribute('poster', 'assets/img/hero-poster-staand.webp');
  }

  /* ---------- Hero: het logo in de achtergrond volgt de muis een beetje ---------- */
  var hero = document.querySelector('.hero');
  var merk = document.querySelector('.hero-merk');
  if (hero && merk && muis && !kalm) {
    hero.addEventListener('pointermove', function (e) {
      var r = hero.getBoundingClientRect();
      merk.style.setProperty('--mx', ((e.clientX - r.left) / r.width - .5) * 2);
      merk.style.setProperty('--my', ((e.clientY - r.top) / r.height - .5) * 2);
    }, { passive: true });
  }

  /* ---------- Lessen-index: het grote beeld wisselt mee met de rij ---------- */
  var beeld = document.querySelector('.index-beeld');
  if (beeld) {
    var beelden = beeld.querySelectorAll('img');
    var titel = beeld.querySelector('[data-index-titel]');
    var rijen = document.querySelectorAll('[data-index]');
    var kies = function (rij) {
      var n = rij.getAttribute('data-index');
      beelden.forEach(function (img) { img.classList.toggle('actief', img.getAttribute('data-voor') === n); });
      rijen.forEach(function (r) { r.classList.toggle('actief', r === rij); });
      if (titel) titel.textContent = rij.getAttribute('data-titel');
    };
    rijen.forEach(function (rij) {
      rij.addEventListener('mouseenter', function () { kies(rij); });
      rij.addEventListener('focus', function () { kies(rij); });
    });
  }

  /* ---------- De ronde: klok telt terug van 3:00 terwijl je scrolt ---------- */
  var ronde = document.querySelector('[data-ronde]');
  if (ronde) {
    var klok = ronde.querySelector('.klok');
    var tijd = ronde.querySelector('[data-klok]');
    var stappen = [].slice.call(ronde.querySelectorAll('[data-rstap]'));
    var vorige = -1;
    var zet = function () {
      var lijst = ronde.querySelector('.stappen-ronde') || ronde;
      var r = lijst.getBoundingClientRect();
      var vh = window.innerHeight;
      /* 0 als de eerste stap op 60% van het scherm staat, 1 als de laatste daar voorbij is */
      var p = (vh * 0.6 - r.top) / Math.max(1, r.height);
      p = Math.max(0, Math.min(1, p));
      if (klok) klok.style.setProperty('--rp', p.toFixed(4));
      var rest = Math.round(180 - p * 180);
      if (tijd) tijd.textContent = Math.floor(rest / 60) + ':' + String(rest % 60).padStart(2, '0');
      var n = Math.min(stappen.length - 1, Math.floor(p * stappen.length));
      if (n !== vorige) {
        stappen.forEach(function (s, k) { s.classList.toggle('nu', k === n); });
        vorige = n;
      }
    };
    window.addEventListener('scroll', zet, { passive: true });
    window.addEventListener('resize', zet, { passive: true });
    zet();
  }

  /* ---------- Carrousel-pijlen (mobiel) ---------- */
  function schuif(id, richting) {
    var rij = document.getElementById(id);
    if (!rij) return;
    var kaart = rij.firstElementChild;
    var stap = kaart ? kaart.getBoundingClientRect().width + 16 : rij.clientWidth * .8;
    rij.scrollBy({ left: stap * richting, behavior: kalm ? 'auto' : 'smooth' });
  }
  document.querySelectorAll('[data-carrousel-verder]').forEach(function (b) {
    b.addEventListener('click', function () { schuif(b.getAttribute('data-carrousel-verder'), 1); });
  });
  document.querySelectorAll('[data-carrousel-terug]').forEach(function (b) {
    b.addEventListener('click', function () { schuif(b.getAttribute('data-carrousel-terug'), -1); });
  });

  /* ---------- Rooster: vandaag uitlichten ---------- */
  var dag = new Date().getDay();
  document.querySelectorAll('.dag[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var naam = el.querySelector('.dag-naam');
    if (naam && !naam.querySelector('small')) {
      var s = document.createElement('small');
      s.textContent = 'Vandaag';
      naam.appendChild(s);
    }
  });

  /* ---------- Op mobiel lange uitklaplijsten dichtklappen (open in de HTML) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }

  /* ---------- Proefles-formulier: bericht klaarzetten voor WhatsApp of mail ---------- */
  var form = document.querySelector('[data-proefles]');
  if (form) {
    var params = new URLSearchParams(location.search);
    var les = params.get('les');
    var select = form.querySelector('[name="les"]');
    if (les && select) {
      [].forEach.call(select.options, function (o) { if (o.value === les) select.value = les; });
    }
    var bericht = function () {
      var d = new FormData(form);
      var regels = [
        'Hoi Peter, ik wil graag een gratis proefles bij BrainBoxing.',
        '',
        'Naam: ' + (d.get('naam') || '').trim(),
        'Telefoon: ' + (d.get('telefoon') || '').trim(),
        'Les: ' + (select ? select.options[select.selectedIndex].text : ''),
        'Voorkeur: ' + (d.get('voorkeur') || 'maakt niet uit')
      ];
      var opm = (d.get('opmerking') || '').trim();
      if (opm) regels.push('Opmerking: ' + opm);
      return regels.join('\n');
    };
    var controleer = function () {
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var fout = document.getElementById(veld.getAttribute('aria-describedby'));
        var leeg = !veld.value.trim();
        var fout2 = veld.type === 'tel' && veld.value.replace(/\D/g, '').length < 9;
        var mis = leeg || fout2;
        veld.setAttribute('aria-invalid', mis ? 'true' : 'false');
        if (fout) fout.hidden = !mis;
        if (mis && ok) { veld.focus(); ok = false; }
      });
      return ok;
    };
    var klaar = function () {
      form.hidden = true;
      var b = document.querySelector('[data-bevestiging]');
      if (b) { b.hidden = false; b.focus(); }
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!controleer()) return;
      window.open('https://wa.me/31683560784?text=' + encodeURIComponent(bericht()), '_blank', 'noopener');
      klaar();
    });
    var mail = form.querySelector('[data-mail]');
    if (mail) mail.addEventListener('click', function () {
      if (!controleer()) return;
      location.href = 'mailto:peter@brainboxing.nl?subject=' + encodeURIComponent('Proefles BrainBoxing') + '&body=' + encodeURIComponent(bericht());
      klaar();
    });
  }
})();
