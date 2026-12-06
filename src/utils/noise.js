// Deterministic PRNG & smooth 2D/3D procedural noise utilities for botanical modeling

export function createSeededRandom(seed = 1337) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function smootherstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

// Fast deterministic 2D hash
function hash2D(ix, iy, seed = 0) {
  let h = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Smooth 2D value noise in [-1, 1]
export function noise2D(x, y, seed = 0) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;

  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);

  const a = hash2D(ix, iy, seed);
  const b = hash2D(ix + 1, iy, seed);
  const c = hash2D(ix, iy + 1, seed);
  const d = hash2D(ix + 1, iy + 1, seed);

  const val = a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  return val * 2 - 1;
}

// Fractional Brownian Motion in [-1, 1]
export function fbm2D(x, y, octaves = 4, lacunarity = 2.05, gain = 0.5, seed = 0) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1.0;
  let norm = 0;

  for (let i = 0; i < octaves; i++) {
    sum += amp * noise2D(x * freq, y * freq, seed + i * 31);
    norm += amp;
    freq *= lacunarity;
    amp *= gain;
  }
  return sum / (norm || 1);
}

// Ridged multifractal helper for delicate organic botanical veins
export function ridgedVeins2D(x, y, seed = 0) {
  const n1 = 1.0 - Math.abs(noise2D(x, y, seed));
  const n2 = 1.0 - Math.abs(noise2D(x * 2.15 + n1 * 0.45, y * 2.15, seed + 17));
  return Math.pow(n1, 3.0) * 0.65 + Math.pow(n2, 4.0) * 0.35;
}
