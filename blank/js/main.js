/* ============================================================
   BLANK AUTOSCHADE — gedeelde interacties
   header · mobiel menu · reveals · slider · werkwijze ·
   magnetische knoppen · formulier · openingstijden
   ============================================================ */
(function () {
  const beweegMinder = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- header: dichte achtergrond na scrollen ---------- */
  const kop = document.querySelector('.site-kop');
  const zetKop = () => kop && kop.classList.toggle('dicht', window.scrollY > 30);
  zetKop();
  window.addEventListener('scroll', zetKop, { passive: true });

  /* ---------- mobiel menu ---------- */
  const menuKnop = document.querySelector('.menu-knop');
  if (menuKnop) {
    menuKnop.addEventListener('click', () => {
      const open = document.body.classList.toggle('menu-open');
      menuKnop.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    document.querySelectorAll('.mobiel-menu a').forEach((a) =>
      a.addEventListener('click', () => {
        document.body.classList.remove('menu-open');
        menuKnop.setAttribute('aria-expanded', 'false');
      })
    );
  }

  /* ---------- reveal-systeem (before→after) ---------- */
  const revealDoelen = document.querySelectorAll('.rv, .rv-groep');
  if ('IntersectionObserver' in window && !beweegMinder) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('rv-in');
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.18, rootMargin: '0px 0px -6% 0px' }
    );
    revealDoelen.forEach((el) => io.observe(el));
    /* vangnet: alles wat na 6s nog niet in beeld kwam, gewoon tonen */
    setTimeout(() => revealDoelen.forEach((el) => el.classList.add('rv-in')), 6000);
  } else {
    revealDoelen.forEach((el) => el.classList.add('rv-in'));
  }

  /* ---------- magnetische knoppen (alleen met muis) ---------- */
  if (window.matchMedia('(hover: hover)').matches && !beweegMinder) {
    document.querySelectorAll('.knop').forEach((knop) => {
      knop.addEventListener('mousemove', (e) => {
        const r = knop.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.22;
        const y = (e.clientY - r.top - r.height / 2) * 0.28;
        knop.style.transform = 'translate(' + x + 'px,' + y + 'px)';
      });
      knop.addEventListener('mouseleave', () => (knop.style.transform = ''));
    });
  }

  /* ---------- before/after-slider ---------- */
  document.querySelectorAll('.va-slider').forEach((slider) => {
    const zet = (clientX) => {
      const r = slider.getBoundingClientRect();
      let p = ((clientX - r.left) / r.width) * 100;
      p = Math.max(4, Math.min(96, p));
      slider.style.setProperty('--x', p + '%');
    };
    let bezig = false;
    slider.addEventListener('pointerdown', (e) => {
      bezig = true;
      slider.setPointerCapture(e.pointerId);
      zet(e.clientX);
    });
    slider.addEventListener('pointermove', (e) => bezig && zet(e.clientX));
    ['pointerup', 'pointercancel'].forEach((ev) =>
      slider.addEventListener(ev, () => (bezig = false))
    );
    /* toegankelijk via toetsenbord */
    slider.setAttribute('tabindex', '0');
    slider.setAttribute('role', 'slider');
    slider.setAttribute('aria-label', 'Voor en na vergelijking');
    slider.addEventListener('keydown', (e) => {
      const nu = parseFloat(getComputedStyle(slider).getPropertyValue('--x')) || 50;
      if (e.key === 'ArrowLeft') { slider.style.setProperty('--x', Math.max(4, nu - 4) + '%'); e.preventDefault(); }
      if (e.key === 'ArrowRight') { slider.style.setProperty('--x', Math.min(96, nu + 4) + '%'); e.preventDefault(); }
    });
    /* kleine demo-veeg bij eerste zicht */
    if (!beweegMinder && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          io.disconnect();
          let t = 0;
          const anim = setInterval(() => {
            t += 0.05;
            if (t >= Math.PI) { clearInterval(anim); slider.style.setProperty('--x', '50%'); return; }
            slider.style.setProperty('--x', 50 + Math.sin(t) * 28 + '%');
          }, 30);
          slider.addEventListener('pointerdown', () => clearInterval(anim), { once: true });
        });
      }, { threshold: 0.5 });
      io.observe(slider);
    }
  });

  /* ---------- werkwijze: sticky teller volgt de actieve stap ---------- */
  const stappen = document.querySelectorAll('.stap');
  const kolom = document.querySelector('.werkwijze-teller .cijfer-kolom');
  const balk = document.querySelector('.werkwijze-balk i');
  if (stappen.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = Array.from(stappen).indexOf(e.target);
          stappen.forEach((s, j) => s.classList.toggle('actief', j === i));
          if (kolom) kolom.style.transform = 'translateY(' + -i * 0.86 + 'em)';
          if (balk) balk.style.width = ((i + 1) / stappen.length) * 100 + '%';
        });
      },
      { rootMargin: '-42% 0px -42% 0px' }
    );
    stappen.forEach((s) => io.observe(s));
  }

  /* ---------- openingstijden: vandaag markeren ---------- */
  const dag = new Date().getDay(); /* 0=zo */
  document.querySelectorAll('[data-dag]').forEach((li) => {
    const dagen = li.dataset.dag.split(',').map(Number);
    if (dagen.includes(dag)) li.classList.add('vandaag');
  });

  /* ---------- foto-upload met previews ---------- */
  const zone = document.querySelector('.upload-zone');
  const invoer = zone && zone.querySelector('input[type="file"]');
  const previews = document.querySelector('.upload-previews');
  let fotos = [];

  const toonPreviews = () => {
    if (!previews) return;
    previews.innerHTML = '';
    fotos.forEach((f, i) => {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.alt = f.name;
      img.src = URL.createObjectURL(f);
      const weg = document.createElement('button');
      weg.type = 'button';
      weg.textContent = '×';
      weg.setAttribute('aria-label', 'Foto verwijderen');
      weg.addEventListener('click', () => { fotos.splice(i, 1); toonPreviews(); });
      fig.append(img, weg);
      previews.appendChild(fig);
    });
  };

  if (zone && invoer) {
    zone.addEventListener('click', (e) => { if (e.target.tagName !== 'BUTTON') invoer.click(); });
    invoer.addEventListener('change', () => {
      fotos = fotos.concat(Array.from(invoer.files || []));
      invoer.value = '';
      toonPreviews();
    });
    ['dragover', 'dragenter'].forEach((ev) =>
      zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.add('sleep'); })
    );
    ['dragleave', 'drop'].forEach((ev) =>
      zone.addEventListener(ev, (e) => { e.preventDefault(); zone.classList.remove('sleep'); })
    );
    zone.addEventListener('drop', (e) => {
      fotos = fotos.concat(Array.from(e.dataTransfer.files || []).filter((f) => f.type.startsWith('image/')));
      toonPreviews();
    });
  }

  /* ---------- schadeformulier → mailto ---------- */
  const form = document.querySelector('#schade-formulier');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = (naam) => (form.querySelector('[name="' + naam + '"]') || {}).value || '';
      const regels = [
        'Schademelding via blankautoschade.nl',
        '',
        'Naam:          ' + v('naam'),
        'Telefoon:      ' + v('telefoon'),
        'E-mail:        ' + v('email'),
        'Kenteken:      ' + v('kenteken').toUpperCase(),
        'Merk & model:  ' + v('voertuig'),
        'Verzekeraar:   ' + (v('verzekeraar') || '-'),
        '',
        'Omschrijving van de schade:',
        v('omschrijving'),
        '',
        fotos.length
          ? 'Let op: voeg de ' + fotos.length + ' geselecteerde foto’s als bijlage toe aan deze e-mail.'
          : '(Geen foto’s geselecteerd — foto’s meesturen mag altijd als bijlage.)',
      ];
      const mailto =
        'mailto:info@blankautoschade.nl' +
        '?subject=' + encodeURIComponent('Schademelding — ' + (v('naam') || 'nieuwe aanvraag')) +
        '&body=' + encodeURIComponent(regels.join('\n'));
      window.location.href = mailto;
      const status = form.querySelector('.form-status');
      if (status) {
        status.textContent = fotos.length
          ? 'Uw e-mailprogramma opent nu — sleep of voeg daar de gekozen foto’s als bijlage toe en verstuur.'
          : 'Uw e-mailprogramma opent nu — controleer het bericht en verstuur.';
        status.classList.add('zichtbaar');
      }
    });
  }
})();
