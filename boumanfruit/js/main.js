/* Bouman Fruit: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var en = document.documentElement.lang === 'en';

  /* menu sluiten met de knop in het menu */
  var sluit = document.querySelector('[data-menusluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); });

  /* partjes-opening: weg na de animatie, zodat hij nooit klikken blokkeert */
  var intro = document.querySelector('.partjes-intro');
  if (intro) setTimeout(function () { intro.remove(); }, 1800);

  /* herkomst: de schijf draait het gekozen partje naar boven, de kaart toont dat land */
  var herkomst = document.querySelector('[data-herkomst]');
  if (herkomst) {
    var segs = [].slice.call(herkomst.querySelectorAll('.seg'));
    var knoppen = [].slice.call(herkomst.querySelectorAll('.land-knop'));
    var panelen = [].slice.call(herkomst.querySelectorAll('[data-land-paneel]'));
    var hoek = 0, huidig = 0, zelfGekozen = false;
    var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var kies = function (i) {
      var doel = -i * (360 / segs.length);
      var verschil = ((doel - hoek) % 360 + 540) % 360 - 180;
      hoek += verschil; huidig = i;
      herkomst.style.setProperty('--draai', hoek + 'deg');
      segs.forEach(function (s, n) { s.classList.toggle('actief', n === i); });
      knoppen.forEach(function (k, n) { k.setAttribute('aria-pressed', String(n === i)); });
      panelen.forEach(function (p, n) { p.classList.toggle('actief', n === i); });
    };
    var gekozen = function (i) { zelfGekozen = true; kies(i); };
    segs.forEach(function (s, i) {
      s.addEventListener('click', function () { gekozen(i); });
      s.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gekozen(i); } });
    });
    knoppen.forEach(function (k, i) { k.addEventListener('click', function () { gekozen(i); }); });
    var inBeeld = false;
    var kijk = function () {
      var r = herkomst.getBoundingClientRect();
      inBeeld = r.top < window.innerHeight * .75 && r.bottom > window.innerHeight * .25;
      if (inBeeld) herkomst.classList.add('gedraaid');
    };
    window.addEventListener('scroll', kijk, { passive: true }); kijk();
    setTimeout(function () { herkomst.classList.add('gedraaid'); }, 6000);
    if (!kalm) setInterval(function () { if (inBeeld && !zelfGekozen && !document.hidden) kies((huidig + 1) % segs.length); }, 5200);
  }

  /* assortiment: kies een soort, het podium wisselt mee */
  var assortiment = document.querySelector('[data-assortiment]');
  if (assortiment) {
    var soorten = [].slice.call(assortiment.querySelectorAll('.soort'));
    var beeld = assortiment.querySelector('[data-podium-beeld]');
    var zet = function (sel, tekst) { var el = assortiment.querySelector(sel); if (el) el.textContent = tekst; };
    var gekozenSoort = 0;
    var toonSoort = function (i) {
      if (i === gekozenSoort) return;
      gekozenSoort = i;
      var b = soorten[i];
      soorten.forEach(function (s, n) { s.classList.toggle('actief', n === i); s.setAttribute('aria-pressed', String(n === i)); });
      beeld.classList.add('wissel');
      setTimeout(function () {
        beeld.src = b.dataset.beeld; beeld.alt = b.dataset.naam;
        zet('[data-podium-naam]', b.dataset.naam); zet('[data-podium-lat]', b.dataset.lat); zet('[data-podium-woord]', b.dataset.naam);
        var tags = assortiment.querySelector('[data-podium-tags]');
        if (tags) tags.innerHTML = b.dataset.tags.split('|').map(function (t) { return '<i>' + t + '</i>'; }).join('');
        requestAnimationFrame(function () { beeld.classList.remove('wissel'); });
      }, 260);
    };
    soorten.forEach(function (s, i) {
      s.addEventListener('click', function () { toonSoort(i); });
      if (window.matchMedia('(hover: hover)').matches) s.addEventListener('mouseenter', function () { toonSoort(i); });
    });
    soorten.forEach(function (s) { var img = new Image(); img.src = s.dataset.beeld; });
  }

  /* review-carrousel op mobiel: pijlen schuiven één kaart */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var sectie = rij.closest('section');
    var stap = function (r) {
      var kaart = rij.firstElementChild;
      var w = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: r * w, behavior: 'smooth' });
    };
    var t = sectie && sectie.querySelector('[data-carrousel-terug]');
    var v = sectie && sectie.querySelector('[data-carrousel-verder]');
    if (t) t.addEventListener('click', function () { stap(-1); });
    if (v) v.addEventListener('click', function () { stap(1); });
  });

  /* lange uitklaplijsten op mobiel dichtklappen, behalve de eerste */
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('[data-mobiel-dicht]').forEach(function (groep) {
      groep.querySelectorAll('details').forEach(function (d, i) { if (i > 0) d.removeAttribute('open'); });
    });
  }

  /* aanvraagformulier: Mettafel-backend, met e-mail als vangnet */
  var form = document.querySelector('[data-formulier]');
  if (form) {
    var melding = form.querySelector('.melding');
    var toon = function (soort, tekst) { melding.hidden = false; melding.className = 'melding ' + soort; melding.textContent = tekst; };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var leeg = [].slice.call(form.querySelectorAll('[required]')).filter(function (el) { return !el.value.trim(); });
      var mail = form.querySelector('[type=email]');
      if (leeg.length) { leeg[0].focus(); return toon('fout', en ? 'Please fill in your name, company and email.' : 'Vul je naam, bedrijf en e-mailadres in.'); }
      if (mail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value)) { mail.focus(); return toon('fout', en ? 'That email address does not look right.' : 'Dat e-mailadres lijkt niet te kloppen.'); }
      var fd = new FormData(form);
      var data = {};
      fd.forEach(function (v, k) { data[k] = data[k] ? data[k] + ', ' + v : v; });
      data.taal = en ? 'en' : 'nl';
      var knop = form.querySelector('[type=submit]');
      knop.disabled = true;
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.ok, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error('mislukt');
          form.querySelectorAll('input:not([type=radio]):not([type=checkbox]), textarea').forEach(function (el) { el.value = ''; });
          toon('ok', en ? 'Thank you. Your request ' + res.j.id + ' has arrived; a buyer will contact you personally.' : 'Dank je. Je aanvraag ' + res.j.id + ' is binnen; een inkoper neemt persoonlijk contact met je op.');
        })
        .catch(function () {
          var onderwerp = (en ? 'Offer request from ' : 'Aanvraag van ') + (data.bedrijf || data.naam);
          var tekst = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n');
          toon('ok', en ? 'Your email program opens with your request filled in. Send it and we will get to work.' : 'Je mailprogramma opent met je aanvraag ingevuld. Verstuur hem en we gaan voor je aan de slag.');
          window.location.href = 'mailto:admin@boumanfruit.com?subject=' + encodeURIComponent(onderwerp) + '&body=' + encodeURIComponent(tekst);
        })
        .then(function () { knop.disabled = false; });
    });
  }
})();
