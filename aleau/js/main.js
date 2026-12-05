/* A L'eau: site-eigen interactie. Fail-open: zonder JS staat alles er en werken alle links. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- menu sluiten met de eigen sluitknop ---------- */
  var sluitMenu = document.querySelector('[data-menusluit]');
  var menuKnop = document.querySelector('[data-menuknop]');
  if (sluitMenu && menuKnop) sluitMenu.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });
  document.querySelectorAll('[data-menu] nav a').forEach(function (a) { a.addEventListener('click', function () { if (menuKnop && menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); }); });

  /* ---------- na de hero: WhatsApp-knop op mobiel tonen ---------- */
  var heroEl = document.querySelector('[data-hero]');
  var naHero = function () { document.documentElement.classList.toggle('na-hero', !heroEl || heroEl.getBoundingClientRect().bottom < 80); };
  window.addEventListener('scroll', naHero, { passive: true }); naHero();

  /* ---------- lekzoeker: scan volgt het scrollen ---------- */
  var lz = document.querySelector('[data-lekzoeker]');
  if (lz) {
    var punten = [].slice.call(lz.querySelectorAll('[data-punt]'));
    var stappen = [].slice.call(lz.querySelectorAll('[data-stap]'));
    var scan = lz.querySelector('[data-scan]'), ring = lz.querySelector('[data-scanring]');
    var status = lz.querySelector('[data-status]'), sTekst = lz.querySelector('[data-status-tekst]'), sTeller = lz.querySelector('[data-status-teller]');
    var coord = punten.map(function (g) { var c = g.querySelector('.kern'); return [c.getAttribute('cx'), c.getAttribute('cy')]; });
    var namen = punten.map(function (g) { return g.querySelector('text').textContent.toLowerCase(); });
    var laatste = -2;
    var zet = function (n) {
      if (n === laatste) return; laatste = n;
      /* n = aantal nagekeken punten (0..6); bij 6 is het lek gevonden */
      punten.forEach(function (g, i) { g.classList.toggle('ok', i < n && i < punten.length - 1); g.classList.toggle('lek', n >= punten.length && i === punten.length - 1); });
      var doel = Math.min(n, punten.length - 1);
      scan.setAttribute('cx', coord[doel][0]); scan.setAttribute('cy', coord[doel][1]);
      ring.setAttribute('cx', coord[doel][0]); ring.setAttribute('cy', coord[doel][1]);
      var stap = n === 0 ? 0 : n <= 3 ? 1 : n <= 5 ? 2 : 4;
      if (n === 5) stap = 3;
      stappen.forEach(function (s, i) { s.classList.toggle('aan', i <= stap); });
      var gevonden = n >= punten.length;
      status.classList.toggle('gevonden', gevonden);
      sTekst.textContent = gevonden ? 'Lek gevonden bij de skimmer' : (n === 0 ? 'Scan start bij de leidingen' : 'Nagekeken: ' + namen[n - 1]);
      sTeller.textContent = Math.min(n, punten.length) + ' van ' + punten.length + ' punten nagekeken';
    };
    var baan = lz.querySelector('.lekzoeker-baan');
    var plakt = function () { return getComputedStyle(lz.querySelector('.lekzoeker-plak')).position === 'sticky'; };
    if (kalm) { zet(punten.length); }
    else if (plakt()) {
      zet(0);
      var meet = function () {
        var r = baan.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
        zet(Math.round(p * 7.2 - .4 < 0 ? 0 : Math.min(punten.length, Math.floor(p * 7.4))));
      };
      window.addEventListener('scroll', meet, { passive: true }); window.addEventListener('resize', meet); meet();
    } else if ('IntersectionObserver' in window) {
      zet(0);
      var io2 = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return; io2.disconnect();
        var n = 0; var t = setInterval(function () { n++; zet(n); if (n >= punten.length) clearInterval(t); }, 900);
      }, { threshold: .45 });
      io2.observe(lz.querySelector('.plattegrond'));
    }
  }

  /* ---------- LPW-maatkiezer ---------- */
  var kz = document.querySelector('[data-kiezer]');
  if (kz) {
    var tabs = [].slice.call(kz.querySelectorAll('[role="tab"]'));
    var svgNS = 'http://www.w3.org/2000/svg';
    var fm = function (n) { return String(n).replace('.', ','); };
    var icoon = function (n) { return '<span class="mt"><svg class="icoon" aria-hidden="true"><use href="assets/iconen.svg#i-' + n + '"/></svg></span>'; };
    var toonPakket = function (p) {
      var s = 46, x0 = 20, y0 = 34, w = p.l * s, h = p.b * s;
      var t = kz.querySelector('[data-tekening]');
      var bad = t.querySelector('[data-bad]'); bad.setAttribute('width', w); bad.setAttribute('height', h);
      t.querySelector('[data-maat-l]').setAttribute('d', 'M' + x0 + ' 14H' + (x0 + w) + 'M' + x0 + ' 9v10M' + (x0 + w) + ' 9v10');
      var tl = t.querySelector('[data-tekst-l]'); tl.setAttribute('x', x0 + w / 2); tl.textContent = fm(p.l) + ' m';
      t.querySelector('[data-maat-b]').setAttribute('d', 'M' + (x0 + w + 16) + ' ' + y0 + 'V' + (y0 + h) + 'M' + (x0 + w + 11) + ' ' + y0 + 'h10M' + (x0 + w + 11) + ' ' + (y0 + h) + 'h10');
      var tb = t.querySelector('[data-tekst-b]'); tb.setAttribute('x', x0 + w + 26); tb.setAttribute('y', y0 + h / 2 + 4); tb.textContent = fm(p.b) + ' m';
      var trap = t.querySelector('[data-trap]'); while (trap.firstChild) trap.removeChild(trap.firstChild);
      if (p.trap) {
        var pad = document.createElementNS(svgNS, 'path'); pad.setAttribute('class', 'kt-trap');
        pad.setAttribute('d', p.trap === 'hoek' ? 'M' + x0 + ' ' + y0 + 'h' + s * 1.3 + 'v' + s * .45 + 'h-' + s * .45 + 'v' + s * .45 + 'h-' + s * .45 + 'v' + s * .4 + 'h-' + s * .4 + 'z' : 'M' + x0 + ' ' + (y0 + h / 2 - s * 1.1) + 'a' + s * 1.1 + ' ' + s * 1.1 + ' 0 0 1 0 ' + s * 2.2 + 'z');
        trap.appendChild(pad);
      }
      t.setAttribute('aria-label', 'Bovenaanzicht op schaal: ' + fm(p.l) + ' bij ' + fm(p.b) + ' meter, ' + fm(p.d) + ' meter diep');
      kz.querySelector('[data-k-naam]').textContent = p.naam;
      kz.querySelector('[data-k-diepte]').textContent = 'Diepte ' + fm(p.d) + ' m';
      kz.querySelector('[data-k-prijs]').innerHTML = p.prijs ? 'vanaf € ' + p.prijs + '<small>pakketprijs, excl. 21% btw</small>' : 'Kom kijken<small>ons demozwembad in Nijlen, op afspraak</small>';
      var incl = [['graaf', 'Uitgraven en plaatsen, ca. 5 werkdagen']];
      if (p.trap) incl.push(['trap', p.trap === 'romeins' ? 'Geïntegreerde Romeinse trap' : 'Geïntegreerde hoektrap']);
      if (p.licht) incl.push(['lamp', 'Verlichting']);
      incl.push(['filter', 'Filter- en pompinstallatie'], ['maat', 'Granieten boordstenen'], ['skimmer', 'Hoge waterlijn skimmer'], ['rolluik', 'Thermisch Covrex-rolluik, hagelbestendig'], ['schild', 'Levenslang waterdicht, ook tegen osmose']);
      kz.querySelector('[data-k-incl]').innerHTML = incl.map(function (x) { return '<li>' + icoon(x[0]) + x[1] + '</li>'; }).join('');
      var knop = kz.querySelector('[data-k-knop]');
      knop.href = p.prijs ? 'contact.html?type=nieuw&pakket=' + encodeURIComponent(p.naam) : 'contact.html?type=demo';
      knop.lastChild.textContent = p.prijs ? ' Vraag dit pakket aan' : ' Plan je bezoek';
    };
    tabs.forEach(function (tab, i) {
      tab.tabIndex = tab.getAttribute('aria-selected') === 'true' ? 0 : -1;
      var kies = function (focus) {
        tabs.forEach(function (x) { var aan = x === tab; x.setAttribute('aria-selected', String(aan)); x.tabIndex = aan ? 0 : -1; });
        toonPakket(JSON.parse(tab.dataset.pakket));
        if (focus) tab.focus();
      };
      tab.addEventListener('click', function () { kies(); });
      tab.addEventListener('keydown', function (e) {
        var j = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : null;
        if (j === null) return; e.preventDefault(); tabs[(j + tabs.length) % tabs.length].click(); tabs[(j + tabs.length) % tabs.length].focus();
      });
    });
  }

  /* ---------- carrousel-pijlen ---------- */
  document.querySelectorAll('[data-car]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = b.closest('.wrap').querySelector('[data-carrousel]');
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 14 : 300;
      rij.scrollBy({ left: stap * +b.dataset.car, behavior: kalm ? 'auto' : 'smooth' });
    });
  });

  /* ---------- WhatsApp-widget ---------- */
  var waKnop = document.querySelector('[data-wa-knop]');
  var waKaart = document.getElementById('wa-kaart');
  if (waKnop && waKaart) {
    var zetWa = function (open) { waKaart.hidden = !open; waKnop.setAttribute('aria-expanded', String(open)); };
    waKnop.addEventListener('click', function () { zetWa(waKaart.hidden); });
    waKaart.querySelector('[data-wa-sluit]').addEventListener('click', function () { zetWa(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) zetWa(false); });
  }

  /* ---------- FAQ op mobiel dichtklappen (behalve de eerste) ---------- */
  if (window.innerWidth < 640) document.querySelectorAll('.faq details').forEach(function (d, i) { if (i) d.open = false; });

  /* ---------- aanvraagformulier ---------- */
  var form = document.querySelector('[data-aanvraag]');
  if (form) {
    var q = new URLSearchParams(location.search);
    if (q.get('type')) { var r = form.querySelector('[data-type-keuze="' + q.get('type') + '"]'); if (r) r.checked = true; }
    if (q.get('pakket')) form.bericht.value = 'Interesse in het LPW-pakket: ' + q.get('pakket') + '. ';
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
      var keuze = form.querySelector('input[name="type"]:checked');
      var g = { naam: form.naam.value.trim(), telefoon: form.telefoon.value.trim(), email: form.email.value.trim(), gemeente: form.gemeente.value.trim(), type: keuze ? keuze.value : '', bericht: form.bericht.value.trim() };
      fetch('/api/aanvraag', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(g) })
        .then(function (r) { return r.json().then(function (j) { if (!r.ok || !j.ok) throw new Error(); return j; }); })
        .then(function (j) {
          [].slice.call(form.children).forEach(function (c) { if (!c.matches('[data-klaar]')) c.hidden = true; });
          var k = form.querySelector('[data-klaar]'); k.hidden = false;
          k.querySelector('[data-klaar-tekst]').textContent = 'Je aanvraag (' + j.id + ') is binnen. Stephan neemt zo snel mogelijk contact met je op.';
          k.scrollIntoView({ behavior: kalm ? 'auto' : 'smooth', block: 'center' });
        })
        .catch(function () {
          knop.disabled = false; meld.hidden = false;
          var tekst = 'Hallo Stephan, ik ben ' + g.naam + ' (' + g.telefoon + '). ' + (g.type ? 'Onderwerp: ' + g.type + '. ' : '') + (g.gemeente ? 'Gemeente: ' + g.gemeente + '. ' : '') + g.bericht;
          meld.innerHTML = 'Versturen lukte niet. <a class="tekstlink" href="https://wa.me/32495881010?text=' + encodeURIComponent(tekst) + '">Stuur je aanvraag via WhatsApp</a> of bel <a class="tekstlink" href="tel:+32495881010">0495 88 10 10</a>.';
        });
    });
  }
})();
