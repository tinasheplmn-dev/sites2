/* Bossche Boten: eigen reserveringssysteem (powered by Mettafel), de kant van de gast.
   Het aanbod komt uit aanbod.json, beschikbaarheid en opslag van de server (/api).
   Fail-open: draait de server niet (statische host), dan werkt alles nog en gaat de
   aanvraag via WhatsApp naar Kapitein Tim in plaats van direct de agenda in. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var flow = $('[data-boeken]');
  var WA = '31611105438';
  var euro = function (n) { return '€ ' + Number(n).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var ico = function (id, cls) { return '<svg class="ico ' + (cls || '') + '" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var naarMin = function (t) { var x = t.split(':'); return +x[0] * 60 + +x[1]; };
  var vanMin = function (n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); };
  var uur = function (t) { return t.replace(':', '.'); };
  var dagLang = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }); };
  var schoon = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var q = new URLSearchParams(location.search);

  function haal(pad, opties) {
    return fetch(pad, opties).then(function (r) {
      var ct = r.headers.get('content-type') || '';
      if (ct.indexOf('json') === -1) throw new Error('geen-api');
      return r.json().then(function (j) { j.httpStatus = r.status; return j; });
    });
  }
  function post(pad, body) { return haal(pad, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); }

  /* ================= offerteformulier ================= */
  var off = $('[data-offerte]');
  if (off) {
    var ow = q.get('onderwerp');
    if (ow) $$('option', $('[data-onderwerp]', off)).forEach(function (o) { if (o.textContent.toLowerCase() === ow.toLowerCase()) o.selected = true; });
    off.addEventListener('submit', function (e) {
      e.preventDefault();
      var d = {}; $$('input, select, textarea', off).forEach(function (el) { if (el.name) d[el.name] = el.value.trim(); });
      var foutEl = $('[data-fout]', off), klaar = $('[data-offerte-klaar]', off);
      var toon = function (t) { foutEl.textContent = t; foutEl.hidden = !t; };
      if (d.naam.length < 2) { toon('Vul je naam in.'); off.naam.focus(); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) { toon('Vul een geldig e-mailadres in.'); off.email.focus(); return; }
      toon('');
      var viaWa = function () {
        var t = 'Ahoy Bossche Boten! Ik wil graag een voorstel.\n\nOnderwerp: ' + d.onderwerp + (d.personen ? '\nPersonen: ' + d.personen : '') + (d.datum ? '\nDatum: ' + dagLang(d.datum) : '') + '\nNaam: ' + d.naam + (d.bedrijf ? '\nBedrijf: ' + d.bedrijf : '') + '\nE-mail: ' + d.email + (d.bericht ? '\nWensen: ' + d.bericht : '');
        var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
        var w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url;
        klaar.textContent = 'Je aanvraag staat klaar in WhatsApp. Verstuur hem daar, dan reageren we zo snel mogelijk.'; klaar.hidden = false;
      };
      post('/api/aanvraag', d).then(function (j) {
        if (!j.ok) { toon(j.fout || 'Er ging iets mis. Probeer het opnieuw.'); return; }
        off.reset(); klaar.textContent = 'Bedankt, ' + d.naam.split(' ')[0] + '! Je aanvraag (' + j.id + ') is binnen. Je ontvangt binnen 48 uur een voorstel per mail.'; klaar.hidden = false; klaar.focus();
      }).catch(viaWa);
    });
  }

  if (!flow) return;

  /* ================= de reserveermodule ================= */
  var S = { A: null, api: null, demo: false, product: null, optie: 0, volw: 8, kind: 0, soort: 'sloep', maand: null, datum: null, tijd: null, stap: 1, dagen: {}, slots: [], bezig: false };
  var kaart = $('[data-kaart]'), klaarEl = $('[data-klaar]'), balk = $('[data-boek-balk]');

  var prod = function () { return S.A.producten.filter(function (p) { return p.id === S.product; })[0] || null; };
  var optie = function () { var p = prod(); return p ? (p.opties[S.optie] || p.opties[0]) : null; };
  var kindPrijs = function (p, o) { return p.kindVast != null ? p.kindVast : (p.kindFactor != null ? Math.round(o.prijs * p.kindFactor * 100) / 100 : null); };
  var personen = function () { return S.volw + S.kind; };
  var maxPers = function (p) { var v = S.A.vloot[p.boot]; return p.max || (p.boot === 'salon' ? v.plekken : v.plekken * v.aantal); };
  var boten = function (p) { return p.boot === 'salon' ? 1 : Math.max(1, Math.ceil(personen() / S.A.vloot.sloep.plekken)); };
  var totaal = function () { var p = prod(), o = optie(); if (!p) return 0; if (p.perBoot) return o.prijs; var kp = kindPrijs(p, o); return Math.round((S.volw * o.prijs + S.kind * (kp == null ? o.prijs : kp)) * 100) / 100; };
  var duurTekst = function (m) { return (m % 60 ? String(m / 60).replace('.', ',') : m / 60) + ' uur'; };

  /* wat klopt er nog niet in stap 1? leeg = goed */
  function probleem1() {
    var p = prod(); if (!p) return 'Kies eerst een arrangement.';
    var n = personen(), max = maxPers(p), min = p.min || 1;
    if (n < min) return p.naam + ' is te boeken vanaf ' + min + ' personen.';
    if (n > max) return p.boot === 'salon' ? 'Een salonboot vaart met maximaal ' + max + ' personen. Kies een sloep-arrangement of vraag een voorstel aan.' : 'Tot ' + max + ' personen reserveer je direct. Voor een grotere groep maken we een voorstel op maat.';
    return '';
  }

  /* ---------- tekenen ---------- */
  function tekenStap1() {
    var p = prod();
    $$('[data-soort]', flow).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-soort') === S.soort)); });
    $$('.prod', flow).forEach(function (l) {
      l.hidden = l.getAttribute('data-prod-soort') !== S.soort;
      var inp = $('input', l); inp.checked = inp.value === S.product;
    });
    var ob = $('[data-opties-blok]', flow), ol = $('[data-opties]', flow);
    ob.hidden = !p || p.opties.length < 2;
    ol.innerHTML = p ? p.opties.map(function (o, i) {
      return '<label class="optie"><input type="radio" name="optie" value="' + i + '"' + (i === S.optie ? ' checked' : '') + '><span>' + ico('i-klok') + '<strong>' + schoon(o.naam) + '</strong><em>' + duurTekst(o.duur) + ' varen</em><b>' + euro(o.prijs) + (p.perBoot ? '' : ' p.p.') + '</b></span></label>';
    }).join('') : '';
    var kp = p ? kindPrijs(p, optie()) : null;
    var kb = $('[data-kind-blok]', flow); kb.hidden = kp == null || !!(p && p.perBoot);
    if (kb.hidden) S.kind = 0; else $('[data-kind-sub]', flow).textContent = euro(kp) + ' per kind';
    $('[data-volw-sub]', flow).textContent = p ? (p.perBoot ? 'Maximaal ' + maxPers(p) + ' aan boord' : euro(optie().prijs) + ' per persoon') : '';
    $('[data-aantal="volw"]', flow).textContent = S.volw;
    $('[data-aantal="kind"]', flow).textContent = S.kind;
    var hint = $('[data-hint]', flow), mis = probleem1(), tekst = mis;
    hint.className = 'boek-hint' + (mis && p ? ' fout' : '');
    if (!mis && p.boot === 'sloep' && boten(p) > 1) tekst = 'Jullie varen met ' + boten(p) + ' sloepen naast elkaar, elk met een eigen schipper.';
    if (p && mis && personen() > maxPers(p)) tekst += ' <a href="#offerte">Vraag een voorstel aan</a>';
    hint.innerHTML = p ? tekst : '';
    tekenKaart();
  }

  function tekenKaart() {
    var p = prod(), o = optie(), zet = function (sel, t) { $$(sel).forEach(function (el) { el.textContent = t; }); };
    zet('[data-k-product]', p ? p.naam : 'Kies je vaartocht');
    zet('[data-k-optie]', p ? o.naam + ' · ' + duurTekst(o.duur) + ' varen' : '');
    zet('[data-k-datum]', S.datum ? dagLang(S.datum) : 'Nog kiezen');
    zet('[data-k-tijd]', S.tijd ? uur(S.tijd) + ' uur, terug om ' + uur(vanMin(naarMin(S.tijd) + o.duur)) : 'Nog kiezen');
    zet('[data-k-pers]', p ? S.volw + (S.volw === 1 ? ' volwassene' : ' volwassenen') + (S.kind ? ', ' + S.kind + (S.kind === 1 ? ' kind' : ' kinderen') : '') : 'Nog kiezen');
    zet('[data-k-boot]', p ? (boten(p) > 1 ? boten(p) + ' ' + S.A.vloot[p.boot].meervoud + ' met kapitein' : '1 ' + S.A.vloot[p.boot].naam + ' met kapitein') : 'Nog kiezen');
    var regels = '';
    if (p) {
      if (p.perBoot) regels = '<p><span>' + schoon(o.naam) + ', hele boot</span><b>' + euro(o.prijs) + '</b></p>';
      else {
        regels = '<p><span>' + S.volw + ' × ' + euro(o.prijs) + '</span><b>' + euro(S.volw * o.prijs) + '</b></p>';
        if (S.kind) { var kp = kindPrijs(p, o); regels += '<p><span>' + S.kind + ' × ' + euro(kp) + ' (kind)</span><b>' + euro(S.kind * kp) + '</b></p>'; }
      }
    }
    $$('[data-k-regels]').forEach(function (el) { el.innerHTML = regels; });
    zet('[data-k-totaal]', euro(totaal()));
    if (balk) $('[data-balk-knop] span', balk).textContent = S.stap === 1 ? 'Kies dag en tijd' : S.stap === 2 ? 'Vul je gegevens in' : 'Bevestigen';
  }

  /* ---------- kalender en tijden ---------- */
  var parameters = function () { return 'product=' + encodeURIComponent(S.product) + '&optie=' + S.optie + '&volwassenen=' + S.volw + '&kinderen=' + S.kind; };
  function lokaleSlots(datum) { /* zonder server: alle starttijden, op aanvraag */
    var T = S.A.tijden, p = prod(), o = optie(), v = (p.venster || [T.eerste, T.laatste]).map(naarMin), uit = [];
    var vroegst = Date.now() + T.minimaalVoorafUur * 3600e3;
    for (var t = v[0]; t <= v[1]; t += T.stap) {
      if (t + o.duur > naarMin(T.uiterlijkTerug)) break;
      if (new Date(datum + 'T' + vanMin(t) + ':00').getTime() < vroegst) continue;
      uit.push({ tijd: vanMin(t), vrij: null, kan: true });
    }
    return uit;
  }
  function laadMaand() {
    var raster = $('[data-kalender]', flow), mijn = S.maand;
    raster.classList.add('laadt');
    var klaar = function (dagen) { if (mijn !== S.maand) return; S.dagen = dagen; raster.classList.remove('laadt'); tekenKalender(); };
    var lokaal = function () {
      S.api = false; var d = {}, x = S.maand.split('-'), n = new Date(+x[0], +x[1], 0).getDate();
      for (var i = 1; i <= n; i++) { var dt = S.maand + '-' + String(i).padStart(2, '0'); d[dt] = lokaleSlots(dt).length ? 'vrij' : 'dicht'; }
      klaar(d);
    };
    if (S.api === false) return lokaal();
    haal('/api/maand?' + parameters() + '&maand=' + S.maand).then(function (j) { if (!j.ok) throw new Error(j.fout); S.api = true; klaar(j.dagen); }).catch(lokaal);
  }
  function tekenKalender() {
    var x = S.maand.split('-'), j = +x[0], m = +x[1] - 1, eerste = new Date(j, m, 1), n = new Date(j, m + 1, 0).getDate();
    $('[data-maand-naam]', flow).textContent = eerste.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    var leeg = (eerste.getDay() + 6) % 7, html = '', vandaag = iso(new Date());
    for (var i = 0; i < leeg; i++) html += '<span class="kal-leeg"></span>';
    for (var d = 1; d <= n; d++) {
      var dt = S.maand + '-' + String(d).padStart(2, '0'), st = S.dagen[dt] || 'dicht', uit = st === 'dicht' || st === 'vol';
      var naam = dagLang(dt) + (st === 'vol' ? ', volgeboekt' : st === 'beperkt' ? ', bijna vol' : st === 'vrij' ? ', beschikbaar' : ', niet te boeken');
      html += '<button type="button" class="kal-dag is-' + st + (dt === S.datum ? ' gekozen' : '') + (dt === vandaag ? ' vandaag' : '') + '" data-dag="' + dt + '"' + (uit ? ' disabled' : '') + ' aria-label="' + naam + '"' + (dt === S.datum ? ' aria-pressed="true"' : '') + '>' + d + '</button>';
    }
    $('[data-kalender]', flow).innerHTML = html;
    var nu = new Date(), grens = new Date(); grens.setDate(grens.getDate() + S.A.tijden.vooruitDagen);
    $('[data-maand="-1"]', flow).disabled = S.maand <= iso(nu).slice(0, 7);
    $('[data-maand="1"]', flow).disabled = S.maand >= iso(grens).slice(0, 7);
  }
  function laadDag() {
    var titel = $('[data-dag-titel]', flow), raster = $('[data-tijden]', flow), mijn = S.datum;
    if (!S.datum) { titel.textContent = 'Kies eerst een dag'; raster.innerHTML = ''; $('[data-tijd-hint]', flow).textContent = ''; return; }
    titel.textContent = dagLang(S.datum).replace(/^./, function (c) { return c.toUpperCase(); });
    raster.classList.add('laadt');
    var klaar = function (slots) { if (mijn !== S.datum) return; S.slots = slots; raster.classList.remove('laadt'); if (S.tijd && !slots.some(function (s) { return s.tijd === S.tijd && s.kan; })) S.tijd = null; tekenTijden(); tekenKaart(); };
    if (S.api === false) return klaar(lokaleSlots(S.datum));
    haal('/api/dag?' + parameters() + '&datum=' + S.datum).then(function (j) { if (!j.ok) throw new Error(j.fout); klaar(j.slots); }).catch(function () { S.api = false; klaar(lokaleSlots(S.datum)); });
  }
  function tekenTijden() {
    var p = prod(), o = optie(), nodig = boten(p), raster = $('[data-tijden]', flow), hint = $('[data-tijd-hint]', flow);
    if (!S.slots.length) { raster.innerHTML = ''; hint.textContent = 'Op deze dag zijn er geen starttijden meer. Kies een andere dag.'; return; }
    raster.innerHTML = S.slots.map(function (s) {
      var laatste = s.kan && s.vrij != null && s.vrij - nodig < 1;
      return '<button type="button" class="tijd' + (s.tijd === S.tijd ? ' gekozen' : '') + (laatste ? ' laatste' : '') + '" data-tijd="' + s.tijd + '"' + (s.kan ? '' : ' disabled') + (s.tijd === S.tijd ? ' aria-pressed="true"' : '') + '><strong>' + uur(s.tijd) + '</strong><em>' + (s.kan ? (laatste ? 'Laatste plek' : 'tot ' + uur(vanMin(naarMin(s.tijd) + o.duur))) : 'Vol') + '</em></button>';
    }).join('');
    hint.textContent = S.tijd ? 'Je vaart van ' + uur(S.tijd) + ' tot ' + uur(vanMin(naarMin(S.tijd) + o.duur)) + ' uur.' : (S.api === false ? 'Kies je gewenste starttijd. We bevestigen of die vrij is.' : 'Kies een starttijd. Je ziet alleen tijden waarop er een boot vrij is.');
  }

  /* ---------- stappen ---------- */
  function naarStap(n) {
    if (n > 1 && probleem1()) { n = 1; }
    if (n > 2 && !(S.datum && S.tijd)) { n = 2; }
    S.stap = n;
    $$('.boek-paneel', flow).forEach(function (el) { el.hidden = +el.getAttribute('data-stap') !== n; });
    $$('[data-stappen] li', flow).forEach(function (li, i) {
      li.classList.toggle('actief', i + 1 === n); li.classList.toggle('klaar', i + 1 < n);
      $('button', li).disabled = i + 1 > n;
    });
    if (n === 2) { if (!S.maand) S.maand = (S.datum || iso(new Date(Date.now() + S.A.tijden.minimaalVoorafUur * 3600e3))).slice(0, 7); laadMaand(); laadDag(); }
    tekenKaart();
    var kop = $('[data-stap="' + n + '"] .boek-titel', flow);
    if (kop && flow.getBoundingClientRect().top < 0) flow.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function verder() {
    if (S.stap === 1) { var mis = probleem1(); if (mis) { tekenStap1(); $('[data-hint]', flow).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; } naarStap(2); }
    else if (S.stap === 2) { if (!S.datum || !S.tijd) { var h = $('[data-tijd-hint]', flow); h.textContent = S.datum ? 'Kies nog een starttijd.' : 'Kies eerst een dag in de kalender.'; h.classList.add('fout'); return; } naarStap(3); }
    else $('[data-form]', flow).requestSubmit();
  }
  function wijzig(reset) { if (reset) { S.tijd = null; S.maand = S.maand; } tekenStap1(); }

  /* ---------- gebeurtenissen ---------- */
  flow.addEventListener('click', function (e) {
    var t = e.target.closest('button'); if (!t) return;
    if (t.hasAttribute('data-soort')) { S.soort = t.getAttribute('data-soort'); var p = prod(); if (p && p.boot !== S.soort) { S.product = null; S.datum = null; S.tijd = null; } tekenStap1(); }
    else if (t.hasAttribute('data-plus') || t.hasAttribute('data-min')) {
      var wat = t.getAttribute('data-plus') || t.getAttribute('data-min'), d = t.hasAttribute('data-plus') ? 1 : -1;
      if (wat === 'volw') S.volw = Math.min(200, Math.max(1, S.volw + d)); else S.kind = Math.min(60, Math.max(0, S.kind + d));
      wijzig(true);
    }
    else if (t.hasAttribute('data-volgende')) verder();
    else if (t.hasAttribute('data-terug')) naarStap(S.stap - 1);
    else if (t.hasAttribute('data-naar')) naarStap(+t.getAttribute('data-naar'));
    else if (t.hasAttribute('data-maand')) { var x = S.maand.split('-'), nd = new Date(+x[0], +x[1] - 1 + +t.getAttribute('data-maand'), 1); S.maand = iso(nd).slice(0, 7); laadMaand(); }
    else if (t.hasAttribute('data-dag')) { S.datum = t.getAttribute('data-dag'); S.tijd = null; tekenKalender(); laadDag(); tekenKaart(); }
    else if (t.hasAttribute('data-tijd')) { S.tijd = t.getAttribute('data-tijd'); $('[data-tijd-hint]', flow).classList.remove('fout'); tekenTijden(); tekenKaart(); }
  });
  flow.addEventListener('change', function (e) {
    if (e.target.name === 'product') { S.product = e.target.value; S.optie = 0; var p = prod(); if (personen() < (p.min || 1)) S.volw = Math.max(1, (p.min || 1) - S.kind); if (personen() > maxPers(p) && p.boot === 'salon') { S.kind = 0; S.volw = maxPers(p); } wijzig(true); }
    else if (e.target.name === 'optie') { S.optie = +e.target.value; wijzig(true); }
  });
  if (balk) $('[data-balk-knop]', balk).addEventListener('click', verder);

  /* ---------- versturen ---------- */
  var form = $('[data-form]', flow);
  form.addEventListener('submit', function (e) {
    e.preventDefault(); if (S.bezig) return;
    var foutEl = $('[data-fout]', form), toon = function (t, veld) { foutEl.textContent = t; foutEl.hidden = !t; if (veld && form[veld]) form[veld].focus(); };
    var d = { product: S.product, optie: S.optie, volwassenen: S.volw, kinderen: S.kind, datum: S.datum, tijd: S.tijd, naam: form.naam.value.trim(), email: form.email.value.trim(), telefoon: form.telefoon.value.trim(), bedrijf: form.bedrijf.value.trim(), gelegenheid: form.gelegenheid.value, wensen: form.wensen.value.trim(), hond: form.hond.checked, akkoord: form.akkoord.checked, website: form.website.value };
    if (d.naam.length < 2) return toon('Vul je naam in.', 'naam');
    if (d.telefoon.replace(/\D/g, '').length < 9) return toon('Vul een telefoonnummer in waarop we je kunnen bereiken.', 'telefoon');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) return toon('Vul een geldig e-mailadres in.', 'email');
    if (!d.akkoord) return toon('Vink nog aan dat je akkoord gaat met de voorwaarden en huisregels.', 'akkoord');
    toon('');
    var knop = $('[data-verstuur]', form); S.bezig = true; knop.disabled = true; knop.classList.add('bezig');
    var klaarMet = function () { S.bezig = false; knop.disabled = false; knop.classList.remove('bezig'); };
    var viaWa = function () {
      var p = prod(), o = optie();
      var t = 'Ahoy Bossche Boten! Ik wil graag reserveren.\n\n' + p.naam + ' (' + o.naam + ')\n' + dagLang(d.datum) + ' om ' + uur(d.tijd) + ' uur\n' + S.volw + ' volwassenen' + (S.kind ? ' en ' + S.kind + ' kinderen' : '') + '\nIndicatie: ' + euro(totaal()) + '\n\nNaam: ' + d.naam + '\nTelefoon: ' + d.telefoon + '\nE-mail: ' + d.email + (d.gelegenheid ? '\nGelegenheid: ' + d.gelegenheid : '') + (d.wensen ? '\nWensen: ' + d.wensen : '') + (d.hond ? '\nEr gaat een hond mee.' : '');
      var url = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(t);
      var w = window.open(url, '_blank', 'noopener'); if (!w) location.href = url;
      klaarMet(); toonKlaar(null, d);
    };
    if (S.api === false) return viaWa();
    post('/api/reserveer', d).then(function (j) {
      klaarMet();
      if (j.ok && j.boeking) { try { localStorage.setItem('bb-boeking', JSON.stringify({ nummer: j.boeking.nummer, sleutel: j.boeking.sleutel })); } catch (x) {} return toonKlaar(j.boeking, d); }
      toon(j.fout || 'Er ging iets mis. Probeer het opnieuw.');
      if (j.veld === 'tijd') { S.tijd = null; naarStap(2); var h = $('[data-tijd-hint]', flow); h.textContent = j.fout; h.classList.add('fout'); }
    }).catch(viaWa);
  });

  /* ---------- de instapkaart na het boeken, en je reservering beheren ---------- */
  function ticket(b, beheer) {
    var weg = b.status === 'geannuleerd', kan = !weg && Date.now() < new Date(b.annulerenTot).getTime();
    var tot = new Date(b.annulerenTot).toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }) + ' om ' + new Date(b.annulerenTot).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }).replace(':', '.') + ' uur';
    var link = location.pathname + '?boeking=' + encodeURIComponent(b.nummer) + '&sleutel=' + encodeURIComponent(b.sleutel);
    var deel = 'We gaan varen met Bossche Boten! ' + b.productNaam + ' op ' + dagLang(b.datum) + ' om ' + uur(b.tijd) + ' uur. Opstappen: Tramkade 29, Den Bosch (bij Bossche Brouwers). Parkeren: P2 Tramkade, Veemarktweg 2.';
    return '<div class="ticket' + (weg ? ' is-weg' : '') + '">' +
      '<div class="ticket-kop"><span class="ticket-vink" aria-hidden="true">' + ico(weg ? 'i-sluit' : 'i-vink') + '</span><div><p class="label">' + (weg ? 'Geannuleerd' : beheer ? 'Je reservering' : 'Reservering bevestigd') + '</p><h3>' + (weg ? 'Deze reservering is geannuleerd' : 'Tot op de Tramkade, ' + schoon(b.naam.split(' ')[0]) + '!') + '</h3></div><strong class="ticket-nr">' + schoon(b.nummer) + '</strong></div>' +
      '<dl class="ticket-rijen"><div><dt>Arrangement</dt><dd>' + schoon(b.productNaam) + '<small>' + schoon(b.optieNaam) + '</small></dd></div><div><dt>Datum</dt><dd>' + dagLang(b.datum) + '</dd></div><div><dt>Vertrek</dt><dd>' + uur(b.tijd) + ' uur<small>terug om ' + uur(b.eind) + '</small></dd></div><div><dt>Gezelschap</dt><dd>' + b.personen + ' personen<small>' + b.boten + ' ' + (b.boten > 1 ? S.A.vloot[b.boot].meervoud : S.A.vloot[b.boot].naam) + '</small></dd></div><div><dt>Totaal</dt><dd>' + euro(b.totaal) + '<small>' + (b.betaald ? 'betaald' : 'betalen tot 48 uur vooraf') + '</small></dd></div><div><dt>Opstappen</dt><dd>Tramkade 29<small>bij Bossche Brouwers</small></dd></div></dl>' +
      (weg ? '<p class="ticket-tekst">Wil je toch varen? Maak gerust een nieuwe reservering.</p><div class="knoppen"><a class="knop knop-rood" href="reserveren.html#boeken">' + ico('i-kalender') + '<span>Nieuwe reservering</span></a></div>'
        : '<p class="ticket-tekst">' + (b.demo ? 'Dit is de demoversie: je reservering staat in het beheer, maar er is geen mail verstuurd en er wordt niets afgerekend.' : 'Je ontvangt de bevestiging en de betaallink per mail op ' + schoon(b.email) + '.') + '</p>' +
          '<div class="knoppen"><a class="knop knop-rood" href="/api/agenda.ics?nummer=' + encodeURIComponent(b.nummer) + '&sleutel=' + encodeURIComponent(b.sleutel) + '">' + ico('i-kalender') + '<span>Zet in je agenda</span></a><a class="knop knop-lijn" href="https://wa.me/?text=' + encodeURIComponent(deel) + '" target="_blank" rel="noopener">' + ico('i-whatsapp') + '<span>Deel met je groep</span></a><a class="knop knop-lijn" href="https://www.google.com/maps/dir/?api=1&destination=Bossche+Boten,+Tramkade+29,+%27s-Hertogenbosch" target="_blank" rel="noopener">' + ico('i-pin') + '<span>Route</span></a></div>' +
          '<p class="ticket-beheer">' + (kan ? 'Kosteloos annuleren kan tot ' + tot + '. ' : 'Kosteloos annuleren kan niet meer. App of bel ons als er iets verandert. ') + (beheer ? (kan ? '<button type="button" class="tekstknop" data-annuleer>Annuleer deze reservering</button>' : '') : '<a href="' + link + '">Open je reservering</a>') + '</p>') +
      '</div>';
  }
  function toonKlaar(b, d) {
    $$('.boek-paneel', flow).forEach(function (el) { el.hidden = true; });
    $('[data-stappen]', flow).hidden = true; if (balk) balk.hidden = true; kaart.hidden = true;
    flow.parentNode.classList.add('is-klaar');
    klaarEl.innerHTML = b ? ticket(b, false) : '<div class="ticket"><div class="ticket-kop"><span class="ticket-vink" aria-hidden="true">' + ico('i-whatsapp') + '</span><div><p class="label">Bijna klaar</p><h3>Je aanvraag staat klaar in WhatsApp</h3></div></div><p class="ticket-tekst">Verstuur het bericht in WhatsApp, ' + schoon(d.naam.split(' ')[0]) + '. Kapitein Tim bevestigt daarna of jullie tijd vrij is.</p></div>';
    klaarEl.hidden = false; klaarEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); klaarEl.focus({ preventScroll: true });
  }
  function toonBeheer(b) {
    $$('.boek-paneel', flow).forEach(function (el) { el.hidden = true; });
    $('[data-stappen]', flow).hidden = true; if (balk) balk.hidden = true; kaart.hidden = true;
    flow.parentNode.classList.add('is-klaar');
    klaarEl.innerHTML = ticket(b, true); klaarEl.hidden = false;
    var k = $('[data-annuleer]', klaarEl);
    if (k) k.addEventListener('click', function () {
      if (!k.classList.contains('zeker')) { k.classList.add('zeker'); k.textContent = 'Klik nogmaals om te annuleren'; return; }
      k.disabled = true;
      post('/api/annuleer', { nummer: b.nummer, sleutel: b.sleutel }).then(function (j) { if (j.ok) toonBeheer(j.boeking); else { k.disabled = false; k.classList.remove('zeker'); k.textContent = j.fout || 'Annuleren lukte niet. App of bel ons.'; } });
    });
  }

  /* ---------- start ---------- */
  fetch('aanbod.json').then(function (r) { return r.json(); }).then(function (A) {
    S.A = A;
    var start = q.get('arrangement'), p = A.producten.filter(function (x) { return x.id === start; })[0];
    if (p) { S.product = p.id; S.soort = p.boot; S.volw = Math.max(p.min || 1, Math.min(8, maxPers(p))); }
    tekenStap1();
    haal('/api/status').then(function (j) { S.api = !!j.ok; S.demo = !!j.demo; var l = $('[data-demo]'); if (l && S.demo) l.hidden = false; }).catch(function () { S.api = false; });
    var nr = q.get('boeking'), sl = q.get('sleutel');
    if (nr && sl) haal('/api/boeking?nummer=' + encodeURIComponent(nr) + '&sleutel=' + encodeURIComponent(sl)).then(function (j) { if (j.ok) toonBeheer(j.boeking); }).catch(function () {});
  }).catch(function () { var n = $('.boek-noscript') || document.createElement('p'); n.className = 'boek-noscript'; n.textContent = 'Online reserveren is even niet bereikbaar. App of bel ons, dan regelen we het direct.'; flow.parentNode.insertBefore(n, flow.parentNode.firstChild); });
})();
