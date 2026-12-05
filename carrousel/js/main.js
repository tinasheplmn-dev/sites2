/* main.js: de Carrousel-eigen dingen. Alles fail-open: zonder JavaScript
   staat er een complete pagina (de draaimolen is dan een stilstaande ring,
   de statuschip toont de vaste tijden). */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu sluiten met de knop in het menu ---------- */
  var sluitKnop = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitKnop && menuKnop) sluitKnop.addEventListener('click', function () { menuKnop.click(); });

  /* ---------- live openstatus ----------
     Open vrijdag en zaterdag vanaf 23.00. De eindtijd is niet officieel;
     tot 04.00 tonen we "nu open". */
  var chip = document.querySelector('[data-status]');
  if (chip) {
    var nu = new Date();
    var dag = nu.getDay();            // 0 zo, 5 vr, 6 za
    var uur = nu.getHours();
    var tekst, open = false;
    var nachtNa = (dag === 6 || dag === 0) && uur < 4;   // na middernacht van vr of za
    if (((dag === 5 || dag === 6) && uur >= 23) || nachtNa) { tekst = 'Nu open, kom erbij'; open = true; }
    else if (dag === 5 || dag === 6) tekst = 'Vanavond open vanaf 23.00';
    else if (dag === 4) tekst = 'Morgen open vanaf 23.00';
    else tekst = 'Vrijdag weer open vanaf 23.00';
    chip.querySelector('[data-status-tekst]').textContent = tekst;
    if (open) chip.querySelector('.lamp').classList.add('open');
  }

  /* ---------- de draaimolen ----------
     Draait vanzelf langzaam, reageert op slepen, pijlen en toetsen.
     Bij minder beweging: alleen draaien op de knoppen. */
  var molen = document.querySelector('[data-molen]');
  if (molen) {
    var ring = molen.querySelector('.ring3d');
    var kaarten = ring.querySelectorAll('figure');
    var n = kaarten.length;
    var stapHoek = 360 / n;
    ring.style.setProperty('--stap-hoek', stapHoek + 'deg');
    kaarten.forEach(function (k, i) { k.style.setProperty('--i', i); });
    var hoek = 0, doel = 0, snelheid = kalm ? 0 : -0.06, sleept = false, startX = 0, startHoek = 0, pauze = 0;
    var inBeeld = true;
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { inBeeld = e[0].isIntersecting; }).observe(molen);
    }
    function teken() {
      if (inBeeld) {
        if (!sleept) {
          if (pauze > 0) pauze--; else doel += snelheid;
          hoek += (doel - hoek) * 0.08;
        }
        ring.style.setProperty('--hoek', hoek + 'deg');
      }
      requestAnimationFrame(teken);
    }
    requestAnimationFrame(teken);
    function draai(richting) { doel = Math.round((doel + richting * stapHoek) / stapHoek) * stapHoek; pauze = 180; }
    document.querySelectorAll('[data-molen-vorige]').forEach(function (b) { b.addEventListener('click', function () { draai(1); }); });
    document.querySelectorAll('[data-molen-volgende]').forEach(function (b) { b.addEventListener('click', function () { draai(-1); }); });
    molen.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { draai(1); e.preventDefault(); }
      if (e.key === 'ArrowRight') { draai(-1); e.preventDefault(); }
    });
    molen.addEventListener('pointerdown', function (e) {
      sleept = true; startX = e.clientX; startHoek = hoek; molen.setPointerCapture(e.pointerId);
    });
    molen.addEventListener('pointermove', function (e) {
      if (!sleept) return;
      hoek = startHoek + (e.clientX - startX) * 0.25; doel = hoek;
    });
    var los = function () { if (sleept) { sleept = false; pauze = 120; } };
    molen.addEventListener('pointerup', los);
    molen.addEventListener('pointercancel', los);
  }

  /* ---------- aanvraagformulier (verhuur) ----------
     Verstuurt naar de eigen backend (/api/aanvraag, powered by Mettafel).
     Lukt dat niet, dan staat er een mailknop met alles al ingevuld. */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var verplicht = { naam: 'Vul je naam in.', telefoon: 'Vul een telefoonnummer in, zodat we je kunnen bellen.', datum: 'Kies een datum, ook als die nog niet vaststaat.' };
    function toonFout(naam, bericht) {
      var veld = form.querySelector('[name="' + naam + '"]').closest('.veld');
      var p = veld.querySelector('.fout');
      veld.classList.toggle('mis', !!bericht);
      if (!p) { p = document.createElement('p'); p.className = 'fout'; p.setAttribute('role', 'alert'); veld.appendChild(p); }
      p.textContent = bericht || '';
      p.hidden = !bericht;
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var data = {};
      new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
      var eersteFout = null;
      Object.keys(verplicht).forEach(function (k) {
        var mist = !data[k];
        if (k === 'telefoon' && data[k] && data[k].replace(/\D/g, '').length < 9) mist = true;
        toonFout(k, mist ? verplicht[k] : '');
        if (mist && !eersteFout) eersteFout = k;
      });
      if (eersteFout) { form.querySelector('[name="' + eersteFout + '"]').focus(); return; }
      var knop = form.querySelector('button[type="submit"]');
      knop.disabled = true; knop.firstChild.textContent = 'Even geduld ';
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout || 'mislukt');
          form.hidden = true;
          var bev = document.querySelector('[data-bevestiging]');
          bev.querySelector('[data-nummer]').textContent = j.id || '';
          bev.hidden = false;
          bev.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'center' });
        })
        .catch(function () {
          knop.disabled = false; knop.firstChild.textContent = 'Verstuur je aanvraag ';
          var onderwerp = encodeURIComponent('Feest in de Carrousel: ' + (data.soort || 'aanvraag'));
          var body = encodeURIComponent(Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n'));
          var reserve = form.querySelector('[data-reserve]');
          reserve.href = 'mailto:info@carrousel-denbosch.nl?subject=' + onderwerp + '&body=' + body;
          reserve.closest('p').hidden = false;
        });
    });
  }
})();
