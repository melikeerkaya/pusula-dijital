(() => {
const stages = [...document.querySelectorAll('.s3d')];
const notes = new Map();
for (const el of stages) {
  const p = document.createElement('p');
  p.className = 's3d-note';
  p.textContent = '3D sahne hazırlanıyor';
  el.appendChild(p);
  notes.set(el, p);
}
if (!window.THREE) {
  notes.forEach((p) => { p.textContent = '3D kütüphanesi yüklenemedi, internet bağlantısını kontrol et'; });
  return;
}
const T = THREE;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const V = (x, y, z) => new T.Vector3(x, y, z);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const back = (k) => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);
const SERIF = 'Unbounded, sans-serif';
const SANS = 'Manrope, system-ui, sans-serif';
const SHARP = 1.7;

/* ---------- 2D çizim yardımcıları (ekran katmanları) ---------- */
function canvasTex(w, h, draw, scale = SHARP) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const g = c.getContext('2d');
  g.scale(scale, scale);
  draw(g, w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
}
function box(g, x, y, w, h, r, fill, stroke) {
  g.beginPath(); g.roundRect(x, y, w, h, r);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}
function say(g, str, x, y, size, color, o = {}) {
  g.font = (o.weight || (o.serif ? 600 : 700)) + ' ' + size + 'px ' + (o.serif ? SERIF : SANS);
  g.fillStyle = color;
  g.textAlign = o.align || 'left';
  g.textBaseline = 'alphabetic';
  g.letterSpacing = (o.space || 0) + 'px';
  g.fillText(str, x, y);
  g.letterSpacing = '0px';
}
function pill(g, x, y, w, h, label, bg, ink, line) {
  box(g, x, y, w, h, h / 2, bg, line);
  say(g, label, x + w / 2, y + h / 2 + 6, 17, ink, { weight: 800, align: 'center' });
}
function dot(g, x, y, r, fill) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); }
function grad(g, x0, y0, x1, y1, a, b) {
  const f = g.createLinearGradient(x0, y0, x1, y1);
  f.addColorStop(0, a); f.addColorStop(1, b);
  return f;
}

/* ---------- canlı görseller (GLSL) ---------- */
const HEAD = `
uniform float t; uniform float fade; uniform float radius; uniform vec2 size; varying vec2 vUv;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; } return v; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec3 iri(float x){ return 0.5 + 0.5 * cos(6.2831 * (x + vec3(0.0, 0.33, 0.67))); }
`;
const TAIL = `
void main(){
  float aspect = size.x / size.y;
  vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
  vec3 col = art(p, aspect);
  col += (hash(vUv * size + fract(t)) - 0.5) * 0.018;
  vec2 q = abs((vUv - 0.5) * size) - (size * 0.5 - radius);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
  gl_FragColor = vec4(col, (1.0 - smoothstep(-1.2, 0.6, d)) * fade);
}`;
const ART = {
  /* neon hız tüneli */
  volt: `
vec3 art(vec2 p, float aspect){
  vec2 q = p - vec2(0.16 * sin(t * 0.45), 0.09 * cos(t * 0.31));
  q *= rot(sin(t * 0.2) * 0.35);
  float r = mix(length(q), max(abs(q.x) * 0.866 + abs(q.y) * 0.5, abs(q.y)), 0.8) + 0.001;
  float a = atan(q.y, q.x);
  float z = 0.34 / r + t * 1.1;
  float ring = pow(abs(sin(z * 3.14159)), 26.0);
  float lane = pow(abs(cos(a * 6.0 + sin(z * 0.6) * 0.9)), 70.0);
  float spark = step(0.965, hash(vec2(floor(a * 22.0), floor(z * 3.0)))) * smoothstep(0.5, 0.0, abs(fract(z * 3.0) - 0.5));
  vec3 tone = mix(vec3(0.15, 0.95, 1.0), vec3(0.32, 0.28, 1.0), 0.5 + 0.5 * sin(z * 0.75));
  float depth = smoothstep(0.03, 0.42, r);
  vec3 col = vec3(0.012, 0.018, 0.065) + tone * (ring * 1.05 + lane * 0.55 + spark * 0.9) * depth;
  col += tone * ring * 0.18;
  return col + vec3(0.25, 0.8, 1.0) * 0.032 / (r + 0.04);
}`,
  /* iç içe dönen yanardöner halkalar */
  orbit: `
float torus(vec3 p, vec2 s){ return length(vec2(length(p.xz) - s.x, p.y)) - s.y; }
float shape(vec3 p){
  vec3 a = p; a.yz *= rot(t * 0.55); a.xy *= rot(t * 0.31);
  vec3 b = p; b.xz *= rot(-t * 0.42); b.xy *= rot(1.25 + t * 0.23);
  vec3 c = p; c.xy *= rot(t * 0.37 + 2.0); c.yz *= rot(0.7 - t * 0.29);
  float d = torus(a, vec2(0.62, 0.06));
  d = min(d, torus(b, vec2(0.45, 0.05)));
  d = min(d, torus(c, vec2(0.3, 0.042)));
  return min(d, length(p) - 0.14);
}
vec3 art(vec2 p, float aspect){
  float wide = step(1.5, aspect);
  vec2 q = (p - vec2(0.46 * wide, 0.0)) / mix(min(1.0, aspect), 0.72, wide);
  vec3 col = mix(vec3(0.045, 0.02, 0.13), vec3(0.19, 0.08, 0.44), smoothstep(1.2, 0.0, length(q)));
  vec2 s = p * 26.0; col += vec3(0.8, 0.75, 1.0) * step(0.985, hash(floor(s))) * smoothstep(0.35, 0.0, length(fract(s) - 0.5)) * (0.5 + 0.5 * sin(t * 2.0 + hash(floor(s)) * 30.0));
  vec3 ro = vec3(0.0, 0.0, 2.3), rd = normalize(vec3(q * 0.92, -1.45));
  float d = 0.0, glow = 0.0; bool hit = false;
  for (int i = 0; i < 70; i++){ float h = shape(ro + rd * d); glow += exp(-h * 26.0) * 0.016; if (h < 0.0012){ hit = true; break; } d += h * 0.9; if (d > 4.0) break; }
  col += vec3(0.5, 0.3, 1.0) * glow;
  if (hit){
    vec3 pos = ro + rd * d; vec2 e = vec2(0.002, 0.0);
    vec3 n = normalize(vec3(shape(pos + e.xyy) - shape(pos - e.xyy), shape(pos + e.yxy) - shape(pos - e.yxy), shape(pos + e.yyx) - shape(pos - e.yyx)));
    vec3 ref = reflect(rd, n);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 2.5);
    col = iri(ref.y * 0.35 + ref.x * 0.2 + length(pos) * 0.35 + t * 0.04) * (0.38 + 0.5 * smoothstep(-0.4, 0.9, ref.y));
    col += pow(max(dot(ref, normalize(vec3(-0.5, 0.7, 0.5))), 0.0), 24.0) * 1.1 + fres * vec3(0.55, 0.65, 1.0);
  }
  return col;
}`,
  /* birleşip ayrılan sıvı krom */
  nova: `
float join(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float drops(vec3 p){
  float d = length(p) - 0.2 - 0.018 * sin(p.x * 17.0 + t * 2.0) * sin(p.y * 15.0 - t * 1.6);
  for (int i = 0; i < 6; i++){
    float k = float(i);
    vec3 c = vec3(sin(t * 0.55 + k * 1.7) * 0.36, cos(t * 0.43 + k * 2.3) * 0.34, sin(t * 0.37 + k) * 0.14);
    d = join(d, length(p - c) - (0.07 + 0.035 * sin(k * 3.1)), 0.17);
  }
  return d;
}
vec3 backdrop(vec2 p){
  float r = length(p);
  vec3 c = mix(vec3(0.24, 0.02, 0.25), vec3(0.025, 0.005, 0.07), smoothstep(0.1, 0.85, r));
  float wave = pow(abs(sin(r * 24.0 - t * 2.6 + sin(atan(p.y, p.x) * 6.0 + t) * 0.8)), 16.0);
  c += mix(vec3(1.0, 0.2, 0.75), vec3(0.2, 0.75, 1.0), smoothstep(-0.4, 0.4, p.x)) * wave * 0.42 * smoothstep(0.75, 0.2, r);
  return c;
}
vec3 art(vec2 p, float aspect){
  vec2 q = p / min(1.0, aspect * 1.25);
  vec3 col = backdrop(p);
  vec3 ro = vec3(q, 1.0), rd = vec3(0.0, 0.0, -1.0);
  float d = 0.0, near = 10.0;
  for (int i = 0; i < 52; i++){ float h = drops(ro + rd * d); near = min(near, h); if (h < 0.001 || d > 2.0) break; d += h * 0.8; }
  col += vec3(0.9, 0.15, 0.7) * 0.3 * exp(-max(near, 0.0) * 18.0);
  if (near < 0.004){
    vec3 pos = ro + rd * d; vec2 e = vec2(0.002, 0.0);
    vec3 n = normalize(vec3(drops(pos + e.xyy) - drops(pos - e.xyy), drops(pos + e.yxy) - drops(pos - e.yxy), drops(pos + e.yyx) - drops(pos - e.yyx)));
    vec3 ref = reflect(rd, n);
    float fres = pow(1.0 - clamp(n.z, 0.0, 1.0), 2.0);
    vec3 metal = iri(ref.x * 0.22 + ref.y * 0.3 + 0.62 + t * 0.03) * (0.2 + 0.75 * smoothstep(-0.7, 0.9, ref.y));
    metal += vec3(1.0, 0.35, 0.85) * smoothstep(0.35, 0.95, ref.x) * 0.7 + vec3(0.2, 0.8, 1.0) * smoothstep(0.35, 0.95, -ref.x) * 0.7;
    metal += pow(max(dot(n, normalize(vec3(-0.45, 0.65, 0.6))), 0.0), 50.0) * 1.1 + fres * 0.45;
    col = mix(col, metal, smoothstep(0.004, 0.0, near));
  }
  return col;
}`
};
function artMat(type, w, h, radius) {
  return new T.ShaderMaterial({
    uniforms: { t: { value: 0 }, fade: { value: 1 }, radius: { value: radius }, size: { value: new T.Vector2(w, h) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: HEAD + ART[type] + TAIL,
    transparent: true, depthWrite: false
  });
}

/* ---------- marka sayfaları ---------- */
const chrome = (g, w, bg, bar, ink, url) => {
  box(g, 0, 0, w, 780, 24, bg);
  g.save(); g.beginPath(); g.roundRect(0, 0, w, 780, 24); g.clip();
  g.fillStyle = bar; g.fillRect(0, 0, w, 60);
  ['#ff6b81', '#ffc857', '#43e0a0'].forEach((c, i) => dot(g, 30 + i * 24, 30, 7, c));
  box(g, 390, 13, 420, 34, 17, 'rgba(255,255,255,0.1)');
  say(g, url, 600, 36, 15, ink, { weight: 500, align: 'center' });
  g.restore();
};
const arrow = (g, x, y, color) => say(g, '→', x, y, 22, color, { weight: 800 });
const brands = {
  volt: {
    bg: '#070b18', bar: '#141d3d', ink: '#eef4ff', accent: '#4de8ff', url: 'volt.example',
    layers: [
      { x: 40, y: 80, w: 1120, h: 60, level: 1.6, from: [0, 2.2, 0.6], at: [0.14, 0.3], draw: (g) => {
        say(g, 'VOLT', 6, 41, 30, '#eef4ff', { weight: 800, serif: true, space: 3 });
        ['Modeller', 'Menzil', 'Servis'].forEach((s, i) => say(g, s, 440 + i * 130, 37, 17, '#aab6e4'));
        pill(g, 954, 8, 166, 44, 'Test sürüşü', '#4de8ff', '#04121c');
      } },
      { x: 40, y: 172, w: 540, h: 270, level: 2, from: [-3.4, 0, 0.4], at: [0.24, 0.46], draw: (g) => {
        say(g, 'YENİ VOLT PRO', 6, 28, 15, '#4de8ff', { weight: 800, space: 3 });
        say(g, 'Şehri', 2, 100, 62, '#eef4ff', { serif: true });
        say(g, 'sessizce geç.', 2, 176, 55, '#4de8ff', { serif: true });
        say(g, 'Katlanır gövde, uzun menzil,', 6, 224, 20, '#aab6e4', { weight: 500 });
        say(g, 'evde şarj.', 6, 254, 20, '#aab6e4', { weight: 500 });
      } },
      { x: 40, y: 458, w: 420, h: 64, level: 3.2, from: [0, -1.6, 1.6], at: [0.42, 0.58], draw: (g) => {
        pill(g, 4, 6, 214, 52, 'Hemen sipariş', '#4de8ff', '#04121c');
        pill(g, 234, 6, 176, 52, 'Modelleri gör', null, '#eef4ff', '#6c7ab8');
      } },
      { x: 600, y: 160, w: 560, h: 372, level: 1, art: 'volt', radius: 30, shadow: true, from: [2.6, 0.5, 1.2], at: [0.18, 0.44] },
      ...[['Volt S', '30 km menzil', 'S', '#4de8ff', '#2f6bff'], ['Volt Pro', '55 km menzil', 'P', '#8d6bff', '#3b2bc9'], ['Volt Yük', '45 km menzil', 'Y', '#d4ff4f', '#2bbd7a']].map(([name, note, letter, a, b], i) => ({
        x: 40 + i * 380, y: 566, w: 360, h: 180, level: 2.3 + i * 0.35, shadow: true, radius: 22, from: [(i - 1) * 1.2, -2.6, 0.8], at: [0.48 + i * 0.09, 0.7 + i * 0.09], draw: (g) => {
          box(g, 0, 0, 360, 180, 22, '#111a3a', '#2a3770');
          box(g, 14, 14, 122, 152, 14, grad(g, 14, 14, 136, 166, a, b));
          say(g, letter, 75, 114, 66, '#ffffff', { serif: true, weight: 800, align: 'center' });
          say(g, name, 156, 54, 23, '#eef4ff', { serif: true });
          say(g, note, 156, 86, 15, '#aab6e4', { weight: 500 });
          say(g, 'Hız sınırı 25 km/s', 156, 110, 13, '#7e8bc0', { weight: 500 });
          pill(g, 156, 128, 112, 36, 'İncele', '#eef4ff', '#0a1030');
        } })),
      { x: 890, y: 122, w: 302, h: 78, level: 4.4, shadow: true, radius: 39, from: [1.6, 1.4, 2], at: [0.78, 0.96], draw: (g) => {
        box(g, 0, 0, 302, 78, 39, '#ffffff');
        dot(g, 40, 39, 23, '#2bbd7a');
        say(g, '✓', 40, 48, 25, '#ffffff', { weight: 800, align: 'center' });
        say(g, 'Sürüş ayrıldı', 76, 34, 18, '#0a1030', { weight: 800 });
        say(g, 'Cumartesi, 14.00', 76, 58, 15, '#5a6390', { weight: 500 });
      } }
    ],
    phone: ['Şehri', 'sessizce geç.', 'Hemen sipariş']
  },
  orbit: {
    bg: '#0c0821', bar: '#1d1442', ink: '#f2eeff', accent: '#a98bff', url: 'orbit.example',
    layers: [
      { x: 40, y: 78, w: 1120, h: 56, level: 1.6, from: [0, 2.2, 0.6], at: [0.14, 0.3], draw: (g) => {
        say(g, 'orbit', 6, 39, 30, '#f2eeff', { weight: 800, serif: true });
        ['Cüzdan', 'Kartlar', 'Güvenlik', 'Yardım'].forEach((s, i) => say(g, s, 396 + i * 116, 35, 17, '#bcaee8'));
        pill(g, 968, 6, 152, 44, 'Giriş yap', null, '#f2eeff', '#6a57ad');
      } },
      { x: 40, y: 146, w: 1120, h: 408, level: 0.9, art: 'orbit', radius: 28, shadow: true, from: [0, -0.4, 2.6], at: [0.18, 0.46] },
      { x: 70, y: 250, w: 620, h: 190, level: 2.6, from: [-3.6, 0, 0.8], at: [0.4, 0.6], draw: (g) => {
        g.shadowColor = 'rgba(8,2,30,0.8)'; g.shadowBlur = 22;
        say(g, 'Paran', 4, 66, 62, '#ffffff', { serif: true });
        say(g, 'yörüngede.', 4, 140, 62, '#cbb8ff', { serif: true });
        say(g, 'Harcamanı gör, hedefine biriktir.', 8, 180, 20, '#ffffff', { weight: 700 });
      } },
      { x: 70, y: 464, w: 240, h: 62, level: 3.4, shadow: true, radius: 27, from: [-2.4, -0.4, 1.4], at: [0.52, 0.68], draw: (g) => pill(g, 0, 4, 240, 54, 'Hesap aç  →', '#d4ff4f', '#10081f') },
      ...[['Harcama', 'Bu ay', '4.280 TL', '#ff4fd8'], ['Birikim', 'Tatil hedefi', '%68', '#4de8ff'], ['Kart', 'Sanal kart', '•• 4021', '#d4ff4f']].map(([name, note, value, a], i) => ({
        x: 40 + i * 380, y: 576, w: 360, h: 172, level: 1.8 + i * 0.4, shadow: true, radius: 20, from: [0, -2.4 - i * 0.5, 1], at: [0.56 + i * 0.08, 0.76 + i * 0.08], draw: (g) => {
          box(g, 0, 0, 360, 172, 20, '#1a123d', '#3d2f7a');
          say(g, name, 24, 44, 20, '#f2eeff', { serif: true });
          say(g, note, 24, 72, 14, '#bcaee8', { weight: 500 });
          say(g, value, 24, 126, 34, a, { serif: true, weight: 800 });
          if (i === 1) { box(g, 24, 142, 312, 8, 4, '#33265f'); box(g, 24, 142, 212, 8, 4, a); }
          else [20, 34, 26, 48, 38, 60, 44].forEach((h, k) => box(g, 238 + k * 14, 140 - h, 8, h, 4, a));
        } })),
      { x: 856, y: 168, w: 282, h: 94, level: 4.4, shadow: true, radius: 24, from: [1.6, 1.6, 2], at: [0.8, 0.98], draw: (g) => {
        box(g, 0, 0, 282, 94, 24, 'rgba(255,255,255,0.97)');
        say(g, 'Kart rengi seç', 22, 32, 15, '#10081f', { weight: 800 });
        ['#8d6bff', '#ff4fd8', '#4de8ff', '#d4ff4f', '#10081f'].forEach((c, i) => dot(g, 38 + i * 48, 62, 17, c));
        g.beginPath(); g.arc(38, 62, 22, 0, Math.PI * 2); g.strokeStyle = '#10081f'; g.lineWidth = 2; g.stroke();
      } }
    ],
    phone: ['Paran', 'yörüngede.', 'Hesap aç']
  },
  nova: {
    bg: '#12061c', bar: '#2a0f3c', ink: '#fdeefb', accent: '#ff4fd8', url: 'nova.example',
    layers: [
      { x: 40, y: 78, w: 1120, h: 56, level: 1.6, from: [0, 2.2, 0.6], at: [0.14, 0.3], draw: (g) => {
        ['Program', 'Sanatçılar', 'Alan'].forEach((s, i) => say(g, s, 8 + i * 130, 36, 17, '#d9b6e8'));
        say(g, 'NOVA', 560, 40, 30, '#fdeefb', { weight: 800, serif: true, align: 'center', space: 6 });
        pill(g, 984, 6, 136, 44, 'Bilet al', '#ff4fd8', '#1c0422');
      } },
      { x: 240, y: 146, w: 720, h: 150, level: 2.2, from: [0, 1.2, 2.2], at: [0.24, 0.46], draw: (g) => {
        say(g, 'Sesi gör.', 360, 84, 70, '#fdeefb', { serif: true, weight: 800, align: 'center' });
        say(g, 'Işık, müzik ve üç sahnelik bir gece.', 360, 128, 21, '#d9b6e8', { weight: 500, align: 'center' });
      } },
      { x: 360, y: 308, w: 480, h: 438, level: 0.9, art: 'nova', radius: 218, shadow: true, from: [0, -3, 1.4], at: [0.2, 0.5] },
      ...[[48, 336, -1, 'Tarih', '12–14 Haziran', 'Üç gün, üç gece', '#4de8ff'], [48, 540, -1, 'Sahne', '3 sahne', '40 sanatçı', '#d4ff4f'], [872, 336, 1, 'Mekân', 'Açık hava', 'Sahil alanı', '#ffb347']].map(([x, y, side, name, note, more, a], i) => ({
        x, y, w: 280, h: 178, level: 2.2 + i * 0.5, shadow: true, radius: 24, from: [side * 2.6, (i - 1) * -0.7, 1.2], at: [0.46 + i * 0.1, 0.7 + i * 0.1], draw: (g) => {
          box(g, 0, 0, 280, 178, 24, '#241036', '#5a2a78');
          say(g, name.toUpperCase(), 26, 40, 13, a, { weight: 800, space: 3 });
          say(g, note, 26, 92, 23, '#fdeefb', { serif: true });
          say(g, more, 26, 124, 15, '#d9b6e8', { weight: 500 });
          box(g, 26, 144, 70 + i * 40, 7, 4, a);
        } })),
      { x: 872, y: 540, w: 280, h: 178, level: 3.4, shadow: true, radius: 24, from: [2.6, -1.4, 1.2], at: [0.72, 0.92], draw: (g) => {
        box(g, 0, 0, 280, 178, 24, grad(g, 0, 0, 280, 178, '#ff4fd8', '#7b3bff'));
        say(g, 'Kombine', 26, 56, 26, '#ffffff', { serif: true });
        say(g, 'Üç gün geçerli', 26, 90, 15, '#ffffff', { weight: 700 });
        pill(g, 26, 112, 170, 46, 'Yerini ayır', '#ffffff', '#2a0f3c');
      } },
      { x: 492, y: 672, w: 216, h: 62, level: 4.4, shadow: true, radius: 27, from: [0, -1.4, 2.4], at: [0.8, 0.98], draw: (g) => pill(g, 0, 4, 216, 54, 'Programı gör', '#d4ff4f', '#12061c') }
    ],
    phone: ['Sesi', 'gör.', 'Bilet al']
  }
};

/* ---------- ortak 3D parçalar ---------- */
function makeEnv(renderer) {
  const s = new T.Scene();
  s.background = new T.Color('#1b2158');
  const panel = (w, h, power, x, y, z) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color('#fff3e6').multiplyScalar(power), side: T.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(9, 9, 3, -10, 8, 6); panel(1.5, 14, 6, 11, 2, 3); panel(12, 3, 2.5, 0, 11, -6);
  const pm = new T.PMREMGenerator(renderer);
  const out = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return out;
}
function slab(w, h, r, depth, mat) {
  const s = new T.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 4, curveSegments: 24 });
  g.translate(0, 0, -depth - 0.025);
  return new T.Mesh(g, mat);
}
const flat = (map) => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
function shadowTex(w, h, r) {
  return canvasTex(w + 120, h + 120, (g) => {
    g.shadowColor = 'rgba(45,22,8,0.5)';
    g.shadowBlur = 30;
    g.shadowOffsetX = 4000;
    g.beginPath(); g.roundRect(60 - 4000 / 0.5, 60, w, h, r);
    g.fillStyle = '#000'; g.fill();
  }, 0.5);
}

/* bir ekran: sayfa zemini ve derinlikte duran katmanlar */
function screen(parent, pw, ph, unit, layers, order, materials) {
  return layers.map((l) => {
    const holder = new T.Group(); parent.add(holder);
    const x = (l.x + l.w / 2 - pw / 2) / unit, y = (ph / 2 - l.y - l.h / 2) / unit;
    let mat;
    if (l.art) { mat = artMat(l.art, l.w, l.h, l.radius); materials.push(mat); }
    else mat = flat(canvasTex(l.w, l.h, l.draw));
    const face = new T.Mesh(new T.PlaneGeometry(l.w / unit, l.h / unit), mat);
    face.renderOrder = order + Math.round(l.level * 10) * 2 + 1;
    holder.add(face);
    let shadow = null;
    if (l.shadow) {
      shadow = new T.Mesh(new T.PlaneGeometry((l.w + 120) / unit, (l.h + 120) / unit), flat(shadowTex(l.w, l.h, l.radius)));
      shadow.renderOrder = order + Math.round(l.level * 10) * 2;
      parent.add(shadow);
    }
    return { l, x, y, holder, face, shadow, mat };
  });
}
function pose(items, p, spread, t) {
  for (const it of items) {
    const { l } = it;
    const k = clamp((p - l.at[0]) / (l.at[1] - l.at[0])), e = back(k), rest = 1 - e;
    const lift = 0.012 + l.level * 0.105 * spread + (calm ? 0 : Math.sin(t * 0.9 + l.level * 1.7) * 0.008 * l.level);
    const alpha = clamp(k * 1.7);
    it.holder.visible = k > 0.001;
    it.holder.position.set(it.x + l.from[0] * rest, it.y + l.from[1] * rest, lift + l.from[2] * rest);
    it.holder.rotation.set(rest * l.from[1] * 0.22, -rest * l.from[0] * 0.2, rest * l.from[0] * 0.05);
    if (it.mat.uniforms) it.mat.uniforms.fade.value = alpha; else it.mat.opacity = alpha;
    if (it.shadow) {
      it.shadow.visible = k > 0.001;
      it.shadow.position.set(it.x + l.level * 0.012 * spread, it.y - 0.03 - l.level * 0.04 * spread, 0.008);
      it.shadow.material.opacity = k * k * 0.85;
    }
  }
}

function build({ scene, renderer, stage }, name) {
  const brand = brands[name];
  scene.environment = makeEnv(renderer);
  scene.add(new T.HemisphereLight('#c9d4ff', '#1a0b33', 0.6));
  const key = new T.DirectionalLight('#dfe6ff', 1.8); key.position.set(-3, 4, 5); scene.add(key);
  const root = new T.Group(); scene.add(root);
  const materials = [];

  /* tarayıcı penceresi */
  const desk = new T.Group(); desk.position.set(-0.42, 0.14, 0); root.add(desk);
  desk.add(slab(6.04, 3.94, 0.13, 0.14, new T.MeshStandardMaterial({ color: brand.bar, metalness: 0.55, roughness: 0.28 })));
  const page = new T.Mesh(new T.PlaneGeometry(6, 3.9), flat(canvasTex(1200, 780, (g) => chrome(g, 1200, brand.bg, brand.bar, brand.ink, brand.url), 2)));
  page.position.z = 0.004; page.renderOrder = 1; desk.add(page);
  const items = screen(desk, 1200, 780, 200, brand.layers, 10, materials);

  /* telefon */
  const phone = new T.Group(); phone.position.set(2.72, -0.62, 1.05); phone.rotation.y = -0.16; root.add(phone);
  phone.add(slab(1.5, 3.1, 0.27, 0.13, new T.MeshStandardMaterial({ color: '#151a36', metalness: 0.85, roughness: 0.26 })));
  const button = new T.Mesh(new T.BoxGeometry(0.04, 0.46, 0.07), new T.MeshStandardMaterial({ color: '#2a3266', metalness: 0.85, roughness: 0.3 }));
  button.position.set(0.78, 0.5, -0.07); phone.add(button);
  const mobile = new T.Mesh(new T.PlaneGeometry(1.38, 2.98), flat(canvasTex(276, 596, (g) => {
    box(g, 0, 0, 276, 596, 44, brand.bg);
    say(g, '9:41', 28, 32, 13, brand.ink, { weight: 800 });
    box(g, 224, 22, 26, 12, 4, null, brand.ink); box(g, 227, 25, 17, 6, 2, brand.ink);
    say(g, brand.url.split('.')[0], 22, 76, 26, brand.ink, { serif: true });
    [60, 68].forEach((y) => box(g, 228, y, 26, 2.5, 1, brand.ink));
  }, 2.4)));
  mobile.position.z = 0.006; mobile.renderOrder = 200; phone.add(mobile);
  const [one, two, cta] = brand.phone;
  const small = screen(phone, 276, 596, 200, [
    { x: 16, y: 98, w: 244, h: 290, level: 0.8, art: name, radius: 26, shadow: true, from: [0, 1.6, 1.2], at: [0.3, 0.56] },
    { x: 16, y: 398, w: 244, h: 112, level: 1.9, from: [1.8, 0, 0.6], at: [0.44, 0.68], draw: (g) => {
      say(g, one, 6, 44, 25, brand.ink, { serif: true });
      say(g, two, 6, 82, 25, brand.accent, { serif: true });
    } },
    { x: 18, y: 516, w: 240, h: 60, level: 3, shadow: true, radius: 26, from: [0, -1.6, 1], at: [0.6, 0.82], draw: (g) => pill(g, 0, 4, 240, 52, cta, brand.ink, brand.bg) },
    { x: 93, y: 12, w: 90, h: 28, level: 0.2, from: [0, 0, 0], at: [0, 0.01], draw: (g) => box(g, 0, 0, 90, 28, 14, '#14100e') }
  ], 210, materials);

  /* yerdeki yumuşak gölge */
  const floor = new T.Mesh(new T.PlaneGeometry(6.4, 2.6),flat(canvasTex(256, 128, (g) => {
    const r = g.createRadialGradient(128, 64, 0, 128, 64, 126);
    r.addColorStop(0, brand.accent + '99'); r.addColorStop(1, brand.accent + '00');
    g.setTransform(1, 0, 0, 0.5, 0, 32); g.fillStyle = r; g.fillRect(0, -64, 256, 256);
  }, 1)));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, -2.45, 0.2); floor.renderOrder = 0; scene.add(floor);

  const article = stage.closest('article');
  const section = article.parentElement;
  const cards = [...section.querySelectorAll('article.work')];
  const index = cards.indexOf(article);
  let now = calm ? 1 : 0;
  /* kart yapışkan olduğu için ilerleme, kartın akıştaki doğal konumundan hesaplanır */
  const progress = () => {
    const vh = innerHeight, style = getComputedStyle(article);
    if (style.position !== 'sticky') return clamp((vh * 0.95 - stage.getBoundingClientRect().top) / (vh * 0.7));
    const gap = parseFloat(getComputedStyle(section).rowGap) || 0;
    let natural = section.getBoundingClientRect().top + parseFloat(getComputedStyle(section).paddingTop) + section.querySelector('h2').offsetHeight + gap;
    for (let i = 0; i <= index; i++) {
      natural += parseFloat(getComputedStyle(cards[i]).marginTop) || 0;
      if (i < index) natural += cards[i].offsetHeight + gap;
    }
    const stick = parseFloat(style.top) || 0;
    const hold = index < cards.length - 1 ? vh * 0.28 : 0;
    return clamp((vh * 0.72 - natural) / (vh * 0.72 - stick + hold));
  };

  return {
    target: V(-0.04, -0.12, 0.35), dir: V(0, 0.08, 1), fov: 30, turn: -0.36,
    dist: (a) => Math.max(10.4, 15.2 / a),
    update(t, dt, s) {
      now = calm ? 1 : now + (progress() - now) * Math.min(1, dt * 7);
      const p = 0.1 + now * 0.9;
      const spread = 0.72 + Math.min(1.25, Math.abs(s.yaw) * 1.7 + Math.abs(s.pitch) * 2);
      pose(items, p, spread, t);
      pose(small, p, spread * 0.55, t);
      for (const m of materials) m.uniforms.t.value = calm ? 6 : t + 4;
      const enter = back(clamp(now / 0.4));
      root.position.y = (1 - enter) * -0.7;
      phone.position.y = -0.62 + (calm ? 0 : Math.sin(t * 0.8) * 0.06);
      phone.position.x = 2.72 + (1 - clamp(now * 2.2)) * 1.6;
    }
  };
}

/* ---------- sahne yöneticisi ---------- */
const live = [];
function start(el) {
  const note = notes.get(el);
  let renderer, made;
  const scene = new T.Scene();
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.toneMapping = T.ACESFilmicToneMapping;
    made = build({ scene, renderer, stage: el }, el.dataset.scene);
  } catch (err) {
    console.error(err);
    note.textContent = '3D bu cihazda açılamadı';
    return;
  }
  el.insertBefore(renderer.domElement, el.firstChild);
  el.dataset.on = '1';
  const camera = new T.PerspectiveCamera(made.fov, 1, 0.1, 80);
  const s = { el, renderer, t: 0, seen: false, yaw: 0, pitch: 0, goal: 0, tilt: 0, mx: 0, my: 0, sx: 0, sy: 0, drag: null, ready: false };
  const size = () => {
    const w = el.clientWidth, h = el.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    if (s.ready) s.draw(0);
  };
  new ResizeObserver(size).observe(el);
  size();
  el.addEventListener('pointerdown', (e) => {
    s.drag = { x: e.clientX - s.goal * 240, y: e.clientY - s.tilt * 400 };
    el.setPointerCapture(e.pointerId);
    el.style.cursor = 'grabbing';
  });
  el.addEventListener('pointermove', (e) => {
    const r = el.getBoundingClientRect();
    s.mx = (e.clientX - r.left) / r.width - 0.5;
    s.my = (e.clientY - r.top) / r.height - 0.5;
    if (!s.drag) return;
    s.goal = clamp((e.clientX - s.drag.x) / 240, -0.85, 0.6);
    s.tilt = clamp((e.clientY - s.drag.y) / 400, -0.25, 0.3);
    note.hidden = true;
  });
  const drop = () => { s.drag = null; el.style.cursor = ''; };
  el.addEventListener('pointerup', drop);
  el.addEventListener('pointercancel', drop);
  el.addEventListener('pointerleave', () => { s.mx = 0; s.my = 0; });
  new IntersectionObserver((list) => { s.seen = list[0].isIntersecting; }).observe(el);
  s.draw = (dt) => {
    if (!calm) s.t += dt;
    const k = Math.min(1, dt * 5);
    s.yaw += (s.goal - s.yaw) * k;
    s.pitch += (s.tilt - s.pitch) * k;
    s.sx += (s.mx - s.sx) * k;
    s.sy += (s.my - s.sy) * k;
    made.update(s.t, dt, s);
    const sway = calm ? 0 : Math.sin(s.t * 0.28) * 0.07;
    const around = made.turn - s.yaw - s.sx * 0.2 + sway;
    const dir = made.dir.clone().normalize().applyAxisAngle(V(0, 1, 0), around);
    dir.y += s.pitch + s.sy * 0.1;
    camera.position.copy(made.target).addScaledVector(dir.normalize(), made.dist(camera.aspect));
    camera.lookAt(made.target);
    renderer.render(scene, camera);
    if (!s.ready) { s.ready = true; note.textContent = 'Sürükle: katmanlar ayrılsın'; }
  };
  live.push(s);
}
const covered = (el) => {
  const a = el.closest('article'), b = a && a.nextElementSibling;
  return !!b && b.getBoundingClientRect().top - a.getBoundingClientRect().top < 90;
};
let last = performance.now();
function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  for (const s of live) if (s.seen && !covered(s.el)) s.draw(dt);
}
const fonts = ['600 40px Unbounded', '800 40px Unbounded', '500 20px Manrope', '700 20px Manrope', '800 20px Manrope'];
const ready = Promise.race([
  Promise.all(fonts.map((f) => document.fonts.load(f, 'AaĞğŞşİıÇçÖöÜü'))).catch(() => {}),
  new Promise((done) => setTimeout(done, 2500))
]);
const near = new IntersectionObserver((list) => {
  for (const item of list) if (item.isIntersecting) {
    near.unobserve(item.target);
    ready.then(() => start(item.target));
  }
}, { rootMargin: '500px 0px' });
stages.forEach((el) => near.observe(el));
requestAnimationFrame(tick);
window.pusula3d = live;
})();