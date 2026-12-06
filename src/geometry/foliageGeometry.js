import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp, createSeededRandom, lerp, smoothstep } from '../utils/noise';

/**
 * Builds a single serrated, veined, 3D arched rose leaflet.
 * Origin is at the leaflet base (v = 0), extending along +Z (length) with width along X and arch along Y.
 */
export function buildRoseLeafletGeometry({
  length = 0.62,
  width = 0.36,
  arch = 0.12,
  vFold = 0.048,
  twist = 0.08,
  teethCount = 13,
  uSegs = 22,
  vSegs = 32,
} = {}) {
  const cols = uSegs + 1;
  const rows = vSegs + 1;
  const count = cols * rows;

  const positions = new Float32Array(count * 3);
  const uvs = new Float32Array(count * 2);
  const indices = [];

  for (let iu = 0; iu <= uSegs; iu++) {
    const uNorm = iu / uSegs; // 0..1 (0.5 = midrib)
    const u = uNorm * 2.0 - 1.0; // -1..1
    const absU = Math.abs(u);

    for (let iv = 0; iv <= vSegs; iv++) {
      const v = iv / vSegs; // 0 = base, 1 = acute apex

      // Ovate-acuminate rose leaflet outline (widest around v = 0.38..0.44, tapering to sharp apex)
      const baseRound = Math.sin(Math.pow(v, 0.62) * Math.PI);
      const apexTaper = 1.0 - 0.18 * smoothstep(0.55, 1.0, v);
      let halfW = (width * 0.5) * Math.pow(Math.max(0, baseRound), 0.82) * apexTaper;

      // Forward-pointing botanical serrations (saw-toothed margin) along outer perimeter
      const serrationZone = smoothstep(0.10, 0.22, v) * (1.0 - smoothstep(0.90, 0.99, v));
      const toothCoord = v * teethCount;
      const frac = toothCoord - Math.floor(toothCoord);
      // Asymmetric sawtooth: gradual ramp toward leaf tip, crisp notch inward
      const saw = frac < 0.76 ? frac / 0.76 : (1.0 - frac) / 0.24;
      const toothOffset = (saw - 0.35) * 0.095 * (width * 0.5) * serrationZone * Math.pow(absU, 2.2);

      halfW += toothOffset;

      // Slight forward sweep of teeth near margin
      const zSweep = saw * 0.012 * length * serrationZone * Math.pow(absU, 3.0);

      const x = u * halfW;
      const z = v * length + zSweep;

      // 3D natural leaf posture:
      // 1) Upward dihedral V-fold from central midrib
      const foldY = Math.pow(absU, 1.32) * vFold * Math.sin(v * Math.PI * 0.92);
      // 2) Graceful gravity arch from base to tip
      const archY = -Math.pow(v, 1.85) * arch + Math.sin(v * Math.PI * 0.6) * arch * 0.22;
      // 3) Subtle bullate puffing between lateral pinnate veins
      const veinCoord = (v - Math.pow(absU, 1.32) * 0.25) * 8.5;
      const bullateY = (0.5 - 0.5 * Math.cos(veinCoord * Math.PI * 2.0)) * 0.009 * smoothstep(0.08, 0.7, absU) * Math.sin(v * Math.PI);
      // 4) Gentle organic torsion
      const twistY = u * halfW * twist * v;

      const y = foldY + archY + bullateY + twistY;

      const idx = iu * rows + iv;
      positions[idx * 3] = x;
      positions[idx * 3 + 1] = y;
      positions[idx * 3 + 2] = z;

      uvs[idx * 2] = uNorm;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * rows + iv;
      const b = (iu + 1) * rows + iv;
      const c = (iu + 1) * rows + (iv + 1);
      const d = iu * rows + (iv + 1);
      // +Y is upper glossy adaxial leaf face
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a tapered tubular stem or rachis along a 3D CatmullRomCurve3 with parallel-transport frames.
 */
export function buildTaperedTubeGeometry(curve, {
  radiusStart = 0.065,
  radiusEnd = 0.042,
  tubularSegments = 48,
  radialSegments = 14,
} = {}) {
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const cols = radialSegments + 1;
  const rows = tubularSegments + 1;

  const positions = new Float32Array(cols * rows * 3);
  const normals = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  const vertex = new THREE.Vector3();
  const normal = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const v = i / tubularSegments;
    const P = curve.getPointAt(v);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Slight natural swell right at upper receptacle attachment (v > 0.94)
    const tipSwell = smoothstep(0.93, 1.0, v) * 0.012;
    const r = lerp(radiusStart, radiusEnd, Math.pow(v, 0.85)) + tipSwell;

    for (let j = 0; j <= radialSegments; j++) {
      const u = j / radialSegments;
      const theta = u * Math.PI * 2.0;
      const sin = Math.sin(theta);
      const cos = -Math.cos(theta);

      normal.x = cos * N.x + sin * B.x;
      normal.y = cos * N.y + sin * B.y;
      normal.z = cos * N.z + sin * B.z;
      normal.normalize();

      vertex.x = P.x + r * normal.x;
      vertex.y = P.y + r * normal.y;
      vertex.z = P.z + r * normal.z;

      const idx = i * cols + j;
      positions[idx * 3] = vertex.x;
      positions[idx * 3 + 1] = vertex.y;
      positions[idx * 3 + 2] = vertex.z;

      normals[idx * 3] = normal.x;
      normals[idx * 3 + 1] = normal.y;
      normals[idx * 3 + 2] = normal.z;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = v;
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * cols + j;
      const b = (i + 1) * cols + j;
      const c = (i + 1) * cols + (j + 1);
      const d = i * cols + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return { geometry: geo, frames };
}

/**
 * Builds a single realistic recurved shark-fin rose thorn (prickle / aculeus)
 * oriented with base at origin, pointing outward along +Z and hooking downward along -Y.
 */
export function buildHookedThornGeometry({
  length = 0.095,
  baseHeight = 0.078,
  baseWidth = 0.028,
  hookDrop = 0.048,
} = {}) {
  const sSegs = 12;
  const rSegs = 10;
  const cols = rSegs + 1;
  const rows = sSegs + 1;

  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices = [];

  const baseCol = new THREE.Color('#4f7330'); // Blends with green cane
  const midCol = new THREE.Color('#9c5d43');  // Warm amber-rose
  const tipCol = new THREE.Color('#733325');  // Sharp woody ruby-brown tip
  const tmpCol = new THREE.Color();

  for (let is = 0; is <= sSegs; is++) {
    const s = is / sSegs; // 0 = flush stem base, 1 = sharp hooked tip

    // Centerline arcs outward (+Z) and hooks downward (-Y)
    const cz = length * Math.pow(s, 0.78);
    const cy = -hookDrop * Math.pow(s, 1.95);

    // Flared decurrent oval cross-section: tall & narrow at stem base, tapering to needle point
    const ry = (baseHeight * 0.5) * Math.pow(1.0 - s, 1.35);
    const rx = (baseWidth * 0.5) * Math.pow(1.0 - s, 1.05);

    if (s < 0.5) {
      tmpCol.copy(baseCol).lerp(midCol, s * 2.0);
    } else {
      tmpCol.copy(midCol).lerp(tipCol, (s - 0.5) * 2.0);
    }

    for (let ir = 0; ir <= rSegs; ir++) {
      const u = ir / rSegs;
      const theta = u * Math.PI * 2.0;

      const lx = Math.cos(theta) * rx;
      const ly = Math.sin(theta) * ry;

      const idx = is * cols + ir;
      positions[idx * 3] = lx;
      positions[idx * 3 + 1] = cy + ly;
      positions[idx * 3 + 2] = cz - 0.008 * (1.0 - s); // Slightly embedded into stem bark so zero gap

      colors[idx * 3] = tmpCol.r;
      colors[idx * 3 + 1] = tmpCol.g;
      colors[idx * 3 + 2] = tmpCol.b;

      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = s;
    }
  }

  for (let is = 0; is < sSegs; is++) {
    for (let ir = 0; ir < rSegs; ir++) {
      const a = is * cols + ir;
      const b = (is + 1) * cols + ir;
      const c = (is + 1) * cols + (ir + 1);
      const d = is * cols + (ir + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Places multiple recurved rose thorns spirally along a stem curve and merges them.
 */
export function buildStemThornsGeometry(curve, {
  radiusStart = 0.065,
  radiusEnd = 0.042,
  thornCount = 9,
  tMin = 0.06,
  tMax = 0.84,
  thornScale = 1.0,
  seed = 303,
} = {}) {
  if (thornCount <= 0) return null;
  const rand = createSeededRandom(seed);
  const thornGeos = [];

  const upFallback = new THREE.Vector3(0, 0, 1);
  const tangent = new THREE.Vector3();
  const normal = new THREE.Vector3();
  const binormal = new THREE.Vector3();
  const radialDir = new THREE.Vector3();
  const basisMat = new THREE.Matrix4();

  for (let i = 0; i < thornCount; i++) {
    const frac = (i + 0.35 + (rand() - 0.5) * 0.4) / thornCount;
    const t = clamp(lerp(tMin, tMax, frac), 0.02, 0.92);

    const pos = curve.getPointAt(t);
    curve.getTangentAt(t, tangent).normalize();

    // Construct stable radial frame around stem tangent
    normal.crossVectors(tangent, upFallback);
    if (normal.lengthSq() < 0.001) {
      normal.set(1, 0, 0);
    }
    normal.normalize();
    binormal.crossVectors(tangent, normal).normalize();

    const angle = i * GOLDEN_THORN_ANGLE + (rand() - 0.5) * 0.55;
    radialDir
      .copy(normal)
      .multiplyScalar(Math.cos(angle))
      .addScaledVector(binormal, Math.sin(angle))
      .normalize();

    const stemRadius = lerp(radiusStart, radiusEnd, Math.pow(t, 0.85));
    const sizeVar = (0.82 + rand() * 0.36) * thornScale * (1.1 - 0.35 * t);

    const singleThorn = buildHookedThornGeometry({
      length: 0.095 * sizeVar,
      baseHeight: 0.078 * sizeVar,
      baseWidth: 0.028 * sizeVar,
      hookDrop: 0.046 * sizeVar,
    });

    // Orient thorn: local +Z = radialDir (outward), local +Y = tangent (upward along stem, so -Y hooks downward!)
    const sideAxis = new THREE.Vector3().crossVectors(tangent, radialDir).normalize();
    const attachPos = pos.clone().addScaledVector(radialDir, stemRadius);

    basisMat.makeBasis(sideAxis, tangent, radialDir);
    basisMat.setPosition(attachPos);
    singleThorn.applyMatrix4(basisMat);

    thornGeos.push(singleThorn);
  }

  const merged = mergeGeometries(thornGeos, false);
  thornGeos.forEach((g) => g.dispose());
  return merged;
}

const GOLDEN_THORN_ANGLE = 2.3999632;

/**
 * Builds a complete odd-pinnate Compound Rose Leaf (3 or 5 serrated veined leaflets + arched central rachis + stipules).
 * Local origin is at the stem node attachment, extending outward along +Z and arching naturally along -Y.
 */
export function buildCompoundLeafGeometry({
  leafletCount = 5, // 5 for mature rose leaves, 3 for upper sub-floral leaves
  scale = 1.0,
  arch = 0.24,
  seed = 404,
} = {}) {
  const rand = createSeededRandom(seed);
  const rachisLen = (leafletCount === 5 ? 1.15 : 0.78) * scale;

  // Central arching rachis/petiole curve
  const rachisCurve = new THREE.CubicBezierCurve3(
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.08 * scale, rachisLen * 0.35),
    new THREE.Vector3(0, -arch * 0.35 * scale, rachisLen * 0.72),
    new THREE.Vector3(0, -arch * scale, rachisLen)
  );

  const rachisParts = [];
  const { geometry: mainRachis } = buildTaperedTubeGeometry(rachisCurve, {
    radiusStart: 0.022 * scale,
    radiusEnd: 0.009 * scale,
    tubularSegments: 20,
    radialSegments: 8,
  });
  rachisParts.push(mainRachis);

  // Two small winged stipules clasping base of petiole (authentic Rosa detail!)
  for (const side of [-1, 1]) {
    const stipule = buildRoseLeafletGeometry({
      length: 0.16 * scale,
      width: 0.055 * scale,
      arch: 0.02 * scale,
      vFold: 0.01 * scale,
      twist: 0.0,
      teethCount: 5,
      uSegs: 6,
      vSegs: 10,
    });
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(-0.18, side * 0.42, side * -0.35, 'YXZ')
    );
    m.compose(new THREE.Vector3(side * 0.014 * scale, 0.006 * scale, 0.01 * scale), q, new THREE.Vector3(1, 1, 1));
    stipule.applyMatrix4(m);
    rachisParts.push(stipule);
  }

  const leafletParts = [];

  // 1. Terminal leaflet at tip of rachis (t = 1.0), largest of the compound leaf
  {
    const tipPos = rachisCurve.getPointAt(0.98);
    const tipTan = rachisCurve.getTangentAt(0.98).normalize();
    const pitchDown = Math.asin(clamp(-tipTan.y, -1, 1));

    const terminal = buildRoseLeafletGeometry({
      length: 0.68 * scale * (0.95 + rand() * 0.1),
      width: 0.41 * scale * (0.95 + rand() * 0.1),
      arch: 0.14 * scale,
      vFold: 0.052 * scale,
      twist: (rand() - 0.5) * 0.14,
      teethCount: 15,
    });

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(pitchDown + 0.08, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.1, 'YXZ')
    );
    m.compose(tipPos, q, new THREE.Vector3(1, 1, 1));
    terminal.applyMatrix4(m);
    leafletParts.push(terminal);
  }

  // 2. Lateral leaflet pairs along rachis
  const pairPositions = leafletCount >= 5 ? [0.66, 0.34] : [0.56];
  pairPositions.forEach((tNode, pairIdx) => {
    const nodePos = rachisCurve.getPointAt(tNode);
    const nodeTan = rachisCurve.getTangentAt(tNode).normalize();
    const pitchBase = Math.asin(clamp(-nodeTan.y, -1, 1));
    const sizeFactor = pairIdx === 0 ? 0.84 : 0.66;

    for (const side of [-1, 1]) {
      const leaflet = buildRoseLeafletGeometry({
        length: 0.64 * sizeFactor * scale * (0.94 + rand() * 0.12),
        width: 0.39 * sizeFactor * scale * (0.94 + rand() * 0.12),
        arch: 0.12 * sizeFactor * scale,
        vFold: 0.045 * sizeFactor * scale,
        twist: side * (0.06 + rand() * 0.08),
        teethCount: pairIdx === 0 ? 13 : 11,
      });

      // Angle lateral leaflets outward (~52–64 deg) and slightly forward toward leaf tip
      const yaw = side * (pairIdx === 0 ? 1.02 : 1.18) + (rand() - 0.5) * 0.08;
      const pitch = pitchBase + 0.12 + rand() * 0.08;
      const roll = side * -0.16 + (rand() - 0.5) * 0.1;

      const offsetPos = nodePos.clone().add(new THREE.Vector3(side * 0.018 * scale, 0.004 * scale, 0));
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'YXZ'));
      m.compose(offsetPos, q, new THREE.Vector3(1, 1, 1));
      leaflet.applyMatrix4(m);
      leafletParts.push(leaflet);
    }
  });

  const leafletsGeometry = mergeGeometries(leafletParts, false);
  const rachisGeometry = mergeGeometries(rachisParts, false);

  leafletParts.forEach((g) => g.dispose());
  rachisParts.forEach((g) => g.dispose());

  return { leafletsGeometry, rachisGeometry };
}
