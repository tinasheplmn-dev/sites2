/* Autorijschool Amir — interactie & motion
   Eén concept: "de route naar je rijbewijs" — de lesauto rijdt mee op scroll. */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- intro-wipe (alleen eerste vertoning per sessie) ---------- */
  var intro = document.querySelector('.intro');
  function startPagina() {
    document.documentElement.classList.add('klaar');
    document.body.classList.add('klaar');
  }
  if (intro) {
    if (reduceMotion || sessionStorage.getItem('amir-intro')) {
      intro.remove();
      startPagina();
    } else {
      sessionStorage.setItem('amir-intro', '1');
      setTimeout(function () {
        intro.classList.add('weg');
        startPagina();
      }, 1250);
      setTimeout(function () { intro.remove(); }, 2300);
    }
  } else {
    startPagina();
  }

  /* ---------- header ---------- */
  var header = document.querySelector('.site-header');
  function headerStand() {
    if (window.scrollY > 24) header.classList.add('vast');
    else header.classList.remove('vast');
  }
  headerStand();
  window.addEventListener('scroll', headerStand, { passive: true });

  /* ---------- mobiel menu ---------- */
  var burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', function () {
      var open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    });
    document.querySelectorAll('.mobiel-menu a').forEach(function (a) {
      a.addEventListener('click', function () {
        document.body.classList.remove('menu-open');
        document.documentElement.style.overflow = '';
      });
    });
  }

  /* ---------- scroll-reveals & split-koppen ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('zichtbaar');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.reveal, .split-kop').forEach(function (el) { io.observe(el); });

  /* vangnet: alles wat na 4s nog verborgen is, tonen */
  setTimeout(function () {
    document.querySelectorAll('.reveal:not(.zichtbaar), .split-kop:not(.zichtbaar)').forEach(function (el) {
      el.classList.add('zichtbaar');
    });
  }, 4000);

  /* ---------- tellers ---------- */
  function telOp(el) {
    var eind = parseFloat(el.dataset.tel.replace(',', '.'));
    var decimalen = (el.dataset.tel.split(',')[1] || '').length;
    var duur = 1400, start = null;
    function stap(t) {
      if (!start) start = t;
      var p = Math.min((t - start) / duur, 1);
      var e = 1 - Math.pow(1 - p, 3);
      el.textContent = (eind * e).toFixed(decimalen).replace('.', ',');
      if (p < 1) requestAnimationFrame(stap);
    }
    requestAnimationFrame(stap);
  }
  var ioTel = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { telOp(e.target); ioTel.unobserve(e.target); }
    });
  }, { threshold: 0.6 });
  document.querySelectorAll('[data-tel]').forEach(function (el) {
    if (reduceMotion) el.textContent = el.dataset.tel;
    else ioTel.observe(el);
  });

  /* ---------- hero: muis-parallax op foto ---------- */
  var heroBeeld = document.querySelector('.hero-beeld');
  if (heroBeeld && !reduceMotion && matchMedia('(pointer: fine)').matches) {
    var foto = heroBeeld.querySelector('.hero-foto img');
    var badges = heroBeeld.querySelectorAll('.hero-badge');
    var doelX = 0, doelY = 0, curX = 0, curY = 0, bezig = false;
    window.addEventListener('mousemove', function (ev) {
      var r = heroBeeld.getBoundingClientRect();
      doelX = ((ev.clientX - r.left) / r.width - 0.5) * 2;
      doelY = ((ev.clientY - r.top) / r.height - 0.5) * 2;
      if (!bezig) { bezig = true; requestAnimationFrame(animParallax); }
    });
    function animParallax() {
      curX += (doelX - curX) * 0.06;
      curY += (doelY - curY) * 0.06;
      if (foto) foto.style.transform = 'translate(' + (curX * -10) + 'px,' + (curY * -8) + 'px)';
      badges.forEach(function (b, i) {
        var f = i ? 7 : 12;
        b.style.transform = 'translate(' + (curX * f) + 'px,' + (curY * f) + 'px)';
      });
      if (Math.abs(doelX - curX) > 0.002 || Math.abs(doelY - curY) > 0.002) requestAnimationFrame(animParallax);
      else bezig = false;
    }
  }

  /* ---------- zachte beeld-parallax op scroll (waarom-foto) ---------- */
  var scrollFotos = document.querySelectorAll('[data-parallax] img');
  if (scrollFotos.length && !reduceMotion) {
    var tikt = false;
    window.addEventListener('scroll', function () {
      if (tikt) return;
      tikt = true;
      requestAnimationFrame(function () {
        scrollFotos.forEach(function (img) {
          var r = img.parentElement.getBoundingClientRect();
          if (r.bottom < 0 || r.top > innerHeight) return;
          var p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
          img.style.transform = 'translateY(' + (p * 26) + 'px)';
        });
        tikt = false;
      });
    }, { passive: true });
  }

  /* ---------- signatuur: de route + rijdende lesauto ---------- */
  var routeSectie = document.querySelector('.route-sectie');
  if (routeSectie) {
    var pad = routeSectie.querySelector('.route-pad-meting');
    var afgelegd = routeSectie.querySelector('.route-afgelegd');
    var auto = routeSectie.querySelector('.route-auto');
    var stappen = Array.prototype.slice.call(routeSectie.querySelectorAll('.route-stap'));
    var stippen = Array.prototype.slice.call(routeSectie.querySelectorAll('.route-stip'));
    var vlag = routeSectie.querySelector('.route-vlag');
    var lengte = pad ? pad.getTotalLength() : 0;

    if (afgelegd && lengte) {
      afgelegd.style.strokeDasharray = lengte;
      afgelegd.style.strokeDashoffset = lengte;
    }

    function routeTick() {
      if (!lengte) return;
      var r = routeSectie.getBoundingClientRect();
      var totaal = r.height - innerHeight;
      var p = Math.min(Math.max(-r.top / Math.max(totaal, 1), 0), 1);

      var d = p * lengte;
      if (afgelegd) afgelegd.style.strokeDashoffset = lengte - d;

      if (auto) {
        var punt = pad.getPointAtLength(d);
        var voor = pad.getPointAtLength(Math.min(d + 2, lengte));
        var hoek = Math.atan2(voor.y - punt.y, voor.x - punt.x) * 180 / Math.PI + 90;
        auto.setAttribute('transform', 'translate(' + punt.x + ',' + punt.y + ') rotate(' + hoek + ')');
      }

      /* waypoints & stap-activatie */
      stippen.forEach(function (stip, i) {
        var op = parseFloat(stip.dataset.op || 0);
        stip.classList.toggle('actief', p >= op - 0.02);
      });
      if (vlag) vlag.classList.toggle('actief', p > 0.96);

      var actiefIdx = 0;
      stappen.forEach(function (stap, i) {
        var sr = stap.getBoundingClientRect();
        if (sr.top < innerHeight * 0.62) actiefIdx = i;
      });
      stappen.forEach(function (stap, i) { stap.classList.toggle('actief', i === actiefIdx); });

      /* mobiele rail-auto */
      var railAuto = routeSectie.querySelector('.route-rail-auto');
      if (railAuto && railAuto.parentElement.offsetHeight > 0) {
        var rail = railAuto.parentElement;
        railAuto.style.top = (p * Math.max(rail.clientHeight - 44, 0)) + 'px';
      }
    }

    if (!reduceMotion && lengte) {
      var routeBezig = false;
      window.addEventListener('scroll', function () {
        if (routeBezig) return;
        routeBezig = true;
        requestAnimationFrame(function () { routeTick(); routeBezig = false; });
      }, { passive: true });
      window.addEventListener('resize', routeTick);
      routeTick();
    } else {
      /* zonder motion: route volledig getekend, alle stappen aan */
      if (afgelegd) afgelegd.style.strokeDashoffset = 0;
      stappen.forEach(function (s) { s.classList.add('actief'); });
      stippen.forEach(function (s) { s.classList.add('actief'); });
      if (vlag) vlag.classList.add('actief');
    }
  }

  /* ---------- marquee: baan verdubbelen ---------- */
  document.querySelectorAll('.marquee-baan').forEach(function (baan) {
    baan.innerHTML += baan.innerHTML;
  });

  /* ---------- tarieven-schakelaar (schakel/automaat) ---------- */
  var schakelaar = document.querySelector('.tarief-schakelaar');
  if (schakelaar) {
    var panelen = document.querySelectorAll('[data-tarief-paneel]');
    schakelaar.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        schakelaar.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
        btn.setAttribute('aria-pressed', 'true');
        panelen.forEach(function (pn) {
          pn.hidden = pn.dataset.tariefPaneel !== btn.dataset.tarief;
        });
      });
    });
  }

  /* ---------- proefles-formulier → e-mail ---------- */
  var form = document.querySelector('.proefles-form');
  if (form) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var d = new FormData(form);
      var naam = (d.get('naam') || '').toString().trim();
      var tel = (d.get('tel') || '').toString().trim();
      var transmissie = (d.get('transmissie') || 'Geen voorkeur').toString();
      var bericht = (d.get('bericht') || '').toString().trim();
      var status = form.querySelector('.form-status');
      if (!naam || !tel) {
        if (status) status.textContent = 'Vul in elk geval je naam en telefoonnummer in — dan kunnen we je bereiken.';
        return;
      }
      var regels = [
        'Hoi Amir,',
        '',
        'Ik wil graag een proefles inplannen.',
        '',
        'Naam: ' + naam,
        'Telefoon: ' + tel,
        'Voorkeur: ' + transmissie,
      ];
      if (bericht) regels.push('', 'Extra informatie:', bericht);
      regels.push('', 'Groeten,', naam);
      var mailto = 'mailto:info@autorijschoolamir.nl'
        + '?subject=' + encodeURIComponent('Proefles aanvragen — ' + naam)
        + '&body=' + encodeURIComponent(regels.join('\n'));
      window.location.href = mailto;
      if (status) status.textContent = 'Je e-mailprogramma opent met een kant-en-klaar bericht. Versturen = aangevraagd. Liever direct? App of bel 06 20896343.';
    });
  }

  /* ---------- vandaag markeren is n.v.t.; footer-jaar ---------- */
  document.querySelectorAll('[data-jaar]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();
