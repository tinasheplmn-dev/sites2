/* Shoarma Pizzeria Den Bosch: site-eigen laag bovenop motion.js.
   1. Live openstatus (do t/m zo 16.00-21.30), tweetalig, op de hero-chip en
      op de balie-kaart. Zonder JavaScript blijft de vaste openingstijdenzin
      staan, dus fail-open.
   2. Koppen met .eenregel blijven op één regel: we meten de echte tekstbreedte
      met canvas.measureText in het displayfont en schalen de lettergrootte
      naar de beschikbare breedte, met een ondergrens zodat een lange Engelse
      kop leesbaar blijft.
   Muis-parallax op de collage en het zweven van de balie-kaart doet motion.js. */

(function () {
  'use strict';

  /* ---------- 1. live openstatus ---------- */
  var EN = document.documentElement.lang === 'en';
  var OPEN_VANAF = 16, OPEN_TOT = 21.5;
  function isOpenDag(d) { return d === 0 || d >= 4; }   /* zo, do, vr, za */

  function statusNu() {
    var nu = new Date();
    var uur = nu.getHours() + nu.getMinutes() / 60;
    var open = isOpenDag(nu.getDay());
    if (open && uur >= OPEN_VANAF && uur < OPEN_TOT) {
      return { tekst: EN ? 'Open now, until 21.30' : 'Nu geopend, tot 21.30 uur', kleur: '#1f9d63' };
    }
    if (open && uur < OPEN_VANAF) {
      return { tekst: EN ? 'Open today from 16.00' : 'Vandaag geopend vanaf 16.00 uur', kleur: '#1f9d63' };
    }
    var DAGEN = EN ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
                   : ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
    var d = new Date(nu); d.setDate(d.getDate() + 1);
    while (!isOpenDag(d.getDay())) d.setDate(d.getDate() + 1);
    var morgen = new Date(nu); morgen.setDate(morgen.getDate() + 1);
    var wanneer = d.toDateString() === morgen.toDateString() ? (EN ? 'tomorrow' : 'morgen') : DAGEN[d.getDay()];
    return {
      tekst: EN ? 'Closed today, open again ' + wanneer + ' from 16.00'
                : 'Vandaag gesloten, ' + wanneer + ' weer open vanaf 16.00',
      kleur: '#c2564c',
    };
  }

  var st = statusNu();
  document.querySelectorAll('[data-open-status], [data-open-status-klein]').forEach(function (el) {
    el.innerHTML = '<span class="stip" aria-hidden="true" style="background:' + st.kleur + '"></span> ' + st.tekst;
  });

  /* ---------- 2. koppen op één regel ---------- */
  var canvas = document.createElement('canvas');
  var ctx = canvas.getContext('2d');
  var MIN_PX = 30;

  function schaalKop(el) {
    var tekst = (el.textContent || '').trim();
    if (!tekst) return;
    var cs = getComputedStyle(el);
    var ouder = el.parentElement;
    if (!ouder) return;
    var beschikbaar = ouder.clientWidth
      - parseFloat(getComputedStyle(ouder).paddingLeft || 0)
      - parseFloat(getComputedStyle(ouder).paddingRight || 0);
    if (beschikbaar <= 0) return;

    /* meet op een vaste referentiegrootte, zodat één meting genoeg is */
    var REF = 100;
    ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + REF + 'px ' + cs.fontFamily;
    var breedteBijRef = ctx.measureText(tekst).width;
    if (!breedteBijRef) return;
    /* letter-spacing telt mee: per teken erbij (of eraf) */
    var ls = parseFloat(cs.letterSpacing);
    if (!isNaN(ls)) breedteBijRef += (ls / parseFloat(cs.fontSize)) * REF * (tekst.length - 1);

    var past = beschikbaar / breedteBijRef * REF * 0.985;   /* kleine marge */
    var natuurlijk = el.dataset.basisPx ? parseFloat(el.dataset.basisPx) : parseFloat(cs.fontSize);
    if (!el.dataset.basisPx) el.dataset.basisPx = natuurlijk;

    if (past >= natuurlijk) {
      el.style.fontSize = '';           /* past gewoon: laat de CSS-schaal staan */
      el.style.whiteSpace = '';
      return;
    }
    if (past < MIN_PX) {
      el.style.fontSize = '';           /* te klein om leesbaar te blijven: laat omlopen */
      el.style.whiteSpace = 'normal';
      return;
    }
    el.style.whiteSpace = 'nowrap';
    el.style.fontSize = past.toFixed(1) + 'px';
  }

  function schaalAlle() {
    document.querySelectorAll('.eenregel').forEach(schaalKop);
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(schaalAlle);
  }
  schaalAlle();
  window.addEventListener('load', schaalAlle);

  var bezig = false;
  window.addEventListener('resize', function () {
    if (bezig) return;
    bezig = true;
    requestAnimationFrame(function () { bezig = false; schaalAlle(); });
  });
})();

/* Footer-kolommen: open in de HTML (fail-open); op mobiel klappen ze dicht */
(function () {
  'use strict';
  if (window.matchMedia('(max-width: 640px)').matches) {
    document.querySelectorAll('footer .voet-vouw').forEach(function (d) { d.open = false; });
  }
})();
