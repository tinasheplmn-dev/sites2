/* De Vlotte Vloot: site-eigen gedrag. motion.js doet reveals, header, menu, crossfade en actiebalk.
   Alles fail-open: zonder JavaScript staan alle prijzen in de tabel, is het formulier een gewoon
   formulier en is de WhatsApp-knop een gewone link. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var WA = '31628233823', MAIL = 'info@devlottevloot.nl';
  var V = window.VLOOT || null;
  var geld = function (n) { var s = n.toFixed(2).replace('.', ','); return '€ ' + s.replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var duurTekst = function (d) { return String(d).replace('.', ',') + ' uur'; };

  /* ---------- menu sluiten ---------- */
  var sluitKnop = $('[data-menusluit]'), menuKnop = $('[data-menuknop]');
  if (sluitKnop && menuKnop) sluitKnop.addEventListener('click', function () { if (menuKnop.getAttribute('aria-expanded') === 'true') menuKnop.click(); });

  /* ---------- seizoenschip ---------- */
  var seizoen = $('[data-seizoen]');
  if (seizoen) {
    var nu = new Date(), m = nu.getMonth();
    if (m >= 2 && m <= 8) { seizoen.textContent = 'Het vaarseizoen loopt: kijk of jouw datum vrij is'; seizoen.parentNode.classList.add('open'); }
    else { var jaar = nu.getFullYear() + (m > 8 ? 1 : 0); seizoen.textContent = 'Vanaf 1 maart ' + jaar + ' varen we weer: nu al te boeken'; }
  }

  /* ---------- video's pas afspelen als ze in beeld zijn ---------- */
  var luiVideo = $$('[data-lui-video]');
  if (luiVideo.length && 'IntersectionObserver' in window && !kalm) {
    var io = new IntersectionObserver(function (items) {
      items.forEach(function (it) { var v = it.target; if (it.isIntersecting) { v.preload = 'auto'; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
    }, { threshold: .25 });
    luiVideo.forEach(function (v) { io.observe(v); });
  } else luiVideo.forEach(function (v) { v.removeAttribute('autoplay'); });

  /* ---------- WhatsApp-widget ---------- */
  var waKnop = $('[data-wa-knop]'), waKaart = $('#wa-kaart');
  if (waKnop && waKaart) {
    var toon = function (aan) { waKaart.hidden = !aan; waKnop.setAttribute('aria-expanded', String(aan)); };
    waKnop.addEventListener('click', function (e) { e.preventDefault(); toon(waKaart.hidden); });
    $('[data-wa-sluit]', waKaart).addEventListener('click', function () { toon(false); waKnop.focus(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !waKaart.hidden) toon(false); });
  }

  /* ---------- carrouselpijlen ---------- */
  $$('[data-vorige],[data-volgende]').forEach(function (b) {
    b.addEventListener('click', function () {
      var rij = document.getElementById(b.getAttribute('data-vorige') || b.getAttribute('data-volgende'));
      if (!rij) return;
      var stap = rij.firstElementChild ? rij.firstElementChild.getBoundingClientRect().width + 16 : 300;
      rij.scrollBy({ left: b.hasAttribute('data-vorige') ? -stap : stap, behavior: kalm ? 'auto' : 'smooth' });
    });
  });
  if (window.matchMedia('(max-width: 640px)').matches) {
    $$('.vouwen').forEach(function (g) { $$('details.vouw[open]', g).forEach(function (d, i) { if (i > 0) d.removeAttribute('open'); }); });
  }

  /* ---------- prijslogica: welke boot(en) passen, en wat kost het ---------- */
  function prijsBoot(b, i, n) { return b.pp ? b.pp[i] * Math.max(n, b.min) : b.prijs[i]; }
  function opties(n, i) {
    if (!V) return [];
    var uit = [];
    V.boten.forEach(function (b) { if (n <= b.max) uit.push({ boten: [b], prijs: prijsBoot(b, i, n) }); });
    if (!uit.length) {
      /* combinaties: de grote boten eerst vol, D'n Dikke krijgt de rest */
      var b = V.boten, combis = [[b[1], b[2]], [b[0], b[2]], [b[0], b[1]], [b[0], b[1], b[2]]];
      combis.forEach(function (c) {
        var cap = c.reduce(function (s, x) { return s + x.max; }, 0);
        if (cap < n) return;
        var vast = c.filter(function (x) { return !x.pp; }), dikke = c.filter(function (x) { return x.pp; })[0];
        var plekVast = vast.reduce(function (s, x) { return s + x.max; }, 0);
        var prijs = vast.reduce(function (s, x) { return s + x.prijs[i]; }, 0);
        if (dikke) { var rest = n - plekVast; if (rest <= 0) return; prijs += prijsBoot(dikke, i, rest); }
        uit.push({ boten: c, prijs: prijs });
      });
    }
    uit.sort(function (a, c) { return a.prijs - c.prijs; });
    return uit;
  }
  var naamVan = function (o) { return o.boten.map(function (b) { return b.naam; }).join(' + '); };

  /* ---------- vlootkiezer ---------- */
  $$('[data-kiezer]').forEach(function (k) {
    if (!V) return;
    var schuif = $('[data-k-personen]', k), uitAantal = $('[data-k-aantal]', k), link = $('[data-k-link]', k);
    var reken = function () {
      var n = parseInt(schuif.value, 10), duurIn = $('input[name="kiezer-duur"]:checked', k), d = parseFloat(duurIn.value), i = V.duren.indexOf(d);
      uitAantal.textContent = n;
      schuif.style.setProperty('--p', ((n - schuif.min) / (schuif.max - schuif.min) * 100).toFixed(1) + '%');
      var lijst = opties(n, i), beste = lijst[0];
      V.boten.forEach(function (b) {
        var el = $('[data-k-boot="' + b.id + '"]', k), past = n <= b.max;
        el.classList.toggle('niet', !past && !(beste && beste.boten.indexOf(b) > -1));
        el.classList.toggle('advies', !!(beste && beste.boten.indexOf(b) > -1));
        $('[data-k-prijs="' + b.id + '"]', k).textContent = past ? geld(prijsBoot(b, i, n)) : (beste && beste.boten.indexOf(b) > -1 ? 'in de vloot' : 'te klein voor ' + n);
        var tag = '';
        if (past && beste && beste.boten.length === 1 && beste.boten[0] === b) tag = 'Voordeligst';
        else if (past && b.pp) tag = 'Meest luxe';
        $('[data-k-tag="' + b.id + '"]', k).textContent = tag;
      });
      if (!beste) {
        $('[data-k-label]', k).textContent = 'Grote groep';
        $('[data-k-advies]', k).textContent = 'Een vloot op maat';
        $('[data-k-totaal]', k).textContent = 'Op aanvraag';
        $('[data-k-pp]', k).textContent = '';
        $('[data-k-noot]', k).textContent = 'Met meer dan 62 gasten varen we in overleg met groepen tot 100 personen. Vraag het ons.';
      } else {
        $('[data-k-label]', k).textContent = beste.boten.length > 1 ? 'Jullie vloot' : 'Ons advies';
        $('[data-k-advies]', k).textContent = naamVan(beste);
        $('[data-k-totaal]', k).textContent = geld(beste.prijs);
        $('[data-k-pp]', k).textContent = geld(beste.prijs / n / d) + ' per persoon per uur';
        $('[data-k-noot]', k).textContent = (n < 6 && beste.boten[0].pp ? 'D\'n Dikke rekent minimaal 6 personen. ' : '') + 'Voor ' + duurTekst(d) + ', inclusief schipper en btw. Eten en drinken kun je bijboeken.';
      }
      if (link) link.href = 'reserveren.html?personen=' + n + '&duur=' + d + (beste ? '&boot=' + beste.boten[beste.boten.length - 1].id : '') + '#aanvraag';
    };
    schuif.addEventListener('input', reken);
    k.addEventListener('change', reken);
    reken();
  });

  /* ---------- aanvraagformulier ---------- */
  var form = $('[data-aanvraag]');
  if (form && V) {
    var q = new URLSearchParams(location.search), gasten = $('[data-gasten]', form), datum = $('[data-datum]', form);
    datum.min = new Date().toISOString().slice(0, 10);
    if (q.get('personen')) gasten.value = q.get('personen');
    if (q.get('duur')) { var dr = $('input[name="Duur"][value="' + q.get('duur') + '"]', form); if (dr) dr.checked = true; }
    if (q.get('boot')) { var br = $('input[data-boot="' + q.get('boot') + '"]', form); if (br) br.checked = true; }
    if (q.get('activiteit') === 'wijn') { var w = $('[data-extra="wijn"]', form); if (w) w.checked = true; }
    var aanl = { vrijgezellen: 'Vrijgezellenfeest', bedrijf: 'Personeelsuitje', familie: 'Familiedag', trouwen: 'Bruiloft', vrienden: 'Verjaardag' }[q.get('aanleiding')];
    if (aanl) $('[data-aanleiding]', form).value = aanl;
    var hint = $('[data-hint-boot]', form), hintTekst = $('[data-hint-boot-tekst]', form), drankRegel = $('[data-s-drankregel]');
    var reken = function () {
      var n = parseInt(gasten.value, 10) || 0, duurIn = $('input[name="Duur"]:checked', form), lang = duurIn.value === 'langer';
      var d = lang ? 3 : parseFloat(duurIn.value), i = V.duren.indexOf(d);
      var bootIn = $('input[name="Boot"]:checked', form), boot = V.boten.filter(function (b) { return b.id === bootIn.getAttribute('data-boot'); })[0];
      hint.hidden = true;
      var huur;
      if (n > boot.max) {
        var beste = opties(n, i)[0];
        hint.hidden = false;
        hintTekst.textContent = beste ? 'Met ' + n + ' gasten past ' + boot.naam + ' niet. Ons advies: ' + naamVan(beste) + '.' : 'Met meer dan 62 gasten stellen we samen een vloot op maat samen.';
        huur = beste ? beste.prijs : 0;
        $('[data-s-boot]').textContent = beste ? naamVan(beste) : 'Vloot op maat';
      } else { huur = prijsBoot(boot, i, n); $('[data-s-boot]').textContent = boot.naam; }
      var drank = $('[data-extra="drank"]', form).checked && n >= 6 ? V.drank[i] * n : 0;
      drankRegel.hidden = !drank;
      $('[data-s-drank]').textContent = geld(drank);
      $('[data-s-regel]').textContent = (lang ? '3,5 uur of langer' : duurTekst(d)) + ' · ' + n + ' gasten · start ' + form.Starttijd.value;
      $('[data-s-boothuur]').textContent = huur ? geld(huur) + (lang ? ' (3 uur)' : '') : 'op aanvraag';
      var tot = huur + drank;
      $('[data-s-totaal]').textContent = huur ? (lang ? 'vanaf ' : '') + geld(tot) : 'op aanvraag';
      $('[data-s-pp]').textContent = huur && n ? geld(tot / n) + ' per persoon' : '';
      if (datum.value) $('[data-s-datum]').textContent = new Date(datum.value + 'T12:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      else $('[data-s-datum]').textContent = 'Kies een datum';
    };
    form.addEventListener('change', reken); gasten.addEventListener('input', reken);
    reken();
    var via = 'wa';
    $$('[data-via]', form).forEach(function (b) { b.addEventListener('click', function () { via = b.getAttribute('data-via'); }); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fout = $('[data-fout]', form), leeg = $$('[required]', form).filter(function (el) { return !el.value.trim(); });
      $$('[required]', form).forEach(function (el) { el.removeAttribute('aria-invalid'); });
      if (leeg.length) {
        leeg.forEach(function (el) { el.setAttribute('aria-invalid', 'true'); });
        fout.textContent = 'Vul nog even in: ' + leeg.map(function (el) { return el.closest('.veld').querySelector('span').textContent.toLowerCase(); }).join(', ') + '.';
        fout.hidden = false; leeg[0].focus(); return;
      }
      fout.hidden = true;
      var extras = $$('[data-extra]:checked', form).map(function (x) { return x.value; });
      var duurIn = $('input[name="Duur"]:checked', form);
      var regels = [
        'Wens: ' + $('input[name="Wens"]:checked', form).value,
        'Datum: ' + $('[data-s-datum]').textContent, 'Starttijd: ' + form.Starttijd.value,
        'Duur: ' + (duurIn.value === 'langer' ? '3,5 uur of langer' : duurTekst(parseFloat(duurIn.value))),
        'Gasten: ' + gasten.value, 'Boot: ' + $('[data-s-boot]').textContent,
        'Extra\'s: ' + (extras.length ? extras.join(', ') : 'geen'),
        'Aanleiding: ' + form.Aanleiding.value,
        'Naam: ' + form.Naam.value.trim(), 'Mobiel: ' + form.Mobiel.value.trim(), 'E-mail: ' + form['E-mail'].value.trim()
      ];
      if (form.Opmerkingen.value.trim()) regels.push('Opmerkingen: ' + form.Opmerkingen.value.trim());
      regels.push('', 'Indicatie volgens de site: ' + $('[data-s-totaal]').textContent);
      var kop = 'Aanvraag rondvaart via de website', tekst = kop + '\n\n' + regels.join('\n');
      if (via === 'mail') { location.href = 'mailto:' + MAIL + '?subject=' + encodeURIComponent(kop) + '&body=' + encodeURIComponent(tekst); return; }
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(tekst), win = window.open(url, '_blank', 'noopener');
      if (!win) location.href = url;
    });
  }
})();
