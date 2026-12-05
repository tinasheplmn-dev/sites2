/* ============================================================
   BEAU REWORKED — interactie
   Eén motion-concept: de roze draad. Een patroonlijn (dashed)
   ligt als naaipatroon over de pagina; al scrollend stikt een
   roze draad zich eroverheen, met een naald op de punt.
   Progressive enhancement: alles werkt ook zonder JS.
   ============================================================ */
(function () {
  'use strict';

  const doc = document.documentElement;
  doc.classList.add('js');

  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Screenshot-/SEO-renderers (webdriver of verborgen tab): sla animaties over
  const CAPTURE = navigator.webdriver === true || document.visibilityState === 'hidden' || REDUCED;
  if (CAPTURE) doc.classList.add('capture');
  if ('ontouchstart' in window && matchMedia('(pointer: coarse)').matches) doc.classList.add('aanraak');

  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  /* ---------- intro (1x per sessie) ---------- */
  const intro = $('#intro');
  if (intro) {
    const gezien = sessionStorage.getItem('beau_intro');
    if (gezien || CAPTURE) {
      intro.remove();
    } else {
      sessionStorage.setItem('beau_intro', '1');
      setTimeout(() => {
        intro.classList.add('weg');
        setTimeout(() => intro.remove(), 900);
      }, 2050);
    }
  }

  /* ---------- mobiel menu ---------- */
  const menuKnop = $('.menu-knop');
  const nav = $('.nav');
  if (menuKnop && nav) {
    menuKnop.addEventListener('click', () => {
      nav.classList.add('open');
      menuKnop.setAttribute('aria-expanded', 'true');
    });
    nav.addEventListener('click', (e) => {
      if (e.target.closest('a') || e.target.closest('.nav-sluit')) {
        nav.classList.remove('open');
        menuKnop.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- gestikte onderstrepingen ---------- */
  const STIK_D = 'M4 10 C 30 4, 62 13, 96 8 S 162 10, 196 5';
  $$('.stik').forEach((el, i) => {
    el.insertAdjacentHTML(
      'beforeend',
      '<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true">' +
        '<defs><mask id="stikm' + i + '">' +
        '<path class="mdraw" d="' + STIK_D + '" pathLength="100"/>' +
        '</mask></defs>' +
        '<path class="stikpad" d="' + STIK_D + '" mask="url(#stikm' + i + ')"/>' +
        '</svg>'
    );
  });

  /* ---------- reveals ---------- */
  const revealEls = $$('.reveal, .stik');
  if ('IntersectionObserver' in window && !CAPTURE) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }
    );
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  /* ---------- marquees naadloos maken ---------- */
  $$('.marquee-baan, .review-baan').forEach((baan) => {
    const kloon = baan.innerHTML;
    baan.insertAdjacentHTML('beforeend', kloon);
    Array.from(baan.children)
      .slice(baan.children.length / 2)
      .forEach((c) => c.setAttribute('aria-hidden', 'true'));
  });

  /* ============================================================
     DE DRAAD — patroonlijn + roze draad + naald
     ============================================================ */
  const draadKan = !REDUCED;
  let draadSvg = null;
  let draadPad = null;
  let patroonPad = null;
  let naald = null;
  let padLengte = 0;
  let laatsteP = -1;

  function bouwDraad() {
    const oversteken = $$('.draad-oversteek');
    if (!oversteken.length) return;

    const docH = Math.max(document.body.scrollHeight, doc.scrollHeight);
    const vw = doc.clientWidth;
    const smal = vw < 900;
    const marge = Math.max(18, (vw - 1180) / 2 - 30);
    const links = smal ? 16 : Math.min(marge, 70);
    const rechts = vw - links;

    // De draad loopt verticaal in de marge en steekt alléén over bij de
    // lege .draad-oversteek-stroken, met een vloeiende S-curve.
    let d = 'M ' + links + ' -20';
    let x = links;
    oversteken.forEach((el) => {
      const r = el.getBoundingClientRect();
      const y = r.top + window.scrollY + r.height / 2;
      const xVolgend = x === links ? rechts : links;
      const boog = Math.min(70, r.height / 2 + 20);
      d += ' L ' + x + ' ' + (y - boog);
      d += ' C ' + x + ' ' + (y + boog * 0.6) + ', ' + xVolgend + ' ' + (y - boog * 0.6) + ', ' + xVolgend + ' ' + (y + boog);
      x = xVolgend;
    });
    // eindpunt: onderaan richting het midden (de naald 'rust' daar)
    const eindY = docH - 60;
    d += ' L ' + x + ' ' + (eindY - 160);
    d += ' C ' + x + ' ' + (eindY - 30) + ', ' + vw / 2 + ' ' + (eindY - 130) + ', ' + vw / 2 + ' ' + eindY;

    if (!draadSvg) {
      draadSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      draadSvg.id = 'draad-laag';
      draadSvg.setAttribute('aria-hidden', 'true');
      patroonPad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      patroonPad.setAttribute('class', 'patroonpad');
      draadPad = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      draadPad.setAttribute('class', 'draadpad');
      draadSvg.appendChild(patroonPad);
      draadSvg.appendChild(draadPad);
      document.body.prepend(draadSvg);

      naald = document.createElement('div');
      naald.id = 'naald';
      naald.setAttribute('aria-hidden', 'true');
      naald.innerHTML =
        '<svg width="64" height="16" viewBox="0 0 64 16">' +
        '<path d="M2 8 Q 4 4.4 8 4.8 L 58 6.6 Q 63 8 58 9.4 L 8 11.2 Q 4 11.6 2 8 Z" fill="#8a8f98"/>' +
        '<path d="M4.6 8 a 2.5 2.5 0 1 0 5 0 a 2.5 2.5 0 1 0 -5 0" fill="#f6efe4"/>' +
        '<path d="M58 6.6 Q 63 8 58 9.4 L 63.2 8 Z" fill="#6d727b"/>' +
        '</svg>';
      document.body.appendChild(naald);
    }

    draadSvg.setAttribute('width', vw);
    draadSvg.setAttribute('height', docH);
    draadSvg.setAttribute('viewBox', '0 0 ' + vw + ' ' + docH);
    patroonPad.setAttribute('d', d);
    draadPad.setAttribute('d', d);
    padLengte = draadPad.getTotalLength();
    draadPad.style.strokeDasharray = padLengte;
    laatsteP = -1;
    tekenDraad(true);
  }

  function tekenDraad(forceer) {
    if (!draadPad || !padLengte) return;
    const docH = Math.max(document.body.scrollHeight, doc.scrollHeight);
    const focus = window.scrollY + window.innerHeight * 0.8;
    let p = Math.min(1, Math.max(0.015, focus / docH));
    if (!forceer && Math.abs(p - laatsteP) < 0.0004) return;
    laatsteP = p;

    draadPad.style.strokeDashoffset = padLengte * (1 - p);

    const punt = draadPad.getPointAtLength(padLengte * p);
    const eerder = draadPad.getPointAtLength(Math.max(0, padLengte * p - 2));
    const hoek = (Math.atan2(punt.y - eerder.y, punt.x - eerder.x) * 180) / Math.PI;
    naald.style.transform =
      'translate(' + punt.x + 'px,' + punt.y + 'px) rotate(' + hoek + 'deg) translate(-6px,-8px)';
  }

  if (draadKan) {
    let tikt = false;
    window.addEventListener(
      'scroll',
      () => {
        if (!tikt) {
          tikt = true;
          requestAnimationFrame(() => {
            tekenDraad(false);
            tikt = false;
          });
        }
      },
      { passive: true }
    );

    let herbouwTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(herbouwTimer);
      herbouwTimer = setTimeout(bouwDraad, 180);
    });

    if (document.readyState === 'complete') bouwDraad();
    else window.addEventListener('load', bouwDraad);

    // hoogte kan verschuiven door fonts/afbeeldingen
    if ('ResizeObserver' in window) {
      let laatsteH = 0;
      const ro = new ResizeObserver(() => {
        const h = document.body.scrollHeight;
        if (Math.abs(h - laatsteH) > 40) {
          laatsteH = h;
          bouwDraad();
        }
      });
      ro.observe(document.body);
    }
  }

  /* ---------- hero-collage: muisparallax ---------- */
  const hero = $('.hero');
  if (hero && !REDUCED && matchMedia('(pointer: fine)').matches) {
    const lagen = $$('.collage .patch, .collage .hand', hero);
    let doelX = 0, doelY = 0, nuX = 0, nuY = 0, actief = false;

    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      doelX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      doelY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (!actief) { actief = true; stap(); }
    });

    function stap() {
      nuX += (doelX - nuX) * 0.06;
      nuY += (doelY - nuY) * 0.06;
      lagen.forEach((el) => {
        const d = parseFloat(el.dataset.diepte || 1);
        el.style.translate = (nuX * 9 * d).toFixed(2) + 'px ' + (nuY * 7 * d).toFixed(2) + 'px';
      });
      if (Math.abs(doelX - nuX) + Math.abs(doelY - nuY) > 0.002) requestAnimationFrame(stap);
      else actief = false;
    }
  }

  /* ---------- zachte scroll-parallax op grids ---------- */
  const parEls = $$('[data-speed]');
  if (parEls.length && !CAPTURE && !REDUCED && matchMedia('(min-width: 900px)').matches) {
    let bezig = false;
    function parallax() {
      const vh = window.innerHeight;
      parEls.forEach((el) => {
        const r = el.getBoundingClientRect();
        const afst = r.top + r.height / 2 - vh / 2;
        el.style.translate = '0 ' + (afst * parseFloat(el.dataset.speed)).toFixed(1) + 'px';
      });
      bezig = false;
    }
    window.addEventListener(
      'scroll',
      () => {
        if (!bezig) { bezig = true; requestAnimationFrame(parallax); }
      },
      { passive: true }
    );
    parallax();
  }

  /* ---------- lookbook: filter ---------- */
  const filterbalk = $('.filterbalk');
  if (filterbalk) {
    const items = $$('.lb-item');
    filterbalk.addEventListener('click', (e) => {
      const knop = e.target.closest('.filter-chip');
      if (!knop) return;
      $$('.filter-chip', filterbalk).forEach((k) => k.setAttribute('aria-pressed', k === knop ? 'true' : 'false'));
      const f = knop.dataset.filter;
      items.forEach((it) => {
        it.classList.toggle('weg', f !== 'alles' && it.dataset.cat !== f);
      });
    });
  }

  /* ---------- lookbook: lichtbak ---------- */
  const lbKaarten = $$('.lb-item .lb-kaart');
  if (lbKaarten.length) {
    const bak = document.createElement('div');
    bak.className = 'lichtbak';
    bak.setAttribute('role', 'dialog');
    bak.setAttribute('aria-modal', 'true');
    bak.setAttribute('aria-label', 'Foto vergroot');
    bak.innerHTML =
      '<figure><img alt=""><figcaption><span class="lb-cap"></span>' +
      '<a class="knop knop--roze" target="_blank" rel="noopener" href="https://www.instagram.com/beaureworked/">DM over dit item ↗</a>' +
      '</figcaption></figure>' +
      '<button class="lb-sluit" aria-label="Sluiten">✕</button>' +
      '<button class="lb-pijl lb-pijl--vorige" aria-label="Vorige">←</button>' +
      '<button class="lb-pijl lb-pijl--volgende" aria-label="Volgende">→</button>';
    document.body.appendChild(bak);
    const bakImg = $('img', bak);
    const bakCap = $('.lb-cap', bak);
    let huidig = 0;

    function zichtbaar() {
      return lbKaarten.filter((k) => !k.closest('.lb-item').classList.contains('weg'));
    }
    function toon(i) {
      const lijst = zichtbaar();
      huidig = (i + lijst.length) % lijst.length;
      const k = lijst[huidig];
      bakImg.src = k.getAttribute('href');
      bakImg.alt = $('img', k).alt;
      bakCap.textContent = k.dataset.cap || '';
    }
    lbKaarten.forEach((k) => {
      k.addEventListener('click', (e) => {
        e.preventDefault();
        toon(zichtbaar().indexOf(k));
        bak.classList.add('open');
        document.body.style.overflow = 'hidden';
      });
    });
    function sluit() {
      bak.classList.remove('open');
      document.body.style.overflow = '';
    }
    $('.lb-sluit', bak).addEventListener('click', sluit);
    $('.lb-pijl--vorige', bak).addEventListener('click', () => toon(huidig - 1));
    $('.lb-pijl--volgende', bak).addEventListener('click', () => toon(huidig + 1));
    bak.addEventListener('click', (e) => { if (e.target === bak) sluit(); });
    document.addEventListener('keydown', (e) => {
      if (!bak.classList.contains('open')) return;
      if (e.key === 'Escape') sluit();
      if (e.key === 'ArrowLeft') toon(huidig - 1);
      if (e.key === 'ArrowRight') toon(huidig + 1);
    });
  }

  /* ---------- contact: DM-bouwer ---------- */
  const dmVorm = $('.dm-vorm');
  if (dmVorm) {
    const bubbel = $('.dm-bubbel');
    const naamVeld = $('#dm-naam');
    const wensVeld = $('#dm-wens');
    const kopieerKnop = $('#dm-kopieer');
    const status = $('#dm-status');

    const openers = {
      item: 'Ik zag een item in je lookbook dat ik heel graag zou willen. Is die nog beschikbaar?',
      custom: 'Ik heb een kledingstuk in mijn kast dat ik graag door jou zou laten reworken. Zou je met me willen meedenken?',
      samenwerking: 'Ik zou graag eens kijken of we iets samen kunnen doen. Sta je open voor een samenwerking?',
      anders: 'Ik heb een vraagje!',
    };
    let onderwerp = 'item';

    function bouwBericht() {
      const naam = (naamVeld.value || '').trim();
      const wens = (wensVeld.value || '').trim();
      let b = 'Hoi Beau! ' + openers[onderwerp];
      if (wens) b += '\n\n' + wens;
      b += '\n\nGroetjes' + (naam ? ', ' + naam : '!');
      bubbel.textContent = b;
      return b;
    }

    $$('.chip-rij .filter-chip', dmVorm).forEach((chip) => {
      chip.addEventListener('click', () => {
        $$('.chip-rij .filter-chip', dmVorm).forEach((c) => c.setAttribute('aria-pressed', c === chip ? 'true' : 'false'));
        onderwerp = chip.dataset.onderwerp;
        bouwBericht();
      });
    });
    [naamVeld, wensVeld].forEach((v) => v.addEventListener('input', bouwBericht));
    bouwBericht();

    kopieerKnop.addEventListener('click', async () => {
      const tekst = bouwBericht();
      try {
        await navigator.clipboard.writeText(tekst);
        status.innerHTML = '<span class="kopieer-ok">✓ Gekopieerd — plak ’m in de DM!</span>';
      } catch (err) {
        status.textContent = 'Kopiëren lukte niet — selecteer de tekst hierboven zelf even.';
      }
      setTimeout(() => { status.textContent = ''; }, 4000);
    });
  }
})();
