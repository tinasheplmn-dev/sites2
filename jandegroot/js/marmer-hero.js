/* Jan de Groot — hero "de mengkom" (WebGL, geen dependencies)
   Door de vitrine-boog kijk je in langzaam wervelende, gemarmerde chocolade
   met room-aders: dik, glanzend en stroperig. Beweeg de muis om te roeren,
   klik voor een draaikolk. Reduced motion of geen WebGL = stilstaand marmer. */
(function () {
  'use strict';

  var boog = document.querySelector('.vitrine-boog');
  var hero = document.querySelector('.hero');
  if (!boog || !hero) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var canvas = document.createElement('canvas');
  canvas.className = 'marmer';
  canvas.setAttribute('aria-hidden', 'true');
  boog.insertBefore(canvas, boog.firstChild);

  /* ---------- WebGL, met nette terugval ---------- */
  var gl = null;
  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
      || canvas.getContext('experimental-webgl');
  } catch (e) { gl = null; }

  function terugval() {
    var c = canvas.getContext('2d');
    if (!c) return;
    var w = canvas.width = boog.clientWidth || 400;
    var h = canvas.height = boog.clientHeight || 520;
    var g = c.createRadialGradient(w * 0.35, h * 0.3, w * 0.1, w * 0.5, h * 0.55, w * 1.1);
    g.addColorStop(0, '#5a2c12');
    g.addColorStop(0.5, '#34160a');
    g.addColorStop(1, '#160803');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
  if (!gl) { terugval(); return; }

  var VS = [
    'attribute vec2 aPos;',
    'varying vec2 vUv;',
    'void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }'
  ].join('\n');

  var FS = [
    'precision highp float;',
    'uniform vec2 uRes;',
    'uniform float uT;',
    'uniform vec2 uMuis;',
    'uniform float uRoer;',
    'varying vec2 vUv;',
    '',
    'float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float noise(vec2 p){',
    '  vec2 i = floor(p), f = fract(p);',
    '  vec2 u = f * f * (3.0 - 2.0 * f);',
    '  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),',
    '             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);',
    '}',
    'float fbm(vec2 p){',
    '  float v = 0.0; float a = 0.5;',
    '  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);',
    '  for (int i = 0; i < 5; i++){ v += a * noise(p); p = rot * p * 2.02; a *= 0.5; }',
    '  return v;',
    '}',
    'float veld(vec2 p, float t, out vec2 rUit){',
    '  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t * 0.7));',
    '  vec2 r = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2) + t * 0.4),',
    '                fbm(p + 2.6 * q + vec2(8.3, 2.8) - t * 0.3));',
    '  rUit = r;',
    '  return fbm(p + 2.4 * r);',
    '}',
    'void main(){',
    '  float asp = uRes.x / uRes.y;',
    '  vec2 p = vUv; p.x *= asp;',
    '  p *= 1.9;',
    '  float t = uT * 0.045;',
    '',
    '  /* roeren: het veld draait rond de muis, sterker na een klik */',
    '  vec2 mp = uMuis; mp.x *= asp; mp *= 1.9;',
    '  vec2 dm = p - mp;',
    '  float kolk = exp(-dot(dm, dm) * 1.1);',
    '  p += vec2(-dm.y, dm.x) * kolk * (0.30 + uRoer * 1.4);',
    '',
    '  vec2 r;',
    '  float f = veld(p, t, r);',
    '',
    '  /* couverture in drie dieptes */',
    '  vec3 choc1 = vec3(0.096, 0.038, 0.016);',
    '  vec3 choc2 = vec3(0.278, 0.128, 0.052);',
    '  vec3 choc3 = vec3(0.520, 0.290, 0.128);',
    '  vec3 room1 = vec3(0.980, 0.955, 0.902);',
    '  vec3 room2 = vec3(0.925, 0.862, 0.737);',
    '',
    '  vec3 kleur = mix(choc1, choc2, smoothstep(0.16, 0.48, f));',
    '  kleur = mix(kleur, choc3, smoothstep(0.48, 0.68, f));',
    '',
    '  /* room-aders die met de chocolade meevouwen */',
    '  float ader = smoothstep(0.575, 0.635, f) - smoothstep(0.72, 0.82, f);',
    '  kleur = mix(kleur, mix(room2, room1, smoothstep(0.62, 0.72, f)), clamp(ader, 0.0, 1.0));',
    '',
    '  /* heel subtiel roze randje langs de room — het merk */',
    '  float roze = smoothstep(0.555, 0.575, f) - smoothstep(0.585, 0.625, f);',
    '  kleur = mix(kleur, vec3(0.690, 0.078, 0.424), roze * 0.20);',
    '',
    '  /* glans: pseudo-normaal uit het veld — dik en stroperig licht */',
    '  float e = 0.014;',
    '  vec2 rx; vec2 ry;',
    '  float fx = veld(p + vec2(e, 0.0), t, rx);',
    '  float fy = veld(p + vec2(0.0, e), t, ry);',
    '  vec3 n = normalize(vec3((fx - f) / e, (fy - f) / e, 2.4));',
    '  vec3 licht = normalize(vec3(-0.45, 0.62, 0.55));',
    '  float dif = clamp(dot(n, licht), 0.0, 1.0);',
    '  vec3 hv = normalize(licht + vec3(0.0, 0.0, 1.0));',
    '  float spec = pow(clamp(dot(n, hv), 0.0, 1.0), 26.0);',
    '  kleur *= 0.68 + 0.55 * dif;',
    '  kleur += spec * 0.28 * vec3(1.0, 0.93, 0.85);',
    '',
    '  /* zachte vignet in de boog */',
    '  float vig = smoothstep(1.35, 0.35, length(vUv - vec2(0.5, 0.52)) * 1.7);',
    '  kleur *= 0.80 + 0.20 * vig;',
    '  kleur = pow(kleur, vec3(0.92));',
    '  gl_FragColor = vec4(kleur, 1.0);',
    '}'
  ].join('\n');

  function maakShader(soort, bron) {
    var s = gl.createShader(soort);
    gl.shaderSource(s, bron);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn('marmer-shader: ' + gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }
  var vs = maakShader(gl.VERTEX_SHADER, VS);
  var fs = maakShader(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) { terugval(); return; }
  var prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { terugval(); return; }
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, 'uRes');
  var uT = gl.getUniformLocation(prog, 'uT');
  var uMuis = gl.getUniformLocation(prog, 'uMuis');
  var uRoer = gl.getUniformLocation(prog, 'uRoer');

  /* ---------- toestand ---------- */
  var W = 0, H = 0;
  var tijd = 6.0;                 // eigen klok: pauzes laten het marmer niet springen
  var vorige = 0;
  var muis = { x: 0.5, y: 0.55 }, doelMuis = { x: 0.5, y: 0.55 };
  var muisActief = false, roer = 0;
  var loopt = false, zicht = true;

  function maat() {
    var r = boog.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    W = Math.round(r.width * dpr);
    H = Math.round(r.height * dpr);
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }
    gl.viewport(0, 0, W, H);
    return true;
  }

  function render(tSec) {
    gl.uniform2f(uRes, W, H);
    gl.uniform1f(uT, tSec);
    gl.uniform2f(uMuis, muis.x, muis.y);
    gl.uniform1f(uRoer, roer);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  function frame(nu) {
    if (!loopt) return;
    var dt = vorige ? Math.min(0.05, (nu - vorige) / 1000) : 0.016;
    vorige = nu;
    tijd += dt;
    /* zonder muis blijft de kom vanzelf zachtjes draaien */
    if (!muisActief) {
      doelMuis.x = 0.5 + Math.cos(tijd * 0.21) * 0.22;
      doelMuis.y = 0.55 + Math.sin(tijd * 0.17) * 0.20;
    }
    muis.x += (doelMuis.x - muis.x) * 0.045;
    muis.y += (doelMuis.y - muis.y) * 0.045;
    roer *= 0.975;
    render(tijd);
    /* de boog zakt heel licht mee met de scroll */
    var hr = hero.getBoundingClientRect();
    var p = Math.max(0, Math.min(1, -hr.top / Math.max(1, hr.height)));
    boog.style.transform = 'translateY(' + (p * 30).toFixed(1) + 'px)';
    requestAnimationFrame(frame);
  }

  function startStop() {
    var moet = zicht && !document.hidden && !reduce;
    if (moet && !loopt) { loopt = true; vorige = 0; requestAnimationFrame(frame); }
    if (!moet) loopt = false;
  }

  function statisch() { if (maat()) render(6.0); }

  /* ---------- events ---------- */
  new ResizeObserver(function () {
    if (!maat()) return;
    if (reduce || !loopt) render(tijd);
    startStop();
  }).observe(boog);
  if (maat()) { reduce ? statisch() : startStop(); }

  new IntersectionObserver(function (en) { zicht = en[0].isIntersecting; startStop(); }, { threshold: 0.02 }).observe(hero);
  document.addEventListener('visibilitychange', startStop);

  hero.addEventListener('pointermove', function (e) {
    var r = boog.getBoundingClientRect();
    doelMuis.x = Math.max(-0.25, Math.min(1.25, (e.clientX - r.left) / Math.max(1, r.width)));
    doelMuis.y = Math.max(-0.25, Math.min(1.25, 1 - (e.clientY - r.top) / Math.max(1, r.height)));
    muisActief = true;
  }, { passive: true });
  hero.addEventListener('pointerleave', function () { muisActief = false; });
  hero.addEventListener('pointerdown', function (e) {
    if (e.target.closest('a,button,input,select,textarea')) return;
    roer = 1.0;
  });

  /* debughaakje voor visuele verificatie (previewtab is vaak document.hidden) */
  window.__marmer = {
    stapje: function (ms) { maat(); tijd = ms / 1000; roer *= 0.975; muis.x += (doelMuis.x - muis.x) * 0.045; muis.y += (doelMuis.y - muis.y) * 0.045; render(tijd); },
    roer: function () { roer = 1.0; },
    kijk: function () { return { W: W, H: H, tijd: tijd, muis: muis, roer: roer }; }
  };
})();
