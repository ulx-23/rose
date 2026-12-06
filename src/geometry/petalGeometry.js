import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, createSeededRandom, lerp, noise2D, smoothstep } from '../utils/noise';

const GOLDEN_ANGLE = 2.399963229728653; // ~137.50776 deg

/**
 * Generates a single high-resolution organic 3D rose petal positioned in flower space.
 * Produces a plump, deeply cupped goblet rose form with a dense swirling Fibonacci heart
 * and silky recurved outer petal lips.
 */
function buildSinglePetalGeometry({
  petalIndex,
  totalPetals,
  openness = 1.0,
  scale = 1.0,
  rand,
  uSegs = 26,
  vSegs = 28,
}) {
  const tRaw = petalIndex / Math.max(1, totalPetals - 1);
  // Nonlinear progression packs more petals into the lush swirling center heart
  const tCurved = Math.pow(tRaw, 1.28);
  const t = clamp(tCurved * (0.20 + 0.80 * openness), 0.0, 1.0);

  const azimuth = petalIndex * GOLDEN_ANGLE + (rand() - 0.5) * 0.06;
  const petalSeed = rand();
  const wavePhase1 = rand() * Math.PI * 2.0;
  const wavePhase2 = rand() * Math.PI * 2.0;
  const tiltJitter = (rand() - 0.5) * 0.038;
  const twistJitter = (rand() - 0.5) * 0.065 * (0.25 + 0.75 * t);

  // Base attachment along the floral receptacle / torus
  const rBase = (0.032 + 0.235 * Math.pow(tRaw, 1.15) * (0.45 + 0.55 * openness)) * scale;
  const yBase = lerp(0.15, -0.05, Math.pow(tRaw, 0.92)) * scale;

  // Petal dimensions: compact swirling heart -> plump deep mid bowls -> broad outer guard petals
  const guardTaper = 1.0 - 0.06 * smoothstep(0.86, 1.0, tRaw);
  const petalLength = lerp(0.58, 1.12, Math.pow(tRaw, 0.58)) * guardTaper * (0.72 + 0.28 * openness) * scale;
  const maxHalfWidth = lerp(0.24, 0.60, Math.pow(tRaw, 0.66)) * guardTaper * (0.68 + 0.32 * openness) * scale;

  const baseCupRadius = lerp(0.075, 0.96, Math.pow(t, 1.3)) * scale;

  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const vertexCount = cols * rows;

  const positions = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const layerAttr = new Float32Array(vertexCount);
  const seedAttr = new Float32Array(vertexCount);
  const cavityAttr = new Float32Array(vertexCount);

  const cosAz = Math.cos(azimuth);
  const sinAz = Math.sin(azimuth);

  for (let iu = 0; iu <= uSegs; iu++) {
    const uNorm = iu / uSegs;
    const u = uNorm * 2.0 - 1.0;
    const absU = Math.abs(u);

    // Smooth dome-rounded obovate rose petal silhouette (zero sharp corners or triangular notches)
    const cornerDrop = 0.37 * Math.pow(absU, 2.05);
    const subtleHeartDip = 0.012 * Math.exp(-Math.pow(u * 4.5, 2.0)) * smoothstep(0.45, 0.95, t);
    const colLength = petalLength * (1.0 - cornerDrop - subtleHeartDip);

    let curR = rBase;
    let curY = yBase;

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs;

      // Narrow basal claw swelling smoothly into a broad rounded rose petal blade
      const widthShape = 0.16 + 0.84 * Math.sin(Math.pow(v, 0.64) * Math.PI * 0.82);
      const halfW = maxHalfWidth * widthShape;

      // Goblet-cupped profile:
      // 1) Lower belly swells out from base
      const baseAngle = lerp(0.24, 1.15, Math.pow(t, 0.90)) + tiltJitter;
      // 2) Mid-blade curves strongly upward to form a plump vertical-walled rose cup
      const midAngle = lerp(-0.26, 0.58, Math.pow(t, 1.24)) + tiltJitter;
      // 3) Upper 25% of margin curls gracefully outward into a rolled velvet lip
      const tipReflex = lerp(-0.06, 1.70, Math.pow(t, 1.18));

      let alpha;
      if (v < 0.62) {
        const k = smoothstep(0.0, 0.62, v);
        alpha = lerp(baseAngle, midAngle, k);
      } else {
        const k = smoothstep(0.62, 1.0, v);
        alpha = lerp(midAngle, tipReflex, Math.pow(k, 1.45));
      }

      // Soft natural roll on upper lateral shoulders without sharp peaks
      const shoulderMask = smoothstep(0.64, 1.0, v) * Math.sin(absU * Math.PI * 0.85);
      const shoulderRoll = shoulderMask * lerp(0.04, 0.36, smoothstep(0.15, 0.95, t));

      // Gentle organic margin undulation
      const ruffleMask = smoothstep(0.54, 1.0, v) * (0.25 + 0.75 * absU) * smoothstep(0.10, 0.88, t);
      const ruffleWave =
        0.11 * Math.sin(u * Math.PI * 2.0 + wavePhase1) +
        0.055 * Math.cos(u * Math.PI * 3.8 + wavePhase2) +
        0.035 * noise2D(u * 3.0 + petalSeed * 10.0, v * 3.0, petalIndex);

      const totalAlpha = alpha + shoulderRoll + ruffleWave * ruffleMask;

      if (iv > 0) {
        const ds = colLength / vSegs;
        curR += Math.sin(totalAlpha) * ds;
        curY += Math.cos(totalAlpha) * ds;
      }

      // Cylindrical spiral wrap in heart -> lush concave bowl in outer whorls
      const safeR = Math.max(0.028 * scale, curR);
      const cupFlare = 1.0 + 0.55 * smoothstep(0.66, 1.0, v) * smoothstep(0.25, 1.0, t);
      const Rcup = Math.max(safeR * 1.02, lerp(safeR, baseCupRadius * cupFlare, smoothstep(0.10, 0.90, t)));

      const arcX = u * halfW;
      const psi = clamp(arcX / Rcup, -2.6, 2.6);

      // Imbricate overlap so inner spiral whorls nestle cleanly without colliding
      const imbricateTuck = u * 0.014 * scale * (1.0 - 0.45 * t) * Math.sin(v * Math.PI * 0.92);
      const twistY = u * halfW * twistJitter * smoothstep(0.2, 1.0, v);

      const radialPos = curR - Rcup * (1.0 - Math.cos(psi)) + imbricateTuck;
      const tangentPos = Rcup * Math.sin(psi);

      const wx = radialPos * cosAz - tangentPos * sinAz;
      const wz = radialPos * sinAz + tangentPos * cosAz;
      const wy = curY + twistY;

      const vIdx = iu * rows + iv;
      positions[vIdx * 3] = wx;
      positions[vIdx * 3 + 1] = wy;
      positions[vIdx * 3 + 2] = wz;

      uvs[vIdx * 2] = uNorm;
      uvs[vIdx * 2 + 1] = v;

      layerAttr[vIdx] = tRaw;
      seedAttr[vIdx] = petalSeed;

      const baseEnclosure = 1.0 - smoothstep(0.06, 0.80, v);
      const innerEnclosure = 1.0 - smoothstep(0.0, 0.84, t);
      cavityAttr[vIdx] = clamp(baseEnclosure * 0.65 + innerEnclosure * 0.45 - smoothstep(0.76, 1.0, v) * 0.35, 0.0, 1.0);
    }
  }

  const indices = [];
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * rows + iv;
      const b = (iu + 1) * rows + iv;
      const c = (iu + 1) * rows + (iv + 1);
      const d = iu * rows + (iv + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('aLayerFactor', new THREE.BufferAttribute(layerAttr, 1));
  geo.setAttribute('aPetalSeed', new THREE.BufferAttribute(seedAttr, 1));
  geo.setAttribute('aCavityFactor', new THREE.BufferAttribute(cavityAttr, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  return geo;
}

export function buildRoseBloomGeometry({
  petalCount = 60,
  openness = 1.0,
  scale = 1.0,
  seed = 101,
  detail = 'high',
} = {}) {
  const rand = createSeededRandom(seed);
  const uSegs = detail === 'high' ? 26 : 10;
  const vSegs = detail === 'high' ? 28 : 12;

  const petalGeos = [];
  for (let i = 0; i < petalCount; i++) {
    petalGeos.push(
      buildSinglePetalGeometry({
        petalIndex: i,
        totalPetals: petalCount,
        openness,
        scale,
        rand,
        uSegs,
        vSegs,
      })
    );
  }

  const merged = mergeGeometries(petalGeos, false);
  petalGeos.forEach((g) => g.dispose());
  return merged;
}

/**
 * Builds an authentic unopened / tightly furled conical-ovoid Rosebud (kuncup bunga mawar yang belum mekar).
 * Petals swell into a plump ovoid base and spiral inward to a closed pointed tip.
 */
export function buildClosedRoseBudGeometry({
  petalCount = 24,
  scale = 1.0,
  seed = 505,
  detail = 'high',
} = {}) {
  const rand = createSeededRandom(seed);
  const uSegs = detail === 'high' ? 20 : 8;
  const vSegs = detail === 'high' ? 24 : 10;
  const cols = uSegs + 1;
  const rows = vSegs + 1;

  const geos = [];

  for (let i = 0; i < petalCount; i++) {
    const t = i / Math.max(1, petalCount - 1); // 0 = innermost core, 1 = outer clasping bud petal
    const az = i * GOLDEN_ANGLE + (rand() - 0.5) * 0.05;
    const cosAz = Math.cos(az);
    const sinAz = Math.sin(az);
    const petalSeed = rand();

    const budHeight = lerp(0.56, 0.68, Math.sin(t * Math.PI * 0.75)) * scale;
    const maxR = lerp(0.055, 0.215, Math.pow(t, 0.72)) * scale;
    const angularWrap = lerp(2.6, 1.55, t); // Each petal wraps tightly around the ovoid bud cone

    const vertexCount = cols * rows;
    const positions = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);
    const layerAttr = new Float32Array(vertexCount);
    const seedAttr = new Float32Array(vertexCount);
    const cavityAttr = new Float32Array(vertexCount);

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2.0 - 1.0;
      const absU = Math.abs(u);

      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;

        // Ovoid teardrop profile: swells from receptacle base (v=0) to plump belly (v=0.38),
        // then tapers smoothly to a tightly furled spiral point at v=1.0!
        const bellyProfile = Math.sin(Math.pow(v, 0.68) * Math.PI);
        const baseR = lerp(0.035, 0.135, t) * scale * (1.0 - v);
        // Outermost 3 petals loosen by a tiny whisper right near the tip
        const outerTipLoosen = smoothstep(0.82, 1.0, t) * smoothstep(0.70, 1.0, v) * 0.038 * scale;

        const rBase = baseR + maxR * Math.pow(Math.max(0, bellyProfile), 0.78) + outerTipLoosen;
        const imbricate = u * 0.012 * scale * Math.sin(v * Math.PI);
        const r = Math.max(0.008 * scale, rBase + imbricate);

        // Spiral twist as petals rise toward the closed bud tip
        const spiralTwist = v * 0.65 * (1.0 - 0.35 * t);
        const widthTaper = Math.sin(Math.pow(v, 0.58) * Math.PI * 0.94);
        const dTheta = u * (angularWrap * 0.5) * widthTaper + spiralTwist;

        // Rounded upper margin drop toward lateral edges
        const yDrop = 0.16 * Math.pow(absU, 2.0) * smoothstep(0.3, 1.0, v) * budHeight;
        const y = (-0.03 * t * scale) + v * budHeight - yDrop;

        const theta = az + dTheta;
        const wx = r * Math.cos(theta);
        const wz = r * Math.sin(theta);

        const idx = iu * rows + iv;
        positions[idx * 3] = wx;
        positions[idx * 3 + 1] = y;
        positions[idx * 3 + 2] = wz;

        uvs[idx * 2] = uNorm;
        uvs[idx * 2 + 1] = v;

        layerAttr[idx] = t * 0.65; // Deeper rose-pink saturation on unopened bud
        seedAttr[idx] = petalSeed;
        cavityAttr[idx] = clamp((1.0 - v) * 0.55 + (1.0 - t) * 0.35, 0.0, 1.0);
      }
    }

    const indices = [];
    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * rows + iv;
        const b = (iu + 1) * rows + iv;
        const c = (iu + 1) * rows + (iv + 1);
        const d = iu * rows + (iv + 1);
        // On a closed bud, viewer sees the outer surface -> orient outward normals!
        indices.push(a, b, d, b, c, d);
      }
    }

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setAttribute('aLayerFactor', new THREE.BufferAttribute(layerAttr, 1));
    g.setAttribute('aPetalSeed', new THREE.BufferAttribute(seedAttr, 1));
    g.setAttribute('aCavityFactor', new THREE.BufferAttribute(cavityAttr, 1));
    g.setIndex(indices);
    g.computeVertexNormals();
    geos.push(g);
  }

  const merged = mergeGeometries(geos, false);
  geos.forEach((g) => g.dispose());
  return merged;
}

/**
 * Builds the green floral Receptacle (hypanthium/rose hip base) and 5 bearded Calyx Sepals.
 */
export function buildReceptacleAndSepalsGeometry({
  isBud = false,
  scale = 1.0,
  seed = 202,
} = {}) {
  const rand = createSeededRandom(seed);
  const parts = [];

  // 1. Smooth urn-shaped Receptacle (Hypanthium)
  const lathePoints = [];
  const profileSteps = 18;
  for (let i = 0; i <= profileSteps; i++) {
    const t = i / profileSteps;
    const y = lerp(-0.34, -0.02, t) * scale;
    const urnSwell = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88);
    const r = (0.050 + urnSwell * (isBud ? 0.120 : 0.150)) * scale;
    lathePoints.push(new THREE.Vector2(r, y));
  }
  const receptacleGeo = new THREE.LatheGeometry(lathePoints, 24);
  parts.push(receptacleGeo);

  // 2. Five pointed foliaceous Calyx Sepals with bearded lateral pinnae
  const sepalCount = 5;
  const uSegs = 12;
  const vSegs = 22;
  const rows = vSegs + 1;

  for (let s = 0; s < sepalCount; s++) {
    const az = (s / sepalCount) * Math.PI * 2.0 + (rand() - 0.5) * 0.12;
    const cosAz = Math.cos(az);
    const sinAz = Math.sin(az);

    const sepalLen = (isBud ? 0.72 : 0.62) * (0.94 + rand() * 0.14) * scale;
    const sepalHalfW = (isBud ? 0.115 : 0.125) * scale;
    const tipTwist = (rand() - 0.5) * 0.22;

    const pos = new Float32Array((uSegs + 1) * rows * 3);
    const uv = new Float32Array((uSegs + 1) * rows * 2);
    const idx = [];

    for (let iu = 0; iu <= uSegs; iu++) {
      const uNorm = iu / uSegs;
      const u = uNorm * 2.0 - 1.0;
      const absU = Math.abs(u);

      const posArr = pos;
      for (let iv = 0; iv <= vSegs; iv++) {
        const v = iv / vSegs;

        const baseTaper = Math.pow(1.0 - v, 0.76) * (0.76 + 0.24 * Math.sin(v * Math.PI));
        const beardTeeth =
          (s % 2 === 0 ? 1.0 : 0.45) *
          0.26 *
          Math.pow(Math.max(0, Math.sin(v * Math.PI * 5.0)), 6.0) *
          smoothstep(0.18, 0.35, v) *
          (1.0 - smoothstep(0.65, 0.85, v));
        const halfW = sepalHalfW * (baseTaper + beardTeeth);

        let rFinal, yFinal;
        if (isBud) {
          // Hugs cleanly OUTSIDE the ovoid closed rosebud contour (maxR ~0.265) so all 5 green bearded sepals clasp visibly!
          const belly = Math.sin(Math.pow(v, 0.68) * Math.PI);
          const budOuterSurface = (0.145 * (1.0 - v) + 0.222 * Math.pow(Math.max(0, belly), 0.78)) * scale;
          const tipFlare = smoothstep(0.68, 1.0, v) * 0.055 * scale * (0.65 + (s % 2) * 0.45);
          const cup = Math.pow(absU, 1.8) * 0.016 * scale * (1.0 - v * 0.7);
          rFinal = budOuterSurface + 0.016 * scale + tipFlare - cup;
          yFinal = (-0.04 + v * 0.72 * (0.94 + (s % 3) * 0.06)) * scale;
        } else {
          // Reflexes gracefully outward and downward beneath the open pink bloom
          let curR = 0.172 * scale;
          let curY = -0.04 * scale;
          for (let step = 1; step <= iv; step++) {
            const vs = step / vSegs;
            const alpha = lerp(1.18, 2.15, Math.pow(vs, 0.85)) + (s % 2) * 0.12;
            const ds = sepalLen / vSegs;
            curR += Math.sin(alpha) * ds;
            curY += Math.cos(alpha) * ds;
          }
          const cup = Math.pow(absU, 1.8) * 0.026 * scale * (1.0 - v * 0.6);
          rFinal = curR - cup;
          yFinal = curY;
        }

        const latX = u * halfW;
        const twistOffset = u * halfW * tipTwist * v;

        const wx = rFinal * cosAz - latX * sinAz;
        const wz = rFinal * sinAz + latX * cosAz;
        const wy = yFinal + twistOffset;

        const k = iu * rows + iv;
        posArr[k * 3] = wx;
        posArr[k * 3 + 1] = wy;
        posArr[k * 3 + 2] = wz;
        uv[k * 2] = uNorm;
        uv[k * 2 + 1] = v;
      }
    }

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * rows + iv;
        const b = (iu + 1) * rows + iv;
        const c = (iu + 1) * rows + (iv + 1);
        const d = iu * rows + (iv + 1);
        if (isBud) {
          idx.push(a, b, d, b, c, d);
        } else {
          idx.push(a, d, b, b, d, c);
        }
      }
    }

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    sGeo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    sGeo.setIndex(idx);
    sGeo.computeVertexNormals();
    parts.push(sGeo);
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((g) => g.dispose());
  return merged;
}
