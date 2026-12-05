/* De Greef Computers — hero: exploded-view laptop (Three.js)
   Een laptop in ontlede lagen (bodemplaat, moederbord, toetsenbord-deck,
   scherm) die zich bij het scrollen laag voor laag samenvoegt: het
   maatwerk-verhaal in één beeld. Gestileerd "blueprint"-materiaal:
   donker glas met koperen randlijnen. */

import * as THREE from './vendor/three.module.min.js';

const mount = document.getElementById('hero-3d');
if (mount) init(mount);

function init(mount) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  /* aspect wordt in resize() gezet; mount kan bij init nog 0×0 zijn */
  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
  camera.position.set(0, 1.35, 7.6);

  /* ---------- licht ---------- */
  scene.add(new THREE.AmbientLight(0x2a3038, 1.4));
  const key = new THREE.DirectionalLight(0xffd9b0, 2.4);
  key.position.set(4, 6, 5);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x5a70a0, 0.9);
  fill.position.set(-5, 2, -3);
  scene.add(fill);
  const boardGlow = new THREE.PointLight(0xc9834e, 6, 6, 2);
  boardGlow.position.set(0, 0.1, 0.4);
  scene.add(boardGlow);

  /* ---------- materialen ---------- */
  const COPPER = 0xc9834e;
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x14181e, metalness: 0.65, roughness: 0.42,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: 0x0d1015, metalness: 0.5, roughness: 0.55,
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: COPPER, transparent: true, opacity: 0.85 });

  function slab(w, d, h, r = 0.09) {
    // afgeronde plaat via extrude
    const s = new THREE.Shape();
    const hw = w / 2, hd = d / 2;
    s.moveTo(-hw + r, -hd);
    s.lineTo(hw - r, -hd); s.quadraticCurveTo(hw, -hd, hw, -hd + r);
    s.lineTo(hw, hd - r); s.quadraticCurveTo(hw, hd, hw - r, hd);
    s.lineTo(-hw + r, hd); s.quadraticCurveTo(-hw, hd, -hw, hd - r);
    s.lineTo(-hw, -hd + r); s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
    const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2, curveSegments: 6 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, h / 2, 0);
    return g;
  }

  function withEdges(geom, mat, edgeOpacity = 0.85) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geom, mat));
    const em = edgeMat.clone();
    em.opacity = edgeOpacity;
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, 24), em));
    return group;
  }

  /* ---------- textures (op canvas getekend, geen assets nodig) ---------- */
  function circuitTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const x = c.getContext('2d');
    x.fillStyle = '#0c0f13';
    x.fillRect(0, 0, 1024, 1024);
    const rnd = mulberry32(19910);
    // koperen banen: orthogonale paden met pads
    for (let i = 0; i < 90; i++) {
      let px = rnd() * 1024, py = rnd() * 1024;
      x.strokeStyle = rnd() > 0.75 ? 'rgba(232,165,106,0.85)' : 'rgba(201,131,78,0.5)';
      x.lineWidth = rnd() > 0.8 ? 3.5 : 1.6;
      x.beginPath();
      x.moveTo(px, py);
      const segs = 3 + Math.floor(rnd() * 4);
      for (let sgi = 0; sgi < segs; sgi++) {
        const len = 40 + rnd() * 150;
        if (rnd() > 0.5) px += (rnd() > 0.5 ? 1 : -1) * len; else py += (rnd() > 0.5 ? 1 : -1) * len;
        // 45°-hoekjes zoals op echte pcb's
        x.lineTo(px, py);
      }
      x.stroke();
      x.fillStyle = 'rgba(232,165,106,0.9)';
      x.beginPath(); x.arc(px, py, x.lineWidth * 1.9, 0, Math.PI * 2); x.fill();
    }
    // cpu in het midden
    x.fillStyle = '#171c24';
    x.fillRect(400, 400, 224, 224);
    x.strokeStyle = 'rgba(232,165,106,0.95)';
    x.lineWidth = 2;
    x.strokeRect(400, 400, 224, 224);
    x.font = '600 26px monospace';
    x.fillStyle = 'rgba(232,165,106,0.95)';
    x.textAlign = 'center';
    x.fillText('DG-1991', 512, 500);
    x.font = '400 15px monospace';
    x.fillStyle = 'rgba(236,232,225,0.55)';
    x.fillText("'S-HERTOGENBOSCH", 512, 530);
    // pinnen rond cpu
    for (let i = 0; i < 28; i++) {
      const t = 400 + (i * 8);
      x.fillStyle = 'rgba(201,131,78,0.8)';
      x.fillRect(t, 388, 4, 8); x.fillRect(t, 628, 4, 8);
      x.fillRect(388, t, 8, 4); x.fillRect(628, t, 8, 4);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function screenTexture() {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 640;
    const x = c.getContext('2d');
    x.fillStyle = '#0a0d11';
    x.fillRect(0, 0, 1024, 640);
    // raster
    x.strokeStyle = 'rgba(201,131,78,0.13)';
    x.lineWidth = 1;
    for (let i = 0; i < 1024; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 640); x.stroke(); }
    for (let i = 0; i < 640; i += 64) { x.beginPath(); x.moveTo(0, i); x.lineTo(1024, i); x.stroke(); }
    // merk
    x.textAlign = 'left';
    x.font = '600 92px system-ui, sans-serif';
    x.fillStyle = '#ece8e1';
    x.fillText('DE GREEF', 96, 300);
    x.font = '400 30px monospace';
    x.fillStyle = '#c9834e';
    x.fillText('COMPUTERS — EST. 1991', 98, 352);
    // waveform onderin
    x.strokeStyle = 'rgba(232,165,106,0.8)';
    x.lineWidth = 3;
    x.beginPath();
    const rnd = mulberry32(73);
    for (let i = 0; i <= 1024; i += 16) {
      const y = 500 + Math.sin(i * 0.02) * 26 + (rnd() - 0.5) * 22;
      i === 0 ? x.moveTo(i, y) : x.lineTo(i, y);
    }
    x.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------- laptop-lagen ---------- */
  const laptop = new THREE.Group();
  const W = 3.6, D = 2.5;

  // 0 — bodemplaat
  const bottom = withEdges(slab(W, D, 0.1), darkMat, 0.55);

  // 1 — moederbord
  const board = new THREE.Group();
  const pcbGeom = slab(W * 0.94, D * 0.94, 0.05, 0.05);
  const pcbMat = new THREE.MeshStandardMaterial({
    map: circuitTexture(), metalness: 0.35, roughness: 0.6,
    emissive: 0xc9834e, emissiveIntensity: 0.16, emissiveMap: circuitTexture(),
  });
  board.add(new THREE.Mesh(pcbGeom, pcbMat));
  const be = edgeMat.clone(); be.opacity = 0.9;
  board.add(new THREE.LineSegments(new THREE.EdgesGeometry(pcbGeom, 24), be));
  // chips op het bord
  const chipMat = new THREE.MeshStandardMaterial({ color: 0x171c24, metalness: 0.6, roughness: 0.35 });
  [[-1.05, -0.55, 0.55, 0.55], [0.95, 0.6, 0.4, 0.7], [-0.3, 0.62, 0.8, 0.32], [1.1, -0.6, 0.5, 0.4]].forEach(([cx, cz, cw, cd]) => {
    const chip = withEdges(slab(cw, cd, 0.09, 0.02), chipMat, 0.7);
    chip.position.set(cx, 0.05, cz);
    board.add(chip);
  });

  // 2 — toetsenbord-deck
  const deck = new THREE.Group();
  deck.add(withEdges(slab(W, D, 0.12), bodyMat, 0.8));
  const keyGeom = new THREE.BoxGeometry(0.185, 0.045, 0.185);
  const keyMat = new THREE.MeshStandardMaterial({ color: 0x1b2129, metalness: 0.4, roughness: 0.5 });
  const cols = 14, rows = 5;
  const keys = new THREE.InstancedMesh(keyGeom, keyMat, cols * rows);
  const m4 = new THREE.Matrix4();
  let ki = 0;
  for (let r = 0; r < rows; r++) {
    for (let cIdx = 0; cIdx < cols; cIdx++) {
      m4.setPosition(-1.43 + cIdx * 0.22, 0.145, -0.92 + r * 0.22);
      keys.setMatrixAt(ki++, m4);
    }
  }
  deck.add(keys);
  // touchpad
  const pad = withEdges(slab(1.1, 0.62, 0.02, 0.04), darkMat, 0.6);
  pad.position.set(0, 0.13, 0.82);
  deck.add(pad);

  // 3 — scherm (open, licht gekanteld)
  const lid = new THREE.Group();
  const lidPlate = withEdges(slab(W, 2.3, 0.09), bodyMat, 0.8);
  lidPlate.rotation.x = Math.PI / 2; // plat gebouwde plaat rechtop zetten, front naar kijker
  lid.add(lidPlate);
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTexture(), toneMapped: false });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.9, 2.02), screenMat);
  screen.position.set(0, 0, 0.16); // vóór de plaat (plaatdikte loopt tot z≈0.135)
  lid.add(screen);
  lid.position.y = 1.15; // scherm boven het scharnier

  const lidPivot = new THREE.Group();
  lidPivot.add(lid);
  lidPivot.rotation.x = -0.3; // iets naar achter gekanteld
  lidPivot.position.set(0, 0, -D / 2 + 0.05);

  laptop.add(bottom, board, deck, lidPivot);
  scene.add(laptop);

  /* lagen + exploded-offsets (y-afstand in ontlede stand) */
  const layers = [
    { obj: bottom, y0: 0, ye: -0.85, phase: 0 },
    { obj: board, y0: 0.12, ye: -0.18, phase: 1.4 },
    { obj: deck, y0: 0.2, ye: 0.6, phase: 2.8 },
    { obj: lidPivot, y0: 0.26, ye: 1.2, phase: 4.1 },
  ];

  /* maatlijnen (blueprint-gevoel) */
  const dimMat = new THREE.LineBasicMaterial({ color: COPPER, transparent: true, opacity: 0.34 });
  const dims = new THREE.Group();
  const mkLine = (a, b) => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    return new THREE.Line(g, dimMat);
  };
  dims.add(mkLine([-W / 2 - 0.45, -0.95, D / 2], [-W / 2 - 0.45, 3.1, D / 2]));
  dims.add(mkLine([-W / 2 - 0.6, -0.95, D / 2], [-W / 2 - 0.3, -0.95, D / 2]));
  dims.add(mkLine([-W / 2 - 0.6, 3.1, D / 2], [-W / 2 - 0.3, 3.1, D / 2]));
  laptop.add(dims);

  /* ---------- maat & positionering (desktop rechts, mobiel gecentreerd) ----------
     Sommige omgevingen melden bij init nog 0×0; ResizeObserver pakt de
     echte maat zodra die er is. */
  function resize() {
    const w = mount.clientWidth, h = mount.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w < 860) {
      laptop.position.set(0.4, -2.1, -2.8);
      laptop.scale.setScalar(0.5);
      camera.position.set(0, 1.5, 8.6);
    } else {
      laptop.position.set(2.25, -0.2, 0);
      laptop.scale.setScalar(0.68);
      camera.position.set(0, 1.35, 7.6);
    }
  }
  resize();
  new ResizeObserver(resize).observe(mount);

  /* ---------- interactie ---------- */
  let mouseX = 0, mouseY = 0;
  if (!reduceMotion) {
    window.addEventListener('pointermove', (e) => {
      mouseX = (e.clientX / window.innerWidth) * 2 - 1;
      mouseY = (e.clientY / window.innerHeight) * 2 - 1;
    }, { passive: true });
  }

  let scrollP = 0; // 0 = boven, 1 = hero uitgescrold
  function onScroll() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const p = window.scrollY / (Math.max(vh, 1) * 0.85);
    scrollP = Number.isFinite(p) ? Math.min(Math.max(p, 0), 1) : 0;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* zichtbaarheid: niet renderen buiten beeld */
  let visible = true;
  new IntersectionObserver((e) => (visible = e[0].isIntersecting), { threshold: 0 }).observe(mount);

  window.addEventListener('resize', resize);

  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  let rotY = 0, rotX = 0;
  const clock = new THREE.Clock();

  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime();

    // 0 → ontleed (bij load), 1 → in elkaar (na scrollen)
    const assemble = reduceMotion ? 1 : easeOut(scrollP);
    const intro = reduceMotion ? 1 : Math.min(t / 1.6, 1); // lagen zweven eerst uit elkaar
    const explode = (1 - assemble) * easeOut(intro);

    layers.forEach((l) => {
      const float = reduceMotion ? 0 : Math.sin(t * 0.7 + l.phase) * 0.045 * explode;
      l.obj.position.y = l.y0 + (l.ye - l.y0) * explode + float;
    });

    dimMat.opacity = 0.34 * explode;
    boardGlow.intensity = 3.5 + explode * 4;

    // langzame rotatie + muis-parallax
    const targetY = (reduceMotion ? 0 : Math.sin(t * 0.12) * 0.16) - 0.5 + mouseX * 0.14;
    const targetX = 0.06 + mouseY * 0.07 + explode * 0.1;
    rotY += (targetY - rotY) * 0.04;
    rotX += (targetX - rotX) * 0.04;
    laptop.rotation.set(rotX, rotY, 0);

    renderer.render(scene, camera);
  }
  frame();
}
