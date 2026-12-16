/* Brouwers Honselaar: site-eigen gedrag. Motion zit in motion.js.
   Openstatus (met lunchpauze), aanbodfilter, bezichtiging voorinvullen, mobiel menu sluiten. */
(function () {
  'use strict';

  /* ---------- openstatus: ma t/m vr 9.00-12.30 en 13.30-17.30 ---------- */
  function nu() {
    try {
      var f = new Intl.DateTimeFormat('nl-NL', { timeZone: 'Europe/Amsterdam', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
      var d = {}; f.formatToParts(new Date()).forEach(function (p) { d[p.type] = p.value; });
      var dag = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'].indexOf(d.weekday.replace('.', '').slice(0, 2));
      return { dag: dag < 0 ? new Date().getDay() : dag, min: parseInt(d.hour, 10) * 60 + parseInt(d.minute, 10) };
    } catch (e) { var n = new Date(); return { dag: n.getDay(), min: n.getHours() * 60 + n.getMinutes() }; }
  }
  function openStatus() {
    var t = nu(), werkdag = t.dag >= 1 && t.dag <= 5, open = false, tekst;
    if (werkdag && t.min >= 540 && t.min < 750) { open = true; tekst = 'Kantoor nu open, tot 12.30 uur'; }
    else if (werkdag && t.min >= 810 && t.min < 1050) { open = true; tekst = 'Kantoor nu open, tot 17.30 uur'; }
    else if (werkdag && t.min >= 750 && t.min < 810) tekst = 'Lunchpauze, om 13.30 uur weer open';
    else if (werkdag && t.min < 540) tekst = 'Kantoor vandaag open vanaf 9.00 uur';
    else if (t.dag === 5 || t.dag === 6) tekst = 'Maandag weer open, daarbuiten op afspraak';
    else tekst = 'Morgen weer open vanaf 9.00 uur';
    return { open: open, tekst: tekst };
  }
  window.BHOpen = openStatus;
  document.querySelectorAll('[data-open-status]').forEach(function (chip) {
    var s = openStatus();
    chip.innerHTML = '<span class="stip' + (s.open ? '' : ' dicht') + '" aria-hidden="true"></span> ' + s.tekst;
  });

  /* ---------- aanbodfilter (start op "te koop") ---------- */
  var filter = document.querySelector('[data-aanbod-filter]');
  var woningen = document.querySelectorAll('[data-aanbod-lijst] .woning');
  if (filter && woningen.length) {
    var teller = document.querySelector('[data-aanbod-teller]');
    var pas = function (f) {
      var n = 0;
      woningen.forEach(function (w) {
        var s = w.dataset.status;
        var toon = f === 'alles' || (f === 'te-koop' ? s !== 'verkocht-onder-voorbehoud' : f === 'berlicum' ? (w.dataset.plaats === 'Berlicum' && s !== 'verkocht-onder-voorbehoud') : s === f);
        w.hidden = !toon; if (toon) n++;
      });
      if (teller) teller.textContent = n + (n === 1 ? ' woning' : ' woningen');
    };
    filter.addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (!b) return;
      filter.querySelectorAll('button').forEach(function (k) { k.setAttribute('aria-pressed', String(k === b)); });
      pas(b.dataset.filter);
    });
    var start = filter.querySelector('[aria-pressed="true"]');
    pas(start ? start.dataset.filter : 'alles');
    /* een link naar #id van een verkochte woning: toon dan alles */
    if (location.hash) { var doel = document.querySelector(location.hash); if (doel && doel.hidden) { filter.querySelector('[data-filter="alles"]').click(); doel.scrollIntoView(); } }
  }

  /* ---------- bezichtiging: woning voorinvullen in de agenda ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-woning]:not([data-planner])');
    var el = document.querySelector('[data-planner]');
    if (!a || !el || !el.bhPlanner) return;
    e.preventDefault(); el.bhPlanner.woning(a.dataset.woning);
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  /* ---------- adresbalk: adres meenemen naar de waardecheck ---------- */
  document.querySelectorAll('[data-adresbalk]').forEach(function (f) {
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      try { sessionStorage.setItem('bh-adres', JSON.stringify({ postcode: f.postcode.value.trim(), nummer: f.nummer.value.trim() })); } catch (err) {}
      location.href = f.getAttribute('action');
    });
  });

  /* ---------- woningpagina: foto of luchtfoto ---------- */
  document.querySelectorAll('[data-beeldkeuze]').forEach(function (el) {
    var knoppen = el.querySelectorAll('button'), beelden = el.querySelectorAll('.wp-beeld');
    knoppen.forEach(function (k, i) { k.addEventListener('click', function () { knoppen.forEach(function (x, j) { x.setAttribute('aria-pressed', String(i === j)); beelden[j].hidden = i !== j; }); }); });
  });

  /* ---------- mobiel menu: sluitknop ---------- */
  var sluit = document.querySelector('[data-menu-sluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); });
})();
