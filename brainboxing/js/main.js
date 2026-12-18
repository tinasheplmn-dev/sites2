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

  var EN = document.documentElement.lang === 'en';

  /* ---------- Rooster: vandaag uitlichten ---------- */
  var dag = new Date().getDay();
  document.querySelectorAll('.dag[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var naam = el.querySelector('.dag-naam');
    if (naam && !naam.querySelector('small')) {
      var s = document.createElement('small');
      s.textContent = EN ? 'Today' : 'Vandaag';
      naam.appendChild(s);
    }
  });

  /* ---------- Op mobiel lange uitklaplijsten dichtklappen (open in de HTML) ---------- */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('details[data-mobiel-dicht]').forEach(function (d) { d.open = false; });
  }

  /* ---------- Wie al een proefles heeft staan, ziet in het menu "Mijn proefles" ---------- */
  try {
    var pl = JSON.parse(localStorage.getItem('brainboxing-proefles'));
    if (pl && pl.account && pl.boeking) document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = EN ? 'My trial class' : 'Mijn proefles'; });
  } catch (e) {}

  /* ---------- Vraagformulier: bericht klaarzetten voor WhatsApp of mail ---------- */
  var form = document.querySelector('[data-vraag]');
  if (form) {
    var bericht = function () {
      var d = new FormData(form);
      return ['Hoi Peter, ik heb een vraag over BrainBoxing.', '', 'Naam: ' + (d.get('naam') || '').trim(), 'Telefoon: ' + (d.get('telefoon') || '').trim(), 'Vraag: ' + (d.get('vraag') || '').trim()].join('\n');
    };
    var controleer = function () {
      var ok = true;
      form.querySelectorAll('[required]').forEach(function (veld) {
        var fout = document.getElementById(veld.getAttribute('aria-describedby'));
        var mis = !veld.value.trim() || (veld.type === 'tel' && veld.value.replace(/\D/g, '').length < 9);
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
      location.href = 'mailto:peter@brainboxing.nl?subject=' + encodeURIComponent('Vraag over BrainBoxing') + '&body=' + encodeURIComponent(bericht());
      klaar();
    });
  }
})();
