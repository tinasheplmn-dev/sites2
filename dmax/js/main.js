/* D-Max: site-eigen interactie. Fail-open: zonder JS staat alles er en werken alle links. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu sluiten met de eigen sluitknop ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- hero-video: geen beweging bij reduced motion ---------- */
  var video = document.querySelector('[data-video]');
  if (video && kalm) { video.removeAttribute('autoplay'); video.pause(); }
  if (video && !kalm) { var p = video.play(); if (p && p.catch) p.catch(function () {}); }

  /* ---------- live bereikbaarheid (België, Europe/Brussels) ---------- */
  function nuInBrussel() {
    try {
      var d = new Intl.DateTimeFormat('nl-BE', { timeZone: 'Europe/Brussels', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var o = {}; d.forEach(function (x) { o[x.type] = x.value; });
      var dagen = { zo: 0, ma: 1, di: 2, wo: 3, do: 4, vr: 5, za: 6 };
      return { dag: dagen[o.weekday.replace('.', '').slice(0, 2)], min: parseInt(o.hour, 10) * 60 + parseInt(o.minute, 10) };
    } catch (e) { var n = new Date(); return { dag: n.getDay(), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function blokken(dag) {
    if (dag === 3) return [[420, 1140], [1290, 1380]];
    if (dag === 0) return [[420, 480], [750, 1380]];
    return [[420, 1380]];
  }
  var uur = function (m) { var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? '0' : '') + h + '.' + (mm < 10 ? '0' : '') + mm; };
  function status() {
    var n = nuInBrussel();
    var b = blokken(n.dag);
    for (var i = 0; i < b.length; i++) {
      if (n.min >= b[i][0] && n.min < b[i][1]) return { open: true, tekst: 'Max is nu bereikbaar, tot ' + uur(b[i][1]) };
      if (n.min < b[i][0]) return { open: false, tekst: 'Max is weer bereikbaar om ' + uur(b[i][0]) };
    }
    return { open: false, tekst: 'Morgen vanaf 07.00 weer bereikbaar' };
  }
  var s = status();
  document.querySelectorAll('[data-status]').forEach(function (chip) {
    chip.querySelector('[data-status-tekst]').textContent = s.tekst;
    chip.querySelector('.stip').classList.toggle('uit', !s.open);
  });
  var waStatus = document.querySelector('[data-wa-status]');
  if (waStatus) waStatus.textContent = s.open ? 'Nu bereikbaar' : 'Antwoordt zodra hij kan';
  var tijden = document.querySelector('[data-tijden]');
  if (tijden) { var rij = tijden.querySelector('[data-dag="' + nuInBrussel().dag + '"]'); if (rij) rij.classList.add('vandaag'); }

  /* ---------- routekiezer (tabs) ---------- */
  document.querySelectorAll('[data-route]').forEach(function (blok) {
    var tabs = [].slice.call(blok.querySelectorAll('[role="tab"]'));
    var kies = function (tab, focus) {
      tabs.forEach(function (t) {
        var aan = t === tab;
        t.setAttribute('aria-selected', String(aan));
        t.tabIndex = aan ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !aan;
      });
      if (focus) tab.focus();
    };
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { kies(t); });
      t.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (j === null) return;
        e.preventDefault(); kies(tabs[(j + tabs.length) % tabs.length], true);
      });
    });
  });

  /* ---------- doorsnede ---------- */
  document.querySelectorAll('[data-doorsnede]').forEach(function (ds) {
    var data = JSON.parse(ds.querySelector('#ds-data').textContent);
    var uitleg = ds.querySelector('[data-ds-uitleg]');
    var alle = [].slice.call(ds.querySelectorAll('[data-punt]'));
    var toon = function (i) {
      alle.forEach(function (el) { el.setAttribute('aria-pressed', String(+el.dataset.punt === i)); });
      uitleg.innerHTML = '';
      var h = document.createElement('h3'); h.textContent = data[i].kop;
      var p = document.createElement('p'); p.textContent = data[i].tekst;
      uitleg.appendChild(h); uitleg.appendChild(p);
    };
    alle.forEach(function (el) {
      el.addEventListener('click', function () { toon(+el.dataset.punt); });
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toon(+el.dataset.punt); } });
    });
  });

  /* ---------- realisatiestroken: --sectie-p doorgeven ---------- */
  /* (motion.js zet --sectie-p op de sectie; de stroken erven hem) */

  /* ---------- carrousel-pijlen ---------- */
  document.querySelectorAll('[data-car]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = b.closest('.wrap').querySelector('[data-carrousel]');
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: stap * +b.dataset.car, behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* ---------- na de hero: widget op mobiel tonen ---------- */
  var heroEl = document.querySelector('.hero, .paginakop');
  if (heroEl) {
    var naHero = function () { document.documentElement.classList.toggle('na-hero', heroEl.getBoundingClientRect().bottom < 80); };
    window.addEventListener('scroll', naHero, { passive: true }); naHero();
  } else document.documentElement.classList.add('na-hero');

  /* ---------- WhatsApp-widget ---------- */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zet = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', String(open)); };
    waKnop.addEventListener('click', function () { zet(waKaart.hidden); });
    document.querySelector('[data-wa-sluit]').addEventListener('click', function () { zet(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) zet(false); });
  }

  /* ---------- galerij met lichtbak ---------- */
  var galerij = document.querySelector('[data-galerij]');
  if (galerij) {
    var figs = [].slice.call(galerij.querySelectorAll('figure'));
    var bak, beeld, huidig = 0;
    var toonGroot = function (i) {
      huidig = (i + figs.length) % figs.length;
      beeld.src = figs[huidig].dataset.groot;
      beeld.alt = figs[huidig].querySelector('img').alt;
    };
    var sluit = function () { if (bak) { bak.remove(); bak = null; document.body.style.overflow = ''; } };
    figs.forEach(function (f, i) {
      f.tabIndex = 0; f.setAttribute('role', 'button');
      var open = function () {
        bak = document.createElement('div'); bak.className = 'lichtbak'; bak.setAttribute('role', 'dialog'); bak.setAttribute('aria-label', 'Foto vergroot');
        bak.innerHTML = '<img alt=""><button class="lb-sluit" aria-label="Sluiten"><svg class="icoon"><use href="assets/iconen.svg#i-sluit"/></svg></button><button class="lb-vorige" aria-label="Vorige foto"><svg class="icoon"><use href="assets/iconen.svg#i-pijl-l"/></svg></button><button class="lb-volgende" aria-label="Volgende foto"><svg class="icoon"><use href="assets/iconen.svg#i-pijl"/></svg></button>';
        document.body.appendChild(bak); document.body.style.overflow = 'hidden';
        beeld = bak.querySelector('img'); toonGroot(i);
        bak.querySelector('.lb-sluit').addEventListener('click', sluit);
        bak.querySelector('.lb-vorige').addEventListener('click', function () { toonGroot(huidig - 1); });
        bak.querySelector('.lb-volgende').addEventListener('click', function () { toonGroot(huidig + 1); });
        bak.addEventListener('click', function (e) { if (e.target === bak) sluit(); });
        bak.querySelector('.lb-sluit').focus();
      };
      f.addEventListener('click', open);
      f.addEventListener('keydown', function (e) { if (e.key === 'Enter') open(); });
    });
    document.addEventListener('keydown', function (e) {
      if (!bak) return;
      if (e.key === 'Escape') sluit();
      if (e.key === 'ArrowRight') toonGroot(huidig + 1);
      if (e.key === 'ArrowLeft') toonGroot(huidig - 1);
    });
  }

  /* ---------- FAQ op mobiel dichtklappen (behalve de eerste) ---------- */
  if (window.innerWidth < 640) document.querySelectorAll('.faq details').forEach(function (d, i) { if (i) d.open = false; });

  /* ---------- offerteformulier ---------- */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var q = new URLSearchParams(location.search);
    if (q.get('route')) { var r = form.querySelector('[data-route-keuze="' + q.get('route') + '"]'); if (r) r.checked = true; }
    if (q.get('pakket')) form.bericht.value = 'Interesse in het zelfbouwpakket ' + q.get('pakket') + '. ';
    var fout = function (input, tekst) {
      var v = input.closest('.veld'); v.classList.toggle('fout', !!tekst);
      var m = v.querySelector('.foutmelding');
      if (tekst) { if (!m) { m = document.createElement('p'); m.className = 'foutmelding'; v.appendChild(m); } m.textContent = tekst; input.setAttribute('aria-invalid', 'true'); }
      else { if (m) m.remove(); input.removeAttribute('aria-invalid'); }
    };
    var toets = function (i) {
      var w = i.value.trim();
      if (i.required && !w) return i.name === 'naam' ? 'Vul je naam in.' : 'Vul je telefoon- of gsm-nummer in.';
      if (w && i.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(w)) return 'Dit e-mailadres klopt nog niet.';
      if (w && i.type === 'tel' && w.replace(/\D/g, '').length < 9) return 'Dit nummer lijkt te kort.';
      return '';
    };
    form.addEventListener('focusout', function (e) { if (e.target.matches('input') && e.target.value) fout(e.target, toets(e.target)); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var eerste = null;
      [form.naam, form.telefoon, form.email].forEach(function (i) { var t = toets(i); fout(i, t); if (t && !eerste) eerste = i; });
      if (eerste) { eerste.focus(); return; }
      var knop = form.querySelector('[type="submit"]'), meld = form.querySelector('[data-formfout]');
      knop.disabled = true; meld.hidden = true;
      var keuze = form.querySelector('input[name="route"]:checked');
      var g = { naam: form.naam.value.trim(), telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), gemeente: form.gemeente.value.trim(), route: keuze ? keuze.value : '', bericht: form.bericht.value.trim() };
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(); return j; }); })
        .then(function (j) {
          [].slice.call(form.children).forEach(function (c) { if (!c.matches('[data-klaar]')) c.hidden = true; });
          var k = form.querySelector('[data-klaar]'); k.hidden = false;
          k.querySelector('[data-klaar-tekst]').textContent = 'Je aanvraag (' + j.id + ') is binnen. Max neemt contact met je op om een kennismaking te plannen.';
          k.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'center' });
        })
        .catch(function () {
          knop.disabled = false; meld.hidden = false;
          var tekst = 'Hallo Max, ik ben ' + g.naam + ' (' + g.telefoon + '). ' + (g.gemeente ? 'Gemeente: ' + g.gemeente + '. ' : '') + g.bericht;
          meld.innerHTML = 'Versturen lukte niet. <a class="tekstlink" href="https://wa.me/32495790892?text=' + encodeURIComponent(tekst) + '">Stuur je aanvraag via WhatsApp</a> of bel <a class="tekstlink" href="tel:+32495790892">0495 79 08 92</a>.';
        });
    });
  }
})();
