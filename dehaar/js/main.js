/* Golfclub De Haar: site-eigen interactie. Fail-open: zonder JS staan alle inhoud, holes en links er gewoon. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var nu = new Date();
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var dagnamen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];

  /* ---------- menu: eigen sluitknop ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- greenfeedagen: maandag t/m donderdag ---------- */
  function volgendeSpeeldag(d) {
    var v = new Date(d); v.setDate(v.getDate() + 1);
    while (v.getDay() === 0 || v.getDay() > 4) v.setDate(v.getDate() + 1);
    return v;
  }
  function toetsDatum(input, hint) {
    if (!input.value) { if (hint) hint.textContent = ''; return true; }
    var p = input.value.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]);
    var ok = d.getDay() >= 1 && d.getDay() <= 4;
    if (hint) hint.textContent = ok ? '' : 'Greenfeespelers zijn welkom van maandag tot en met donderdag. Op ' + dagnamen[d.getDay()] + ' spelen alleen leden en introducés.';
    return ok;
  }

  /* ---------- aanvraagwidget in de hero: stuurt door naar het volledige formulier ---------- */
  document.querySelectorAll('[data-aanvraag]').forEach(function (form) {
    var datum = form.querySelector('input[type="date"]'), hint = form.querySelector('[data-hint]');
    if (datum) { datum.min = iso(volgendeSpeeldag(new Date(nu.getTime() - 864e5))); if (!datum.value) datum.value = iso(volgendeSpeeldag(nu)); datum.addEventListener('change', function () { toetsDatum(datum, hint); }); }
    form.addEventListener('submit', function (e) {
      if (datum && !toetsDatum(datum, hint)) { e.preventDefault(); datum.focus(); }
    });
  });

  /* ---------- volledig aanvraagformulier vooraf invullen vanuit de widget ---------- */
  var q = new URLSearchParams(location.search);
  var volledig = document.querySelector('[data-formulier="starttijd"]');
  if (volledig) {
    var fd = volledig.querySelector('input[name="datum"]'), fh = volledig.querySelector('[data-hint]');
    if (fd) { fd.min = iso(nu); fd.value = q.get('datum') || iso(volgendeSpeeldag(nu)); fd.addEventListener('change', function () { toetsDatum(fd, fh); }); toetsDatum(fd, fh); }
    ['spelers', 'dagdeel'].forEach(function (n) { var w = q.get(n); if (!w) return; var r = volledig.querySelector('input[name="' + n + '"][value="' + w + '"]'); if (r) r.checked = true; });
    var regels = volledig.querySelectorAll('[data-speler]');
    var toonSpelers = function () { var c = volledig.querySelector('input[name="spelers"]:checked'), n = c ? +c.value : 2; regels.forEach(function (r, i) { r.hidden = i >= n; r.querySelectorAll('input').forEach(function (inp) { inp.disabled = i >= n; }); }); };
    volledig.querySelectorAll('input[name="spelers"]').forEach(function (r) { r.addEventListener('change', toonSpelers); });
    toonSpelers();
  }

  /* ---------- signatuur: vier landschappen in het schild ---------- */
  var hoofdstukken = [].slice.call(document.querySelectorAll('[data-landschap]'));
  var beelden = [].slice.call(document.querySelectorAll('[data-ls-beeld]'));
  var strepen = [].slice.call(document.querySelectorAll('[data-ls-streep]'));
  if (hoofdstukken.length && beelden.length) {
    var actief = -1;
    var zet = function (i) {
      if (i === actief) return; actief = i;
      beelden.forEach(function (b, j) { b.classList.toggle('aan', j === i); });
      strepen.forEach(function (s, j) { s.classList.toggle('aan', j <= i); });
    };
    var kies = function () {
      var vh = window.innerHeight, best = 0;
      hoofdstukken.forEach(function (h, i) { if (h.getBoundingClientRect().top < vh * 0.55) best = i; });
      zet(best);
    };
    var bezig = false;
    window.addEventListener('scroll', function () { if (bezig) return; bezig = true; requestAnimationFrame(function () { bezig = false; kies(); }); }, { passive: true });
    kies();
  }

  /* ---------- baanboekje: tabs springen naar de juiste hole ---------- */
  var holes = document.querySelector('[data-holes]');
  if (holes) {
    var tabs = [].slice.call(document.querySelectorAll('[data-hole-tab]'));
    tabs.forEach(function (t) {
      t.addEventListener('click', function (e) {
        var doel = document.getElementById(t.getAttribute('href').slice(1));
        if (!doel) return; e.preventDefault();
        holes.scrollTo({ left: doel.offsetLeft - holes.offsetLeft, behavior: kalm ? 'auto' : 'smooth' });
        history.replaceState(null, '', t.getAttribute('href'));
      });
    });
    var markeer = function () {
      var x = holes.scrollLeft, w = holes.clientWidth, best = 0;
      [].slice.call(holes.children).forEach(function (h, i) { if (h.offsetLeft - holes.offsetLeft <= x + w * 0.4) best = i; });
      tabs.forEach(function (t, i) { t.classList.toggle('aan', i === best); });
    };
    holes.addEventListener('scroll', function () { requestAnimationFrame(markeer); }, { passive: true });
    markeer();
    if (location.hash && /^#hole-\d+$/.test(location.hash)) { var h = document.querySelector(location.hash); if (h) holes.scrollLeft = h.offsetLeft - holes.offsetLeft; }
  }

  /* ---------- carrousel-pijlen ---------- */
  document.querySelectorAll('[data-car]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = document.getElementById(b.getAttribute('aria-controls'));
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stap * +b.dataset.car, behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* ---------- onderwerp vooraf kiezen ---------- */
  var ow = q.get('onderwerp');
  if (ow) { var r = document.querySelector('[data-onderwerp-keuze="' + ow + '"]'); if (r) r.checked = true; }

  /* ---------- lange lijsten op mobiel dichtklappen (eerste blijft open) ---------- */
  if (window.innerWidth < 640) document.querySelectorAll('[data-mobiel-dicht] details').forEach(function (d, i) { if (i) d.open = false; });

  /* ---------- formulieren (Mettafel-backend, met e-mail als vangnet) ---------- */
  document.querySelectorAll('[data-formulier]').forEach(function (form) {
    var soort = form.dataset.formulier;
    var fout = function (input, tekst) {
      var v = input.closest('.veld'); if (!v) return;
      v.classList.toggle('fout', !!tekst);
      var m = v.querySelector('.foutmelding');
      if (tekst) { if (!m) { m = document.createElement('p'); m.className = 'foutmelding'; v.appendChild(m); } m.textContent = tekst; input.setAttribute('aria-invalid', 'true'); }
      else { if (m) m.remove(); input.removeAttribute('aria-invalid'); }
    };
    var toets = function (i) {
      var w = (i.value || '').trim();
      if (i.disabled) return '';
      if (i.required && !w) return i.dataset.leeg || 'Dit veld hebben we nodig.';
      if (w && i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w)) return 'Dit e-mailadres klopt nog niet.';
      if (w && i.type === 'tel' && w.replace(/\D/g, '').length < 10) return 'Dit nummer lijkt te kort.';
      if (w && i.name && /^hcp/.test(i.name) && parseFloat(w.replace(',', '.')) > 28) return 'Greenfeespelers hebben een handicap van 28 of lager.';
      return '';
    };
    form.addEventListener('focusout', function (e) { if (e.target.matches('input, textarea') && e.target.value) fout(e.target, toets(e.target)); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var eerste = null;
      [].slice.call(form.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]), textarea')).forEach(function (i) { var t = toets(i); fout(i, t); if (t && !eerste) eerste = i; });
      var dd = form.querySelector('input[name="datum"]');
      if (soort === 'starttijd' && dd && !toetsDatum(dd, form.querySelector('[data-hint]')) && !eerste) eerste = dd;
      if (eerste) { eerste.focus(); return; }
      var knop = form.querySelector('[type="submit"]'), meld = form.querySelector('[data-formfout]');
      knop.disabled = true; meld.hidden = true;
      var g = {};
      new FormData(form).forEach(function (v, k) { g[k] = typeof v === 'string' ? v.trim() : v; });
      fetch('/api/' + soort, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(); return j; }); })
        .then(function (j) {
          [].slice.call(form.children).forEach(function (c) { if (!c.matches('[data-verzonden]')) c.hidden = true; });
          var k = form.querySelector('[data-verzonden]'); k.hidden = false;
          var nr = k.querySelector('[data-nummer]'); if (nr) nr.textContent = j.id;
          k.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'center' });
        })
        .catch(function () {
          knop.disabled = false; meld.hidden = false;
          var regels = Object.keys(g).filter(function (k) { return g[k]; }).map(function (k) { return k + ': ' + g[k]; }).join('\n');
          meld.innerHTML = 'Versturen lukte niet. <a class="tekstlink" href="mailto:info@gcdehaar.nl?subject=' + encodeURIComponent(form.dataset.onderwerp || 'Vraag') + '&body=' + encodeURIComponent(regels) + '">Stuur het per e-mail</a> of bel de receptie op <a class="tekstlink" href="tel:+31306772860">030 677 28 60</a>.';
        });
    });
  });
})();
