/* Remy Bonjasky: site-eigen interacties bovenop motion.js.
   - hero: Remy in drie rollen, crossfade om de 6 seconden, knoppen rechtsonder
   - filmstroken die tegen elkaar in schuiven op scroll
   - video's: klik laadt de YouTube-speler (fail-open: de link gaat naar YouTube)
   - aanvraagformulier (boeken en contact) */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- hero in drie rollen ---- */
  var dias = [].slice.call(document.querySelectorAll('[data-dia]'));
  var rollen = [].slice.call(document.querySelectorAll('[data-rol]'));
  if (dias.length > 1) {
    var i = 0, timer = null;
    var toon = function (n) {
      i = (n + dias.length) % dias.length;
      dias.forEach(function (d, k) { d.classList.toggle('aan', k === i); });
      rollen.forEach(function (r, k) { r.setAttribute('aria-current', String(k === i)); });
    };
    var start = function () { if (kalm) return; clearInterval(timer); timer = setInterval(function () { toon(i + 1); }, 6000); };
    rollen.forEach(function (r, k) { r.addEventListener('click', function () { toon(k); start(); }); });
    toon(0); start();
    document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(timer); else start(); });
  }

  /* ---- filmstroken ---- */
  var stroken = document.querySelectorAll('[data-strook]');
  if (stroken.length && !kalm) {
    var schuif = function () {
      var vh = window.innerHeight;
      stroken.forEach(function (s, idx) {
        var r = s.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var p = (vh - r.top) / (vh + r.height);
        var dir = idx % 2 ? 1 : -1;
        var amp = Math.min(260, Math.max(0, s.scrollWidth - window.innerWidth + 80));
        s.style.transform = 'translateX(' + (dir * (p - 0.5) * amp).toFixed(1) + 'px)';
      });
    };
    var bezig = false;
    window.addEventListener('scroll', function () { if (bezig) return; bezig = true; requestAnimationFrame(function () { bezig = false; schuif(); }); }, { passive: true });
    window.addEventListener('resize', schuif);
    schuif();
  }

  /* ---- video's ---- */
  document.querySelectorAll('[data-video]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var id = a.dataset.video;
      var fr = document.createElement('iframe');
      fr.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0';
      fr.title = a.querySelector('.titel') ? a.querySelector('.titel').textContent : 'Video';
      fr.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture';
      fr.allowFullscreen = true;
      a.innerHTML = ''; a.appendChild(fr);
    });
  });

  /* ---- aanvraagformulier ---- */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var bevestiging = document.querySelector('[data-bevestiging]');
    var zetFout = function (veld, tekst) {
      var wrap = veld.closest('.veld'); if (!wrap) return;
      wrap.classList.toggle('ongeldig', !!tekst);
      var f = wrap.querySelector('.fout');
      if (!f) { f = document.createElement('div'); f.className = 'fout'; wrap.appendChild(f); }
      f.textContent = tekst || ''; f.hidden = !tekst;
    };
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      var naam = form.elements.naam, tel = form.elements.telefoon, mail = form.elements.email, bericht = form.elements.bericht;
      if (!naam.value.trim()) { zetFout(naam, 'Vul je naam in.'); ok = false; } else zetFout(naam, '');
      if (!/^[+\d][\d\s\-()]{7,}$/.test(tel.value.trim())) { zetFout(tel, 'Dit nummer lijkt niet te kloppen.'); ok = false; } else zetFout(tel, '');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail.value.trim())) { zetFout(mail, 'Vul een geldig e-mailadres in.'); ok = false; } else zetFout(mail, '');
      if (bericht && !bericht.value.trim()) { zetFout(bericht, 'Vertel kort waar het over gaat.'); ok = false; } else if (bericht) zetFout(bericht, '');
      if (!ok) return;
      var knop = form.querySelector('button[type="submit"]'); var label = knop.textContent;
      knop.disabled = true; knop.textContent = 'Versturen...';
      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      fetch(form.getAttribute('action'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j.ok) throw new Error(j.fout || 'mislukt');
          form.hidden = true;
          if (bevestiging) {
            bevestiging.hidden = false;
            var nr = bevestiging.querySelector('[data-nummer]'); if (nr) nr.textContent = j.id;
            var vn = bevestiging.querySelector('[data-voornaam]'); if (vn) vn.textContent = naam.value.trim().split(' ')[0];
            bevestiging.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        })
        .catch(function () {
          knop.disabled = false; knop.textContent = label;
          var f = form.querySelector('[data-formfout]'); if (f) f.hidden = false;
        });
    });
  }
})();
