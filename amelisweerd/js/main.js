/* Amelisweerd: planner, baangids, reviews, openstatus, skyline. Alles fail-open. */
(function () {
  'use strict';
  var kalm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var euro = function (n) { return '€ ' + n.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var iso = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  var DAG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var MAAND = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];

  /* ---------- Seizoen en feestdagen ---------- */
  function pasen(j) {
    var a = j % 19, b = Math.floor(j / 100), c = j % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    var h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    var maand = Math.floor((h + l - 7 * m + 114) / 31), dag = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(j, maand - 1, dag);
  }
  function plus(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function feestdag(d) {
    var j = d.getFullYear(), p = pasen(j), s = iso(d);
    var koning = new Date(j, 3, 27); if (koning.getDay() === 0) koning = new Date(j, 3, 26);
    var lijst = [[plus(p, -2), 'Goede Vrijdag'], [p, 'eerste Paasdag'], [plus(p, 1), 'tweede Paasdag'], [koning, 'Koningsdag'], [new Date(j, 4, 5), 'Bevrijdingsdag'], [plus(p, 39), 'Hemelvaartsdag'], [plus(p, 49), 'eerste Pinksterdag'], [plus(p, 50), 'tweede Pinksterdag'], [new Date(j, 11, 26), 'tweede Kerstdag']];
    for (var i = 0; i < lijst.length; i++) if (iso(lijst[i][0]) === s) return lijst[i][1];
    return '';
  }
  function seizoen(d) { var m = d.getMonth(); return m >= 2 && m <= 9 ? 'hoog' : 'laag'; }
  var PRIJS = { hoog: { week: { 18: 75, 9: 46.5, p3: 26 }, weekend: { 18: 80, 9: 51.5, p3: 26 } }, laag: { week: { 18: 56.25, 9: 35, p3: 19.5 }, weekend: { 18: 60, 9: 38.75, p3: 19.5 } } };
  var BAANNAAM = { 18: '18 holes', 9: '9 holes', p3: 'de par-3-baan' };

  /* ---------- Starttijdplanner ---------- */
  $$('[data-planner]').forEach(function (form) {
    var datum = $('[data-datum]', form), out = $('[data-spelers] span', form);
    var prijsEl = $('[data-prijs]', form), uitleg = $('[data-uitleg]', form), tijd = $('[data-regel-tijd]', form), eis = $('[data-regel-eis]', form);
    var min = $('[data-min]', form), plusK = $('[data-plus]', form);
    var spelers = 2, vandaag = new Date(); vandaag.setHours(12, 0, 0, 0);
    datum.min = iso(vandaag); datum.max = iso(plus(vandaag, 14));
    var start = plus(vandaag, 1); datum.value = iso(start);
    function reken() {
      var baan = (form.querySelector('input[name="baan"]:checked') || {}).value || '18';
      var d = datum.value ? new Date(datum.value + 'T12:00:00') : null;
      out.textContent = spelers + (spelers === 1 ? ' speler' : ' spelers');
      min.disabled = spelers <= 1; plusK.disabled = spelers >= 4;
      eis.textContent = baan === 'p3' ? 'Baanpermissie (Amelisweerd, Kromme Rijn of Chi Chi) of handicap 54.' : 'Handicap 54 of lager en je digitale NGF-pas.' + (spelers === 4 ? ' Vierballen starten vanaf 11.00 uur.' : '');
      if (!d || isNaN(d)) { prijsEl.textContent = 'Kies een dag'; return; }
      var fd = feestdag(d), wd = d.getDay(), weekend = wd === 5 || wd === 6 || wd === 0 || !!fd;
      var sz = seizoen(d), p = PRIJS[sz][weekend ? 'weekend' : 'week'][baan];
      var buiten = d > plus(vandaag, 14);
      uitleg.textContent = 'Greenfee ' + BAANNAAM[baan] + ', ' + spelers + (spelers === 1 ? ' speler' : ' spelers');
      prijsEl.textContent = euro(p * spelers);
      var regel = DAG[wd] + ' ' + d.getDate() + ' ' + MAAND[d.getMonth()] + ': ' + (sz === 'hoog' ? 'hoogseizoen' : 'laagseizoen') + ', ' + (weekend ? 'weekendtarief' + (fd ? ' (' + fd + ')' : '') : 'doordeweeks tarief') + ', ' + euro(p) + ' per persoon. ';
      var laagWinter = d.getMonth() === 10 || d.getMonth() === 11 || d.getMonth() <= 1;
      regel += weekend ? 'Als gast start je vanaf ' + (laagWinter ? '12.00' : '13.30') + ' uur.' : 'Gasten kunnen de hele dag starten.';
      if (buiten) regel = 'Deze dag ligt verder dan 14 dagen vooruit. Boeken kan vanaf ' + DAG[plus(d, -14).getDay()] + ' ' + plus(d, -14).getDate() + ' ' + MAAND[plus(d, -14).getMonth()] + '.';
      tijd.querySelector('span').textContent = regel;
      tijd.classList.toggle('let-op', weekend || buiten);
    }
    min.addEventListener('click', function () { if (spelers > 1) { spelers--; reken(); } });
    plusK.addEventListener('click', function () { if (spelers < 4) { spelers++; reken(); } });
    form.addEventListener('change', reken);
    datum.addEventListener('input', reken);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      window.open(form.getAttribute('action'), '_blank', 'noopener');
    });
    reken();
  });

  /* ---------- Seizoensblokken op home en greenfee ---------- */
  var nu = new Date(), szNu = seizoen(nu), wdNu = nu.getDay(), weekendNu = wdNu === 5 || wdNu === 6 || wdNu === 0 || !!feestdag(nu);
  var mini = $('[data-seizoen-mini]');
  if (mini) {
    var pr = PRIJS[szNu][weekendNu ? 'weekend' : 'week'], b = $$('b', mini);
    b[0].textContent = euro(pr[18]); b[1].textContent = euro(pr[9]); b[2].textContent = euro(pr.p3);
    var lab = $('[data-seizoen-label]'); if (lab) lab.textContent = 'Vandaag: ' + (szNu === 'hoog' ? 'hoogseizoen' : 'laagseizoen') + ', ' + (weekendNu ? 'weekendtarief' : 'maandag tot en met donderdag') + ', per persoon';
  }
  var tabs = $$('[data-seizoen-tab]');
  if (tabs.length) {
    var kies = function (sz) {
      tabs.forEach(function (t) { t.setAttribute('aria-selected', String(t.dataset.seizoenTab === sz)); });
      $$('[data-seizoen-paneel]').forEach(function (p) { p.hidden = p.dataset.seizoenPaneel !== sz; p.style.marginTop = '0'; });
    };
    tabs.forEach(function (t) {
      if (t.dataset.seizoenTab === szNu) t.insertAdjacentHTML('beforeend', '<span class="nu-label">nu</span>');
      t.addEventListener('click', function () { kies(t.dataset.seizoenTab); });
    });
    kies(szNu);
  }

  /* ---------- Hero-video: pauzeknop, en niet laden bij bespaarmodus ---------- */
  var hv = $('[data-hero-video]'), vk = $('[data-video-knop]');
  if (hv) {
    var spaar = navigator.connection && navigator.connection.saveData;
    if (kalm || spaar) { hv.removeAttribute('autoplay'); hv.pause(); hv.preload = 'none'; }
    if (vk) {
      var zetKnop = function () { vk.innerHTML = '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-' + (hv.paused ? 'play' : 'pauze') + '"/></svg>'; vk.setAttribute('aria-label', hv.paused ? 'Achtergrondvideo afspelen' : 'Achtergrondvideo pauzeren'); };
      vk.addEventListener('click', function () { if (hv.paused) hv.play(); else hv.pause(); zetKnop(); });
      hv.addEventListener('play', zetKnop); hv.addEventListener('pause', zetKnop); zetKnop();
    }
  }

  /* ---------- Baangids ---------- */
  $$('[data-gids]').forEach(function (gids) {
    var sectie = gids.closest('section'), data;
    try { data = JSON.parse($('[data-gids-data]', sectie).textContent); } catch (e) { return; }
    var scherm = $('[data-gids-scherm]', gids), video = $('[data-gids-video]', gids), poster = $('[data-gids-poster]', gids), pauze = $('[data-gids-pauze]', gids);
    var knoppen = $$('[data-hole]', gids), huidig = 1, inBeeld = false, gestopt = false;
    var TEES = ['wit', 'geel', 'blauw', 'rood', 'oranje'];
    function nr2(n) { return n < 10 ? '0' + n : '' + n; }
    function speel() {
      if (gestopt || kalm || !inBeeld) return;
      if (!video.getAttribute('src')) video.src = 'assets/video/holes/hole-' + nr2(huidig) + '.mp4';
      var p = video.play(); if (p && p.catch) p.catch(function () {});
    }
    function toon(n) {
      var h = data[n - 1]; if (!h) return; huidig = n;
      knoppen.forEach(function (k) { k.setAttribute('aria-pressed', String(+k.dataset.hole === n)); });
      $('[data-gids-nr]', gids).textContent = n;
      $('[data-gids-par]', gids).textContent = 'Par ' + h.par + ' · SI ' + h.si;
      $('[data-gids-titel]', gids).textContent = 'Hole ' + n + ', par ' + h.par;
      $('[data-gids-tekst]', gids).textContent = h.tekst || ('Par ' + h.par + ' van ' + h.m[0] + ' meter vanaf wit en ' + h.m[1] + ' meter vanaf geel. Stroke index ' + h.si + '.');
      $('[data-gids-tees]', gids).innerHTML = TEES.map(function (t, i) { return '<span class="tee tee-' + t + '" title="' + t + '"><i></i>' + h.m[i] + ' m</span>'; }).join('');
      poster.src = 'assets/img/holes/hole-' + nr2(n) + '.webp'; poster.alt = 'Hole ' + n + ' van Amelisweerd van bovenaf';
      scherm.classList.remove('speelt');
      video.removeAttribute('src'); video.load();
      if (inBeeld) { video.src = 'assets/video/holes/hole-' + nr2(n) + '.mp4'; speel(); }
    }
    video.addEventListener('playing', function () { scherm.classList.add('speelt'); });
    knoppen.forEach(function (k) { k.addEventListener('click', function () { gestopt = false; toon(+k.dataset.hole); zetPauze(); }); });
    $$('[data-gids-stap]', gids).forEach(function (k) { k.addEventListener('click', function () { var n = huidig + (+k.dataset.gidsStap); if (n < 1) n = 18; if (n > 18) n = 1; gestopt = false; toon(n); zetPauze(); }); });
    function zetPauze() { pauze.innerHTML = '<svg class="ico" aria-hidden="true"><use href="assets/iconen.svg#i-' + (gestopt ? 'play' : 'pauze') + '"/></svg>'; pauze.setAttribute('aria-label', gestopt ? 'Flyover afspelen' : 'Flyover pauzeren'); }
    pauze.addEventListener('click', function () { gestopt = !gestopt; if (gestopt) video.pause(); else speel(); zetPauze(); });
    if (kalm) { gestopt = true; zetPauze(); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (e) { inBeeld = e[0].isIntersecting; if (inBeeld) speel(); else video.pause(); }, { threshold: .35 }).observe(scherm);
    }
    var m = /[?&]hole=(\d+)/.exec(location.search); if (m) toon(Math.min(18, Math.max(1, +m[1])));
  });

  /* ---------- Reviews: filter, meer tonen, carrousel ---------- */
  $$('[data-reviews]').forEach(function (lijst) {
    var sectie = lijst.closest('section'), alle = $$('.review', lijst), max = +lijst.dataset.aantal || 9, filter = 'alles', open = false;
    var meer = $('[data-meer]', sectie);
    var mobiel = window.matchMedia('(max-width: 860px)');
    function toon() {
      var n = 0;
      alle.forEach(function (r) {
        var past = filter === 'alles' || r.dataset.tag === filter;
        if (past) n++;
        r.hidden = !past || (!open && !mobiel.matches && n > max) || (mobiel.matches && n > 14);
      });
      var passend = alle.filter(function (r) { return filter === 'alles' || r.dataset.tag === filter; }).length;
      if (meer) meer.hidden = open || mobiel.matches || passend <= max;
      lijst.scrollLeft = 0;
    }
    $$('[data-filter]', sectie).forEach(function (k) {
      k.addEventListener('click', function () {
        filter = k.dataset.filter; open = false;
        $$('[data-filter]', sectie).forEach(function (x) { x.setAttribute('aria-pressed', String(x === k)); });
        toon();
      });
    });
    if (meer) meer.addEventListener('click', function () { open = true; toon(); });
    $$('[data-schuif]', sectie).forEach(function (k) { k.addEventListener('click', function () { lijst.scrollBy({ left: (+k.dataset.schuif) * lijst.clientWidth * .85, behavior: kalm ? 'auto' : 'smooth' }); }); });
    if (mobiel.addEventListener) mobiel.addEventListener('change', toon);
    toon();
  });

  /* ---------- Openstatus Paviljoen ---------- */
  function paviljoen(d) {
    var m = d.getMonth(), wd = d.getDay(), h = d.getHours() + d.getMinutes() / 60, zomer = m >= 3 && m <= 9;
    if (zomer) return h >= 8 && h < 22 ? 'Paviljoen nu open, keuken vanaf 11.30' : (h < 8 ? 'Paviljoen opent vandaag om 08.00' : 'Paviljoen opent morgen om 08.00');
    var dicht = (wd === 0 || wd === 6) ? 18 : 20;
    if (h >= 10 && h < dicht) return 'Paviljoen nu open tot ' + dicht + '.00';
    if (h < 10) return 'Paviljoen opent vandaag om 10.00';
    return 'Paviljoen opent morgen om 10.00';
  }
  $$('[data-open="paviljoen"]').forEach(function (el) {
    var t = paviljoen(new Date());
    el.querySelector('span').textContent = t;
    el.classList.toggle('dicht', t.indexOf('nu open') === -1);
  });

  /* ---------- Skyline die zich tekent ---------- */
  $$('[data-teken]').forEach(function (svg) {
    var pad = svg.querySelector('path'); if (!pad || !pad.getTotalLength) return;
    var len = Math.ceil(pad.getTotalLength()); svg.style.setProperty('--len', len);
    if (kalm) { svg.style.setProperty('--teken', 1); return; }
    var sectie = svg.closest('[data-sectie-p]') || svg.closest('section');
    function stap() {
      var r = sectie.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh * .8)));
      svg.style.setProperty('--teken', p.toFixed(3));
    }
    svg.style.setProperty('--teken', 0);
    window.addEventListener('scroll', function () { requestAnimationFrame(stap); }, { passive: true });
    stap();
    setTimeout(function () { if (!svg.style.getPropertyValue('--teken')) svg.style.setProperty('--teken', 1); }, 1500);
  });

  /* ---------- Mobiel menu sluitknop ---------- */
  var sluit = $('[data-menusluit]'), knop = $('[data-menuknop]');
  if (sluit && knop) sluit.addEventListener('click', function () { knop.click(); });
})();
