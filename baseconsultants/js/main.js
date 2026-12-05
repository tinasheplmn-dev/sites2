/* Base Consultants: site-eigen gedrag bovenop motion.js.
   Alles fail-open: zonder dit script werkt elke link en staat alle inhoud er. */
(function () {
  'use strict';

  /* ---------- Carrousel-knoppen (reviews op mobiel) ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var knoppen = rij.parentElement.querySelector('.carrousel-knoppen');
    if (!knoppen) return;
    var stap = function (r) {
      var kaart = rij.firstElementChild;
      var breedte = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: r * breedte, behavior: 'smooth' });
    };
    var v = knoppen.querySelector('[data-vorige]');
    var n = knoppen.querySelector('[data-volgende]');
    if (v) v.addEventListener('click', function () { stap(-1); });
    if (n) n.addEventListener('click', function () { stap(1); });
  });

  /* ---------- Fundamentmeter: vult per laag die op zijn plek ligt ---------- */
  var fundament = document.querySelector('[data-fundament]');
  if (fundament) {
    var lagen = [].slice.call(fundament.querySelectorAll('.laag'));
    var meters = [].slice.call(fundament.querySelectorAll('.fundament-meter i'));
    var bezig = false;
    var meet = function () {
      bezig = false;
      lagen.forEach(function (laag, k) {
        var r = laag.getBoundingClientRect();
        var vul = Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / (r.height * 0.6)));
        if (meters[k]) meters[k].style.setProperty('--vul', vul.toFixed(3));
      });
    };
    window.addEventListener('scroll', function () { if (!bezig) { bezig = true; requestAnimationFrame(meet); } }, { passive: true });
    meet();
  }

  /* ---------- Kennismakingsformulier ---------- */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var MAIL = 'info@baseconsultants.nl';
    var meld = function (veld, tekst) {
      var wrap = veld.closest('.veld');
      if (!wrap) return;
      var fout = wrap.querySelector('.fout');
      if (!fout) { fout = document.createElement('span'); fout.className = 'fout'; fout.setAttribute('role', 'alert'); wrap.appendChild(fout); }
      fout.textContent = tekst || '';
      fout.hidden = !tekst;
      wrap.classList.toggle('mis', !!tekst);
    };
    form.setAttribute('novalidate', '');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = new FormData(form);
      var goed = true;
      var naam = form.elements.naam, email = form.elements.email, tel = form.elements.telefoon;
      meld(naam, ''); meld(email, ''); meld(tel, '');
      if (!String(d.get('naam') || '').trim()) { meld(naam, 'Vul je naam in, dan weten we wie we spreken.'); goed = false; }
      if (!/^\S+@\S+\.\S+$/.test(String(d.get('email') || ''))) { meld(email, 'Dit e-mailadres lijkt niet te kloppen.'); goed = false; }
      if (String(d.get('telefoon') || '').replace(/\D/g, '').length < 9) { meld(tel, 'Vul een telefoonnummer in van minimaal tien cijfers.'); goed = false; }
      var onderwerp = d.get('onderwerp');
      var keuzeFout = form.querySelector('[data-keuze-fout]');
      if (!onderwerp) { if (keuzeFout) keuzeFout.hidden = false; goed = false; } else if (keuzeFout) keuzeFout.hidden = true;
      if (!goed) { var eerste = form.querySelector('.mis input, .mis textarea'); if (eerste) eerste.focus(); return; }

      var gegevens = { naam: d.get('naam'), email: d.get('email'), telefoon: d.get('telefoon'), onderwerp: onderwerp, bericht: d.get('bericht') || '' };
      var knop = form.querySelector('button[type="submit"]');
      if (knop) { knop.disabled = true; knop.dataset.tekst = knop.innerHTML; knop.textContent = 'Even geduld...'; }

      var klaar = function () {
        form.hidden = true;
        var bev = document.querySelector('[data-bevestiging]');
        if (bev) { bev.hidden = false; bev.querySelector('[data-naam]').textContent = String(gegevens.naam).split(' ')[0]; bev.focus(); }
      };
      var viaMail = function () {
        var tekst = 'Naam: ' + gegevens.naam + '\nE-mail: ' + gegevens.email + '\nTelefoon: ' + gegevens.telefoon + '\nOnderwerp: ' + gegevens.onderwerp + '\n\n' + gegevens.bericht;
        window.location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent('Kennismaking: ' + gegevens.onderwerp) + '&body=' + encodeURIComponent(tekst);
        klaar();
      };
      fetch('/api/kennismaking', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(gegevens) })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(r); })
        .then(function (j) { if (j && j.ok) klaar(); else viaMail(); })
        .catch(viaMail)
        .finally(function () { if (knop) { knop.disabled = false; knop.innerHTML = knop.dataset.tekst; } });
    });

    /* onderwerp voorselecteren via ?onderwerp= in de link */
    var vraag = new URLSearchParams(location.search).get('onderwerp');
    if (vraag) {
      var keuze = form.querySelector('input[name="onderwerp"][value^="' + vraag + '"]');
      if (keuze) keuze.checked = true;
    }
  }
})();
