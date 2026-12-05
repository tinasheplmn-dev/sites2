/* Jan de Groot — interactie & scroll-choreografie (geen dependencies) */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- intro-gordijn (alleen eerste paginaweergave per sessie) ---------- */
  const intro = document.getElementById('intro');
  if (intro) {
    let alGezien = false;
    try { alGezien = sessionStorage.getItem('jdg-intro') === '1'; } catch (_) {}
    if (alGezien || reduceMotion) {
      intro.remove();
      document.body.classList.add('intro-klaar');
    } else {
      try { sessionStorage.setItem('jdg-intro', '1'); } catch (_) {}
      setTimeout(() => {
        intro.classList.add('weg');
        document.body.classList.add('intro-klaar');
        setTimeout(() => intro.remove(), 1400);
      }, 1550);
    }
  } else {
    document.body.classList.add('intro-klaar');
  }

  /* ---------- header ---------- */
  const shell = document.querySelector('.shell');
  const zetVast = () => shell && shell.classList.toggle('vast', window.scrollY > 24);
  window.addEventListener('scroll', zetVast, { passive: true });
  zetVast();

  /* ---------- mobiel menu ---------- */
  const burger = document.querySelector('.burger');
  if (burger) {
    burger.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      document.documentElement.style.overflow = open ? 'hidden' : '';
    });
    document.querySelectorAll('.mobile-menu a').forEach((a) =>
      a.addEventListener('click', () => {
        document.body.classList.remove('menu-open');
        document.documentElement.style.overflow = '';
      })
    );
  }

  /* ---------- koppen: woord-voor-woord onthulling ---------- */
  document.querySelectorAll('.split').forEach((el) => {
    if (el.dataset.gesplitst) return;
    el.dataset.gesplitst = '1';
    const splits = (node) => {
      [...node.childNodes].forEach((kind) => {
        if (kind.nodeType === 3) {
          const frag = document.createDocumentFragment();
          kind.textContent.split(/(\s+)/).forEach((deel) => {
            if (!deel) return;
            if (/^\s+$/.test(deel)) return frag.appendChild(document.createTextNode(' '));
            const w = document.createElement('span');
            w.className = 'w';
            const binnen = document.createElement('span');
            binnen.textContent = deel;
            w.appendChild(binnen);
            frag.appendChild(w);
          });
          node.replaceChild(frag, kind);
        } else if (kind.nodeType === 1) splits(kind);
      });
    };
    splits(el);
    let i = 0;
    el.querySelectorAll('.w > span').forEach((s) => { s.style.transitionDelay = `${Math.min(i++ * 0.045, 0.7)}s`; });
  });

  /* ---------- reveals ---------- */
  const io = new IntersectionObserver(
    (entries) => entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('zichtbaar');
        io.unobserve(e.target);
      }
    }),
    { threshold: 0.16, rootMargin: '0px 0px -6% 0px' }
  );
  document.querySelectorAll('.reveal, .split').forEach((el) => io.observe(el));
  /* vangnet: mocht IO niet (meer) vuren, bijv. door 0×0-viewport bij init —
     rect-check bij load, na timers en bij elke resize/scroll */
  function checkZichtbaar() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    if (!vh) return;
    document.querySelectorAll('.reveal:not(.zichtbaar), .split:not(.zichtbaar)').forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.96 && r.bottom > 0) el.classList.add('zichtbaar');
    });
  }
  let vangnetTick = false;
  function vangnet() {
    if (vangnetTick) return;
    vangnetTick = true;
    requestAnimationFrame(() => { vangnetTick = false; checkZichtbaar(); });
  }
  setTimeout(checkZichtbaar, 900);
  setTimeout(checkZichtbaar, 2400);
  window.addEventListener('resize', vangnet);
  window.addEventListener('scroll', vangnet, { passive: true });

  /* ---------- marquees: baan verdubbelen voor naadloze loop ---------- */
  document.querySelectorAll('.ticker-baan, .review-marquee .baan').forEach((baan) => {
    baan.innerHTML += baan.innerHTML;
  });

  /* ---------- vandaag markeren in openingstijden ---------- */
  const vandaag = new Date().getDay(); // 0 = zondag
  document.querySelectorAll('.uur[data-dag]').forEach((rij) => {
    if (Number(rij.dataset.dag) === vandaag) rij.classList.add('vandaag');
  });
  const openNu = document.querySelectorAll('[data-open-nu]');
  if (openNu.length) {
    const uren = { 0: null, 1: null, 2: [8, 18], 3: [8, 18], 4: [8, 21], 5: [8, 18], 6: [8, 17] };
    const nu = new Date();
    const slot = uren[nu.getDay()];
    const open = slot && nu.getHours() >= slot[0] && nu.getHours() < slot[1];
    openNu.forEach((el) => {
      el.textContent = open
        ? `Nu geopend — vandaag tot ${slot[1]}:00 uur`
        : slot
          ? `Vandaag geopend van ${String(slot[0]).padStart(2, '0')}:00 tot ${slot[1]}:00 uur`
          : 'Vandaag gesloten — dinsdag t/m zaterdag welkom';
    });
  }

  /* ---------- magnetische knoppen (alleen fijne aanwijzer) ---------- */
  if (!reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    document.querySelectorAll('.btn').forEach((btn) => {
      btn.addEventListener('pointermove', (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / r.width;
        const y = (e.clientY - r.top - r.height / 2) / r.height;
        btn.style.transform = `translate(${x * 7}px, ${y * 6 - 2}px)`;
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

  /* ---------- sticky doorsnede (bol-pagina) ---------- */
  const doorsnede = document.querySelector('.doorsnede');
  if (doorsnede) {
    const stappen = document.querySelectorAll('.bol-stap');
    const stapIO = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) {
          doorsnede.className = doorsnede.className.replace(/stap-\d/g, '').trim();
          doorsnede.classList.add(`stap-${e.target.dataset.stap}`);
        }
      }),
      { threshold: 0.5 }
    );
    stappen.forEach((s) => stapIO.observe(s));
  }

  /* ---------- formulieren → nette mailto (site is statisch) ---------- */
  document.querySelectorAll('form[data-mail]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(form);
      const regels = [];
      d.forEach((waarde, naam) => { if (waarde) regels.push(`${naam}: ${waarde}`); });
      const onderwerp = form.dataset.onderwerp || 'Bericht via bosschebollen.nl';
      window.location.href =
        `mailto:winkel@bosschebollen.nl?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(regels.join('\n'))}`;
      const status = form.querySelector('.form-status');
      if (status) {
        status.textContent = 'Uw e-mailprogramma opent met het ingevulde bericht. Liever bellen? 073 - 613 38 30.';
        status.classList.add('zichtbaar');
      }
    });
  });

  /* ---------- jaartal footer ---------- */
  document.querySelectorAll('[data-jaar]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();
