/* 123Parts — hero: exploded-view wiel- en remmontage (Three.js)
   Band, velg, remschijf, oranje remklauw, naaf en wielbouten zweven bij
   het laden uit elkaar en vallen al scrollend op hun plek: het juiste
   onderdeel, precies passend. Gestileerd "catalogus"-materiaal: donker
   metaal met signaal-oranje randlijnen. */

import * as THREE from './vendor/three.module.min.js';

const mount = document.getElementById('hero-3d');
if (mount) {
  try { init(mount); } catch (_) { /* WebGL niet beschikbaar: stille fallback */ }
}

function init(mount) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  mount.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  /* aspect wordt in resize() gezet; mount kan bij init nog 0×0 zijn */
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);
  camera.position.set(0, 0.4, 9);

  /* ---------- licht ---------- */
  scene.add(new THREE.AmbientLight(0x424a55, 2.1));
  const key = new THREE.DirectionalLight(0xfff1e6, 3.1);
  key.position.set(5, 6, 6);
  scene.add(key);
  const fill = new THREE.DirectionalLight(0x5a6c8e, 1.3);
  fill.position.set(-6, -2, -4);
  scene.add(fill);
  const accGlow = new THREE.PointLight(0xff5c1a, 6, 9, 2);
  accGlow.position.set(1.2, 1.6, 2.4);
  scene.add(accGlow);

  /* ---------- materialen ---------- */
  const ORANGE = 0xff5c1a;
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x22262c, metalness: 0.15, roughness: 0.82 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0x39414d, metalness: 0.9, roughness: 0.26 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x848d99, metalness: 0.95, roughness: 0.34 });
  const darkSteel = new THREE.MeshStandardMaterial({ color: 0x2a2f37, metalness: 0.8, roughness: 0.4 });
  const orangeMat = new THREE.MeshStandardMaterial({
    color: ORANGE, metalness: 0.35, roughness: 0.4, emissive: ORANGE, emissiveIntensity: 0.22,
  });
  const edgeMat = new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.7 });

  function withEdges(geom, mat, edgeOpacity = 0.55, angle = 30) {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(geom, mat));
    const em = edgeMat.clone();
    em.opacity = edgeOpacity;
    group.add(new THREE.LineSegments(new THREE.EdgesGeometry(geom, angle), em));
    return group;
  }

  function ringLine(radius, opacity, z = 0) {
    const pts = [];
    for (let i = 0; i <= 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, z));
    }
    const em = edgeMat.clone();
    em.opacity = opacity;
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), em);
  }

  /* ---------- remschijf-texture (canvas, geen assets nodig) ---------- */
  function discTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const x = c.getContext('2d');
    const cx = 512;
    x.clearRect(0, 0, 1024, 1024);
    // schijf
    const grad = x.createRadialGradient(cx, cx, 120, cx, cx, 500);
    grad.addColorStop(0, '#3a4048');
    grad.addColorStop(0.45, '#7d8692');
    grad.addColorStop(0.8, '#99a2ad');
    grad.addColorStop(1, '#6f7883');
    x.fillStyle = grad;
    x.beginPath(); x.arc(cx, cx, 500, 0, Math.PI * 2); x.fill();
    // slijpsporen (concentrische cirkels)
    for (let r = 240; r < 495; r += 5) {
      x.strokeStyle = `rgba(20,23,27,${0.05 + (r % 3) * 0.03})`;
      x.lineWidth = 1.4;
      x.beginPath(); x.arc(cx, cx, r, 0, Math.PI * 2); x.stroke();
    }
    // geboorde gaten in spiraalpatroon
    x.fillStyle = '#0d1014';
    for (let arm = 0; arm < 12; arm++) {
      for (let k = 0; k < 4; k++) {
        const a = (arm / 12) * Math.PI * 2 + k * 0.22;
        const r = 275 + k * 62;
        x.beginPath(); x.arc(cx + Math.cos(a) * r, cx + Math.sin(a) * r, 11, 0, Math.PI * 2); x.fill();
      }
    }
    // remhoed (donker centrum)
    x.fillStyle = '#22262d';
    x.beginPath(); x.arc(cx, cx, 225, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(255,92,26,0.5)';
    x.lineWidth = 3;
    x.beginPath(); x.arc(cx, cx, 225, 0, Math.PI * 2); x.stroke();
    // boutgaten
    x.fillStyle = '#0d1014';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      x.beginPath(); x.arc(cx + Math.cos(a) * 150, cx + Math.sin(a) * 150, 27, 0, Math.PI * 2); x.fill();
    }
    // centrum + merk
    x.fillStyle = '#14181d';
    x.beginPath(); x.arc(cx, cx, 82, 0, Math.PI * 2); x.fill();
    x.font = '600 44px monospace';
    x.fillStyle = 'rgba(255,92,26,0.95)';
    x.textAlign = 'center';
    x.fillText('123', cx, cx - 6);
    x.font = '400 26px monospace';
    x.fillStyle = 'rgba(242,243,245,0.7)';
    x.fillText('PARTS', cx, cx + 34);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------- remklauw-texture ---------- */
  function caliperTexture() {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#ff5c1a';
    x.fillRect(0, 0, 512, 256);
    x.fillStyle = 'rgba(0,0,0,0.14)';
    x.fillRect(0, 196, 512, 60);
    x.font = '800 64px Arial, sans-serif';
    x.fillStyle = '#0b0d10';
    x.textAlign = 'center';
    x.fillText('123PARTS', 256, 148);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  /* ---------- onderdelen (as = z-richting, wiel kijkt naar camera) ---------- */
  const wheel = new THREE.Group();
  const spinGroup = new THREE.Group(); // draait langzaam om de as
  wheel.add(spinGroup);

  // — band
  const tire = new THREE.Group();
  const tireGeom = new THREE.TorusGeometry(1.62, 0.46, 22, 72);
  tire.add(new THREE.Mesh(tireGeom, rubberMat));
  // profielgroeven: dunne ringen over het loopvlak
  for (const off of [-0.18, 0, 0.18]) {
    const groove = new THREE.Mesh(new THREE.TorusGeometry(2.075, 0.012, 6, 72), darkSteel);
    groove.position.z = off;
    groove.scale.setScalar(1 - Math.abs(off) * 0.06);
    tire.add(groove);
  }
  tire.add(ringLine(1.28, 0.35, 0.47));
  tire.add(ringLine(2.06, 0.3, 0.06)); // silhouetrand loopvlak

  // — velg (10 dubbele spaken)
  const rim = new THREE.Group();
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.5, 40, 1, true), rimMat);
  barrel.rotation.x = Math.PI / 2;
  rim.add(barrel);
  const lip = new THREE.Mesh(new THREE.TorusGeometry(1.19, 0.055, 12, 48), rimMat);
  lip.position.z = 0.25;
  rim.add(lip);
  rim.add(ringLine(1.24, 0.8, 0.27));
  const spokeGeom = new THREE.BoxGeometry(0.11, 0.94, 0.1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const spoke = new THREE.Mesh(spokeGeom, rimMat);
    const rMid = 0.62;
    spoke.position.set(Math.cos(a + 0.06) * rMid, Math.sin(a + 0.06) * rMid, 0.2);
    spoke.rotation.z = a + 0.06 - Math.PI / 2;
    spoke.rotation.y = 0.18;
    rim.add(spoke);
    const em = edgeMat.clone(); em.opacity = 0.35;
    const spokeEdge = new THREE.LineSegments(new THREE.EdgesGeometry(spokeGeom), em);
    spokeEdge.position.copy(spoke.position);
    spokeEdge.rotation.copy(spoke.rotation);
    rim.add(spokeEdge);
  }
  const capGeom = new THREE.CylinderGeometry(0.3, 0.3, 0.12, 24);
  capGeom.rotateX(Math.PI / 2);
  rim.add(withEdges(capGeom, darkSteel, 0.7).translateZ(0.24));

  // — remschijf (2 vlakken + rand)
  const disc = new THREE.Group();
  const discTex = discTexture();
  const discFaceMat = new THREE.MeshStandardMaterial({
    map: discTex, metalness: 0.55, roughness: 0.5, transparent: true,
  });
  const faceGeom = new THREE.CircleGeometry(1.0, 56);
  const front = new THREE.Mesh(faceGeom, discFaceMat);
  front.position.z = 0.041;
  disc.add(front);
  const back = new THREE.Mesh(faceGeom, discFaceMat);
  back.position.z = -0.041;
  back.rotation.y = Math.PI;
  disc.add(back);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.08, 56, 1, true), steelMat);
  band.rotation.x = Math.PI / 2;
  disc.add(band);
  disc.add(ringLine(1.03, 0.5));

  // — remklauw (oranje, bovenop de schijf)
  const caliper = new THREE.Group();
  const calGeom = new THREE.BoxGeometry(0.92, 0.42, 0.34);
  const calMats = [orangeMat, orangeMat, orangeMat, orangeMat,
    new THREE.MeshStandardMaterial({ map: caliperTexture(), metalness: 0.35, roughness: 0.4, emissive: ORANGE, emissiveIntensity: 0.08 }),
    orangeMat];
  const calBody = new THREE.Mesh(calGeom, calMats);
  caliper.add(calBody);
  const cem = edgeMat.clone(); cem.opacity = 0.9; cem.color = new THREE.Color(0xffb28f);
  caliper.add(new THREE.LineSegments(new THREE.EdgesGeometry(calGeom), cem));
  // remblok-lippen aan weerszijden
  for (const s of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.22, 0.05), darkSteel);
    pad.position.set(0, -0.12, s * 0.12);
    caliper.add(pad);
  }
  caliper.position.set(0, 1.02, 0);
  caliper.rotation.z = -0.1;

  // — naaf + fusee erachter
  const hub = new THREE.Group();
  const hubGeom = new THREE.CylinderGeometry(0.34, 0.4, 0.3, 24);
  hubGeom.rotateX(Math.PI / 2);
  hub.add(withEdges(hubGeom, steelMat, 0.5));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const studGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.34, 10);
    studGeom.rotateX(Math.PI / 2);
    const stud = new THREE.Mesh(studGeom, steelMat);
    stud.position.set(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.16);
    hub.add(stud);
  }
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.15, 0.2), darkSteel);
  arm.position.set(0, -0.72, -0.28);
  hub.add(arm);

  // — 5 wielbouten (zeskant), zweven in ontlede stand vooraan
  const bolts = new THREE.Group();
  const boltR = 0.66;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    const bGroup = new THREE.Group();
    const headGeom = new THREE.CylinderGeometry(0.085, 0.085, 0.12, 6);
    headGeom.rotateX(Math.PI / 2);
    bGroup.add(withEdges(headGeom, steelMat, 0.8));
    const shaftGeom = new THREE.CylinderGeometry(0.04, 0.04, 0.2, 10);
    shaftGeom.rotateX(Math.PI / 2);
    const shaft = new THREE.Mesh(shaftGeom, darkSteel);
    shaft.position.z = -0.14;
    bGroup.add(shaft);
    bGroup.position.set(Math.cos(a) * boltR, Math.sin(a) * boltR, 0);
    bolts.add(bGroup);
  }

  spinGroup.add(tire, rim, disc, bolts);
  wheel.add(caliper, hub);
  scene.add(wheel);

  /* lagen: z-positie in gemonteerde (z0) en ontlede (ze) stand */
  const layers = [
    { obj: hub, z0: -0.55, ze: -1.15, phase: 0 },
    { obj: disc, z0: -0.28, ze: -0.5, phase: 0.9 },
    { obj: caliper, z0: -0.28, ze: -0.28, phase: 1.7, lift: 0.85 }, // klapt omhoog i.p.v. naar voren
    { obj: rim, z0: 0.14, ze: 1.05, phase: 2.6 },
    { obj: tire, z0: 0.14, ze: 1.95, phase: 3.4 },
    { obj: bolts, z0: 0.46, ze: 2.85, phase: 4.2 },
  ];

  /* maatlijnen (catalogus-gevoel) */
  const dimMat = new THREE.LineBasicMaterial({ color: ORANGE, transparent: true, opacity: 0.3 });
  const dims = new THREE.Group();
  const mkLine = (a, b) => {
    const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...a), new THREE.Vector3(...b)]);
    return new THREE.Line(g, dimMat);
  };
  dims.add(mkLine([-2.5, -2.35, 0], [2.5, -2.35, 0]));
  dims.add(mkLine([-2.5, -2.5, 0], [-2.5, -2.2, 0]));
  dims.add(mkLine([2.5, -2.5, 0], [2.5, -2.2, 0]));
  dims.add(mkLine([2.62, -2.1, -1.2], [2.62, -2.1, 3.0]));
  dims.add(mkLine([2.5, -2.1, -1.2], [2.74, -2.1, -1.2]));
  dims.add(mkLine([2.5, -2.1, 3.0], [2.74, -2.1, 3.0]));
  wheel.add(dims);

  /* ---------- maat & positionering (desktop rechts, mobiel gecentreerd) ----------
     Sommige omgevingen melden bij init nog 0×0; ResizeObserver pakt de
     echte maat zodra die er is. */
  function resize() {
    const w = mount.clientWidth, h = mount.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (w < 620) {
      wheel.position.set(0, -0.15, -1.4);
      wheel.scale.setScalar(0.78);
      camera.position.set(0, 0.35, 9.6);
    } else {
      wheel.position.set(0.3, -0.1, 0);
      wheel.scale.setScalar(0.92);
      camera.position.set(0, 0.4, 9);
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

    // 0 → gemonteerd (na scrollen), 1 → ontleed (bij load)
    const assemble = reduceMotion ? 1 : easeOut(scrollP);
    const intro = reduceMotion ? 1 : Math.min(t / 1.7, 1); // onderdelen zweven eerst uit elkaar
    const explode = (1 - assemble) * easeOut(intro);

    layers.forEach((l) => {
      const float = reduceMotion ? 0 : Math.sin(t * 0.7 + l.phase) * 0.05 * explode;
      l.obj.position.z = l.z0 + (l.ze - l.z0) * explode + float;
      if (l.lift) l.obj.position.y = 1.02 + l.lift * explode + float * 0.6;
    });

    dimMat.opacity = 0.3 * explode;
    accGlow.intensity = 3 + explode * 4;

    // langzaam meedraaiend wiel + muis-parallax op de hele groep
    spinGroup.rotation.z = reduceMotion ? 0 : -t * 0.1;
    const targetY = (reduceMotion ? 0 : Math.sin(t * 0.1) * 0.1) - 0.62 + mouseX * 0.16;
    const targetX = 0.02 + mouseY * 0.08 + explode * 0.05;
    rotY += (targetY - rotY) * 0.04;
    rotX += (targetX - rotX) * 0.04;
    wheel.rotation.set(rotX, rotY, 0);

    renderer.render(scene, camera);
  }
  frame();
}
