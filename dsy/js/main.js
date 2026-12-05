/* DSY: site-eigen gedrag bovenop motion.js. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* jaartal in de voet */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* sluitknop in het mobiele menu: laat motion.js het menu sluiten */
  var sluitknop = document.querySelector('[data-menusluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluitknop && menuknop) {
    sluitknop.addEventListener('click', function () {
      if (menuknop.getAttribute('aria-expanded') === 'true') menuknop.click();
      menuknop.focus();
    });
  }

  /* lussen in de hero: bij minder beweging stil op de poster, en
     buiten beeld gepauzeerd zodat ze geen batterij kosten */
  var lussen = [].slice.call(document.querySelectorAll('video[autoplay]'));
  if (kalm) {
    lussen.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });
  } else if ('IntersectionObserver' in window) {
    var lusKijker = new IntersectionObserver(function (items) {
      items.forEach(function (it) {
        var v = it.target;
        if (it.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.05 });
    lussen.forEach(function (v) { lusKijker.observe(v); });
  }

  /* carrousel-pijlen (reviews op mobiel) */
  document.querySelectorAll('[data-blader]').forEach(function (knop) {
    knop.addEventListener('click', function () {
      var sectie = knop.closest('section');
      var rij = sectie && sectie.querySelector('[data-carrousel]');
      if (!rij) return;
      var kaart = rij.querySelector('.review');
      var stap = kaart ? kaart.getBoundingClientRect().width + 16 : rij.clientWidth * 0.8;
      rij.scrollBy({ left: stap * Number(knop.dataset.blader), behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* reels op de werkpagina: tik om af te spelen met geluid, maar één tegelijk */
  var reels = [].slice.call(document.querySelectorAll('[data-reel]'));
  function stopAndere(huidige) {
    reels.forEach(function (r) {
      var v = r.querySelector('video');
      if (r !== huidige && v && !v.paused) { v.pause(); }
    });
  }
  reels.forEach(function (reel) {
    var video = reel.querySelector('video');
    var knop = reel.querySelector('.speel');
    if (!video || !knop) return;
    knop.addEventListener('click', function () {
      stopAndere(reel);
      video.controls = true;
      video.muted = false;
      reel.classList.add('speelt');
      var p = video.play();
      if (p && p.catch) p.catch(function () { video.muted = true; video.play(); });
    });
    video.addEventListener('play', function () { stopAndere(reel); reel.classList.add('speelt'); });
  });

  /* aanvraagformulier: naar /api/aanvraag; lukt dat niet, dan de mail
     met alles ingevuld, zodat er nooit een aanvraag verloren gaat */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var bevestiging = document.querySelector('[data-bevestiging]');
    var meldFout = function (veld, tekst) {
      var wrap = veld.closest('.veld');
      if (!wrap) return;
      wrap.classList.toggle('mis', !!tekst);
      var f = wrap.querySelector('.fout');
      if (!f) { f = document.createElement('p'); f.className = 'fout'; f.id = veld.id + '-fout'; wrap.appendChild(f); }
      f.textContent = tekst || '';
      f.hidden = !tekst;
      if (tekst) veld.setAttribute('aria-describedby', f.id); else veld.removeAttribute('aria-describedby');
    };
    var controleer = function (stil) {
      var ok = true, eerste = null;
      var regels = {
        naam: function (v) { return v.trim().length > 1 ? '' : 'Vul je naam in.'; },
        email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'Vul een geldig e-mailadres in, bijvoorbeeld naam@bedrijf.nl.'; },
        telefoon: function (v) { return v.replace(/[^0-9]/g, '').length >= 9 ? '' : 'Vul je telefoonnummer in, zodat Daisy je kan bellen.'; },
        bericht: function (v) { return v.trim().length > 4 ? '' : 'Vertel in een paar woorden waar je hulp bij zoekt.'; },
      };
      Object.keys(regels).forEach(function (naam) {
        var veld = form.elements[naam];
        if (!veld) return;
        var fout = regels[naam](veld.value);
        meldFout(veld, fout);
        if (fout) { ok = false; if (!eerste) eerste = veld; }
      });
      if (eerste && !stil) eerste.focus();
      return ok;
    };
    var gegevens = function () {
      var keuzes = [].slice.call(form.querySelectorAll('input[name="hulp"]:checked')).map(function (i) { return i.value; });
      return {
        naam: form.elements.naam.value.trim(),
        email: form.elements.email.value.trim(),
        telefoon: form.elements.telefoon.value.trim(),
        bedrijf: form.elements.bedrijf ? form.elements.bedrijf.value.trim() : '',
        hulp: keuzes,
        bericht: form.elements.bericht.value.trim(),
      };
    };
    var naarMail = function (d) {
      var tekst = 'Hoi Daisy,\n\n' + d.bericht + '\n\n' +
        (d.hulp.length ? 'Ik zoek hulp bij: ' + d.hulp.join(', ') + '\n' : '') +
        'Naam: ' + d.naam + '\n' + (d.bedrijf ? 'Bedrijf: ' + d.bedrijf + '\n' : '') +
        'Telefoon: ' + d.telefoon + '\nE-mail: ' + d.email + '\n';
      window.location.href = 'mailto:info@social-media-leads.nl?subject=' + encodeURIComponent('Kennismaking via dsy.nl') + '&body=' + encodeURIComponent(tekst);
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!controleer()) return;
      var d = gegevens();
      var knop = form.querySelector('button[type="submit"]');
      if (knop) { knop.disabled = true; knop.dataset.tekst = knop.textContent; knop.textContent = 'Versturen...'; }
      var klaar = function () {
        form.hidden = true;
        if (bevestiging) {
          var naamEl = bevestiging.querySelector('[data-naam]');
          if (naamEl) naamEl.textContent = d.naam.split(' ')[0];
          bevestiging.hidden = false;
          bevestiging.setAttribute('tabindex', '-1');
          bevestiging.focus();
        }
      };
      var mislukt = function () {
        if (knop) { knop.disabled = false; knop.textContent = knop.dataset.tekst; }
        naarMail(d);
      };
      if (!window.fetch) { mislukt(); return; }
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) })
        .then(function (r) { return r.ok ? r.json() : Promise.reject(); })
        .then(function (antw) { if (antw && antw.ok) klaar(); else mislukt(); })
        .catch(mislukt);
    });
    form.querySelectorAll('input, textarea').forEach(function (veld) {
      veld.addEventListener('blur', function () {
        var wrap = veld.closest('.veld');
        if (wrap && wrap.classList.contains('mis')) controleer(true);
      });
    });
  }
})();
