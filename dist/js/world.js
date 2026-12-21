/**
 * WORLD — one persistent particle system that lives behind the whole page.
 * Every section asks for a "shape"; the particles spring from shape to shape.
 * The hero shape is a holographic point-cloud sampled from the portrait photo.
 */
import * as THREE from "../vendor/three.module.min.js";

const TAU = Math.PI * 2;
const rand = Math.random;
const gauss = () => {
  let u = 0;
  let v = 0;
  while (!u) u = rand();
  while (!v) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Parse hex manually: THREE.Color would convert to linear space, but the
// shader writes colours straight to the screen.
const hex = (h) => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const ramp = (stops, t) => {
  t = clamp(t, 0, 1) * (stops.length - 1);
  const i = Math.min(Math.floor(t), stops.length - 2);
  return mix(stops[i], stops[i + 1], t - i);
};

const CYAN = hex("#5ef2ff");
const VIOLET = hex("#9d7bff");
const PINK = hex("#ff6ad5");
const WHITE = [1, 1, 1];
const WARM = [1, 0.86, 0.7];

function buffers(N) {
  return {
    pos: new Float32Array(N * 3),
    col: new Float32Array(N * 3),
    size: new Float32Array(N),
  };
}
function put(b, i, x, y, z, c, s) {
  b.pos[i * 3] = x;
  b.pos[i * 3 + 1] = y;
  b.pos[i * 3 + 2] = z;
  b.col[i * 3] = c[0];
  b.col[i * 3 + 1] = c[1];
  b.col[i * 3 + 2] = c[2];
  b.size[i] = s;
}
/** Distribute `count` points along segments, proportional to segment length. */
function onSegments(segs, count, cb) {
  const lens = segs.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const total = lens.reduce((s, l) => s + l, 0);
  const cum = [];
  lens.reduce((s, l, i) => (cum[i] = s + l), 0);
  for (let n = 0; n < count; n++) {
    const r = rand() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const [a, b] = segs[lo];
    const f = rand();
    cb(n, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, lo, f);
  }
}

/* ------------------------------------------------------------------ */
/* Shapes. Each is roughly unit-sized and centred on the origin.       */
/* ------------------------------------------------------------------ */

async function portraitShape(N, url, crop) {
  const img = await new Promise((resolve, reject) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = () => resolve(im);
    im.onerror = reject;
    im.src = url;
  });
  const sx = img.naturalWidth * crop.x;
  const sy = img.naturalHeight * crop.y;
  const sw = img.naturalWidth * crop.w;
  const sh = img.naturalHeight * crop.h;
  const rows = 300;
  const scale = rows / sh;
  const cw = Math.round(sw * scale);
  const ch = rows;
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = ch;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
  const data = ctx.getImageData(0, 0, cw, ch).data;

  const weights = new Float32Array(cw * ch);
  let total = 0;
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const k = (y * cw + x) * 4;
      const r = data[k] / 255;
      const g = data[k + 1] / 255;
      const b = data[k + 2] / 255;
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const mx = Math.max(r, g, b);
      const mn = Math.min(r, g, b);
      // Remove the beige acoustic wall and the pale ceiling behind the subject.
      const wall = r >= g && g > b && g / r > 0.84 && b / g < 0.93 && lum > 0.3;
      const ceiling = mx - mn < 0.1 && lum > 0.62;
      if (wall || ceiling) continue;
      const dx = (x / cw - 0.5) * 2;
      const dy = (y / ch - 0.42) * 2;
      const vignette = clamp(1.35 - (dx * dx * 0.9 + dy * dy * 0.5), 0, 1);
      // Boost the head/face region so the likeness reads clearly.
      const hx = x / cw - 0.5;
      const hy = y / ch - 0.2;
      const head = Math.exp(-(hx * hx) / 0.012 - (hy * hy) / 0.02) * 2.2;
      const w = vignette * (0.22 + lum) * (1 + head);
      weights[y * cw + x] = w;
      total += w;
    }
  }
  const cum = new Float32Array(cw * ch);
  let acc = 0;
  for (let i = 0; i < cum.length; i++) cum[i] = acc += weights[i];

  const b = buffers(N);
  const aspect = cw / ch;
  for (let i = 0; i < N; i++) {
    const r = rand() * total;
    let lo = 0;
    let hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    const px = lo % cw;
    const py = (lo / cw) | 0;
    const k = lo * 4;
    const cr = data[k] / 255;
    const cg = data[k + 1] / 255;
    const cb = data[k + 2] / 255;
    const lum = 0.299 * cr + 0.587 * cg + 0.114 * cb;
    const u = (px + rand()) / ch - aspect / 2;
    const v = 0.5 - (py + rand()) / ch;
    // Depth: brighter = closer, plus a soft body curvature for parallax.
    const curve = 0.09 * (1 - Math.min(1, (u / (aspect / 2)) ** 2));
    const z = (lum - 0.45) * 0.1 + curve + gauss() * 0.004;
    const holo = [0.25 + lum * 0.5, 0.5 + lum * 0.8, 0.75 + lum * 0.5];
    const c = mix([cr * 1.05, cg * 1.05, cb * 1.1], holo, 0.42);
    put(b, i, u, v, z, c.map((n) => n * 1.15), 0.75 + lum * 0.85 + rand() * 0.25);
  }
  return { ...b, aspect, fit: 1, spin: 0, tilt: 0, mouse: 0.36, scan: true, delay: "scan", opacity: 1, label: "PORTRAIT.HOLO" };
}

function galaxyShape(N) {
  const b = buffers(N);
  for (let i = 0; i < N; i++) {
    if (i < N * 0.12) {
      put(b, i, gauss() * 0.06, gauss() * 0.03, gauss() * 0.06, WARM, 0.9 + rand());
      continue;
    }
    const arm = i % 3;
    const r = Math.pow(rand(), 0.75) * 0.62 + 0.02;
    const a = r * 7.2 + (arm * TAU) / 3 + gauss() * 0.2 * (1 - r * 0.6);
    const c = ramp([WARM, VIOLET, CYAN, VIOLET], r / 0.64);
    put(b, i, Math.cos(a) * r + gauss() * 0.015, gauss() * 0.02 * (1 - r), Math.sin(a) * r + gauss() * 0.015, c, 0.5 + rand() * 0.9);
  }
  return { ...b, aspect: 1.35, fit: 0.95, spin: 0.06, tilt: 1.12, mouse: 0.12, opacity: 0.55, label: "GALAXY.MEM" };
}

function lemniscateShape(N, color) {
  const b = buffers(N);
  const c = hex(color);
  for (let i = 0; i < N; i++) {
    const t = rand() * TAU;
    const d = 1 + Math.sin(t) ** 2;
    const outer = i < N * 0.22;
    const R = outer ? 0.72 : 0.62;
    const n = outer ? 0.06 : 0.028;
    const x = (Math.cos(t) / d) * R + gauss() * n;
    const y = ((Math.sin(t) * Math.cos(t)) / d) * R + gauss() * n;
    const z = Math.sin(t) * 0.1 + gauss() * n;
    const col = outer ? c.map((k) => k * 0.55) : mix(c, WHITE, rand() * 0.45);
    put(b, i, x, y, z, col, outer ? 0.5 + rand() * 0.5 : 0.7 + rand() * 0.9);
  }
  return { ...b, aspect: 1.45, fit: 0.72, spin: 0.32, tilt: 0.35, mouse: 0.2, opacity: 1, label: "LEMNISCATE.∞" };
}

function latticeShape(N, color) {
  const b = buffers(N);
  const c = hex(color);
  const geo = new THREE.IcosahedronGeometry(0.42, 1);
  const p = geo.attributes.position.array;
  const seen = new Set();
  const segs = [];
  const verts = new Map();
  const key = (v) => v.map((n) => n.toFixed(3)).join(",");
  for (let t = 0; t < p.length; t += 9) {
    const tri = [0, 1, 2].map((j) => [p[t + j * 3], p[t + j * 3 + 1], p[t + j * 3 + 2]]);
    for (const v of tri) verts.set(key(v), v);
    for (const [a, z] of [[0, 1], [1, 2], [2, 0]]) {
      const k = [key(tri[a]), key(tri[z])].sort().join("|");
      if (!seen.has(k)) {
        seen.add(k);
        segs.push([tri[a], tri[z]]);
      }
    }
  }
  geo.dispose();
  const vList = [...verts.values()];
  const edges = Math.floor(N * 0.58);
  const nodes = Math.floor(N * 0.14);
  onSegments(segs, edges, (n, x, y, z) =>
    put(b, n, x + gauss() * 0.004, y + gauss() * 0.004, z + gauss() * 0.004, mix(c, WHITE, 0.15), 0.55 + rand() * 0.5),
  );
  for (let n = 0; n < nodes; n++) {
    const v = vList[n % vList.length];
    put(b, edges + n, v[0] + gauss() * 0.012, v[1] + gauss() * 0.012, v[2] + gauss() * 0.012, mix(c, WHITE, 0.6), 0.9 + rand() * 0.8);
  }
  for (let n = edges + nodes; n < N; n++) {
    const y = 1 - 2 * rand();
    const a = rand() * TAU;
    const r = Math.sqrt(1 - y * y);
    const R = 0.15 + gauss() * 0.012;
    put(b, n, Math.cos(a) * r * R, y * R, Math.sin(a) * r * R, mix(c, VIOLET, 0.4).map((k) => k * 0.8), 0.5 + rand() * 0.6);
  }
  return { ...b, aspect: 1, fit: 0.8, spin: 0.2, tilt: 0.32, mouse: 0.2, opacity: 1, label: "LATTICE.ICOSA" };
}

function modulesShape(N, color) {
  const b = buffers(N);
  const c = hex(color);
  const segs = [];
  const links = [];
  const S = 0.27;
  const h = 0.075;
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const o = [x * S, y * S, z * S];
        const corners = [];
        for (const dx of [-h, h]) for (const dy of [-h, h]) for (const dz of [-h, h]) corners.push([o[0] + dx, o[1] + dy, o[2] + dz]);
        for (let i = 0; i < 8; i++)
          for (let j = i + 1; j < 8; j++) {
            const diff = [0, 1, 2].filter((k) => corners[i][k] !== corners[j][k]).length;
            if (diff === 1) segs.push([corners[i], corners[j]]);
          }
        if (x < 1) links.push([[o[0] + h, o[1], o[2]], [o[0] + S - h, o[1], o[2]]]);
        if (y < 1) links.push([[o[0], o[1] + h, o[2]], [o[0], o[1] + S - h, o[2]]]);
        if (z < 1) links.push([[o[0], o[1], o[2] + h], [o[0], o[1], o[2] + S - h]]);
      }
  const edgeCount = Math.floor(N * 0.74);
  onSegments(segs, edgeCount, (n, x, y, z) => put(b, n, x, y, z, mix(c, WHITE, rand() * 0.3), 0.55 + rand() * 0.5));
  onSegments(links, N - edgeCount, (n, x, y, z, _s, f) =>
    put(b, edgeCount + n, x, y, z, mix(c, CYAN, 0.5).map((k) => k * (0.4 + 0.5 * Math.sin(f * Math.PI))), 0.45 + rand() * 0.4),
  );
  return { ...b, aspect: 1, fit: 0.72, spin: 0.22, tilt: 0.55, mouse: 0.2, opacity: 1, label: "MODULES.3³" };
}

function networkShape(N) {
  const b = buffers(N);
  const layers = [5, 8, 11, 8, 5];
  const nodes = layers.map((count, li) => {
    const x = -0.8 + (li / (layers.length - 1)) * 1.6;
    return Array.from({ length: count }, (_, j) => {
      const a = (j / count) * TAU + li * 0.4;
      const r = 0.16 + count * 0.018;
      return [x, Math.cos(a) * r, Math.sin(a) * r];
    });
  });
  const segs = [];
  for (let l = 0; l < nodes.length - 1; l++) for (const a of nodes[l]) for (const z of nodes[l + 1]) segs.push([a, z]);
  const all = nodes.flat();
  const nodeCount = Math.floor(N * 0.34);
  for (let i = 0; i < nodeCount; i++) {
    const v = all[i % all.length];
    const t = (v[0] + 0.8) / 1.6;
    put(b, i, v[0] + gauss() * 0.016, v[1] + gauss() * 0.016, v[2] + gauss() * 0.016, mix(ramp([CYAN, VIOLET, PINK], t), WHITE, 0.3), 0.8 + rand() * 0.9);
  }
  onSegments(segs, N - nodeCount, (n, x, y, z) => {
    const t = (x + 0.8) / 1.6;
    put(b, nodeCount + n, x, y, z, ramp([CYAN, VIOLET, PINK], t).map((k) => k * 0.45), 0.35 + rand() * 0.4);
  });
  return { ...b, aspect: 1.75, fit: 0.78, spin: 0, rock: 0.55, tilt: 0.12, mouse: 0.25, opacity: 0.42, label: "NETWORK.MLP" };
}

function globeShape(N) {
  const b = buffers(N);
  const R = 0.45;
  const ll = (lat, lon, r = R) => {
    const la = (lat * Math.PI) / 180;
    const lo = (lon * Math.PI) / 180;
    return [r * Math.cos(la) * Math.cos(lo), r * Math.sin(la), -r * Math.cos(la) * Math.sin(lo)];
  };
  const grid = [0.2, 0.42, 0.95];
  let i = 0;
  const latN = Math.floor(N * 0.3);
  for (; i < latN; i++) {
    const lat = -75 + 15 * Math.floor(rand() * 11);
    put(b, i, ...ll(lat, rand() * 360), grid, 0.45 + rand() * 0.35);
  }
  const lonN = i + Math.floor(N * 0.24);
  for (; i < lonN; i++) {
    const lon = 15 * Math.floor(rand() * 24);
    put(b, i, ...ll(rand() * 180 - 90, lon), grid, 0.45 + rand() * 0.35);
  }
  const dxb = [25.25, 55.36];
  const cities = [[51.5, -0.1], [40.7, -74], [-33.9, 151.2], [35.7, 139.7], [1.35, 103.8], [19.1, 72.9], [48.9, 2.35], [-26.2, 28], [37.6, -122.4]];
  const A = new THREE.Vector3(...ll(...dxb, 1));
  const arcN = i + Math.floor(N * 0.32);
  for (; i < arcN; i++) {
    const city = cities[i % cities.length];
    const B = new THREE.Vector3(...ll(...city, 1));
    const f = rand();
    const ang = A.angleTo(B);
    const v = A.clone().multiplyScalar(Math.sin((1 - f) * ang)).add(B.clone().multiplyScalar(Math.sin(f * ang))).divideScalar(Math.sin(ang));
    const lift = R * (1 + 0.32 * ang * 0.35 * Math.sin(f * Math.PI));
    v.multiplyScalar(lift);
    put(b, i, v.x + gauss() * 0.002, v.y + gauss() * 0.002, v.z + gauss() * 0.002, ramp([[1, 0.95, 0.75], [1, 0.62, 0.3], [1, 0.25, 0.32]], f), 0.5 + rand() * 0.5);
  }
  const hubN = i + Math.floor(N * 0.06);
  for (; i < hubN; i++) {
    const p = ll(...dxb, R * 1.01);
    put(b, i, p[0] + gauss() * 0.012, p[1] + gauss() * 0.012, p[2] + gauss() * 0.012, [1, 0.9, 0.7], 0.9 + rand());
  }
  for (; i < N; i++) {
    put(b, i, ...ll(Math.asin(2 * rand() - 1) * (180 / Math.PI), rand() * 360, R * (1 + rand() * 0.02)), grid.map((k) => k * 0.6), 0.3 + rand() * 0.4);
  }
  // Start with Dubai facing the viewer.
  return { ...b, aspect: 1, fit: 0.82, spin: 0.1, spin0: -Math.PI / 2 - (55.36 * Math.PI) / 180 + 0.5, tilt: 0.38, mouse: 0.2, opacity: 0.95, label: "GLOBE.DXB" };
}

function wavesShape(N) {
  const b = buffers(N);
  const cols = Math.ceil(Math.sqrt(N * 2.4));
  for (let i = 0; i < N; i++) {
    const x = ((i % cols) / cols) * 2 - 1;
    const z = (Math.floor(i / cols) / (N / cols)) - 0.5;
    put(b, i, x, 0, z, ramp([VIOLET, CYAN, PINK], (x + 1) / 2).map((k) => k * 0.7), 0.5 + rand() * 0.4);
  }
  const animate = (src, dst, t) => {
    for (let i = 0; i < N; i++) {
      const x = src[i * 3];
      const z = src[i * 3 + 2];
      dst[i * 3] = x;
      dst[i * 3 + 2] = z;
      dst[i * 3 + 1] = 0.07 * Math.sin(x * 5 + t * 1.1) + 0.05 * Math.sin(z * 9 + t * 0.8) + 0.03 * Math.sin((x + z) * 13 - t * 1.6);
    }
  };
  return { ...b, aspect: 2.1, fit: 0.95, spin: 0, tilt: 0.5, mouse: 0.1, opacity: 0.5, animate, label: "FIELD.WAVE" };
}

function dustShape(N) {
  const b = buffers(N);
  for (let i = 0; i < N; i++) {
    const c = ramp([CYAN, VIOLET, WARM], rand());
    put(b, i, (rand() * 2 - 1) * 1.25, (rand() * 2 - 1) * 0.55, (rand() * 2 - 1) * 0.5, c.map((k) => k * (0.3 + rand() * 0.5)), 0.4 + rand() * rand() * 1.8);
  }
  const animate = (src, dst, t) => {
    for (let i = 0; i < N; i++) {
      const s = i * 0.618;
      dst[i * 3] = src[i * 3] + Math.sin(t * 0.25 + s) * 0.03;
      dst[i * 3 + 1] = src[i * 3 + 1] + Math.cos(t * 0.2 + s * 1.3) * 0.03;
      dst[i * 3 + 2] = src[i * 3 + 2];
    }
  };
  return { ...b, aspect: 2.5, fit: 1, spin: 0.02, tilt: 0, mouse: 0.1, opacity: 0.6, animate, label: "STARDUST" };
}

function portalShape(N) {
  const b = buffers(N);
  for (let i = 0; i < N; i++) {
    if (i < N * 0.52) {
      const a = rand() * TAU;
      const R = 0.42 + gauss() * 0.022;
      const c = ramp([VIOLET, CYAN, PINK, VIOLET], a / TAU);
      put(b, i, Math.cos(a) * R, gauss() * 0.022, Math.sin(a) * R, mix(c, WHITE, rand() * 0.3), 0.6 + rand() * 0.9);
    } else if (i < N * 0.84) {
      const arm = i % 4;
      const r = Math.pow(rand(), 0.55) * 0.4;
      const a = -r * 11 + (arm * TAU) / 4 + gauss() * 0.12;
      const c = mix(CYAN, WHITE, 1 - r / 0.4).map((k) => k * (0.35 + 0.5 * (1 - r / 0.4)));
      put(b, i, Math.cos(a) * r, gauss() * 0.01, Math.sin(a) * r, c, 0.4 + rand() * 0.6);
    } else {
      const a = rand() * TAU;
      const R = 0.5 + rand() * 0.28;
      put(b, i, Math.cos(a) * R, gauss() * 0.05, Math.sin(a) * R, VIOLET.map((k) => k * 0.35), 0.3 + rand() * 0.5);
    }
  }
  return { ...b, aspect: 1, fit: 0.95, spin: -0.35, tilt: 1.32, mouse: 0.15, opacity: 0.9, label: "PORTAL.OPEN" };
}

/* ------------------------------------------------------------------ */

const VERT = /* glsl */ `
attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;
uniform float uTime;
uniform float uPR;
uniform float uSize;
uniform float uScanY;
uniform float uScanAmt;
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.72 + 0.28 * sin(uTime * 1.7 + aSeed * 61.0);
  float band = exp(-pow((position.y - uScanY) * 7.0, 2.0)) * uScanAmt;
  vColor = aColor * (1.0 + band * 1.4) + vec3(0.2, 0.85, 1.0) * band * 0.5;
  vAlpha = tw * uOpacity;
  gl_PointSize = aSize * uSize * uPR * (1.0 + band * 0.7) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.5);
  gl_FragColor = vec4(vColor * a * vAlpha, 1.0);
}`;

export class World {
  constructor(canvas, { reducedMotion = false } = {}) {
    const small = matchMedia("(max-width: 760px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
    this.N = small ? 10000 : 18000;
    this.reduced = reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.pr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.fov = 35;
    this.camZ = 10;
    this.camera = new THREE.PerspectiveCamera(this.fov, 1, 0.1, 100);
    this.camera.position.z = this.camZ;

    const N = this.N;
    this.p = new Float32Array(N * 3);
    this.v = new Float32Array(N * 3);
    this.c = new Float32Array(N * 3);
    this.s = new Float32Array(N);
    this.seed = new Float32Array(N);
    this.delay = new Float32Array(N);
    this.anim = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      const r = 6 + rand() * 6;
      const a = rand() * TAU;
      const y = rand() * 2 - 1;
      const q = Math.sqrt(1 - y * y);
      this.p[i * 3] = Math.cos(a) * q * r;
      this.p[i * 3 + 1] = y * r;
      this.p[i * 3 + 2] = Math.sin(a) * q * r - 4;
      this.c.set([0.3, 0.6, 0.9], i * 3);
      this.s[i] = 0.6;
      this.seed[i] = rand();
    }
    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.p, 3).setUsage(THREE.DynamicDrawUsage);
    this.colAttr = new THREE.BufferAttribute(this.c, 3).setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr = new THREE.BufferAttribute(this.s, 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute("position", this.posAttr);
    geo.setAttribute("aColor", this.colAttr);
    geo.setAttribute("aSize", this.sizeAttr);
    geo.setAttribute("aSeed", new THREE.BufferAttribute(this.seed, 1));
    this.uniforms = {
      uTime: { value: 0 },
      uPR: { value: this.pr },
      uSize: { value: 24 },
      uScanY: { value: 0 },
      uScanAmt: { value: 0 },
      uOpacity: { value: 0.6 },
    };
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.scene.add((this.stars = this.makeStars(small ? 700 : 1400)));

    this.shapes = {};
    this.stages = {};
    this.current = null;
    this.spin = {};
    this.switchT = -10;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0, px: -1e4, py: -1e4, active: 0 };
    this.scrollY = window.scrollY;
    this.scrollVel = 0;
    this.nextGlitch = 3;
    this.onShape = null;
    this.colorsSettled = false;

    this.resize();
    addEventListener("resize", () => this.resize());
    addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      this.mouse.x = (e.clientX / innerWidth) * 2 - 1;
      this.mouse.y = (e.clientY / innerHeight) * 2 - 1;
      this.mouse.px = e.clientX;
      this.mouse.py = e.clientY;
      this.mouse.active = 1;
    });
    document.addEventListener("pointerleave", () => (this.mouse.active = 0));
    addEventListener("pointerdown", (e) => {
      if (e.target.closest("a, button, input, textarea, select, [data-no-pulse]")) return;
      this.pulse(e.clientX, e.clientY);
    });
  }

  makeStars(n) {
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const size = new Float32Array(n);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([(rand() * 2 - 1) * 34, (rand() * 2 - 1) * 22, -8 - rand() * 30], i * 3);
      col.set(mix([0.55, 0.65, 1], [0.8, 0.7, 1], rand()).map((k) => k * (0.25 + rand() * 0.45)), i * 3);
      size[i] = 0.8 + rand() * rand() * 3;
      seed[i] = rand();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const u = { ...this.uniforms, uScanAmt: { value: 0 }, uOpacity: { value: 1 } };
    const pts = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    pts.frustumCulled = false;
    return pts;
  }

  async build({ photo, crop, domains }) {
    const N = this.N;
    const tasks = {
      galaxy: () => galaxyShape(N),
      network: () => networkShape(N),
      globe: () => globeShape(N),
      waves: () => wavesShape(N),
      dust: () => dustShape(N),
      portal: () => portalShape(N),
    };
    const makers = { memory: lemniscateShape, trust: latticeShape, engineering: modulesShape };
    domains.forEach((d, i) => {
      const make = makers[d.id] || [lemniscateShape, latticeShape, modulesShape][i % 3];
      tasks[d.id] = () => make(N, d.color || "#5ef2ff");
    });
    for (const [k, f] of Object.entries(tasks)) this.shapes[k] = f();
    try {
      this.shapes.portrait = await portraitShape(N, photo, crop);
    } catch {
      this.shapes.portrait = { ...galaxyShape(N), opacity: 1, label: "GALAXY" };
    }
    for (const k of Object.keys(this.shapes)) this.spin[k] = this.shapes[k].spin0 || 0;
  }

  /** Map a shape name to the DOM element it should sit inside. */
  setStage(name, el) {
    this.stages[name] = el;
  }

  setShape(name, { stage, burst = true, opacity = 1 } = {}) {
    if (!this.shapes[name]) return;
    this.stageEl = stage || null;
    this.sectionOpacity = opacity;
    if (name === this.current) return;
    const prev = this.current;
    this.current = name;
    const sh = this.shapes[name];
    const t = this.uniforms.uTime.value;
    this.switchT = t;
    const N = this.N;
    const quick = this.reduced;
    for (let i = 0; i < N; i++) {
      if (quick) this.delay[i] = 0;
      else if (sh.delay === "scan") this.delay[i] = (0.5 - sh.pos[i * 3 + 1]) * 1.1 + rand() * 0.15;
      else this.delay[i] = rand() * 0.45;
      if (burst && prev && !quick) {
        const k = 0.05 + rand() * 0.12;
        this.v[i * 3] += gauss() * k;
        this.v[i * 3 + 1] += gauss() * k;
        this.v[i * 3 + 2] += gauss() * k;
      }
    }
    this.colorsSettled = false;
    this.onShape?.(name, sh.label);
  }

  pulse(cx, cy) {
    if (this.reduced) return;
    const [wx, wy] = this.toWorld(cx, cy);
    const { p, v, N } = this;
    for (let i = 0; i < N; i++) {
      const dx = p[i * 3] - wx;
      const dy = p[i * 3 + 1] - wy;
      const d = Math.hypot(dx, dy) + 1e-4;
      const f = 0.5 * Math.exp(-d * 1.1);
      v[i * 3] += (dx / d) * f;
      v[i * 3 + 1] += (dy / d) * f;
      v[i * 3 + 2] += (rand() - 0.3) * f;
    }
  }

  toWorld(x, y) {
    return [(x / this.vw - 0.5) * this.visW, -(y / this.vh - 0.5) * this.visH];
  }

  resize() {
    this.vw = innerWidth;
    this.vh = innerHeight;
    this.renderer.setSize(this.vw, this.vh, false);
    this.camera.aspect = this.vw / this.vh;
    this.camera.updateProjectionMatrix();
    this.visH = 2 * Math.tan((this.fov * Math.PI) / 360) * this.camZ;
    this.visW = this.visH * this.camera.aspect;
    this.uniforms.uSize.value = 24 * clamp(this.vh / 900, 0.7, 1.3);
  }

  start() {
    let last = performance.now();
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (document.hidden) {
        last = now;
        return;
      }
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
    };
    requestAnimationFrame(loop);
  }

  update(dt) {
    const u = this.uniforms;
    const t = (u.uTime.value += dt);
    const f = dt * 60;
    const m = this.mouse;
    m.sx += (m.x - m.sx) * 0.05 * f;
    m.sy += (m.y - m.sy) * 0.05 * f;
    const sy = window.scrollY;
    this.scrollVel += (sy - this.scrollY - this.scrollVel) * 0.2;
    this.scrollY = sy;

    this.stars.rotation.y = m.sx * 0.04 + t * 0.004;
    this.stars.rotation.x = m.sy * 0.03;
    this.stars.position.y = sy * 0.0015;

    const sh = this.shapes[this.current];
    if (!sh) return;

    // Where on screen does this shape live?
    const el = this.stageEl;
    const r = el ? el.getBoundingClientRect() : { left: 0, top: 0, width: this.vw, height: this.vh };
    const cx = ((r.left + r.width / 2) / this.vw - 0.5) * this.visW;
    const cy = -((r.top + r.height / 2) / this.vh - 0.5) * this.visH;
    const sH = (r.height / this.vh) * this.visH;
    const sW = (r.width / this.vw) * this.visW;
    const s = Math.min(sH * sh.fit, (sW * sh.fit) / sh.aspect);

    if (!this.reduced) this.spin[this.current] += sh.spin * dt;
    const rock = sh.rock && !this.reduced ? Math.sin(t * 0.35) * sh.rock : 0;
    const ry = this.spin[this.current] + rock + m.sx * sh.mouse;
    const rx = sh.tilt + m.sy * sh.mouse * 0.45;
    const cY = Math.cos(ry);
    const sY = Math.sin(ry);
    const cX = Math.cos(rx);
    const sX = Math.sin(rx);

    let base = sh.pos;
    if (sh.animate && !this.reduced) {
      sh.animate(sh.pos, this.anim, t);
      base = this.anim;
    }

    // Hologram scan line + occasional glitch on the portrait.
    const scanTarget = sh.scan ? 1 : 0;
    u.uScanAmt.value += (scanTarget - u.uScanAmt.value) * 0.05 * f;
    if (sh.scan) {
      const phase = (t * 0.28) % 1.25;
      u.uScanY.value = cy + s * (0.55 - phase);
    }
    let gY = 0;
    let gH = -1;
    let gX = 0;
    if (sh.scan && !this.reduced && t > this.nextGlitch) {
      this.nextGlitch = t + 1.8 + rand() * 3.5;
      gY = cy + s * (rand() - 0.5) * 0.8;
      gH = s * (0.02 + rand() * 0.06);
      gX = (rand() < 0.5 ? -1 : 1) * s * (0.04 + rand() * 0.08);
    }

    const opTarget = sh.opacity * (this.sectionOpacity ?? 1);
    u.uOpacity.value += (opTarget - u.uOpacity.value) * 0.04 * f;

    const [mwx, mwy] = this.toWorld(m.px, m.py);
    const mouseOn = m.active && !this.reduced;
    const R = this.visH * 0.09;
    const scrollKick = clamp(this.scrollVel, -60, 60) * 0.00035;

    const { p, v, N, delay, seed } = this;
    const since = t - this.switchT;
    const K = 0.05 * f;
    const D = Math.pow(0.84, f);
    const pos = base;
    for (let i = 0; i < N; i++) {
      const i3 = i * 3;
      const bx = pos[i3];
      const by = pos[i3 + 1];
      const bz = pos[i3 + 2];
      const x1 = bx * cY + bz * sY;
      const z1 = -bx * sY + bz * cY;
      const y2 = by * cX - z1 * sX;
      const z2 = by * sX + z1 * cX;
      const tx = cx + x1 * s;
      const ty = cy + y2 * s;
      const tz = z2 * s;
      let px = p[i3];
      let py = p[i3 + 1];
      const pz = p[i3 + 2];
      let vx = v[i3];
      let vy = v[i3 + 1];
      let vz = v[i3 + 2];
      if (since > delay[i]) {
        vx += (tx - px) * K;
        vy += (ty - py) * K;
        vz += (tz - pz) * K;
      }
      if (mouseOn) {
        const dx = px - mwx;
        const dy = py - mwy;
        const d2 = dx * dx + dy * dy;
        if (d2 < R * R) {
          const d = Math.sqrt(d2) + 1e-4;
          const k = (1 - d / R) ** 2 * 0.07 * f;
          vx += (dx / d) * k - (dy / d) * k * 0.35;
          vy += (dy / d) * k + (dx / d) * k * 0.35;
          vz += k * 0.6;
        }
      }
      if (gH > 0 && Math.abs(py - gY) < gH) px += gX;
      vy -= scrollKick * (0.3 + seed[i]);
      vx *= D;
      vy *= D;
      vz *= D;
      p[i3] = px + vx * f;
      p[i3 + 1] = py + vy * f;
      p[i3 + 2] = pz + vz * f;
      v[i3] = vx;
      v[i3 + 1] = vy;
      v[i3 + 2] = vz;
    }
    this.posAttr.needsUpdate = true;

    if (!this.colorsSettled) {
      const k = Math.min(1, 0.045 * f);
      const { c, s: size } = this;
      for (let i = 0; i < N; i++) {
        if (since < delay[i] * 0.6) continue;
        const i3 = i * 3;
        c[i3] += (sh.col[i3] - c[i3]) * k;
        c[i3 + 1] += (sh.col[i3 + 1] - c[i3 + 1]) * k;
        c[i3 + 2] += (sh.col[i3 + 2] - c[i3 + 2]) * k;
        size[i] += (sh.size[i] - size[i]) * k;
      }
      this.colAttr.needsUpdate = true;
      this.sizeAttr.needsUpdate = true;
      if (since > 4) this.colorsSettled = true;
    }
  }
}

export function webglAvailable() {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch {
    return false;
  }
}
