/* ============================================================
   HERO — "Van BOEM naar Blank"
   1. "BOEM?" slaat er beschadigd in: letters ontwricht, schok, barsten.
   2. Korte adempauze op de schade.
   3. Herstel: letters klikken op hun plek, barsten vervagen,
      "is Blank." wist zich glanzend in beeld (de poetsbeweging).
   Daarnaast: muisvolgende lichtreflectie op het lakwerk.
   ============================================================ */
(function () {
  const hero = document.querySelector('.hero');
  if (!hero) return;

  const beweegMinder = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- lichtreflectie op de lak ---------- */
  if (!beweegMinder) {
    let doelX = 50, doelY = 40, curX = 50, curY = 40, raf = null;

    const teken = () => {
      curX += (doelX - curX) * 0.08;
      curY += (doelY - curY) * 0.08;
      hero.style.setProperty('--mx', curX + '%');
      hero.style.setProperty('--my', curY + '%');
      if (Math.abs(doelX - curX) > 0.05 || Math.abs(doelY - curY) > 0.05) {
        raf = requestAnimationFrame(teken);
      } else { raf = null; }
    };
    const vraagFrame = () => { if (!raf) raf = requestAnimationFrame(teken); };

    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      doelX = ((e.clientX - r.left) / r.width) * 100;
      doelY = ((e.clientY - r.top) / r.height) * 100;
      vraagFrame();
    });

    /* op touch: langzame automatische drift zodat de lak ook daar leeft */
    if (window.matchMedia('(hover: none)').matches) {
      let t = 0;
      setInterval(() => {
        t += 0.02;
        doelX = 50 + Math.sin(t) * 26;
        doelY = 38 + Math.cos(t * 0.7) * 16;
        vraagFrame();
      }, 90);
    }
  }

  /* ---------- BOEM-sequentie ---------- */
  const woord = hero.querySelector('.boem-woord');
  if (!woord) return;

  const letters = Array.from(woord.querySelectorAll('.letter'));

  if (beweegMinder) {
    hero.classList.add('hero-af');
    return;
  }

  /* schade-stand: elke letter een eigen, reproduceerbaar-willekeurige ontwrichting */
  const rnd = (min, max) => min + Math.random() * (max - min);
  letters.forEach((el, i) => {
    el.dataset.dx = rnd(-0.14, 0.14).toFixed(3);
    el.dataset.dy = rnd(-0.10, 0.12).toFixed(3);
    el.dataset.rot = rnd(-9, 9).toFixed(1);
    el.style.transform = 'translate(' + el.dataset.dx + 'em,' + (0.6 + i * 0.04) + 'em) rotate(' + el.dataset.rot + 'deg) scale(1.15)';
  });

  const wacht = (ms) => new Promise((r) => setTimeout(r, ms));

  async function speel() {
    await wacht(350);

    /* fase 1: inslag — letters knallen naar hun schade-stand */
    for (let i = 0; i < letters.length; i++) {
      const el = letters[i];
      el.style.transition = 'transform 0.32s cubic-bezier(0.2, 0.9, 0.3, 1.2), opacity 0.18s';
      el.style.opacity = '1';
      el.style.transform =
        'translate(' + el.dataset.dx + 'em,' + el.dataset.dy + 'em) rotate(' + el.dataset.rot + 'deg)';
      if (i === 0) {
        hero.classList.add('barst-aan');
        woord.parentElement.classList.add('boem-schok');
      }
      await wacht(55);
    }

    /* fase 2: adempauze op de schade */
    await wacht(850);

    /* fase 3: herstel — letters klikken strak op hun plek */
    letters.forEach((el, i) => {
      el.style.transition = 'transform 0.7s cubic-bezier(0.22, 1, 0.36, 1) ' + (i * 0.04) + 's';
      el.style.transform = 'translate(0, 0) rotate(0deg)';
    });

    await wacht(500);
    /* fase 4: "is Blank." wist zich in beeld + rest van de hero */
    hero.classList.add('hero-af');
  }

  speel();
})();
