/* De Greef Computers — gedeelde interactie
   Motion-concept: precisie-instrument. Alles beweegt met dezelfde
   easing (ease-out expo) en reageert op scroll of aanraking. */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- laadgordijn ---------- */
window.addEventListener('load', () => {
  const curtain = document.getElementById('curtain');
  if (curtain) {
    curtain.classList.add('gone');
    setTimeout(() => curtain.remove(), 1200);
  }
  document.body.classList.add('split-ready');
});
/* vangnet: gordijn nooit langer dan 2,5 s */
setTimeout(() => {
  const curtain = document.getElementById('curtain');
  if (curtain) { curtain.classList.add('gone'); setTimeout(() => curtain.remove(), 1200); }
  document.body.classList.add('split-ready');
}, 2500);

/* ---------- header ---------- */
const header = document.querySelector('.site-header');
let lastY = 0;
function onScrollHeader() {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 30);
  if (y > 420 && y > lastY + 6 && !document.body.classList.contains('menu-open')) {
    header.classList.add('hidden');
  } else if (y < lastY - 6 || y < 420) {
    header.classList.remove('hidden');
  }
  lastY = y;
}
window.addEventListener('scroll', onScrollHeader, { passive: true });
onScrollHeader();

/* ---------- mobiel menu ---------- */
const menuBtn = document.querySelector('.menu-btn');
if (menuBtn) {
  menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    menuBtn.setAttribute('aria-expanded', open);
    document.documentElement.style.overflow = open ? 'hidden' : '';
  });
  document.querySelectorAll('.mobile-menu a').forEach((a) =>
    a.addEventListener('click', () => {
      document.body.classList.remove('menu-open');
      document.documentElement.style.overflow = '';
    })
  );
}

/* ---------- kop-splitsing in regels ---------- */
document.querySelectorAll('[data-split]').forEach((el) => {
  const lines = el.innerHTML.split('<br>').map((s) => s.trim());
  el.innerHTML = lines
    .map((line, i) => `<span class="split-line"><span style="--d:${0.12 + i * 0.12}s">${line}</span></span>`)
    .join('');
});

/* ---------- reveal observer ---------- */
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
document.querySelectorAll('[data-reveal], .trace-draw, h2 .split-line, [data-split-scroll]').forEach((el) => io.observe(el));

/* vangnet: als de viewport bij laden (nog) geen maat had, mist de observer
   zijn eerste meting — veeg dan handmatig alles binnen beeld open */
function revealSweep() {
  const vh = window.innerHeight || document.documentElement.clientHeight;
  if (!vh) return;
  document.querySelectorAll('[data-reveal]:not(.in), .trace-draw:not(.in)').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < vh * 0.94 && r.bottom > 0) el.classList.add('in');
  });
}
window.addEventListener('resize', revealSweep, { passive: true });
setTimeout(revealSweep, 900);
setTimeout(revealSweep, 2200);

/* automatische stagger binnen [data-stagger] */
document.querySelectorAll('[data-stagger]').forEach((parent) => {
  Array.from(parent.children).forEach((child, i) => {
    child.setAttribute('data-reveal', '');
    child.style.setProperty('--d', `${i * 0.09}s`);
    io.observe(child);
  });
});

/* stroke-lengte van traces bepalen */
document.querySelectorAll('.trace-draw path').forEach((p) => {
  try {
    const len = Math.ceil(p.getTotalLength());
    p.style.setProperty('--len', len);
  } catch (_) {}
});

/* ---------- maatwerk-stappen activeren ---------- */
const steps = document.querySelectorAll('.step');
if (steps.length) {
  const stepIO = new IntersectionObserver(
    (entries) => entries.forEach((e) => e.target.classList.toggle('active', e.isIntersecting)),
    { rootMargin: '-38% 0px -38% 0px' }
  );
  steps.forEach((s) => stepIO.observe(s));
}

/* ---------- reviews-marquee ---------- */
document.querySelectorAll('.marquee-row').forEach((row, rowIdx) => {
  const track = row.querySelector('.marquee');
  if (!track) return;
  const original = track.innerHTML;
  // dupliceren tot minstens 2x schermbreedte
  while (track.scrollWidth < window.innerWidth * 2.2) track.innerHTML += original;
  if (reduceMotion) return;

  let x = 0;
  let speed = (rowIdx % 2 === 0 ? -1 : 1) * 0.55; // px per frame ~ 33px/s
  let target = speed;
  const half = () => track.scrollWidth / 2;

  row.addEventListener('mouseenter', () => (target = speed * 0.15));
  row.addEventListener('mouseleave', () => (target = speed));

  let current = speed;
  if (speed > 0) x = -half();
  (function tick() {
    current += (target - current) * 0.06;
    x += current;
    if (x <= -half()) x += half();
    if (x > 0) x -= half();
    track.style.transform = `translate3d(${x}px,0,0)`;
    requestAnimationFrame(tick);
  })();
});

/* ---------- magnetische knoppen ---------- */
if (!reduceMotion && matchMedia('(pointer:fine)').matches) {
  document.querySelectorAll('.btn, .service-row .go').forEach((btn) => {
    let raf;
    btn.addEventListener('mousemove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        btn.style.transform = `translate(${dx * 0.18}px, ${dy * 0.28}px)`;
      });
    });
    btn.addEventListener('mouseleave', () => {
      cancelAnimationFrame(raf);
      btn.style.transition = 'transform .5s cubic-bezier(.16,1,.3,1)';
      btn.style.transform = '';
      setTimeout(() => (btn.style.transition = ''), 500);
    });
  });
}

/* ---------- parallax op [data-parallax] ---------- */
const plxEls = document.querySelectorAll('[data-parallax]');
if (plxEls.length && !reduceMotion) {
  const update = () => {
    const vh = window.innerHeight;
    plxEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      const factor = parseFloat(el.dataset.parallax) || 0.12;
      const progress = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0, ${(-progress * factor * 100).toFixed(2)}px, 0)`;
    });
  };
  window.addEventListener('scroll', update, { passive: true });
  update();
}

/* ---------- tellers ---------- */
document.querySelectorAll('[data-count]').forEach((el) => {
  const end = parseInt(el.dataset.count, 10);
  const suffix = el.dataset.suffix || '';
  const cio = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    cio.disconnect();
    const t0 = performance.now();
    const dur = 1600;
    (function step(t) {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * eased) + suffix;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }, { threshold: 0.6 });
  cio.observe(el);
});

/* ---------- contactformulier -> mailto ---------- */
const form = document.getElementById('contact-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const onderwerp = encodeURIComponent(`[Website] ${d.get('onderwerp') || 'Vraag'} — ${d.get('naam')}`);
    const body = encodeURIComponent(
      `Naam: ${d.get('naam')}\nTelefoon: ${d.get('telefoon') || '-'}\nE-mail: ${d.get('email')}\n\n${d.get('bericht')}`
    );
    const to = (d.get('onderwerp') === 'Reparatie of storing') ? 'td@degreef.nl' : 'verkoop@degreef.nl';
    window.location.href = `mailto:${to}?subject=${onderwerp}&body=${body}`;
    const note = document.getElementById('form-sent');
    if (note) note.hidden = false;
  });
}

/* ---------- footer jaartal ---------- */
document.querySelectorAll('[data-year]').forEach((el) => (el.textContent = new Date().getFullYear()));
