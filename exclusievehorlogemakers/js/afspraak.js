/* Afspraak plannen in drie stappen: wens en horloge, dag en tijd, gegevens.
   Tijden komen uit assets/agenda.json; bezette tijden vraagt het script op bij
   de eigen backend (powered by Mettafel). Alexander bevestigt elke afspraak. */
(function () {
  'use strict';
  var form = document.getElementById('afspraak');
  if (!form) return;
  var stappen = [].slice.call(form.querySelectorAll('[data-stap]'));
  var balk = [].slice.call(document.querySelectorAll('[data-balkstap]'));
  var dagenEl = form.querySelector('[data-dagen]');
  var tijdenEl = form.querySelector('[data-tijden]');
  var datumVeld = form.querySelector('[data-datum]');
  var tijdVeld = form.querySelector('[data-tijd]');
  var DAG = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'];
  var DAG_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
  var agenda = null, huidig = 0;
  var twee = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + twee(d.getMonth() + 1) + '-' + twee(d.getDate()); };
  var minuten = function (t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; };
  var tijdTekst = function (m) { return twee(Math.floor(m / 60)) + ':' + twee(m % 60); };

  function toon(n) {
    huidig = n;
    stappen.forEach(function (s, i) { s.hidden = i !== n; });
    balk.forEach(function (b, i) { b.classList.toggle('aan', i <= n); });
    var kop = stappen[n].querySelector('h2');
    var top = form.closest('.paneel').getBoundingClientRect().top + window.scrollY - 110;
    if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
    if (kop) { kop.setAttribute('tabindex', '-1'); kop.focus({ preventScroll: true }); }
  }

  /* ---------- samenvatting ---------- */
  var svWens = document.querySelector('[data-sv-wens]');
  var svHorloge = document.querySelector('[data-sv-horloge]');
  var svMoment = document.querySelector('[data-sv-moment]');
  function moment() {
    if (!datumVeld.value || !tijdVeld.value) return '';
    var d = new Date(datumVeld.value + 'T12:00:00');
    return DAG_LANG[d.getDay()] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()] + ', ' + tijdVeld.value + ' uur';
  }
  function samenvatting() {
    var w = form.querySelector('[name="wens"]:checked');
    svWens.textContent = w ? w.value : '';
    svHorloge.textContent = [form.merk.value, form.model.value].filter(Boolean).join(' ') || 'nog in te vullen';
    svMoment.textContent = moment() || 'kies een dag en tijd';
  }
  form.addEventListener('input', samenvatting);
  form.addEventListener('change', samenvatting);

  /* ---------- dagen en tijden ---------- */
  function tekenDagen() {
    var nu = new Date(), lijst = [];
    for (var n = 0; n < agenda.dagenVooruit; n++) {
      var d = new Date(nu.getFullYear(), nu.getMonth(), nu.getDate() + n);
      var venster = agenda.dagen[d.getDay()] || [];
      if (!venster.length || agenda.geslotenOp.indexOf(iso(d)) > -1) continue;
      var laatste = new Date(iso(d) + 'T' + venster[1] + ':00').getTime() - agenda.duurMinuten * 60e3;
      if (laatste < Date.now() + agenda.minimaalUrenVooraf * 3600e3) continue;
      lijst.push(d);
    }
    dagenEl.innerHTML = lijst.map(function (d) {
      return '<button type="button" class="dag" aria-pressed="false" data-dag="' + iso(d) + '"><small>' + DAG[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + MAAND[d.getMonth()].slice(0, 3) + '</small></button>';
    }).join('');
  }
  function kiesDag(knop) {
    dagenEl.querySelectorAll('.dag').forEach(function (b) { b.setAttribute('aria-pressed', String(b === knop)); });
    datumVeld.value = knop.dataset.dag; tijdVeld.value = '';
    var d = new Date(knop.dataset.dag + 'T12:00:00');
    var venster = agenda.dagen[d.getDay()];
    var grens = Date.now() + agenda.minimaalUrenVooraf * 3600e3;
    tijdenEl.innerHTML = '<p style="color:var(--dim)">Beschikbaarheid laden...</p>';
    fetch('/api/bezet?datum=' + knop.dataset.dag, { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.ok ? r.json() : { bezet: [] }; })
      .catch(function () { return { bezet: [] }; })
      .then(function (j) {
        var bezet = j.bezet || [], html = '';
        for (var m = minuten(venster[0]); m + agenda.duurMinuten <= minuten(venster[1]); m += agenda.duurMinuten) {
          var t = tijdTekst(m);
          var moment = new Date(knop.dataset.dag + 'T' + t + ':00').getTime();
          var weg = bezet.indexOf(t) > -1 || moment < grens;
          html += '<button type="button" class="tijd" aria-pressed="false" data-t="' + t + '"' + (weg ? ' disabled aria-label="' + t + ', niet beschikbaar"' : '') + '>' + t + '</button>';
        }
        tijdenEl.innerHTML = html || '<p style="color:var(--dim)">Deze dag is vol. Kies een andere dag.</p>';
      });
    samenvatting();
  }
  dagenEl.addEventListener('click', function (e) { var b = e.target.closest('.dag'); if (b) kiesDag(b); });
  tijdenEl.addEventListener('click', function (e) {
    var b = e.target.closest('.tijd'); if (!b || b.disabled) return;
    tijdenEl.querySelectorAll('.tijd').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
    tijdVeld.value = b.dataset.t;
    form.querySelector('[data-stapfout]').hidden = true;
    samenvatting();
  });

  /* ---------- navigatie tussen stappen ---------- */
  form.querySelectorAll('[data-volgende]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.hasAttribute('data-vereist-tijd') && !tijdVeld.value) {
        var f = form.querySelector('[data-stapfout]'); f.hidden = false; f.textContent = 'Kies een dag en een tijd.'; return;
      }
      toon(Math.min(huidig + 1, stappen.length - 1));
    });
  });
  form.querySelectorAll('[data-vorige]').forEach(function (b) { b.addEventListener('click', function () { toon(Math.max(huidig - 1, 0)); }); });

  /* ---------- foto's ---------- */
  var upload = form.querySelector('[data-upload]'), bestandVeld = upload.querySelector('input'), voor = form.querySelector('[data-voorvertoning]'), fotos = [];
  function voegToe(l) { [].slice.call(l).forEach(function (f) { if (/^image\//.test(f.type) && fotos.length < 4) fotos.push(f); }); voor.innerHTML = ''; fotos.forEach(function (f) { var im = new Image(); im.alt = f.name; im.src = URL.createObjectURL(f); voor.appendChild(im); }); }
  bestandVeld.addEventListener('change', function () { fotos = []; voegToe(bestandVeld.files); });
  ['dragenter', 'dragover'].forEach(function (t) { upload.addEventListener(t, function (e) { e.preventDefault(); upload.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (t) { upload.addEventListener(t, function (e) { e.preventDefault(); upload.classList.remove('over'); }); });
  upload.addEventListener('drop', function (e) { voegToe(e.dataTransfer.files); });

  /* ---------- verzenden ---------- */
  function markeer(v, tekst) {
    var w = v.closest('.veld'); w.classList.add('fout');
    var m = w.querySelector('.foutmelding'); if (!m) { m = document.createElement('span'); m.className = 'foutmelding'; w.appendChild(m); }
    m.textContent = tekst;
    v.addEventListener('input', function () { w.classList.remove('fout'); m.textContent = ''; }, { once: true });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var eerste = null;
    [form.naam, form.telefoon, form.email].forEach(function (v) {
      var mailFout = v.type === 'email' && v.value && !/^\S+@\S+\.\S+$/.test(v.value);
      if (!v.value.trim() || mailFout) { markeer(v, mailFout ? 'Dit e-mailadres klopt niet helemaal.' : 'Vul dit even in.'); eerste = eerste || v; }
    });
    if (eerste) { eerste.focus(); return; }
    if (!tijdVeld.value) { toon(1); return; }
    var data = new FormData();
    ['naam', 'telefoon', 'email', 'merk', 'model', 'klacht', 'datum', 'tijd'].forEach(function (k) { data.append(k, form[k].value); });
    data.append('wens', form.querySelector('[name="wens"]:checked').value);
    fotos.forEach(function (f) { data.append('fotos', f, f.name); });
    var knop = form.querySelector('[type="submit"]'), fout = form.querySelector('[data-formfout]');
    knop.disabled = true; var oud = knop.innerHTML; knop.textContent = 'Versturen...'; fout.hidden = true;
    fetch('/api/afspraak', { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.ok) throw new Error(res.j.fout || 'Er ging iets mis.');
        var m = moment();
        form.hidden = true; document.querySelector('.stappenbalk').hidden = true;
        var b = document.querySelector('[data-bevestiging]');
        b.querySelector('[data-nummer]').textContent = res.j.id;
        b.querySelector('[data-bev-moment]').textContent = m;
        var start = datumVeld.value.replace(/-/g, '') + 'T' + tijdVeld.value.replace(':', '') + '00';
        var eindM = minuten(tijdVeld.value) + agenda.duurMinuten;
        var eind = datumVeld.value.replace(/-/g, '') + 'T' + twee(Math.floor(eindM / 60)) + twee(eindM % 60) + '00';
        var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Exclusieve Horlogemakers//Afspraak//NL', 'BEGIN:VEVENT', 'UID:' + res.j.id + '@exclusievehorlogemakers.nl', 'DTSTART;TZID=Europe/Amsterdam:' + start, 'DTEND;TZID=Europe/Amsterdam:' + eind, 'SUMMARY:Afspraak Exclusieve Horlogemakers (nog te bevestigen)', 'LOCATION:Oberon 36\\, 5221 LV \'s-Hertogenbosch', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
        b.querySelector('[data-ics]').href = 'data:text/calendar;charset=utf-8,' + encodeURIComponent(ics);
        b.hidden = false; b.focus();
      })
      .catch(function (err) {
        knop.disabled = false; knop.innerHTML = oud; fout.hidden = false;
        fout.textContent = 'Versturen lukte niet (' + err.message + '). Kies eventueel een ander moment, of stuur een WhatsApp.';
        if (/bezet/i.test(err.message) && datumVeld.value) { var d = dagenEl.querySelector('[data-dag="' + datumVeld.value + '"]'); if (d) kiesDag(d); }
      });
  });

  /* ---------- start ---------- */
  var q = new URLSearchParams(location.search);
  if (q.get('merk')) form.merk.value = q.get('merk');
  if (q.get('wens')) { var w = form.querySelector('[data-id="' + q.get('wens') + '"]'); if (w) w.checked = true; }
  fetch('assets/agenda.json').then(function (r) { return r.json(); }).then(function (a) { agenda = a; tekenDagen(); }).catch(function () {
    dagenEl.innerHTML = '<p>De agenda laadt niet. Bel of app ons voor een afspraak.</p>';
  });
  toon(0);
  samenvatting();
})();
