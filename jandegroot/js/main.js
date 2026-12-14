/* Jan de Groot, interactie (geen dependencies).
   Fail-open: zonder JavaScript is alle inhoud gewoon zichtbaar. Alleen met JS
   krijgen reveals hun beginstand, en elke reveal heeft een vangnet. */
(function () {
  'use strict';
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fijneAanwijzer = window.matchMedia('(pointer: fine)').matches;
  root.classList.add('js');

  /* ---------- kop: schaduw en vaste hoogte ---------- */
  var kop = document.querySelector('.kop-blok');
  function zetKop() {
    if (kop) kop.classList.toggle('vast', window.scrollY > 40);
  }
  window.addEventListener('scroll', zetKop, { passive: true });
  zetKop();

  /* ---------- mobiel menu ---------- */
  var burger = document.querySelector('.burger');
  var mobiel = document.getElementById('mobiel');
  function menuDicht() {
    document.body.classList.remove('menu-open');
    if (burger) burger.setAttribute('aria-expanded', 'false');
    root.style.overflow = '';
  }
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      root.style.overflow = open ? 'hidden' : '';
    });
  }
  if (mobiel) {
    mobiel.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', menuDicht); });
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') menuDicht(); });

  /* ---------- koppen: woord-voor-woord onthulling ---------- */
  document.querySelectorAll('.split').forEach(function (el) {
    var i = 0;
    var loop = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (kind) {
        if (kind.nodeType === 3) {
          var frag = document.createDocumentFragment();
          kind.textContent.split(/(\s+)/).forEach(function (deel) {
            if (!deel) return;
            if (/^\s+$/.test(deel)) { frag.appendChild(document.createTextNode(' ')); return; }
            var w = document.createElement('span');
            w.className = 'w';
            var binnen = document.createElement('span');
            binnen.textContent = deel;
            binnen.style.setProperty('--d', Math.min(i * 0.05, 0.8) + 's');
            i++;
            w.appendChild(binnen);
            frag.appendChild(w);
          });
          node.replaceChild(frag, kind);
        } else if (kind.nodeType === 1 && kind.tagName !== 'SCRIPT') {
          loop(kind);
        }
      });
    };
    loop(el);
  });

  /* ---------- reveals: IO + vangnet ---------- */
  var zichtbaarZetten = function (el) { el.classList.add('zichtbaar'); };
  var animeer = document.querySelectorAll('.reveal, .split, .stagger, .druip');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { zichtbaarZetten(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    animeer.forEach(function (el) { io.observe(el); });
  } else {
    animeer.forEach(zichtbaarZetten);
  }
  function vangnet() {
    var vh = window.innerHeight || root.clientHeight;
    if (!vh) return;
    document.querySelectorAll('.reveal:not(.zichtbaar), .split:not(.zichtbaar), .stagger:not(.zichtbaar), .druip:not(.zichtbaar)').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < vh * 0.94 && r.bottom > 0) zichtbaarZetten(el);
    });
  }
  var vangTick = false;
  function vangnetGepland() {
    if (vangTick) return;
    vangTick = true;
    requestAnimationFrame(function () { vangTick = false; vangnet(); });
  }
  window.addEventListener('scroll', vangnetGepland, { passive: true });
  window.addEventListener('resize', vangnetGepland);
  setTimeout(vangnet, 600);
  setTimeout(vangnet, 2000);

  /* ---------- hero: zacht meebewegen met de scroll ---------- */
  var beeld = document.querySelector('.hero__beeld img');
  if (beeld && !reduceMotion && fijneAanwijzer) {
    var parallax = function () {
      var r = beeld.parentNode.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      beeld.style.translate = '0 ' + Math.round(window.scrollY * 0.18) + 'px';
    };
    window.addEventListener('scroll', parallax, { passive: true });
  }

  /* ---------- vaste actiebalk (mobiel): zichtbaar na de hero, weg bij de footer ---------- */
  var balk = document.querySelector('.actiebalk');
  var hero = document.querySelector('.hero, .band');
  var voet = document.querySelector('.voet');
  if (balk && hero && 'IntersectionObserver' in window) {
    var heroZicht = true, voetZicht = false;
    var toonBalk = function () { balk.classList.toggle('zichtbaar', !heroZicht && !voetZicht); };
    new IntersectionObserver(function (en) { heroZicht = en[0].isIntersecting; toonBalk(); }, { threshold: 0 }).observe(hero);
    if (voet) new IntersectionObserver(function (en) { voetZicht = en[0].isIntersecting; toonBalk(); }, { threshold: 0 }).observe(voet);
  } else if (balk) {
    balk.classList.add('zichtbaar');
  }

  /* ---------- openingstijden (Amsterdamse tijd) ---------- */
  // 0 = zondag, 1 = maandag. null = gesloten.
  var uren = { 0: null, 1: null, 2: [8, 18], 3: [8, 18], 4: [8, 21], 5: [8, 18], 6: [8, 17] };
  var dagNamen = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
  var nu = function () {
    var delen = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Europe/Amsterdam', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23'
    }).formatToParts(new Date());
    var dag = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }[delen.filter(function (d) { return d.type === 'weekday'; })[0].value];
    var uur = parseInt(delen.filter(function (d) { return d.type === 'hour'; })[0].value, 10);
    var min = parseInt(delen.filter(function (d) { return d.type === 'minute'; })[0].value, 10);
    return { dag: dag, decimaal: uur + min / 60 };
  };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var statusTekst = function () {
    var t = nu();
    var slot = uren[t.dag];
    if (slot && t.decimaal >= slot[0] && t.decimaal < slot[1]) {
      return { tekst: 'Nu geopend, tot ' + pad(slot[1]) + ':00 uur', open: true };
    }
    if (slot && t.decimaal < slot[0]) {
      return { tekst: 'Vandaag geopend vanaf ' + pad(slot[0]) + ':00 uur', open: false };
    }
    // zoek de eerstvolgende openingsdag
    for (var k = 1; k <= 7; k++) {
      var d = (t.dag + k) % 7;
      if (uren[d]) {
        var naam = k === 1 ? 'Morgen' : 'Vanaf ' + dagNamen[d];
        return { tekst: 'Nu gesloten. ' + naam + ' weer open vanaf ' + pad(uren[d][0]) + ':00 uur', open: false };
      }
    }
    return { tekst: 'Nu gesloten', open: false };
  };
  var statusEls = document.querySelectorAll('[data-open-nu]');
  var zetStatus = function () {
    var s = statusTekst();
    statusEls.forEach(function (el) {
      el.textContent = s.tekst;
      el.classList.toggle('gesloten', !s.open);
    });
  };
  if (statusEls.length) {
    zetStatus();
    setInterval(zetStatus, 60000);
  }
  var vandaagDag = nu().dag;
  document.querySelectorAll('.uur[data-dag]').forEach(function (rij) {
    if (Number(rij.dataset.dag) === vandaagDag) rij.classList.add('vandaag');
  });

  /* ---------- sticky stappen (bol-pagina): actieve laag markeren ---------- */
  var stappen = document.querySelectorAll('[data-stap]');
  var nummers = document.querySelectorAll('[data-stap-nr]');
  if (stappen.length && nummers.length && 'IntersectionObserver' in window) {
    var stapIO = new IntersectionObserver(function (en) {
      en.forEach(function (e) {
        if (!e.isIntersecting) return;
        var i = e.target.dataset.stap;
        nummers.forEach(function (n) { n.classList.toggle('actief', n.dataset.stapNr === i); });
        var titel = document.querySelector('[data-stap-titel]');
        if (titel) titel.textContent = e.target.dataset.titel || '';
        var label = document.querySelector('[data-stap-label]');
        if (label) label.textContent = e.target.dataset.label || '';
      });
    }, { threshold: 0.6 });
    stappen.forEach(function (s) { stapIO.observe(s); });
  }

  /* ---------- karrousel-pijlen (reviews) ---------- */
  document.querySelectorAll('[data-carrousel]').forEach(function (rij) {
    var vorige = document.querySelector('[data-carrousel-vorige]');
    var volgende = document.querySelector('[data-carrousel-volgende]');
    var stap = function (richting) {
      var kaart = rij.querySelector(':scope > *');
      if (!kaart) return;
      rij.scrollBy({ left: richting * (kaart.offsetWidth + 16), behavior: reduceMotion ? 'auto' : 'smooth' });
    };
    if (vorige) vorige.addEventListener('click', function () { stap(-1); });
    if (volgende) volgende.addEventListener('click', function () { stap(1); });
  });

  /* ---------- magnetische knoppen (alleen fijne aanwijzer) ---------- */
  if (!reduceMotion && fijneAanwijzer) {
    document.querySelectorAll('.knop--vol').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) / r.width;
        var y = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.transform = 'translate(' + (x * 6).toFixed(1) + 'px, ' + (y * 5 - 2).toFixed(1) + 'px)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------- formulieren: nette mailto (de site is statisch) ---------- */
  document.querySelectorAll('form[data-mail]').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var regels = [];
      new FormData(form).forEach(function (waarde, naam) { if (waarde) regels.push(naam + ': ' + waarde); });
      var onderwerp = form.dataset.onderwerp || 'Bericht via bosschebollen.nl';
      window.location.href = 'mailto:winkel@bosschebollen.nl?subject=' + encodeURIComponent(onderwerp) +
        '&body=' + encodeURIComponent(regels.join('\n'));
      var status = form.querySelector('.form-status');
      if (status) {
        status.textContent = 'Je e-mailprogramma opent met het ingevulde bericht. Liever bellen? 073 - 613 38 30.';
        status.classList.add('zichtbaar');
      }
    });
  });

  /* ---------- jaartal in de footer ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();
