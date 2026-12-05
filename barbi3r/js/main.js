/* BARBI3R — interactielaag (rustig en licht) */
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ?still — testmodus: sla animaties over voor screenshots */
const still = new URLSearchParams(location.search).has('still');
/* nb: de y-parameter voor sectie-screenshots wordt vóór de eerste paint
   afgehandeld in het inline head-script (translateY), niet hier */

/* ---------- jaartal ---------- */
$$('#jaar').forEach(el => (el.textContent = new Date().getFullYear()));

/* ---------- header ---------- */
const header = $('.site-header');
const onScroll = () => header.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- mobiel menu ---------- */
const toggle = $('.nav-toggle');
const overlay = $('.nav-overlay');
if (toggle && overlay) {
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Menu sluiten' : 'Menu openen');
    overlay.classList.toggle('open', open);
    document.body.classList.toggle('nav-open', open);
  });
}

/* ---------- scroll-reveals ---------- */
const io = new IntersectionObserver(entries => {
  for (const e of entries) if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}, { threshold: 0.1, rootMargin: '0px 0px -30px 0px' });
$$('[data-rev]').forEach(el => io.observe(el));
/* vangnet: alles wat na 2,5s nog in beeld verstopt zit, tonen */
setTimeout(() => $$('[data-rev]:not(.in)').forEach(el => {
  if (el.getBoundingClientRect().top < innerHeight) el.classList.add('in');
}), 2500);

/* ---------- hero ---------- */
const hero = $('.hero');
if (hero) {
  requestAnimationFrame(() => hero.classList.add('arrived'));
  setTimeout(() => hero.classList.add('arrived'), 700); // vangnet voor achtergrond-tabs
}
const heroVid = $('.hero-video video');
if (heroVid) {
  const tryPlay = () => heroVid.play().catch(() => {});
  heroVid.addEventListener('canplay', tryPlay, { once: true });
  tryPlay();
}

/* ---------- voor/na-schuif ---------- */
const ba = $('.ba');
if (ba) {
  const handle = $('.ba-handle', ba);
  let cut = 50;
  const setCut = v => {
    cut = Math.max(4, Math.min(96, v));
    ba.style.setProperty('--cut', cut + '%');
    handle.setAttribute('aria-valuenow', Math.round(cut));
  };
  setCut(50);
  const fromEvent = e => {
    const r = ba.getBoundingClientRect();
    setCut(((e.clientX - r.left) / r.width) * 100);
  };
  let dragging = false;
  ba.addEventListener('pointerdown', e => { dragging = true; ba.setPointerCapture(e.pointerId); fromEvent(e); });
  ba.addEventListener('pointermove', e => dragging && fromEvent(e));
  ba.addEventListener('pointerup', () => (dragging = false));
  ba.addEventListener('pointercancel', () => (dragging = false));
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { setCut(cut - 4); e.preventDefault(); }
    if (e.key === 'ArrowRight') { setCut(cut + 4); e.preventDefault(); }
  });
}

/* ---------- bronzen cursor (alleen fine pointer) ---------- */
if (matchMedia('(pointer: fine)').matches && !reduceMotion && !still) {
  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  document.body.appendChild(dot);
  let cx = -100, cy = -100, tx = -100, ty = -100, shown = false;
  addEventListener('pointermove', e => {
    tx = e.clientX; ty = e.clientY;
    if (!shown) { shown = true; cx = tx; cy = ty; dot.classList.add('on'); }
    const hit = e.target.closest('a, button, .ba-handle, .choice');
    dot.classList.toggle('grow', !!hit);
  }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { shown = false; dot.classList.remove('on'); });
  const follow = () => {
    cx += (tx - cx) * 0.22;
    cy += (ty - cy) * 0.22;
    dot.style.transform = `translate(${cx}px, ${cy}px) translate(-50%, -50%)`;
    requestAnimationFrame(follow);
  };
  requestAnimationFrame(follow);
}

/* ---------- voortgangslijn ---------- */
if (!still) {
  const bar = document.createElement('div');
  bar.className = 'scroll-progress';
  document.body.appendChild(bar);
  const upd = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
  };
  addEventListener('scroll', upd, { passive: true });
  addEventListener('resize', upd);
  upd();
}

/* ---------- openingstijden (contact) ---------- */
const hoursEl = $('#hours');
if (hoursEl) {
  const now = new Date();
  const today = now.getDay();
  $$('.hour-row', hoursEl).forEach(r => r.classList.toggle('today', +r.dataset.day === today));
  const chip = $('#open-chip'), txt = $('#open-txt');
  const mins = now.getHours() * 60 + now.getMinutes();
  const open = mins >= 13 * 60 + 30 && mins < 19 * 60 + 30;
  if (open) txt.textContent = 'Nu open, tot 19:30';
  else {
    chip.classList.add('closed');
    txt.textContent = mins < 13 * 60 + 30 ? 'Gesloten, opent om 13:30' : 'Gesloten, morgen om 13:30';
  }
}
