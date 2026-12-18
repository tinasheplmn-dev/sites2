/* ============================================================
   BAZEN VAN DE RING — motion & interactie
   Eén concept: fight night. Spotlight volgt de bezoeker,
   type slaat in als een aankondiging, alles beweegt op scroll.
   ============================================================ */
(() => {
  const C = window.BVDR;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  /* ---------- Config-binding ---------- */
  const EN = document.documentElement.lang === 'en'; // en/index.html: Engelse teksten
  $$('[data-ev]').forEach(el => {
    const k = el.dataset.ev;
    const map = {
      date: EN && C.eventDateTextEn ? C.eventDateTextEn : C.eventDateText,
      dateLower: C.eventDateText.charAt(0).toLowerCase() + C.eventDateText.slice(1),
      dateShort: C.eventDateShort,
      location: C.location,
      city: C.city,
      venue: `${C.location}, ${C.city}`,
      phone: C.phone,
      email: C.email,
      address: C.address,
      year: new Date().getFullYear(),
    };
    if (map[k] !== undefined) el.textContent = map[k];
  });

  /* Ticketknoppen: echte link zodra bekend, anders nette mail-fallback */
  $$('a[data-ticket]').forEach(a => {
    if (C.ticketUrl) {
      a.href = C.ticketUrl;
      a.target = '_blank';
      a.rel = 'noopener';
    } else {
      const naam = a.dataset.ticket !== '1' ? ` — ${a.dataset.ticket}` : '';
      a.href = `mailto:${C.email}?subject=${encodeURIComponent(`Tickets Bazen van de Ring${naam}`)}&body=${encodeURIComponent(`Hoi Ling Ho Gym,\n\nIk wil graag tickets bestellen voor Bazen van de Ring (${C.eventDateText}).\n\nAantal:\nTicketsoort:${naam ? naam.replace(' — ', ' ') : ''}\nNaam:\n\nGroet,`)}`;
    }
  });

  /* ---------- Header ---------- */
  const header = $('.site-header');
  let lastY = 0;
  const onScrollHeader = () => {
    const y = window.scrollY;
    header.classList.toggle('solid', y > 40);
    header.classList.toggle('hidden', y > 700 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  addEventListener('scroll', onScrollHeader, { passive: true });
  onScrollHeader();

  /* Mobiel menu */
  const burger = $('.burger');
  const menu = $('.mobile-menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = menu.classList.toggle('open');
      burger.classList.toggle('open', open);
      document.body.classList.toggle('menu-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
      burger.setAttribute('aria-expanded', open);
    });
    $$('a', menu).forEach(a => a.addEventListener('click', () => {
      menu.classList.remove('open');
      burger.classList.remove('open');
      document.body.classList.remove('menu-open');
      document.body.style.overflow = '';
    }));
  }

  /* ---------- Intro (home, één keer per sessie) ---------- */
  const intro = $('.intro');
  if (intro) {
    const seen = sessionStorage.getItem('bvdr-intro');
    if (seen || reduced) {
      intro.remove();
    } else {
      document.body.style.overflow = 'hidden';
      setTimeout(() => {
        intro.classList.add('done');
        document.body.style.overflow = '';
        sessionStorage.setItem('bvdr-intro', '1');
        setTimeout(() => intro.remove(), 900);
      }, 2100);
    }
  }

  /* ---------- Countdown ---------- */
  const count = $('.count');
  if (count) {
    const target = new Date(C.eventDate).getTime();
    const cells = {
      d: $('[data-cd="d"]', count), h: $('[data-cd="h"]', count),
      m: $('[data-cd="m"]', count), s: $('[data-cd="s"]', count),
    };
    const set = (el, v) => {
      const t = String(v).padStart(2, '0');
      if (el.textContent !== t) {
        el.textContent = t;
        if (!reduced) { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
      }
    };
    const tick = () => {
      let diff = Math.max(0, target - Date.now());
      const d = Math.floor(diff / 864e5);
      const h = Math.floor(diff % 864e5 / 36e5);
      const m = Math.floor(diff % 36e5 / 6e4);
      const s = Math.floor(diff % 6e4 / 1e3);
      set(cells.d, d); set(cells.h, h); set(cells.m, m); set(cells.s, s);
    };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Reveals ----------
     Bewust zonder IntersectionObserver: directe rect-checks op scroll/resize
     plus een vangnet-interval, zodat content in élke browser verschijnt. */
  const rvEls = $$('.rv, .rv-wipe');
  const revealCheck = () => {
    const vh = innerHeight;
    rvEls.forEach(el => {
      if (el.classList.contains('on')) return;
      const r = el.getBoundingClientRect();
      if (r.top < vh * .94 && r.bottom > -40) el.classList.add('on');
    });
  };
  let rvBusy = false;
  const onRv = () => {
    if (rvBusy) return;
    rvBusy = true;
    requestAnimationFrame(() => { rvBusy = false; revealCheck(); });
  };
  addEventListener('scroll', onRv, { passive: true });
  addEventListener('resize', onRv);
  addEventListener('load', revealCheck);
  setInterval(revealCheck, 1200);
  revealCheck();

  /* ---------- Spotlight: hero volgt cursor ---------- */
  const hero = $('.hero');
  if (hero && !reduced) {
    let tx = innerWidth / 2, ty = innerHeight * .4, x = tx, y = ty;
    let raf = null;
    const loop = () => {
      x += (tx - x) * .08;
      y += (ty - y) * .08;
      hero.style.setProperty('--mx', x + 'px');
      hero.style.setProperty('--my', y + 'px');
      if (Math.abs(tx - x) > .4 || Math.abs(ty - y) > .4) raf = requestAnimationFrame(loop);
      else raf = null;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    hero.addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; kick(); });
    /* mobiel/zonder muis: lichtbundel zwerft langzaam */
    if (matchMedia('(hover: none)').matches) {
      let t = 0;
      setInterval(() => {
        t += .016;
        tx = innerWidth * (.5 + .34 * Math.sin(t * .7));
        ty = innerHeight * (.34 + .13 * Math.cos(t * .53));
        kick();
      }, 16);
    }
  }

  /* ---------- Spotlight-zone (groepsfoto zoekt de volgende Baas) ---------- */
  const zone = $('.spotzone');
  if (zone) {
    const cur = $('.spot-cursor', zone);
    let tx = 50, ty = 38, x = tx, y = ty, raf = null;
    const loop = () => {
      x += (tx - x) * .09;
      y += (ty - y) * .09;
      zone.style.setProperty('--sx', x + '%');
      zone.style.setProperty('--sy', y + '%');
      if (cur) { cur.style.left = x + '%'; cur.style.top = y + '%'; }
      if (Math.abs(tx - x) > .05 || Math.abs(ty - y) > .05) raf = requestAnimationFrame(loop);
      else raf = null;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
    zone.addEventListener('pointermove', e => {
      const r = zone.getBoundingClientRect();
      tx = (e.clientX - r.left) / r.width * 100;
      ty = (e.clientY - r.top) / r.height * 100;
      kick();
    });
    if (matchMedia('(hover: none)').matches && !reduced) {
      let t = Math.random() * 9;
      setInterval(() => {
        t += .016;
        tx = 50 + 36 * Math.sin(t * .55);
        ty = 40 + 20 * Math.sin(t * .83 + 1.4);
        kick();
      }, 16);
    }
  }

  /* ---------- Filmstrips schuiven op scroll ---------- */
  const strips = $$('.strip');
  if (strips.length && !reduced) {
    const move = () => {
      strips.forEach((s, i) => {
        const r = s.getBoundingClientRect();
        const p = (innerHeight - r.top) / (innerHeight + r.height); // 0..1
        const dir = i % 2 ? 1 : -1;
        const amp = Math.min(260, s.scrollWidth - innerWidth + 80);
        s.style.transform = `translateX(${dir * (p - .5) * amp}px)`;
      });
    };
    addEventListener('scroll', move, { passive: true });
    move();
  }

  /* ---------- Parallax op foto's ---------- */
  const plx = $$('[data-plx]');
  if (plx.length && !reduced) {
    const move = () => {
      plx.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const p = (innerHeight / 2 - (r.top + r.height / 2)) / innerHeight;
        el.style.transform = `translateY(${p * (parseFloat(el.dataset.plx) || 30)}px) scale(1.12)`;
      });
    };
    addEventListener('scroll', move, { passive: true });
    move();
  }

  /* ---------- Aftermovie-reels: spelen in beeld, geluid op verzoek ---------- */
  const reels = $$('.reel');
  if (reels.length) {
    const reelCheck = () => {
      reels.forEach(rl => {
        const v = $('video', rl);
        if (!v) return;
        const r = rl.getBoundingClientRect();
        const inView = r.top < innerHeight * .85 && r.bottom > innerHeight * .1;
        if (inView && v.paused) v.play().catch(() => {});
        else if (!inView && !v.paused) v.pause();
      });
    };
    addEventListener('scroll', () => reelCheck(), { passive: true });
    setInterval(reelCheck, 1200);
    reelCheck();
    reels.forEach(r => {
      const v = $('video', r);
      const btn = $('.sound', r);
      if (btn && v) {
        btn.addEventListener('click', () => {
          v.muted = !v.muted;
          btn.textContent = v.muted ? (EN ? '► Sound on' : '► Geluid aan') : (EN ? '◼ Sound off' : '◼ Geluid uit');
          if (!v.muted) reels.forEach(o => { const ov = $('video', o); if (ov !== v) ov.muted = true; const ob = $('.sound', o); if (ob && ov !== v) ob.textContent = EN ? '► Sound on' : '► Geluid aan'; });
        });
      }
    });
  }

  /* ---------- Deelnemer-fotoslots: fotoshoot ⇄ ringmoment ----------
     De echte foto's zijn optioneel: we proberen ze te laden en tonen ze
     alleen als ze bestaan. Zo niet, dan blijft het sjabloon staan.
     Neerzetten in assets/reviews/ volstaat — zie LEES-MIJ.txt daar. */
  $$('.pf-slot[data-photo]').forEach(slot => {
    const probe = new Image();
    probe.onload = () => {
      const img = document.createElement('img');
      img.src = slot.dataset.photo;
      img.alt = slot.dataset.alt || '';
      slot.prepend(img);
      slot.classList.add('has-photo');
    };
    probe.src = slot.dataset.photo;
  });

  $$('.pf').forEach(pf => {
    const a = $('.pf-a', pf);
    const b = $('.pf-b', pf);
    const dots = $$('.pf-dots i', pf);
    if (!a || !b) return;
    const show = second => {
      a.classList.toggle('on', !second);
      b.classList.toggle('on', second);
      dots.forEach((d, i) => d.classList.toggle('on', i === (second ? 1 : 0)));
    };
    if (matchMedia('(hover: hover)').matches) {
      pf.addEventListener('pointerenter', () => show(true));
      pf.addEventListener('pointerleave', () => show(false));
    }
    pf.addEventListener('click', () => show(!b.classList.contains('on')));
  });

  /* ---------- Verhalen-carrousel (mobiel): dots ---------- */
  const rail = $('.st-rail');
  const dotsWrap = $('.st-dots');
  if (rail && dotsWrap) {
    const cards = $$('.story', rail);
    cards.forEach((c, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', (EN ? 'Story ' : 'Verhaal ') + (i + 1));
      if (i === 0) b.classList.add('act');
      b.addEventListener('click', () => rail.scrollTo({ left: c.offsetLeft - (rail.clientWidth - c.offsetWidth) / 2, behavior: 'smooth' }));
      dotsWrap.appendChild(b);
    });
    const sync = () => {
      const mid = rail.scrollLeft + rail.clientWidth / 2;
      let idx = 0;
      cards.forEach((c, i) => {
        if (Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid) < Math.abs(cards[idx].offsetLeft + cards[idx].offsetWidth / 2 - mid)) idx = i;
      });
      $$('button', dotsWrap).forEach((b, i) => b.classList.toggle('act', i === idx));
    };
    rail.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
  }

  /* ---------- Sticky ticket-balk (mobiel) ---------- */
  const mobCta = $('.mob-cta');
  if (mobCta) {
    const tgl = () => mobCta.classList.toggle('show', scrollY > 520 && !document.body.classList.contains('menu-open'));
    addEventListener('scroll', tgl, { passive: true });
    tgl();
  }

  /* ---------- Aanmeldformulier (deelnemersinfo) ---------- */
  const form = $('#aanmeld-form');
  if (form) {
    const seg = $$('.seg button');
    let type = 'recreant';
    seg.forEach(b => b.addEventListener('click', () => {
      seg.forEach(o => o.classList.remove('act'));
      b.classList.add('act');
      type = b.dataset.type;
      $$('[data-only]', form).forEach(el => {
        el.style.display = el.dataset.only === type ? '' : 'none';
      });
    }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const f = new FormData(form);
      const rows = [];
      for (const [k, v] of f.entries()) {
        if (!v) continue;
        const el = form.querySelector(`[name="${k}"]`);
        if (el && el.closest('[data-only]') && el.closest('[data-only]').style.display === 'none') continue;
        rows.push(`${k}: ${v}`);
      }
      const subject = `Aanmelding ${type === 'recreant' ? 'recreant' : 'wedstrijdvechter'} — Bazen van de Ring ${C.eventDateShort}`;
      const body = `Hoi Ling Ho Gym,\n\nIk meld me aan voor Bazen van de Ring (${C.eventDateText}) als ${type}.\n\n${rows.join('\n')}\n\nGroet,`;
      location.href = `mailto:${C.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
