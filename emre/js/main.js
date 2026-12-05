/* Site-eigen gedrag bovenop motion.js: live openstatus, vandaag-markering
   en pijlen voor de reviewcarrousel. Alles fail-open: zonder JavaScript
   staan de vaste openingstijden en alle reviews er gewoon. */
(function () {
  'use strict';

  var dagen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var tijden = {};
  try { tijden = JSON.parse(document.body.getAttribute('data-tijden') || '{}'); } catch (e) { tijden = {}; }

  function minuten(hhmm) { var d = hhmm.split(':'); return +d[0] * 60 + +d[1]; }

  function status() {
    var nu = new Date();
    var dag = nu.getDay();
    var m = nu.getHours() * 60 + nu.getMinutes();
    var vandaag = tijden[dag];
    if (vandaag && m >= minuten(vandaag[0]) && m < minuten(vandaag[1])) {
      return { open: true, tekst: 'Nu open, tot ' + vandaag[1] + ' uur' };
    }
    if (vandaag && m < minuten(vandaag[0])) {
      return { open: false, tekst: 'Vandaag open vanaf ' + vandaag[0] + ' uur' };
    }
    for (var i = 1; i <= 7; i++) {
      var d = (dag + i) % 7;
      if (tijden[d]) {
        var wanneer = i === 1 ? 'morgen' : dagen[d];
        return { open: false, tekst: 'Nu gesloten, ' + wanneer + ' open vanaf ' + tijden[d][0] + ' uur' };
      }
    }
    return null;
  }

  var s = status();
  if (s) {
    document.querySelectorAll('[data-openstatus], [data-openstatus-lang]').forEach(function (el) {
      var t = el.querySelector('.status-tekst');
      var stip = el.querySelector('.stip');
      if (t) t.textContent = s.tekst;
      if (stip) stip.classList.toggle('dicht', !s.open);
    });
  }
  var rij = document.querySelector('tr[data-dag="' + new Date().getDay() + '"]');
  if (rij) rij.classList.add('vandaag');

  /* reviewcarrousel: pijlen scrollen één kaart op mobiel */
  var car = document.querySelector('[data-carrousel]');
  if (car) {
    var stap = function (r) {
      var kaart = car.firstElementChild;
      var w = kaart ? kaart.getBoundingClientRect().width + 16 : 300;
      car.scrollBy({ left: r * w, behavior: 'smooth' });
    };
    var v = document.querySelector('[data-vorige]');
    var n = document.querySelector('[data-volgende]');
    if (v) v.addEventListener('click', function () { stap(-1); });
    if (n) n.addEventListener('click', function () { stap(1); });
  }
})();
