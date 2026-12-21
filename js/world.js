/**
 * WORLD — one persistent particle system behind the whole page.
 * Each section asks for a "shape"; the particles morph from shape to shape.
 * All motion (morphing, spin, waves, mouse repulsion, click pulses) runs in the
 * vertex shader, so the CPU only updates a handful of uniforms per frame.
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
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ramp = (stops, t) => {
  t = clamp(t, 0, 1) * (stops.length - 1);
  const i = Math.min(Math.floor(t), stops.length - 2);
  return mix(stops[i], stops[i + 1], t - i);
};
const scale = (c, k) => c.map((n) => n * k);

const CYAN = hex("#5ef2ff");
const VIOLET = hex("#9d7bff");
const PINK = hex("#ff6ad5");
const WHITE = [1, 1, 1];
const WARM = [1, 0.86, 0.7];

/** Animation kinds handled in the shader. */
const KIND = { none: 0, waves: 1, drift: 2 };

function buffers(N) {
  return { pos: new Float32Array(N * 3), col: new Float32Array(N * 3), size: new Float32Array(N) };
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
  const cum = [];
  let total = 0;
  for (const [a, b] of segs) cum.push((total += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])));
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
    cb(n, a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f, f);
  }
}

/* ------------------------------------------------------------------ */
/* Shapes — roughly unit-sized, centred on the origin.                  */
/* ------------------------------------------------------------------ */

/** Hero: tilted orbit rings and sparks around the portrait card. */
function haloShape(N) {
  const b = buffers(N);
  const rings = [
    { r: 0.56, tilt: 1.25, roll: 0.25, c: CYAN },
    { r: 0.62, tilt: 1.05, roll: -0.5, c: VIOLET },
    { r: 0.68, tilt: 1.4, roll: 0.9, c: PINK },
  ];
  for (let i = 0; i < N; i++) {
    if (i < N * 0.78) {
      const ring = rings[i % rings.length];
      const a = rand() * TAU;
      const R = ring.r + gauss() * 0.008;
      let x = Math.cos(a) * R;
      let y = gauss() * 0.006;
      let z = Math.sin(a) * R;
      [y, z] = [y * Math.cos(ring.tilt) - z * Math.sin(ring.tilt), y * Math.sin(ring.tilt) + z * Math.cos(ring.tilt)];
      [x, y] = [x * Math.cos(ring.roll) - y * Math.sin(ring.roll), x * Math.sin(ring.roll) + y * Math.cos(ring.roll)];
      put(b, i, x, y, z, mix(ring.c, WHITE, rand() * 0.35), 0.5 + rand() * 0.9);
    } else {
      const r = 0.4 + rand() * 0.5;
      const a = rand() * TAU;
      const y = (rand() * 2 - 1) * 0.6;
      put(b, i, Math.cos(a) * r, y, Math.sin(a) * r, scale(ramp([CYAN, VIOLET, PINK], rand()), 0.6), 0.4 + rand() * rand() * 2);
    }
  }
  return { ...b, aspect: 1, fit: 1, spin: 0.16, tilt: 0.1, mouse: 0.25, opacity: 0.85 };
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
  return { ...b, aspect: 1.35, fit: 0.95, spin: 0.06, tilt: 1.12, mouse: 0.12, opacity: 0.55 };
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
    put(b, i, x, y, z, outer ? scale(c, 0.55) : mix(c, WHITE, rand() * 0.45), outer ? 0.5 + rand() * 0.5 : 0.7 + rand() * 0.9);
  }
  return { ...b, aspect: 1.45, fit: 0.72, spin: 0.32, tilt: 0.35, mouse: 0.2, opacity: 1 };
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
    put(b, n, Math.cos(a) * r * R, y * R, Math.sin(a) * r * R, scale(mix(c, VIOLET, 0.4), 0.8), 0.5 + rand() * 0.6);
  }
  return { ...b, aspect: 1, fit: 0.8, spin: 0.2, tilt: 0.32, mouse: 0.2, opacity: 1 };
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
          for (let j = i + 1; j < 8; j++)
            if ([0, 1, 2].filter((k) => corners[i][k] !== corners[j][k]).length === 1) segs.push([corners[i], corners[j]]);
        if (x < 1) links.push([[o[0] + h, o[1], o[2]], [o[0] + S - h, o[1], o[2]]]);
        if (y < 1) links.push([[o[0], o[1] + h, o[2]], [o[0], o[1] + S - h, o[2]]]);
        if (z < 1) links.push([[o[0], o[1], o[2] + h], [o[0], o[1], o[2] + S - h]]);
      }
  const edgeCount = Math.floor(N * 0.74);
  onSegments(segs, edgeCount, (n, x, y, z) => put(b, n, x, y, z, mix(c, WHITE, rand() * 0.3), 0.55 + rand() * 0.5));
  onSegments(links, N - edgeCount, (n, x, y, z, f) =>
    put(b, edgeCount + n, x, y, z, scale(mix(c, CYAN, 0.5), 0.4 + 0.5 * Math.sin(f * Math.PI)), 0.45 + rand() * 0.4),
  );
  return { ...b, aspect: 1, fit: 0.72, spin: 0.22, tilt: 0.55, mouse: 0.2, opacity: 1 };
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
  onSegments(segs, N - nodeCount, (n, x, y, z) =>
    put(b, nodeCount + n, x, y, z, scale(ramp([CYAN, VIOLET, PINK], (x + 0.8) / 1.6), 0.45), 0.35 + rand() * 0.4),
  );
  return { ...b, aspect: 1.75, fit: 0.78, spin: 0, rock: 0.55, tilt: 0.12, mouse: 0.25, opacity: 0.42 };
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
  for (; i < latN; i++) put(b, i, ...ll(-75 + 15 * Math.floor(rand() * 11), rand() * 360), grid, 0.45 + rand() * 0.35);
  const lonN = i + Math.floor(N * 0.24);
  for (; i < lonN; i++) put(b, i, ...ll(rand() * 180 - 90, 15 * Math.floor(rand() * 24)), grid, 0.45 + rand() * 0.35);
  const dxb = [25.25, 55.36];
  const cities = [[51.5, -0.1], [40.7, -74], [-33.9, 151.2], [35.7, 139.7], [1.35, 103.8], [19.1, 72.9], [48.9, 2.35], [-26.2, 28], [37.6, -122.4]];
  const A = new THREE.Vector3(...ll(...dxb, 1));
  const arcN = i + Math.floor(N * 0.32);
  for (; i < arcN; i++) {
    const B = new THREE.Vector3(...ll(...cities[i % cities.length], 1));
    const f = rand();
    const ang = A.angleTo(B);
    const v = A.clone().multiplyScalar(Math.sin((1 - f) * ang)).add(B.clone().multiplyScalar(Math.sin(f * ang))).divideScalar(Math.sin(ang));
    v.multiplyScalar(R * (1 + 0.11 * ang * Math.sin(f * Math.PI)));
    put(b, i, v.x, v.y, v.z, ramp([[1, 0.95, 0.75], [1, 0.62, 0.3], [1, 0.25, 0.32]], f), 0.5 + rand() * 0.5);
  }
  const hubN = i + Math.floor(N * 0.06);
  const hub = ll(...dxb, R * 1.01);
  for (; i < hubN; i++) put(b, i, hub[0] + gauss() * 0.012, hub[1] + gauss() * 0.012, hub[2] + gauss() * 0.012, [1, 0.9, 0.7], 0.9 + rand());
  for (; i < N; i++) put(b, i, ...ll(Math.asin(2 * rand() - 1) * (180 / Math.PI), rand() * 360, R), scale(grid, 0.6), 0.3 + rand() * 0.4);
  // Start with Dubai facing the viewer.
  return { ...b, aspect: 1, fit: 0.82, spin: 0.1, spin0: -Math.PI / 2 - (55.36 * Math.PI) / 180 + 0.5, tilt: 0.38, mouse: 0.2, opacity: 0.95 };
}

function wavesShape(N) {
  const b = buffers(N);
  const cols = Math.ceil(Math.sqrt(N * 2.4));
  for (let i = 0; i < N; i++) {
    const x = ((i % cols) / cols) * 2 - 1;
    const z = Math.floor(i / cols) / (N / cols) - 0.5;
    put(b, i, x, 0, z, scale(ramp([VIOLET, CYAN, PINK], (x + 1) / 2), 0.7), 0.5 + rand() * 0.4);
  }
  return { ...b, aspect: 2.1, fit: 0.95, spin: 0, tilt: 0.5, mouse: 0.1, opacity: 0.5, kind: KIND.waves };
}

function dustShape(N) {
  const b = buffers(N);
  for (let i = 0; i < N; i++) {
    put(b, i, (rand() * 2 - 1) * 1.25, (rand() * 2 - 1) * 0.55, (rand() * 2 - 1) * 0.5, scale(ramp([CYAN, VIOLET, WARM], rand()), 0.3 + rand() * 0.5), 0.4 + rand() * rand() * 1.8);
  }
  return { ...b, aspect: 2.5, fit: 1, spin: 0.02, tilt: 0, mouse: 0.1, opacity: 0.6, kind: KIND.drift };
}

function portalShape(N) {
  const b = buffers(N);
  for (let i = 0; i < N; i++) {
    if (i < N * 0.52) {
      const a = rand() * TAU;
      const R = 0.42 + gauss() * 0.022;
      put(b, i, Math.cos(a) * R, gauss() * 0.022, Math.sin(a) * R, mix(ramp([VIOLET, CYAN, PINK, VIOLET], a / TAU), WHITE, rand() * 0.3), 0.6 + rand() * 0.9);
    } else if (i < N * 0.84) {
      const r = Math.pow(rand(), 0.55) * 0.4;
      const a = -r * 11 + ((i % 4) * TAU) / 4 + gauss() * 0.12;
      put(b, i, Math.cos(a) * r, gauss() * 0.01, Math.sin(a) * r, scale(mix(CYAN, WHITE, 1 - r / 0.4), 0.35 + 0.5 * (1 - r / 0.4)), 0.4 + rand() * 0.6);
    } else {
      const a = rand() * TAU;
      const R = 0.5 + rand() * 0.28;
      put(b, i, Math.cos(a) * R, gauss() * 0.05, Math.sin(a) * R, scale(VIOLET, 0.35), 0.3 + rand() * 0.5);
    }
  }
  return { ...b, aspect: 1, fit: 0.95, spin: -0.35, tilt: 1.32, mouse: 0.15, opacity: 0.9 };
}

/* ------------------------------------------------------------------ */

const VERT = /* glsl */ `
attribute vec3 aFrom;
attribute vec3 aColFrom;
attribute vec3 aColTo;
attribute vec2 aSize;
attribute float aSeed;
uniform float uTime;
uniform float uProg;
uniform float uPR;
uniform float uSize;
uniform float uBurst;
uniform vec4 uXfA;   // centre x, centre y, scale
uniform vec3 uRotA;  // rotY, rotX, animation kind
uniform vec4 uXfB;
uniform vec3 uRotB;
uniform vec3 uMouse; // x, y, strength
uniform float uMouseR;
uniform vec4 uPulse; // x, y, age, strength
varying vec3 vColor;
varying float vAlpha;

vec3 animate(vec3 p, float kind) {
  if (kind > 0.5 && kind < 1.5) {
    p.y = 0.07 * sin(p.x * 5.0 + uTime * 1.1) + 0.05 * sin(p.z * 9.0 + uTime * 0.8) + 0.03 * sin((p.x + p.z) * 13.0 - uTime * 1.6);
  } else if (kind > 1.5) {
    p.x += sin(uTime * 0.25 + aSeed * 40.0) * 0.03;
    p.y += cos(uTime * 0.2 + aSeed * 52.0) * 0.03;
  }
  return p;
}
vec3 place(vec3 p, vec4 xf, vec3 rot) {
  p = animate(p, rot.z);
  float c = cos(rot.x), s = sin(rot.x);
  p = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  c = cos(rot.y); s = sin(rot.y);
  p = vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c);
  return vec3(xf.xy, 0.0) + p * xf.z;
}
void main() {
  float delay = fract(aSeed * 7.31) * 0.55;
  float t = clamp((uProg - delay) / 1.5, 0.0, 1.0);
  float e = t < 0.5 ? 4.0 * t * t * t : 1.0 - pow(-2.0 * t + 2.0, 3.0) * 0.5;
  vec3 a = place(aFrom, uXfA, uRotA);
  vec3 b = place(position, uXfB, uRotB);
  vec3 dir = normalize(vec3(fract(aSeed * 91.7) - 0.5, fract(aSeed * 47.3) - 0.5, fract(aSeed * 13.1) - 0.5) + 1e-4);
  vec3 p = mix(a, b, e) + dir * sin(3.14159 * e) * uBurst * (0.4 + fract(aSeed * 3.7));
  p.xy += 0.01 * uXfB.z * vec2(sin(uTime * 0.9 + aSeed * 60.0), cos(uTime * 0.7 + aSeed * 80.0));

  vec2 d = p.xy - uMouse.xy;
  float dl = length(d) + 1e-4;
  float m = uMouse.z * pow(max(0.0, 1.0 - dl / uMouseR), 2.0);
  p.xy += d / dl * m * uMouseR * 0.5;
  p.z += m * 0.8;

  vec2 pd = p.xy - uPulse.xy;
  float pr = length(pd) + 1e-4;
  float amp = uPulse.w * exp(-abs(pr - uPulse.z * 7.0) * 2.5) * exp(-uPulse.z * 1.4);
  p.xy += pd / pr * amp * 0.6;
  p.z += amp;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float tw = 0.72 + 0.28 * sin(uTime * 1.7 + aSeed * 61.0);
  vColor = mix(aColFrom, aColTo, e) * (1.0 + m * 1.5);
  vAlpha = tw;
  gl_PointSize = mix(aSize.x, aSize.y, e) * uSize * uPR / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;

const FRAG = /* glsl */ `
uniform float uOpacity;
varying vec3 vColor;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = pow(1.0 - d * 2.0, 1.5);
  gl_FragColor = vec4(vColor * a * vAlpha * uOpacity, 1.0);
}`;

const STAR_VERT = /* glsl */ `
attribute vec3 aColTo;
attribute float aSeed;
uniform float uTime;
uniform float uPR;
varying vec3 vColor;
varying float vAlpha;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vColor = aColTo;
  vAlpha = 0.6 + 0.4 * sin(uTime * 1.3 + aSeed * 50.0);
  gl_PointSize = (1.0 + aSeed * 2.5) * uPR;
  gl_Position = projectionMatrix * mv;
}`;

export class World {
  constructor(canvas, { reducedMotion = false } = {}) {
    const small = matchMedia("(max-width: 760px)").matches || (navigator.hardwareConcurrency || 8) <= 4;
    this.N = small ? 7000 : 14000;
    this.reduced = reducedMotion;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
    this.pr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.25);
    this.renderer.setPixelRatio(this.pr);
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.fov = 35;
    this.camZ = 10;
    this.camera = new THREE.PerspectiveCamera(this.fov, 1, 0.1, 100);
    this.camera.position.z = this.camZ;

    const N = this.N;
    const geo = new THREE.BufferGeometry();
    const attr = (name, size) => {
      const a = new THREE.BufferAttribute(new Float32Array(N * size), size);
      geo.setAttribute(name, a);
      return a;
    };
    this.aTo = attr("position", 3);
    this.aFrom = attr("aFrom", 3);
    this.aColFrom = attr("aColFrom", 3);
    this.aColTo = attr("aColTo", 3);
    this.aSize = attr("aSize", 2);
    const seed = attr("aSeed", 1);
    for (let i = 0; i < N; i++) seed.array[i] = rand();

    // Start scattered so the first shape assembles out of a cloud.
    const scatter = buffers(N);
    for (let i = 0; i < N; i++) {
      const r = 0.8 + rand() * 0.8;
      const a = rand() * TAU;
      const y = rand() * 2 - 1;
      const q = Math.sqrt(1 - y * y);
      put(scatter, i, Math.cos(a) * q * r * 1.6, y * r, Math.sin(a) * q * r - 0.5, scale(VIOLET, 0.25), 0.4);
    }
    this.scatter = { ...scatter, aspect: 1, fit: 1, spin: 0, tilt: 0, mouse: 0, opacity: 0.5 };
    this.aTo.array.set(scatter.pos);
    this.aColTo.array.set(scatter.col);
    for (let i = 0; i < N; i++) this.aSize.array[i * 2 + 1] = scatter.size[i];

    const v4 = () => new THREE.Vector4(0, 0, 1, 0);
    const v3 = () => new THREE.Vector3(0, 0, 0);
    this.uniforms = {
      uTime: { value: 0 },
      uProg: { value: 10 },
      uPR: { value: this.pr },
      uSize: { value: 24 },
      uBurst: { value: 0 },
      uOpacity: { value: 0 },
      uXfA: { value: v4() },
      uRotA: { value: v3() },
      uXfB: { value: v4() },
      uRotB: { value: v3() },
      uMouse: { value: v3() },
      uMouseR: { value: 0.6 },
      uPulse: { value: new THREE.Vector4(0, 0, 10, 0) },
    };
    this.points = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.points.frustumCulled = false;
    this.scene.add(this.points);
    this.scene.add((this.stars = this.makeStars(small ? 500 : 1000)));

    this.shapes = { scatter: this.scatter };
    this.spin = { scatter: 0 };
    this.current = "scatter";
    this.currentStage = null;
    this.prev = "scatter";
    this.prevStage = null;
    this.mouse = { x: 0, y: 0, sx: 0, sy: 0, px: 0, py: 0, wx: 0, wy: 0, on: 0, target: 0 };
    this.onShape = null;

    this.resize();
    addEventListener("resize", () => this.resize());
    addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType !== "mouse") return;
        this.mouse.x = (e.clientX / innerWidth) * 2 - 1;
        this.mouse.y = (e.clientY / innerHeight) * 2 - 1;
        this.mouse.px = e.clientX;
        this.mouse.py = e.clientY;
        this.mouse.target = 1;
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", () => (this.mouse.target = 0));
    addEventListener("pointerdown", (e) => {
      if (this.reduced || e.target.closest("a, button, input, textarea, select, [data-no-pulse]")) return;
      const [x, y] = this.toWorld(e.clientX, e.clientY);
      this.uniforms.uPulse.value.set(x, y, 0, 1);
    });
  }

  makeStars(n) {
    const pos = new Float32Array(n * 3);
    const col = new Float32Array(n * 3);
    const seed = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      pos.set([(rand() * 2 - 1) * 34, (rand() * 2 - 1) * 22, -8 - rand() * 30], i * 3);
      col.set(scale(mix([0.55, 0.65, 1], [0.8, 0.7, 1], rand()), 0.25 + rand() * 0.45), i * 3);
      seed[i] = rand() * rand();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("aColTo", new THREE.BufferAttribute(col, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
    const pts = new THREE.Points(
      geo,
      new THREE.ShaderMaterial({
        vertexShader: STAR_VERT,
        fragmentShader: FRAG,
        uniforms: { uTime: this.uniforms.uTime, uPR: this.uniforms.uPR, uOpacity: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    pts.frustumCulled = false;
    return pts;
  }

  build({ domains }) {
    const N = this.N;
    const makers = { memory: lemniscateShape, trust: latticeShape, engineering: modulesShape };
    const tasks = {
      halo: () => haloShape(N),
      galaxy: () => galaxyShape(N),
      network: () => networkShape(N),
      globe: () => globeShape(N),
      waves: () => wavesShape(N),
      dust: () => dustShape(N),
      portal: () => portalShape(N),
    };
    domains.forEach((d, i) => {
      const make = makers[d.id] || [lemniscateShape, latticeShape, modulesShape][i % 3];
      tasks[d.id] = () => make(N, d.color || "#5ef2ff");
    });
    for (const [k, f] of Object.entries(tasks)) {
      this.shapes[k] = f();
      this.spin[k] = this.shapes[k].spin0 || 0;
    }
  }

  setShape(name, { stage = null, opacity = 1 } = {}) {
    const next = this.shapes[name];
    if (!next) return;
    this.sectionOpacity = opacity;
    if (name === this.current) {
      this.currentStage = stage;
      return;
    }
    const from = this.shapes[this.current];
    const N = this.N;
    this.aFrom.array.set(from.pos);
    this.aColFrom.array.set(from.col);
    this.aTo.array.set(next.pos);
    this.aColTo.array.set(next.col);
    const s = this.aSize.array;
    for (let i = 0; i < N; i++) {
      s[i * 2] = from.size[i];
      s[i * 2 + 1] = next.size[i];
    }
    for (const a of [this.aFrom, this.aColFrom, this.aTo, this.aColTo, this.aSize]) a.needsUpdate = true;
    this.prev = this.current;
    this.prevStage = this.currentStage;
    this.current = name;
    this.currentStage = stage;
    this.uniforms.uProg.value = this.reduced ? 10 : 0;
    this.onShape?.(name);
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
    this.uniforms.uSize.value = 26 * clamp(this.vh / 900, 0.7, 1.3);
    this.uniforms.uMouseR.value = this.visH * 0.1;
  }

  /** Write a shape's on-screen placement into a transform/rotation uniform pair. */
  place(name, el, xf, rot, mx, my, t) {
    const sh = this.shapes[name];
    const r = el ? el.getBoundingClientRect() : { left: 0, top: 0, width: this.vw, height: this.vh };
    const sH = (r.height / this.vh) * this.visH;
    const sW = (r.width / this.vw) * this.visW;
    xf.set(
      ((r.left + r.width / 2) / this.vw - 0.5) * this.visW,
      -((r.top + r.height / 2) / this.vh - 0.5) * this.visH,
      Math.min(sH * sh.fit, (sW * sh.fit) / sh.aspect),
      0,
    );
    const rock = sh.rock && !this.reduced ? Math.sin(t * 0.35) * sh.rock : 0;
    rot.set(this.spin[name] + rock + mx * sh.mouse, sh.tilt + my * sh.mouse * 0.45, sh.kind || 0);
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
    u.uProg.value += dt;
    const k = Math.min(1, dt * 4);
    const m = this.mouse;
    m.sx += (m.x - m.sx) * k;
    m.sy += (m.y - m.sy) * k;
    m.on += (m.target * (this.reduced ? 0 : 1) - m.on) * k;
    const [wx, wy] = this.toWorld(m.px, m.py);
    m.wx += (wx - m.wx) * Math.min(1, dt * 10);
    m.wy += (wy - m.wy) * Math.min(1, dt * 10);
    u.uMouse.value.set(m.wx, m.wy, m.on);
    u.uPulse.value.z += dt;

    if (!this.reduced) this.spin[this.current] += this.shapes[this.current].spin * dt;
    this.place(this.prev, this.prevStage, u.uXfA.value, u.uRotA.value, m.sx, m.sy, t);
    this.place(this.current, this.currentStage, u.uXfB.value, u.uRotB.value, m.sx, m.sy, t);
    u.uBurst.value = this.reduced ? 0 : u.uXfB.value.z * 0.35;

    const target = this.shapes[this.current].opacity * (this.sectionOpacity ?? 1);
    u.uOpacity.value += (target - u.uOpacity.value) * Math.min(1, dt * 2.5);

    this.stars.rotation.y = m.sx * 0.04 + t * 0.004;
    this.stars.rotation.x = m.sy * 0.03;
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
