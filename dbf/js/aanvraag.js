/* Den Bosch Fashion: aanvraagformulier met foto's, powered by Mettafel.
   Zonder JavaScript post het formulier gewoon naar /api/aanvraag en geeft
   de server een nette HTML-bevestiging terug. Met JavaScript: voorvertoning
   van de foto's, foutmeldingen bij het veld, versturen zonder herladen en
   een bevestigingsscherm met aanvraagnummer. */
(function () {
  'use strict';

  var MAX_BESTANDEN = 3;
  var MAX_BYTES = 15 * 1024 * 1024;
  var TOEGESTAAN = /\.(jpe?g|png|webp|heic|heif)$/i;

  function mb(n) { return (n / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB'; }

  document.querySelectorAll('[data-aanvraag]').forEach(function (form) {
    var zone = form.querySelector('[data-fotozone]');
    var invoer = form.querySelector('input[type="file"]');
    var lijst = form.querySelector('[data-fotovoorbeeld]');
    var fotoFout = form.querySelector('[data-fotofout]');
    var knopMeer = form.querySelector('[data-fotomeer]');
    var algemeen = form.querySelector('[data-algemenefout]');
    var verzendknop = form.querySelector('button[type="submit"]');
    var klaar = form.parentNode.querySelector('[data-aanvraag-klaar]');
    var bestanden = [];

    /* ---------- foto's kiezen ---------- */
    function toonFotoFout(tekst) {
      if (!fotoFout) return;
      fotoFout.textContent = tekst || '';
      fotoFout.style.display = tekst ? 'block' : 'none';
    }

    function voegToe(nieuwe) {
      var melding = '';
      [].slice.call(nieuwe).forEach(function (b) {
        if (bestanden.length >= MAX_BESTANDEN) { melding = 'Je kunt maximaal drie foto’s meesturen.'; return; }
        if (!TOEGESTAAN.test(b.name) && !/^image\//.test(b.type)) { melding = 'Alleen foto’s (jpg, png, webp of heic) kunnen mee.'; return; }
        var totaal = bestanden.reduce(function (s, x) { return s + x.size; }, 0) + b.size;
        if (totaal > MAX_BYTES) { melding = 'Samen mogen de foto’s niet groter zijn dan 15 MB (nu ' + mb(totaal) + ').'; return; }
        bestanden.push(b);
      });
      toonFotoFout(melding);
      teken();
    }

    function teken() {
      if (!lijst) return;
      lijst.innerHTML = '';
      bestanden.forEach(function (b, i) {
        var li = document.createElement('li');
        var kanTonen = /^image\/(jpeg|png|webp|gif)$/.test(b.type);
        if (kanTonen && window.URL && URL.createObjectURL) {
          var img = document.createElement('img');
          img.alt = 'Voorvertoning van ' + b.name;
          img.src = URL.createObjectURL(b);
          img.onload = function () { URL.revokeObjectURL(img.src); };
          li.appendChild(img);
        } else {
          var naam = document.createElement('span');
          naam.textContent = b.name + ' (' + mb(b.size) + ')';
          li.appendChild(naam);
        }
        var weg = document.createElement('button');
        weg.type = 'button';
        weg.setAttribute('aria-label', 'Verwijder ' + b.name);
        weg.textContent = '×';
        weg.addEventListener('click', function () {
          bestanden.splice(i, 1);
          toonFotoFout('');
          teken();
        });
        li.appendChild(weg);
        lijst.appendChild(li);
      });
      if (zone) zone.classList.toggle('gevuld', bestanden.length > 0);
      if (knopMeer) knopMeer.hidden = !(bestanden.length > 0 && bestanden.length < MAX_BESTANDEN);
    }

    if (invoer) {
      invoer.addEventListener('change', function () {
        voegToe(invoer.files);
        invoer.value = '';
      });
    }
    if (knopMeer && invoer) {
      knopMeer.addEventListener('click', function () { invoer.click(); });
    }
    if (zone) {
      ['dragenter', 'dragover'].forEach(function (t) {
        zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add('sleept'); });
      });
      ['dragleave', 'drop'].forEach(function (t) {
        zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove('sleept'); });
      });
      zone.addEventListener('drop', function (e) {
        if (e.dataTransfer && e.dataTransfer.files) voegToe(e.dataTransfer.files);
      });
    }

    /* ---------- velden controleren, fouten in gewone taal ---------- */
    function veldVan(naam) { return form.querySelector('[name="' + naam + '"]'); }
    function zetFout(naam, tekst) {
      var veld = veldVan(naam);
      if (!veld) return;
      var wrap = veld.closest('.veld');
      var fout = wrap ? wrap.querySelector('.foutje') : null;
      if (wrap) wrap.classList.toggle('fout', !!tekst);
      if (fout) fout.textContent = tekst || '';
      if (tekst) veld.setAttribute('aria-invalid', 'true'); else veld.removeAttribute('aria-invalid');
    }
    function controleer() {
      var goed = true;
      var eerste = null;
      var naam = veldVan('naam');
      var telefoon = veldVan('telefoon');
      var mail = veldVan('email');
      if (naam && naam.value.trim().length < 2) { zetFout('naam', 'Vul je naam in, dan weten we wie we terugbellen.'); goed = false; eerste = eerste || naam; } else zetFout('naam', '');
      if (telefoon) {
        var cijfers = telefoon.value.replace(/\D/g, '');
        if (cijfers.length < 9) { zetFout('telefoon', 'Vul een telefoonnummer in waarop we je kunnen bereiken.'); goed = false; eerste = eerste || telefoon; }
        else zetFout('telefoon', '');
      }
      if (mail && mail.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail.value.trim())) {
        zetFout('email', 'Dit e-mailadres klopt niet helemaal. Controleer even.'); goed = false; eerste = eerste || mail;
      } else zetFout('email', '');
      if (eerste) eerste.focus();
      return goed;
    }
    ['naam', 'telefoon', 'email'].forEach(function (n) {
      var v = veldVan(n);
      if (v) v.addEventListener('input', function () { zetFout(n, ''); });
    });

    /* ---------- versturen ---------- */
    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.FormData) return; /* zonder fetch: gewone formulierpost */
      e.preventDefault();
      if (algemeen) algemeen.classList.remove('zichtbaar');
      if (!controleer()) return;

      var data = new FormData();
      [].slice.call(form.elements).forEach(function (el) {
        if (!el.name || el.type === 'file' || el.type === 'submit') return;
        data.append(el.name, el.value);
      });
      bestanden.forEach(function (b) { data.append('foto', b, b.name); });

      var oudeTekst = verzendknop ? verzendknop.innerHTML : '';
      if (verzendknop) { verzendknop.disabled = true; verzendknop.textContent = 'Bezig met versturen...'; }

      fetch(form.getAttribute('action') || '/api/aanvraag', {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' },
      }).then(function (r) {
        return r.json().then(function (j) { return { status: r.status, body: j }; });
      }).then(function (uit) {
        if (verzendknop) { verzendknop.disabled = false; verzendknop.innerHTML = oudeTekst; }
        if (uit.body && uit.body.ok) {
          if (klaar) {
            var nr = klaar.querySelector('[data-nummer]');
            if (nr) nr.textContent = uit.body.id;
            var aantal = klaar.querySelector('[data-aantalfotos]');
            if (aantal) aantal.textContent = bestanden.length ? (bestanden.length === 1 ? 'je foto' : 'je ' + bestanden.length + ' foto’s') : 'je aanvraag';
            form.hidden = true;
            klaar.hidden = false;
            klaar.setAttribute('tabindex', '-1');
            klaar.focus();
            if (klaar.scrollIntoView) klaar.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            form.reset();
          }
          return;
        }
        var mist = (uit.body && uit.body.mist) || [];
        if (mist.indexOf('naam') !== -1) zetFout('naam', 'Vul je naam in, dan weten we wie we terugbellen.');
        if (mist.indexOf('telefoon') !== -1) zetFout('telefoon', 'Vul een telefoonnummer in waarop we je kunnen bereiken.');
        if (algemeen) {
          algemeen.textContent = (uit.body && uit.body.fout && !mist.length) ? uit.body.fout : 'Er ontbreekt nog iets. Kijk de velden hierboven even na.';
          algemeen.classList.add('zichtbaar');
        }
      }).catch(function () {
        if (verzendknop) { verzendknop.disabled = false; verzendknop.innerHTML = oudeTekst; }
        if (algemeen) {
          algemeen.textContent = 'Versturen lukte niet. Probeer het nog eens, of bel ons op 073 785 91 41.';
          algemeen.classList.add('zichtbaar');
        }
      });
    });
  });
})();
