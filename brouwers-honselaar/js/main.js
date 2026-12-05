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
  document.querySelectorAll('[data-open-status]').forEach(function (chip) {
    var t = nu(), werkdag = t.dag >= 1 && t.dag <= 5, open = false, tekst;
    if (werkdag && t.min >= 540 && t.min < 750) { open = true; tekst = 'Kantoor nu open, tot 12.30 uur'; }
    else if (werkdag && t.min >= 810 && t.min < 1050) { open = true; tekst = 'Kantoor nu open, tot 17.30 uur'; }
    else if (werkdag && t.min >= 750 && t.min < 810) tekst = 'Lunchpauze, om 13.30 uur weer open';
    else if (werkdag && t.min < 540) tekst = 'Kantoor vandaag open vanaf 9.00 uur';
    else if (t.dag === 5 || t.dag === 6) tekst = 'Maandag weer open, daarbuiten op afspraak';
    else tekst = 'Morgen weer open vanaf 9.00 uur';
    chip.innerHTML = '<span class="stip' + (open ? '' : ' dicht') + '" aria-hidden="true"></span> ' + tekst;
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

  /* ---------- bezichtiging: woning voorinvullen ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-woning]');
    if (!a) return;
    var sel = document.querySelector('select[name="woning"]');
    if (!sel) return;
    e.preventDefault();
    [].forEach.call(sel.options, function (o) { if (o.textContent === a.dataset.woning) sel.value = o.value; });
    document.getElementById('bezichtiging').scrollIntoView({ behavior: 'smooth', block: 'start' });
    var naam = document.querySelector('#bezichtiging input[name="naam"]');
    if (naam) setTimeout(function () { naam.focus({ preventScroll: true }); }, 700);
  });

  /* ---------- mobiel menu: sluitknop ---------- */
  var sluit = document.querySelector('[data-menu-sluit]');
  var menuknop = document.querySelector('[data-menuknop]');
  if (sluit && menuknop) sluit.addEventListener('click', function () { menuknop.click(); });
})();
