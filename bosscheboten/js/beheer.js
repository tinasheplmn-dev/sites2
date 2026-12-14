/* Bossche Boten: beheer van de reserveringen (powered by Mettafel).
   Eén scherm voor de eigenaar: planbord per boot, lijst, aanvragen en blokkades.
   De beheercode gaat als kop mee met elk verzoek en blijft alleen in dit tabblad bewaard. */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return [].slice.call((c || document).querySelectorAll(s)); };
  var euro = function (n) { return '€ ' + Number(n).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var ico = function (id) { return '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#' + id + '"/></svg>'; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var naarMin = function (t) { var x = t.split(':'); return +x[0] * 60 + +x[1]; };
  var uur = function (t) { return t.replace(':', '.'); };
  var dagLang = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' }); };
  var dagKort = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('nl-NL', { weekday: 'short', day: 'numeric', month: 'short' }); };
  var schoon = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var KLEUR = { bbq: 'k-vuur', burger: 'k-vuur', 'bbq-salon': 'k-vuur', borrel: 'k-amber', bier: 'k-amber', drankjes: 'k-amber', 'drankjes-salon': 'k-amber', 'bruin-cafe': 'k-amber', lunch: 'k-groen', 'luxe-lunch': 'k-groen', koffie: 'k-groen', pizzaboot: 'k-groen', stoofboot: 'k-groen' };

  var code = '', D = null, dag = iso(new Date()), filter = 'komend', gezien = null, timer = null;
  try { code = sessionStorage.getItem('bb-beheer') || ''; } catch (e) {}

  function api(pad, body) {
    return fetch(pad, { method: body ? 'POST' : 'GET', headers: { 'x-beheer-code': code, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) { return r.json().then(function (j) { j.httpStatus = r.status; return j; }); });
  }
  function toast(t) { var el = $('[data-toast]'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { el.hidden = true; }, 4200); }

  /* ---------- inloggen ---------- */
  var login = $('[data-login]'), app = $('[data-app]');
  function laad(stil) {
    return api('/api/beheer/data').then(function (j) {
      if (j.httpStatus === 401) { if (!stil) { var f = $('[data-login-fout]'); f.textContent = 'Deze code klopt niet.'; f.hidden = false; } uit(); return; }
      D = j; login.hidden = true; app.hidden = false; $('[data-uit]').hidden = false; $('[data-demo]').hidden = !j.demo;
      try { sessionStorage.setItem('bb-beheer', code); } catch (e) {}
      var nu = D.reserveringen.map(function (r) { return r.nummer; });
      if (gezien) { var nieuw = nu.filter(function (n) { return gezien.indexOf(n) === -1; }); if (nieuw.length) toast('Nieuwe reservering: ' + nieuw.join(', ')); }
      gezien = nu;
      $('[data-stand]').textContent = 'Bijgewerkt om ' + new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' }).replace(':', '.');
      teken();
      if (!timer) timer = setInterval(function () { if (!document.hidden) laad(true); }, 20000);
    }).catch(function () { if (!stil) { var f = $('[data-login-fout]'); f.textContent = 'De server is niet bereikbaar. Draait server.js?'; f.hidden = false; } });
  }
  function uit() { code = ''; try { sessionStorage.removeItem('bb-beheer'); } catch (e) {} clearInterval(timer); timer = null; app.hidden = true; login.hidden = false; $('[data-uit]').hidden = true; }
  login.addEventListener('submit', function (e) { e.preventDefault(); code = login.code.value.trim(); $('[data-login-fout]').hidden = true; laad(false); });
  $('[data-uit]').addEventListener('click', uit);
  if (code) laad(true);

  /* ---------- hulpjes op de data ---------- */
  var actief = function (r) { return r.status !== 'geannuleerd'; };
  var opDag = function (d) { return D.reserveringen.filter(function (r) { return r.datum === d; }).sort(function (a, b) { return a.tijd < b.tijd ? -1 : 1; }); };
  var isKomend = function (r) { return r.datum > iso(new Date()) || (r.datum === iso(new Date()) && naarMin(r.eind) > new Date().getHours() * 60 + new Date().getMinutes()); };

  /* ---------- tekenen ---------- */
  function teken() { tekenPlan(); tekenLijst(); tekenAanvragen(); tekenBlokkades(); }

  function tekenPlan() {
    var T = D.aanbod.tijden, V = D.aanbod.vloot, lijst = opDag(dag), act = lijst.filter(actief);
    $('[data-dagtitel]').textContent = dagLang(dag).replace(/^./, function (c) { return c.toUpperCase(); });
    $('[data-datum]').value = dag;
    var som = function (a, f) { return a.reduce(function (s, r) { return s + f(r); }, 0); };
    $('[data-tegels]').innerHTML = [['Vaarten', act.length, 'i-sloep'], ['Gasten', som(act, function (r) { return r.personen; }), 'i-groep'], ['Omzet', euro(som(act, function (r) { return r.totaal; })), 'i-euro'], ['Nog te betalen', euro(som(act.filter(function (r) { return !r.betaald; }), function (r) { return r.totaal; })), 'i-annuleer']]
      .map(function (t) { return '<div class="b-tegel">' + ico(t[2]) + '<span>' + t[0] + '</span><strong>' + t[1] + '</strong></div>'; }).join('');

    /* het planbord: één rij per boot, boekingen ingepakt op de eerste vrije boot */
    var start = naarMin(T.eerste), eind = naarMin(T.uiterlijkTerug), kol = (eind - start) / 30;
    var blok = D.blokkades.filter(function (b) { return b.datum === dag; });
    var html = '<div class="bord-rij bord-kop" style="--kol:' + kol + '"><span class="bord-naam"></span><div class="bord-baan">';
    for (var u = start; u < eind; u += 60) html += '<span style="grid-column:' + ((u - start) / 30 + 1) + ' / span 2">' + String(u / 60).padStart(2, '0') + '.00</span>';
    html += '</div></div>';
    ['sloep', 'salon'].forEach(function (soort) {
      var n = V[soort].aantal, rijen = [];
      for (var i = 0; i < n; i++) rijen.push([]);
      var dicht = 0; blok.forEach(function (b) { if (b.boot === 'alles' || b.boot === soort) dicht += (b.boot === 'alles' || !b.aantal) ? n : +b.aantal; });
      dicht = Math.min(n, dicht);
      act.filter(function (r) { return r.boot === soort; }).forEach(function (r) {
        var s = naarMin(r.tijd), e = s + r.duur + T.buffer, nodig = r.boten, k = 0;
        for (var i = 0; i < n - dicht && nodig > 0; i++) {
          if (rijen[i].every(function (x) { return s >= x.e || e <= x.s; })) { rijen[i].push({ s: s, e: e, r: r, deel: ++k }); nodig--; }
        }
      });
      for (var j = 0; j < n; j++) {
        var uitVaart = j >= n - dicht;
        html += '<div class="bord-rij' + (uitVaart ? ' is-dicht' : '') + '" style="--kol:' + kol + '"><span class="bord-naam">' + ico(soort === 'salon' ? 'i-salon' : 'i-sloep') + (soort === 'salon' ? 'Salonboot ' : 'Sloep ') + (j + 1) + '</span><div class="bord-baan">' +
          (uitVaart ? '<span class="bord-dicht">Uit de vaart</span>' : rijen[j].map(function (x) {
            var c1 = (x.s - start) / 30 + 1, c2 = Math.min(kol + 1, (x.s + x.r.duur - start) / 30 + 1);
            return '<button type="button" class="bord-blok ' + (KLEUR[x.r.product] || 'k-water') + (x.r.betaald ? '' : ' open') + '" style="grid-column:' + c1 + ' / ' + c2 + '" data-open="' + x.r.nummer + '" title="' + schoon(x.r.productNaam + ', ' + x.r.naam) + '"><b>' + uur(x.r.tijd) + '</b> ' + schoon(x.r.productNaam) + '<em>' + schoon(x.r.naam) + ' · ' + x.r.personen + ' p.' + (x.r.boten > 1 ? ' · boot ' + x.deel + '/' + x.r.boten : '') + '</em></button>';
          }).join('')) + '</div></div>';
      }
    });
    $('[data-bord]').innerHTML = html;

    /* weekregel */
    var d0 = new Date(dag + 'T12:00:00'); d0.setDate(d0.getDate() - (d0.getDay() + 6) % 7); var w = [];
    for (var q = 0; q < 7; q++) { var x = new Date(d0); x.setDate(d0.getDate() + q); w.push(iso(x)); }
    var wk = D.reserveringen.filter(function (r) { return actief(r) && w.indexOf(r.datum) !== -1; });
    $('[data-week]').innerHTML = ico('i-kalender') + 'Deze week: <b>' + wk.length + ' vaarten</b>, <b>' + som(wk, function (r) { return r.personen; }) + ' gasten</b> en <b>' + euro(som(wk, function (r) { return r.totaal; })) + '</b> omzet.';

    $('[data-daglijst]').innerHTML = lijst.length ? lijst.map(kaartje).join('') : '<p class="b-leeg">Geen vaarten op deze dag.</p>';
  }

  function badge(r) { return r.status === 'geannuleerd' ? '<span class="b-badge weg">Geannuleerd</span>' : r.betaald ? '<span class="b-badge ok">Betaald</span>' : '<span class="b-badge open">Nog te betalen</span>'; }
  function kaartje(r) {
    return '<button type="button" class="b-kaart' + (actief(r) ? '' : ' is-weg') + '" data-open="' + r.nummer + '"><span class="b-tijd"><b>' + uur(r.tijd) + '</b><em>tot ' + uur(r.eind) + '</em></span><span class="b-kaart-midden"><strong>' + schoon(r.productNaam) + ' <small>' + schoon(r.optieNaam) + '</small></strong><span>' + schoon(r.naam) + ' · ' + r.personen + ' personen · ' + r.boten + ' ' + (r.boten > 1 ? D.aanbod.vloot[r.boot].meervoud : D.aanbod.vloot[r.boot].naam) + (r.wensen ? ' · ' + ico('i-salade') + 'wensen' : '') + (r.hond ? ' · ' + ico('i-hond') + 'hond' : '') + '</span></span><span class="b-kaart-eind"><b>' + euro(r.totaal) + '</b>' + badge(r) + '</span></button>';
  }

  function tekenLijst() {
    var z = ($('[data-zoek]').value || '').toLowerCase().trim();
    var alle = D.reserveringen.slice().sort(function (a, b) { return (a.datum + a.tijd) < (b.datum + b.tijd) ? -1 : 1; });
    var komend = alle.filter(function (r) { return actief(r) && isKomend(r); });
    $('[data-tel-lijst]').textContent = komend.length;
    var rijen = filter === 'komend' ? komend : filter === 'onbetaald' ? alle.filter(function (r) { return actief(r) && !r.betaald; }) : filter === 'geannuleerd' ? alle.filter(function (r) { return !actief(r); }).reverse() : alle.filter(function (r) { return actief(r) && !isKomend(r); }).reverse();
    if (z) rijen = alle.filter(function (r) { return (r.naam + ' ' + r.nummer + ' ' + r.productNaam + ' ' + r.email + ' ' + (r.bedrijf || '')).toLowerCase().indexOf(z) !== -1; });
    $('[data-tabel]').innerHTML = rijen.length ? rijen.map(function (r) {
      return '<tr data-open="' + r.nummer + '" tabindex="0"' + (actief(r) ? '' : ' class="is-weg"') + '><td><b>' + dagKort(r.datum) + '</b><small>' + uur(r.tijd) + ' tot ' + uur(r.eind) + '</small></td><td>' + schoon(r.productNaam) + '<small>' + schoon(r.optieNaam) + '</small></td><td>' + schoon(r.naam) + '<small>' + schoon(r.nummer) + '</small></td><td>' + r.personen + ' p.<small>' + r.boten + ' ' + (r.boten > 1 ? 'boten' : 'boot') + '</small></td><td><b>' + euro(r.totaal) + '</b></td><td>' + badge(r) + '</td></tr>';
    }).join('') : '<tr><td colspan="6" class="b-leeg">Niets gevonden.</td></tr>';
  }

  function tekenAanvragen() {
    var lijst = D.aanvragen.slice().reverse(), nieuw = lijst.filter(function (a) { return a.status === 'nieuw'; }).length;
    $('[data-tel-aanvragen]').textContent = nieuw || '';
    $('[data-aanvragen]').innerHTML = lijst.length ? lijst.map(function (a) {
      var tel = (a.telefoon || '').replace(/\D/g, '').replace(/^0/, '31');
      return '<article class="b-aanvraag is-' + a.status + '"><header><strong>' + schoon(a.onderwerp) + '</strong><span class="b-badge ' + (a.status === 'nieuw' ? 'open' : 'ok') + '">' + a.status + '</span></header><p class="b-meta">' + schoon(a.naam) + (a.bedrijf ? ' (' + schoon(a.bedrijf) + ')' : '') + (a.personen ? ' · ' + a.personen + ' personen' : '') + (a.datum ? ' · ' + dagLang(a.datum) : '') + '</p>' + (a.bericht ? '<p>' + schoon(a.bericht) + '</p>' : '') + '<div class="b-acties"><a class="knop knop-lijn knop-klein" href="mailto:' + schoon(a.email) + '?subject=' + encodeURIComponent('Je aanvraag bij Bossche Boten: ' + a.onderwerp) + '">' + ico('i-mail') + '<span>Mail</span></a>' + (tel ? '<a class="knop knop-lijn knop-klein" href="https://wa.me/' + tel + '" target="_blank" rel="noopener">' + ico('i-whatsapp') + '<span>WhatsApp</span></a>' : '') + (a.status !== 'afgerond' ? '<button type="button" class="knop knop-rood knop-klein" data-aanvraag="' + a.id + '" data-status="' + (a.status === 'nieuw' ? 'beantwoord' : 'afgerond') + '"><span>' + (a.status === 'nieuw' ? 'Markeer als beantwoord' : 'Afronden') + '</span></button>' : '') + '</div><small>' + schoon(a.id) + ' · ' + new Date(a.aangemaakt).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' }) + '</small></article>';
    }).join('') : '<p class="b-leeg">Nog geen aanvragen.</p>';
  }

  function tekenBlokkades() {
    var lijst = D.blokkades.slice().sort(function (a, b) { return a.datum < b.datum ? -1 : 1; });
    $('[data-blokkades]').innerHTML = lijst.length ? lijst.map(function (b) {
      return '<article class="b-aanvraag"><header><strong>' + dagLang(b.datum) + '</strong><span class="b-badge weg">' + (b.boot === 'alles' ? 'Hele dag dicht' : (b.aantal || 'Alle') + ' ' + (b.boot === 'salon' ? 'salonboten' : 'sloepen') + ' uit de vaart') + '</span></header>' + (b.reden ? '<p>' + schoon(b.reden) + '</p>' : '') + '<div class="b-acties"><button type="button" class="knop knop-lijn knop-klein" data-blok-weg="' + b.id + '"><span>Blokkade opheffen</span></button></div></article>';
    }).join('') : '<p class="b-leeg">Geen blokkades. Alle boten zijn te boeken.</p>';
  }

  /* ---------- de lade met één reservering ---------- */
  var lade = $('[data-lade]');
  function open(nummer) {
    var r = D.reserveringen.filter(function (x) { return x.nummer === nummer; })[0]; if (!r) return;
    var tel = (r.telefoon || '').replace(/\D/g, '').replace(/^0/, '31');
    lade.innerHTML = '<div class="lade-kop"><div><span>' + schoon(r.nummer) + '</span><h2>' + schoon(r.productNaam) + '</h2><p>' + schoon(r.optieNaam) + '</p></div><button type="button" class="b-rond" data-lade-dicht aria-label="Sluiten">' + ico('i-sluit') + '</button></div>' +
      '<div class="lade-inhoud">' + badge(r) +
      '<dl><div><dt>Wanneer</dt><dd>' + dagLang(r.datum) + ', ' + uur(r.tijd) + ' tot ' + uur(r.eind) + '</dd></div><div><dt>Groep</dt><dd>' + r.volwassenen + ' volwassenen' + (r.kinderen ? ', ' + r.kinderen + ' kinderen' : '') + ' · ' + r.boten + ' ' + (r.boten > 1 ? D.aanbod.vloot[r.boot].meervoud : D.aanbod.vloot[r.boot].naam) + '</dd></div><div><dt>Bedrag</dt><dd>' + euro(r.totaal) + '</dd></div><div><dt>Gast</dt><dd>' + schoon(r.naam) + (r.bedrijf ? ' (' + schoon(r.bedrijf) + ')' : '') + '</dd></div>' +
      (r.gelegenheid ? '<div><dt>Gelegenheid</dt><dd>' + schoon(r.gelegenheid) + '</dd></div>' : '') + (r.wensen ? '<div><dt>Wensen</dt><dd>' + schoon(r.wensen) + '</dd></div>' : '') + (r.hond ? '<div><dt>Hond</dt><dd>Er gaat een hond mee</dd></div>' : '') +
      '<div><dt>Geboekt</dt><dd>' + new Date(r.aangemaakt).toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) + (r.bron === 'demo' ? ' (demodata)' : ' via de website') + '</dd></div></dl>' +
      '<div class="b-acties"><a class="knop knop-lijn knop-klein" href="tel:' + schoon(r.telefoon) + '">' + ico('i-tel') + '<span>' + schoon(r.telefoon) + '</span></a>' + (tel ? '<a class="knop knop-lijn knop-klein" href="https://wa.me/' + tel + '?text=' + encodeURIComponent('Ahoy ' + r.naam.split(' ')[0] + '! Over je reservering ' + r.nummer + ' bij Bossche Boten: ') + '" target="_blank" rel="noopener">' + ico('i-whatsapp') + '<span>WhatsApp</span></a>' : '') + '<a class="knop knop-lijn knop-klein" href="mailto:' + schoon(r.email) + '?subject=' + encodeURIComponent('Je reservering ' + r.nummer + ' bij Bossche Boten') + '">' + ico('i-mail') + '<span>Mail</span></a></div>' +
      '<label class="veld"><span>Notitie voor de schipper</span><textarea rows="3" data-notitie>' + schoon(r.notitie) + '</textarea></label>' +
      '<div class="b-acties">' + (actief(r) ? '<button type="button" class="knop knop-rood knop-klein" data-actie="' + (r.betaald ? 'onbetaald' : 'betaald') + '">' + ico('i-euro') + '<span>' + (r.betaald ? 'Zet terug op niet betaald' : 'Markeer als betaald') + '</span></button>' : '') + '<button type="button" class="knop knop-lijn knop-klein" data-actie="notitie"><span>Notitie opslaan</span></button>' + (actief(r) ? '<button type="button" class="knop knop-lijn knop-klein lade-weg" data-actie="annuleer"><span>Annuleren</span></button>' : '<button type="button" class="knop knop-lijn knop-klein" data-actie="herstel"><span>Annulering terugdraaien</span></button>') + '</div></div>';
    lade.hidden = false; lade.setAttribute('data-nummer', nummer); document.body.classList.add('lade-open');
  }
  function dicht() { lade.hidden = true; document.body.classList.remove('lade-open'); }
  lade.addEventListener('click', function (e) {
    var k = e.target.closest('button'); if (!k) return;
    if (k.hasAttribute('data-lade-dicht')) return dicht();
    var actie = k.getAttribute('data-actie'); if (!actie) return;
    if (actie === 'annuleer' && !k.classList.contains('zeker')) { k.classList.add('zeker'); $('span', k).textContent = 'Klik nogmaals om te annuleren'; return; }
    var nummer = lade.getAttribute('data-nummer');
    api('/api/beheer/reservering', { nummer: nummer, actie: actie, notitie: $('[data-notitie]', lade).value }).then(function (j) {
      if (!j.ok) return toast(j.fout || 'Dat lukte niet.');
      toast({ betaald: 'Gemarkeerd als betaald.', onbetaald: 'Teruggezet op niet betaald.', notitie: 'Notitie opgeslagen.', annuleer: 'Reservering geannuleerd. De boot is weer vrij.', herstel: 'Annulering teruggedraaid.' }[actie]);
      laad(true).then(function () { open(nummer); });
    });
  });

  /* ---------- gebeurtenissen ---------- */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-open]'); if (t && !lade.contains(t)) return open(t.getAttribute('data-open'));
    var k = e.target.closest('button'); if (!k) return;
    if (k.hasAttribute('data-tab')) { $$('[data-tab]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === k)); }); $$('[data-paneel]').forEach(function (p) { p.hidden = p.getAttribute('data-paneel') !== k.getAttribute('data-tab'); }); }
    else if (k.hasAttribute('data-dag')) { var d = new Date(dag + 'T12:00:00'); d.setDate(d.getDate() + +k.getAttribute('data-dag')); dag = iso(d); tekenPlan(); }
    else if (k.hasAttribute('data-vandaag')) { dag = iso(new Date()); tekenPlan(); }
    else if (k.hasAttribute('data-f')) { filter = k.getAttribute('data-f'); $$('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === k)); }); $('[data-zoek]').value = ''; tekenLijst(); }
    else if (k.hasAttribute('data-aanvraag')) api('/api/beheer/aanvraag', { id: k.getAttribute('data-aanvraag'), status: k.getAttribute('data-status') }).then(function () { laad(true); });
    else if (k.hasAttribute('data-blok-weg')) api('/api/beheer/blokkade', { verwijder: k.getAttribute('data-blok-weg') }).then(function () { toast('Blokkade opgeheven.'); laad(true); });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !lade.hidden) dicht();
    if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-open]')) open(e.target.getAttribute('data-open'));
  });
  $('[data-datum]').addEventListener('change', function (e) { if (e.target.value) { dag = e.target.value; tekenPlan(); } });
  $('[data-zoek]').addEventListener('input', tekenLijst);
  $('[data-blok-form]').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    api('/api/beheer/blokkade', { datum: f.datum.value, boot: f.boot.value, aantal: f.aantal.value, reden: f.reden.value }).then(function (j) { if (!j.ok) return toast(j.fout); f.reset(); toast('Blokkade toegevoegd. Deze boten zijn niet meer te boeken.'); laad(true); });
  });
})();
