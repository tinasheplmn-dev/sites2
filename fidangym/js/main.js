/* Fidan Gym: site-eigen gedrag. motion.js doet reveals, menu, tellers en actiebalk. Alles fail-open. */
(function () {
  'use strict';
  var nu = new Date();
  var dag = nu.getDay();
  var minuten = nu.getHours() * 60 + nu.getMinutes();
  var EN = document.documentElement.lang === 'en';
  var DAGEN = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var tijd = function (t) { return EN ? t.replace('.', ':') : t; };
  var naarMin = function (t) { var p = t.split('.'); return +p[0] * 60 + +p[1]; };
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var R = window.FG_ROOSTER || {};

  /* wie al een proefles heeft gepland, ziet in het menu "Mijn proefles" */
  try {
    var pl = JSON.parse(localStorage.getItem('fidangym-proefles'));
    if (pl && pl.account && pl.boeking) document.querySelectorAll('[data-proefknop]').forEach(function (k) { k.textContent = EN ? 'My trial class' : 'Mijn proefles'; });
  } catch (e) {}

  /* menu sluiten met het kruisje */
  var sluit = document.querySelector('[data-menusluit]');
  if (sluit) sluit.addEventListener('click', function () { var k = document.querySelector('[data-menuknop]'); if (k) k.click(); });

  /* nieuwsblok verdwijnt na de datum (data-tot) */
  document.querySelectorAll('[data-tot]').forEach(function (el) { if (new Date() > new Date(el.dataset.tot)) el.hidden = true; });

  /* de eerstvolgende les in de chip */
  var chips = document.querySelectorAll('[data-volgende-les]');
  if (chips.length) {
    var gevonden = null;
    for (var i = 0; i < 7 && !gevonden; i++) {
      var d = (dag + i) % 7;
      var lessen = R[d] || [];
      for (var j = 0; j < lessen.length; j++) {
        var s = naarMin(lessen[j][0]), e = naarMin(lessen[j][1]);
        if (i > 0 || e > minuten) { gevonden = { i: i, d: d, naam: lessen[j][2], start: lessen[j][0], bezig: i === 0 && s <= minuten }; break; }
      }
    }
    if (gevonden) {
      var st0 = tijd(gevonden.start);
      var wanneer = EN
        ? (gevonden.bezig ? 'on now' : gevonden.i === 0 ? 'today ' + st0 : gevonden.i === 1 ? 'tomorrow ' + st0 : DAGEN[gevonden.d] + ' ' + st0)
        : (gevonden.bezig ? 'nu bezig' : gevonden.i === 0 ? 'vandaag ' + st0 : gevonden.i === 1 ? 'morgen ' + st0 : DAGEN[gevonden.d] + ' ' + st0);
      chips.forEach(function (c) { c.innerHTML = '<span class="stip" aria-hidden="true"></span><span>' + (EN ? 'Next class: ' : 'Volgende les: ') + '<strong>' + gevonden.naam + '</strong>, ' + wanneer + '</span>'; });
    }
  }

  /* vandaag in de zaal: toon de dag van vandaag (of de eerstvolgende lesdag) met live status */
  var lijsten = document.querySelectorAll('.vandaag-dag');
  if (lijsten.length) {
    var toonDag = dag, label = (EN ? 'Today, ' : 'Vandaag, ') + DAGEN[dag];
    var klaar = (R[dag] || []).every(function (l) { return naarMin(l[1]) <= minuten; });
    if (!(R[dag] || []).length || klaar) {
      for (var k = 1; k < 7; k++) { var dd = (dag + k) % 7; if ((R[dd] || []).length) { toonDag = dd; label = (k === 1 ? (EN ? 'Tomorrow, ' : 'Morgen, ') : (EN ? 'Next class day: ' : 'Eerstvolgende lesdag: ')) + DAGEN[dd]; break; } }
    }
    lijsten.forEach(function (l) { l.classList.toggle('toon', +l.dataset.dag === toonDag); });
    var lab = document.querySelector('[data-vandaag-label]');
    if (lab) lab.textContent = label;
    if (toonDag === dag) {
      document.querySelectorAll('.vandaag-dag.toon li').forEach(function (li) {
        var s2 = naarMin(li.dataset.start), e2 = naarMin(li.dataset.eind), st = li.querySelector('.les-status');
        if (e2 <= minuten) li.classList.add('voorbij');
        else if (s2 <= minuten) { st.textContent = EN ? 'On now' : 'Nu bezig'; st.className = 'les-status bezig'; }
        else if (s2 - minuten <= 120) { st.textContent = EN ? 'Soon' : 'Straks'; st.className = 'les-status straks'; }
      });
    }
  }

  /* weekrooster: vandaag markeren en op mobiel daar beginnen */
  document.querySelectorAll('.dag[data-dag="' + dag + '"]').forEach(function (el) {
    el.classList.add('vandaag');
    var h = el.querySelector('h3');
    if (h && !h.querySelector('small')) { var sm = document.createElement('small'); sm.textContent = EN ? 'today' : 'vandaag'; h.appendChild(sm); }
  });
  var week = document.getElementById('week');
  if (week && window.matchMedia('(max-width: 860px)').matches) {
    var vd = week.querySelector('.vandaag');
    if (vd) week.scrollLeft = vd.offsetLeft - week.offsetLeft - 20;
  }

  /* roosterfilter */
  var filter = document.querySelector('[data-filter]');
  if (filter) {
    filter.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      filter.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      var g = b.dataset.groep;
      document.querySelectorAll('.week .les').forEach(function (les) { les.classList.toggle('verborgen', g !== 'alle' && les.dataset.soort !== g); });
    });
  }

  /* formulier: versturen via WhatsApp of mail, met de ingevulde gegevens */
  var form = document.querySelector('[data-formulier]');
  if (form) {
    var via = 'mail';
    form.querySelectorAll('[data-via]').forEach(function (b) { b.addEventListener('click', function () { via = b.dataset.via; }); });
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = new FormData(form);
      var regels = ['Hoi Fidan Gym! Ik wil graag een gratis proefles doen.', '', 'Naam: ' + f.get('naam'), 'Leeftijd: ' + f.get('leeftijd'), 'Telefoon: ' + f.get('telefoon'), 'E-mail: ' + f.get('email'), 'Voorkeursles: ' + f.get('les')];
      if (f.get('opmerking')) regels.push('Opmerking: ' + f.get('opmerking'));
      var tekst = regels.join('\n');
      if (via === 'mail') location.href = 'mailto:info@fidangym.com?subject=' + encodeURIComponent('Proefles aanvragen: ' + f.get('naam')) + '&body=' + encodeURIComponent(tekst);
      else window.open('https://wa.me/31624936498?text=' + encodeURIComponent(tekst), '_blank', 'noopener');
    });
  }

  /* WhatsApp-knop op mobiel pas na de hero */
  var markeer = function () { document.body.classList.toggle('gescrold', window.scrollY > 480); };
  window.addEventListener('scroll', markeer, { passive: true }); markeer();

  /* carrousel-pijlen */
  document.querySelectorAll('[data-schuif]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var rij = document.getElementById(knop.dataset.schuif);
      if (!rij) return;
      var kind = rij.children[1] || rij.firstElementChild;
      var stap = kind ? kind.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stap * (+knop.dataset.richting), behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* WhatsApp-widget */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zet = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', String(open)); };
    waKnop.addEventListener('click', function () { zet(waKaart.hidden); });
    document.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) zet(false); });
  }
})();
