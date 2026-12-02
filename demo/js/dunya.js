(() => {
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/* kartların fareyle eğilmesi (açılış vitrini fareye tepki vermez) */
for (const card of document.querySelectorAll('.tilt')) {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 18).toFixed(1) + 'deg');
    card.style.setProperty('--rx', ((0.5 - (e.clientY - r.top) / r.height) * 14).toFixed(1) + 'deg');
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
}

const fail = () => document.body.classList.add('no-webgl');
if (!window.THREE) { fail(); return; }
const T = THREE;
const BG = '#05071a';
let seed = 11;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

function makeEnv(renderer) {
  const s = new T.Scene();
  s.background = new T.Color('#10163f');
  const panel = (color, power, w, h, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel('#ffffff', 4, 7, 3, -2, 9, 5);
  panel('#4de8ff', 5, 3, 12, -11, 1, 2);
  panel('#ff4fd8', 5, 3, 12, 11, -1, 1);
  panel('#4d6bff', 3, 14, 5, 0, -8, 6);
  panel('#d4ff4f', 2.5, 1.2, 9, 6, 3, -9);
  const pm = new T.PMREMGenerator(renderer);
  const out = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return out;
}
const chrome = (color, rough = 0.12) => new T.MeshStandardMaterial({ color, metalness: 1, roughness: rough, envMapIntensity: 1.25 });
const pearl = () => new T.MeshPhysicalMaterial({ color: '#cfd6ff', metalness: 0.92, roughness: 0.16, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [180, 620], envMapIntensity: 1.3 });

function slab(w, h, r, depth, mat) {
  const s = new T.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 12 });
  g.translate(0, 0, -depth - 0.006);
  return new T.Mesh(g, mat);
}

/* ---------- açılış vitrinindeki mini site tasarımları ---------- */
const SITES = [
  ['volt', 'Hızı', 'hisset.', '#071022', '#4de8ff', '#4d6bff', 'ring'],
  ['orbit', 'Paran', 'yörüngede.', '#150c33', '#a98bff', '#ff4fd8', 'ball'],
  ['nova', 'Sesi', 'gör.', '#2a0730', '#ff4fd8', '#ffb347', 'wave'],
  ['atlas', 'Dünyayı', 'gez.', '#e8edff', '#2f45e8', '#4de8ff', 'ball'],
  ['lumen', 'Işığı', 'sen seç.', '#0d0d12', '#d4ff4f', '#2bd47a', 'ring'],
  ['kora', 'Ritmi', 'yakala.', '#ff3d6e', '#fff1c2', '#ffa23d', 'wave'],
  ['zed', 'Sınırı', 'aş.', '#10243a', '#ffb347', '#ff4f6d', 'ball'],
  ['aks', 'Veriyi', 'oku.', '#2f2bd6', '#d4ff4f', '#4de8ff', 'bars'],
  ['flux', 'Akışta', 'kal.', '#06231f', '#37f5c0', '#2f9bff', 'ring'],
  ['mono', 'Sade', 'konuş.', '#f4f4f6', '#111322', '#6b73a8', 'bars']
];
function siteTexture([name, one, two, bg, a, b, shape]) {
  const c = document.createElement('canvas');
  c.width = 868; c.height = 574;
  const g = c.getContext('2d');
  g.scale(1.4, 1.4);
  const light = bg === '#e8edff' || bg === '#f4f4f6';
  const ink = light ? '#0c1030' : '#ffffff';
  g.beginPath(); g.roundRect(0, 0, 620, 410, 26); g.clip();
  g.fillStyle = bg; g.fillRect(0, 0, 620, 410);
  const glow = g.createRadialGradient(460, 230, 10, 460, 230, 330);
  glow.addColorStop(0, a + '66'); glow.addColorStop(1, a + '00');
  g.fillStyle = glow; g.fillRect(0, 0, 620, 410);
  g.fillStyle = ink;
  g.font = '800 24px Unbounded, sans-serif'; g.fillText(name, 34, 52);
  g.globalAlpha = 0.5;
  for (let i = 0; i < 3; i++) { g.beginPath(); g.roundRect(330 + i * 74, 39, 50, 8, 4); g.fill(); }
  g.globalAlpha = 1;
  g.beginPath(); g.roundRect(556, 30, 32, 26, 13); g.fillStyle = a; g.fill();
  const fill = g.createLinearGradient(340, 100, 580, 360);
  fill.addColorStop(0, a); fill.addColorStop(1, b);
  g.fillStyle = fill; g.strokeStyle = fill;
  if (shape === 'ball') {
    g.beginPath(); g.arc(466, 230, 112, 0, 7); g.fill();
    g.lineWidth = 10; g.beginPath(); g.ellipse(466, 230, 170, 46, -0.35, 0, 7); g.stroke();
  } else if (shape === 'ring') {
    for (let i = 0; i < 4; i++) { g.lineWidth = 22 - i * 4; g.beginPath(); g.arc(466 + i * 6, 232 - i * 5, 128 - i * 30, 0, 7); g.stroke(); }
  } else if (shape === 'wave') {
    for (let i = 0; i < 13; i++) { const h = 40 + Math.abs(Math.sin(i * 0.9 + one.length)) * 180; g.beginPath(); g.roundRect(330 + i * 20, 240 - h / 2, 12, h, 6); g.fill(); }
  } else {
    [110, 170, 130, 230, 200].forEach((h, i) => { g.beginPath(); g.roundRect(336 + i * 50, 350 - h, 36, h, 10); g.fill(); });
  }
  g.fillStyle = ink;
  g.font = '600 46px Unbounded, sans-serif'; g.fillText(one, 34, 166);
  g.fillStyle = a; g.fillText(two, 34, 224);
  g.fillStyle = ink; g.globalAlpha = 0.45;
  [240, 190].forEach((w, i) => { g.beginPath(); g.roundRect(36, 252 + i * 22, w, 9, 4); g.fill(); });
  g.globalAlpha = 1;
  g.beginPath(); g.roundRect(34, 316, 160, 52, 26); g.fillStyle = a; g.fill();
  g.fillStyle = light ? '#ffffff' : '#0a0f24'; g.font = '800 17px Manrope, sans-serif'; g.textAlign = 'center'; g.fillText('Keşfet →', 114, 348);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ---------- arka plan dünyası ---------- */
function makeWorld() {
  const canvas = document.getElementById('world');
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
  renderer.setClearColor(BG);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const scene = new T.Scene();
  scene.fog = new T.Fog(BG, 18, 52);
  scene.environment = makeEnv(renderer);
  scene.add(new T.HemisphereLight('#a9b8ff', '#1a0b33', 0.7));
  const camera = new T.PerspectiveCamera(45, 1, 0.1, 90);

  /* yıldız tozu */
  const count = 1600, pos = new Float32Array(count * 3), tint = new Float32Array(count * 3);
  const colors = ['#ffffff', '#4de8ff', '#ff4fd8', '#7d92ff'].map((c) => new T.Color(c));
  for (let i = 0; i < count; i++) {
    pos.set([rnd(-30, 30), rnd(-14, 20), rnd(0, 60)], i * 3);
    colors[Math.floor(rnd(0, 3.99))].toArray(tint, i * 3);
  }
  const dust = new T.BufferGeometry();
  dust.setAttribute('position', new T.BufferAttribute(pos, 3));
  dust.setAttribute('tint', new T.BufferAttribute(tint, 3));
  const dustMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { cam: { value: 0 }, t: { value: 0 }, scale: { value: 1 } },
    vertexShader: `attribute vec3 tint; uniform float cam; uniform float t; uniform float scale; varying vec3 c; varying float a;
      void main(){ vec3 p = position; float rel = mod(p.z - cam, 60.0) - 56.0; p.z = cam + rel; p.y += sin(t * 0.4 + position.x) * 0.3;
        vec4 m = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = clamp(90.0 / -m.z, 1.0, 7.0) * scale;
        c = tint; a = smoothstep(-56.0, -34.0, rel) * (0.55 + 0.45 * sin(t * 1.5 + position.x * 7.0)); }`,
    fragmentShader: 'varying vec3 c; varying float a; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(c, a * smoothstep(0.5, 0.05, d)); }'
  });
  const points = new T.Points(dust, dustMat);
  points.frustumCulled = false;
  scene.add(points);

  /* neon zemin ızgarası */
  const gridMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec3 w; varying float far; void main(){ vec4 p = modelMatrix * vec4(position, 1.0); w = p.xyz; vec4 m = viewMatrix * p; far = -m.z; gl_Position = projectionMatrix * m; }',
    fragmentShader: `uniform float t; varying vec3 w; varying float far;
      void main(){ vec2 q = vec2(w.x, w.z + t * 1.2) / 2.2; vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
        float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);
        vec3 col = mix(vec3(0.16, 0.3, 1.0), vec3(1.0, 0.2, 0.75), smoothstep(-14.0, 14.0, w.x));
        gl_FragColor = vec4(col, line * 0.55 * smoothstep(46.0, 12.0, far)); }`
  });
  const grid = new T.Mesh(new T.PlaneGeometry(120, 90), gridMat);
  grid.rotation.x = -Math.PI / 2;
  grid.position.y = -7;
  scene.add(grid);

  /* süzülen 3D şekiller */
  const geos = [
    new T.TorusKnotGeometry(0.72, 0.24, 140, 24),
    new T.TorusGeometry(0.9, 0.3, 32, 80),
    new T.IcosahedronGeometry(1.05, 0),
    new T.SphereGeometry(0.85, 48, 32),
    new T.CapsuleGeometry(0.42, 1.1, 12, 32),
    new T.OctahedronGeometry(1.1, 0)
  ];
  const mats = [chrome('#e8ecff', 0.06), pearl(), chrome('#4d6bff'), chrome('#ff4fd8'), chrome('#4de8ff', 0.18), pearl()];
  const shapes = Array.from({ length: 22 }, (_, i) => {
    const m = new T.Mesh(geos[i % geos.length], mats[(i * 5 + 1) % mats.length]);
    scene.add(m);
    return { m, side: i % 2 ? 1 : -1, x: rnd(0, 1), y: rnd(-3.8, 4.2), z: (i / 22) * 48 + rnd(0, 2), size: rnd(0.5, 1.15), k: rnd(0, 6), spin: rnd(0.15, 0.5) };
  });

  /* açılış vitrini: durmadan dönen halka */
  const hero = new T.Group(); scene.add(hero);
  const tilt = new T.Group(); tilt.rotation.x = -0.16; hero.add(tilt);
  const ring = new T.Group(); tilt.add(ring);
  const R = 6.3;
  const plane = new T.PlaneGeometry(3.1, 2.05);
  SITES.forEach((site, i) => {
    const map = siteTexture(site);
    const card = new T.Group();
    const a = (i / SITES.length) * Math.PI * 2;
    card.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    card.rotation.y = a;
    card.add(slab(3.18, 2.13, 0.16, 0.08, chrome(site[4], 0.25)));
    const face = new T.Mesh(plane, new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    card.add(face);
    const mirror = new T.Mesh(plane, new T.MeshBasicMaterial({ map, transparent: true, opacity: 0.16, toneMapped: false, depthWrite: false, side: T.DoubleSide }));
    mirror.position.y = -2.35; mirror.scale.y = -1;
    card.add(mirror);
    ring.add(card);
  });
  const core = new T.Mesh(new T.TorusKnotGeometry(1.15, 0.36, 220, 36, 2, 3), pearl());
  core.position.y = 0.35; tilt.add(core);
  const halos = [[7.5, '#4d6bff', -1.75], [4.4, '#ff4fd8', -1.62], [2.1, '#4de8ff', -1.5]].map(([r, c, y]) => {
    const m = new T.Mesh(new T.TorusGeometry(r, 0.022, 8, 180), new T.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.rotation.x = Math.PI / 2; m.position.y = y; tilt.add(m);
    return m;
  });
  const orbiters = [0, 1, 2, 3, 4].map((i) => { const m = new T.Mesh(new T.SphereGeometry(0.16 + (i % 3) * 0.06, 32, 20), mats[i]); tilt.add(m); return m; });

  let w = 0, h = 0, travel = scrollY / innerHeight;
  return (t, dt) => {
    if (canvas.clientWidth !== w || canvas.clientHeight !== h) {
      w = canvas.clientWidth; h = canvas.clientHeight;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
    const wanted = scrollY / innerHeight;
    travel += (wanted - travel) * Math.min(1, dt * 6);
    const camZ = 12 - (calm ? 0 : travel * 7);
    camera.position.set(0, 0, camZ);
    dustMat.uniforms.cam.value = camZ;
    dustMat.uniforms.t.value = t;
    dustMat.uniforms.scale.value = renderer.getPixelRatio();
    gridMat.uniforms.t.value = t;
    grid.position.z = camZ - 40;

    const spread = clamp(camera.aspect, 0.55, 2);
    for (const s of shapes) {
      const rel = ((((s.z - camZ) % 48) + 48) % 48) - 46;
      const depth = -rel;
      const edge = depth * 0.414 * camera.aspect;
      s.m.position.set(s.side * edge * (0.7 + s.x * 0.34), s.y + Math.sin(t * 0.5 + s.k) * 0.45, camZ + rel);
      s.m.rotation.set(t * s.spin + s.k, t * s.spin * 0.7, s.k);
      s.m.scale.setScalar(s.size * spread * 0.62 * clamp((depth - 4) / 7) * clamp((46 - depth) / 8));
      s.m.visible = depth > 4.2 && !(travel < 0.6 && depth < 24);
    }

    /* vitrin sayfayla birlikte yukarı kayar */
    const D = 14, halfH = D * Math.tan(Math.PI / 8);
    const fit = clamp(camera.aspect / 1.55, 0.46, 1.05);
    hero.visible = wanted < 1.4;
    if (hero.visible) {
      hero.position.set(0, -2.7 + (1 - fit) * 1.5 +(scrollY / innerHeight) * halfH * 2, camZ - D);
      hero.scale.setScalar(fit);
      ring.rotation.y = -t * 0.24;
      core.rotation.set(t * 0.35, t * 0.5, 0);
      halos.forEach((m, i) => m.scale.setScalar(1 + Math.sin(t * 1.4 - i * 1.4) * 0.025));
      orbiters.forEach((m, i) => { const a = t * (0.5 + i * 0.09) + i * 1.3; m.position.set(Math.cos(a) * (2.2 + i * 0.35), 0.4 + Math.sin(a * 1.7) * 0.7, Math.sin(a) * (2.2 + i * 0.35)); });
    }
    renderer.render(scene, camera);
  };
}

/* ---------- hizmet ikonları (tek çizici, çok tuval) ---------- */
function makeIcons() {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(480, 400, false);
  renderer.toneMapping = T.ACESFilmicToneMapping;
  const env = makeEnv(renderer);
  const camera = new T.PerspectiveCamera(30, 1.2, 0.1, 40);
  camera.position.set(0, 1.4, 7.4); camera.lookAt(0, 0, 0);
  const M = () => ({ blue: chrome('#5a74ff', 0.16), pink: chrome('#ff4fd8', 0.14), cyan: chrome('#4de8ff', 0.16), white: chrome('#eef1ff', 0.08), lime: chrome('#d4ff4f', 0.22), pearl: pearl() });
  const m = M();
  /* ikonlar koyu kartta parlasın diye daha az metalik ve hafif ışımalı */
  for (const mat of Object.values(m)) {
    mat.metalness = 0.62;
    mat.emissive = mat.color.clone();
    mat.emissiveIntensity = 0.14;
  }
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
  const builders = {
    katman: (g) => {
      const parts = [m.blue, m.pearl, m.pink].map((mat, i) => { const o = slab(2.4, 1.6, 0.25, 0.16, mat); o.rotation.x = -Math.PI / 2; g.add(o); o.position.y = (i - 1) * 0.72; return o; });
      return (t) => { parts.forEach((o, i) => { o.position.y = (i - 1) * (0.7 + Math.sin(t * 1.4) * 0.18); o.rotation.z = Math.sin(t * 0.7 + i) * 0.16; }); g.rotation.y = t * 0.45 + 0.5; };
    },
    kup: (g) => {
      const cubes = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) cubes.push({ o: add(g, new T.BoxGeometry(0.82, 0.82, 0.82), [m.blue, m.cyan, m.white, m.pink][cubes.length % 4]), x, y, z });
      return (t) => { const gap = 0.5 + Math.pow(Math.max(0, Math.sin(t * 1.2)), 2) * 0.28; cubes.forEach((c) => c.o.position.set(c.x * gap, c.y * gap, c.z * gap)); g.rotation.set(0.15, t * 0.5, 0.08); };
    },
    paket: (g) => {
      add(g, new T.CylinderGeometry(1.15, 0.9, 1.6, 48), m.pink, 0, -0.35, 0);
      add(g, new T.TorusGeometry(0.62, 0.11, 20, 64, Math.PI), m.white, 0, 0.45, 0);
      add(g, new T.TorusGeometry(1.16, 0.07, 16, 80), m.lime, 0, 0.45, 0).rotation.x = Math.PI / 2;
      const coin = [0, 1, 2].map(() => add(g, new T.CylinderGeometry(0.34, 0.34, 0.09, 40), m.lime));
      return (t) => { g.rotation.y = Math.sin(t * 0.6) * 0.5; coin.forEach((c, i) => { const a = t * 1.1 + i * 2.1; c.position.set(Math.cos(a) * 1.7, 0.55 + Math.sin(a * 2) * 0.35, Math.sin(a) * 1.7); c.rotation.set(Math.PI / 2, 0, a * 2); }); };
    },
    dugum: (g) => {
      const o = add(g, new T.TorusKnotGeometry(0.95, 0.33, 200, 32, 2, 3), m.pearl);
      return (t) => o.rotation.set(t * 0.55, t * 0.75, 0);
    },
    kristal: (g) => {
      const o = add(g, new T.OctahedronGeometry(1.25, 0), m.cyan);
      o.scale.set(0.85, 1.2, 0.85);
      const shards = [0, 1, 2, 3, 4, 5].map((i) => add(g, new T.OctahedronGeometry(0.26, 0), i % 2 ? m.pink : m.white));
      return (t) => { o.rotation.y = t * 0.8; shards.forEach((s, i) => { const a = t * 0.7 + (i * Math.PI) / 3; s.position.set(Math.cos(a) * 1.85, Math.sin(t * 1.3 + i) * 0.5, Math.sin(a) * 1.85); s.rotation.set(t + i, t, 0); }); };
    },
    yorunge: (g) => {
      add(g, new T.IcosahedronGeometry(0.72, 1), m.blue);
      const rings = [[1.25, m.white], [1.6, m.pink], [1.95, m.cyan]].map(([r, mat]) => add(g, new T.TorusGeometry(r, 0.055, 16, 120), mat));
      const moon = add(g, new T.SphereGeometry(0.2, 32, 20), m.lime);
      return (t) => { rings.forEach((r, i) => r.rotation.set(t * (0.5 + i * 0.2) + i, t * (0.35 + i * 0.1), 0)); moon.position.set(Math.cos(t * 1.4) * 1.95, Math.sin(t * 1.4) * 0.6, Math.sin(t * 1.4) * 1.95); };
    },
    final: (g) => {
      const a = add(g, new T.TorusKnotGeometry(1.05, 0.3, 240, 36, 3, 4), m.pearl);
      const r = add(g, new T.TorusGeometry(1.9, 0.07, 16, 140), m.lime);
      const balls = [0, 1, 2, 3].map((i) => add(g, new T.SphereGeometry(0.18 + i * 0.04, 32, 20), [m.pink, m.cyan, m.white, m.blue][i]));
      return (t) => { a.rotation.set(t * 0.4, t * 0.6, t * 0.2); r.rotation.set(1.2 + Math.sin(t * 0.5) * 0.35, t * 0.4, 0); balls.forEach((b, i) => { const k = t * (0.6 + i * 0.15) + i * 1.6; b.position.set(Math.cos(k) * 2.0, Math.sin(k * 1.4) * 1.1, Math.sin(k) * 1.2); }); };
    }
  };
  const items = [...document.querySelectorAll('canvas[data-icon]')].map((canvas) => {
    const scene = new T.Scene();
    scene.environment = env;
    const key = new T.DirectionalLight('#ffffff', 2.4); key.position.set(-3, 4, 5); scene.add(key);
    const rim = new T.DirectionalLight('#ff8ae6', 1.8); rim.position.set(4, 1, 2); scene.add(rim);
    scene.add(new T.HemisphereLight('#cfe0ff', '#3a1a66', 1.2));
    const group = new T.Group(); scene.add(group);
    const item = { scene, update: builders[canvas.dataset.icon](group), ctx: canvas.getContext('2d'), seen: false, drawn: false, boost: 0, t: rnd(0, 6) };
    new IntersectionObserver((l) => { item.seen = l[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
    canvas.parentElement.addEventListener('pointerenter', () => { item.fast = true; });
    canvas.parentElement.addEventListener('pointerleave', () => { item.fast = false; });
    return item;
  });
  return (dt) => {
    for (const it of items) {
      if (!it.seen) continue;
      if (calm && it.drawn) continue;
      it.boost += ((it.fast ? 2.6 : 1) - it.boost) * Math.min(1, dt * 5);
      if (!calm) it.t += dt * it.boost;
      it.update(it.t);
      renderer.render(it.scene, camera);
      it.ctx.clearRect(0, 0, 480, 400);
      it.ctx.drawImage(renderer.domElement, 0, 0, 480, 400);
      it.drawn = true;
    }
  };
}

const fonts = ['600 40px Unbounded', '800 24px Unbounded', '800 17px Manrope'];
const ready = Promise.race([
  Promise.all(fonts.map((f) => document.fonts.load(f, 'AaĞğŞşİıÇçÖöÜü'))).catch(() => {}),
  new Promise((done) => setTimeout(done, 2500))
]);
ready.then(() => {
  let world, icons;
  try {
    world = makeWorld();
    icons = makeIcons();
  } catch (err) {
    console.error(err);
    fail();
    return;
  }
  const works = document.getElementById('isler');
  let t = 2, n = 0, last = performance.now();
  const frame = (dt) => {
    if (!calm) t += dt;
    n++;
    /* iş sahneleri ekranı doldururken arka plan ve ikonlar yarı hızda çizilir */
    const r = works.getBoundingClientRect();
    const busy = r.top < 0 && r.bottom > innerHeight;
    if (!busy || n % 2) world(t, busy ? dt * 2 : dt);
    if (n % 2 === 0) icons(dt * 2);
  };
  const tick = (now) => {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    frame(dt);
  };
  window.pusulaWorld = frame;
  frame(0.016);
  requestAnimationFrame(tick);
});
})();