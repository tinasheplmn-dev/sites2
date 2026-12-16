/* Aanvraagformulier voor de gratis waardebepaling, powered by Mettafel.
   Zoekt het huis op in het Kadaster zodra postcode en huisnummer kloppen. Er verschijnt bewust geen bedrag:
   het kantoor neemt contact op. Werkt het Kadaster niet, dan kan de aanvraag gewoon verstuurd worden. */
(function () {
  'use strict';
  var el = document.querySelector('[data-waarde]'); if (!el) return;
  var K = window.BHKadaster, f = el.querySelector('form'), vak = el.querySelector('[data-huis]'), fout = el.querySelector('.fout'), knop = f.querySelector('button[type="submit"]'), huis = null, laatst = '', timer, beurt = 0;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function meld(t) { fout.textContent = t || ''; fout.hidden = !t; }
  function zoek(keuze) {
    var a = K.lees(f.postcode.value, f.nummer.value), sleutel = a ? a.pc + a.nr + a.toev + (keuze || '') : '';
    if (sleutel === laatst) return; laatst = sleutel; huis = null; var mijn = ++beurt;
    if (!a) { vak.hidden = true; vak.innerHTML = ''; return; }
    vak.hidden = false; vak.className = 'kd'; vak.innerHTML = '<p class="kd-melding">We zoeken je huis op in het Kadaster...</p>';
    K.zoek(a.pc, a.nr + a.toev, keuze).then(function (r) {
      if (mijn !== beurt) return;
      if (r.huis) { huis = r.huis; vak.className = 'kd gevonden'; vak.innerHTML = K.kaart(huis); }
      else if (r.keuzes) vak.innerHTML = '<fieldset><legend>Welk adres is het?</legend><div class="keuzes">' + r.keuzes.map(function (k) { return '<button type="button" data-kies="' + esc(k.nummer) + '">' + esc(k.naam) + '</button>'; }).join('') + '</div></fieldset>';
      else vak.innerHTML = '<p class="kd-melding">Dit adres vinden we niet in het Kadaster. Kloppen je postcode en huisnummer?</p>';
    }).catch(function () { if (mijn === beurt) vak.innerHTML = '<p class="kd-melding">Het Kadaster geeft even geen antwoord. Je kunt je aanvraag gewoon versturen.</p>'; });
  }
  ['postcode', 'nummer'].forEach(function (n) { f[n].addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(zoek, 600); }); f[n].addEventListener('change', function () { clearTimeout(timer); zoek(); }); });
  vak.addEventListener('click', function (e) { var b = e.target.closest('[data-kies]'); if (b) zoek(b.dataset.kies); });
  f.addEventListener('submit', function (e) {
    e.preventDefault(); meld();
    var a = K.lees(f.postcode.value, f.nummer.value), mist = [];
    if (!a) mist.push('je postcode en huisnummer'); if (!f.naam.value.trim()) mist.push('je naam'); if (f.telefoon.value.replace(/\D/g, '').length < 10) mist.push('een telefoonnummer van 10 cijfers');
    if (mist.length) return meld('Vul nog in: ' + mist.join(', ').replace(/, ([^,]*)$/, ' en $1') + '.');
    var adres = huis ? huis.adres : a.pc.replace(/(\d{4})/, '$1 ') + ', huisnummer ' + a.nr + a.toev, tekst = knop.textContent;
    knop.disabled = true; knop.textContent = 'Versturen...';
    fetch('api/waardebepaling', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ naam: f.naam.value.trim(), telefoon: f.telefoon.value.trim(), email: f.email.value.trim(), adres: adres, opmerking: huis ? K.samenvatting(huis) : '' }) }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) throw new Error(j.fout || '');
      var k = el.querySelector('[data-klaar]'); k.querySelector('[data-nummer]').textContent = 'Aanvraag ' + j.id; k.querySelector('[data-voor]').textContent = huis ? huis.straat + ' ' + huis.nr : 'je huis';
      f.hidden = true; k.hidden = false; k.setAttribute('tabindex', '-1'); k.focus({ preventScroll: true });
      var top = el.getBoundingClientRect().top; if (top < 70) window.scrollTo({ top: scrollY + top - 120, behavior: 'smooth' });
    }).catch(function () { meld('Versturen lukte niet. Bel 073 503 2062, dan maken we meteen een afspraak.'); }).then(function () { knop.disabled = false; knop.textContent = tekst; });
  });
  /* vanaf de homepage of de kaart: het adres komt via sessionStorage, niet via de url */
  try { var h = JSON.parse(sessionStorage.getItem('bh-adres') || 'null'); sessionStorage.removeItem('bh-adres'); if (h && h.postcode) { f.postcode.value = h.postcode; f.nummer.value = h.nummer || ''; zoek(); window.addEventListener('load', function () { document.getElementById('waardebepaling').scrollIntoView(); }); } } catch (e) {}
})();
