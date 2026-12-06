import * as THREE from 'three';
import { clamp, fbm2D, noise2D, ridgedVeins2D, smoothstep } from './noise';

let cachedTextures = null;

function heightToNormalTexture(heightField, width, height, strength = 1.0, wrapS = THREE.ClampToEdgeWrapping, wrapT = THREE.ClampToEdgeWrapping) {
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const ym = Math.max(0, y - 1);
    const yp = Math.min(height - 1, y + 1);
    for (let x = 0; x < width; x++) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(width - 1, x + 1);

      const hL = heightField[y * width + xm];
      const hR = heightField[y * width + xp];
      const hD = heightField[ym * width + x];
      const hU = heightField[yp * width + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * width + x) * 4;
      data[idx] = Math.round((dx * invLen * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((dy * invLen * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = wrapS;
  tex.wrapT = wrapT;
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

function createPetalTextures() {
  const size = 512;
  const heightField = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const detailData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1); // 0 = base claw, 1 = top edge
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1); // 0..1 across width, 0.5 = center

      // Polar fan coordinates radiating from below base claw
      const dx = (u - 0.5) * 1.35;
      const dy = v + 0.18;
      const radius = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dx, dy);

      // Organic distortion for delicate branching petal veins
      const warp = fbm2D(angle * 8.0, radius * 5.5, 3, 2.0, 0.5, 101) * 0.085;
      const warpFine = noise2D(angle * 22.0, radius * 11.0, 202) * 0.035;

      // Primary & secondary fan veins
      const veinWave1 = Math.pow(0.5 + 0.5 * Math.cos((angle + warp) * 34.0), 6.0);
      const veinWave2 = Math.pow(0.5 + 0.5 * Math.cos((angle + warp * 0.7 + warpFine) * 76.0), 8.0);

      // Fade veins softly near extreme rim and very base
      const veinFade = smoothstep(0.02, 0.22, v) * (1.0 - smoothstep(0.82, 0.99, v) * 0.55);
      const veins = (veinWave1 * 0.65 + veinWave2 * 0.35) * veinFade;

      // Silky epidermal cell striations + conical papillae micro-velvet
      const striation = noise2D((angle + warp * 0.3) * 140.0, radius * 26.0, 303) * 0.5 + 0.5;
      const cellular = noise2D(u * 185.0, v * 185.0, 404) * 0.5 + 0.5;

      // Combined heightfield for subtle organic petal surface
      const h = veins * 0.42 + striation * 0.22 + cellular * 0.16;
      heightField[y * size + x] = h;

      // Velvety roughness: soft matte-silk across lamina, slightly silkier on fine veins
      const rough = clamp(0.66 - veins * 0.11 + (cellular - 0.5) * 0.08 - (1.0 - v) * 0.06, 0.42, 0.78);
      const rByte = Math.round(rough * 255);

      // Detail map: R = vein mask, G = subtle natural pigment variation, B = translucency/thinness
      const pigmentVar = clamp(0.5 + fbm2D(u * 4.5, v * 4.5, 3, 2.1, 0.5, 505) * 0.35 + veins * 0.18, 0, 1);
      const edgeDist = Math.abs(u - 0.5) * 2.0;
      const thinness = clamp(smoothstep(0.08, 0.85, v) * 0.75 + smoothstep(0.55, 1.0, edgeDist) * 0.25 - veins * 0.12, 0.08, 1.0);

      const idx = (y * size + x) * 4;
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;

      detailData[idx] = Math.round(clamp(veins, 0, 1) * 255);
      detailData[idx + 1] = Math.round(pigmentVar * 255);
      detailData[idx + 2] = Math.round(thinness * 255);
      detailData[idx + 3] = 255;
    }
  }

  const normalMap = heightToNormalTexture(heightField, size, size, 2.4);

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.generateMipmaps = true;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.needsUpdate = true;

  const detailMap = new THREE.DataTexture(detailData, size, size, THREE.RGBAFormat);
  detailMap.colorSpace = THREE.NoColorSpace;
  detailMap.generateMipmaps = true;
  detailMap.minFilter = THREE.LinearMipmapLinearFilter;
  detailMap.magFilter = THREE.LinearFilter;
  detailMap.needsUpdate = true;

  return { normalMap, roughnessMap, detailMap };
}

function createLeafTextures() {
  const size = 512;
  const heightField = new Float32Array(size * size);
  const colorData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    const v = y / (size - 1); // 0 = petiole base, 1 = apex tip
    for (let x = 0; x < size; x++) {
      const u = x / (size - 1); // 0.5 = central midrib
      const distMid = Math.abs(u - 0.5) * 2.0; // 0 at midrib, 1 at margin

      // Central midrib tapering toward leaf tip
      const midribWidth = (1.0 - v * 0.72) * 0.042 + 0.008;
      const midrib = Math.exp(-Math.pow(distMid / midribWidth, 2.0)) * (1.0 - smoothstep(0.93, 1.0, v));

      // Arcuate pinnate lateral veins curving upward toward serrated teeth
      const warp = fbm2D(u * 6.0, v * 6.0, 3, 2.0, 0.5, 701) * 0.028;
      const veinCoord = (v - Math.pow(distMid, 1.32) * 0.25 + warp) * 8.5;
      const lateralWave = Math.pow(0.5 + 0.5 * Math.cos(veinCoord * Math.PI * 2.0), 10.0);
      const lateralMask = smoothstep(0.02, 0.14, distMid) * (1.0 - smoothstep(0.84, 0.99, distMid));
      const lateralVeins = lateralWave * lateralMask * (1.0 - v * 0.25);

      // Fine reticulate venation network between lateral veins
      const reticulate = ridgedVeins2D(u * 18.0, v * 18.0, 808) * 0.35;

      // Upper leaf lamina puffs slightly between sunken veins (bullate rose leaf look!)
      const pillow = (1.0 - lateralWave) * 0.18 * smoothstep(0.05, 0.35, distMid);
      const microCuticle = noise2D(u * 120.0, v * 120.0, 909) * 0.04;

      // Depress veins slightly on upper surface while midrib has crisp relief
      const h = pillow - lateralVeins * 0.36 - reticulate * 0.14 + midrib * 0.45 + microCuticle;
      heightField[y * size + x] = h;

      // Natural rose foliage color: rich deep emerald/forest green with crisp lighter veins & subtle bronze margin
      const organicPatch = fbm2D(u * 3.8, v * 3.8, 3, 2.0, 0.5, 950);
      const veinHighlight = clamp(midrib * 0.85 + lateralVeins * 0.48 + reticulate * 0.16, 0, 1);
      const marginBronze = smoothstep(0.78, 0.99, distMid) * 0.65 + smoothstep(0.86, 1.0, v) * 0.35;

      let r = 20 + organicPatch * 7 + veinHighlight * 28 + marginBronze * 34;
      let g = 56 + organicPatch * 12 + veinHighlight * 38 - marginBronze * 6;
      let b = 18 + organicPatch * 5 + veinHighlight * 12 + marginBronze * 5;

      const idx = (y * size + x) * 4;
      colorData[idx] = Math.round(clamp(r, 0, 255));
      colorData[idx + 1] = Math.round(clamp(g, 0, 255));
      colorData[idx + 2] = Math.round(clamp(b, 0, 255));
      colorData[idx + 3] = 255;

      // Waxy glossy rose leaf upper cuticle, slightly rougher on veins
      const rough = clamp(0.33 + veinHighlight * 0.18 + (microCuticle + 0.04) * 0.8 + organicPatch * 0.05, 0.24, 0.62);
      const rByte = Math.round(rough * 255);
      roughData[idx] = rByte;
      roughData[idx + 1] = rByte;
      roughData[idx + 2] = rByte;
      roughData[idx + 3] = 255;
    }
  }

  const normalMap = heightToNormalTexture(heightField, size, size, 3.6);

  const colorMap = new THREE.DataTexture(colorData, size, size, THREE.RGBAFormat);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.generateMipmaps = true;
  colorMap.minFilter = THREE.LinearMipmapLinearFilter;
  colorMap.magFilter = THREE.LinearFilter;
  colorMap.needsUpdate = true;

  const roughnessMap = new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.generateMipmaps = true;
  roughnessMap.minFilter = THREE.LinearMipmapLinearFilter;
  roughnessMap.magFilter = THREE.LinearFilter;
  roughnessMap.needsUpdate = true;

  return { normalMap, colorMap, roughnessMap };
}

function createStemTextures() {
  const width = 256;
  const height = 512;
  const heightField = new Float32Array(width * height);
  const colorData = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    for (let x = 0; x < width; x++) {
      const u = x / (width - 1);
      // Seamless wrap horizontally using sin/cos
      const angle = u * Math.PI * 2.0;
      const sx = Math.cos(angle) * 2.5;
      const sy = Math.sin(angle) * 2.5;

      const ridges = fbm2D(sx * 4.5, v * 16.0 + sy, 3, 2.1, 0.5, 1201);
      const fine = noise2D(sx * 18.0 + sy * 8.0, v * 48.0, 1202) * 0.3;
      heightField[y * width + x] = ridges * 0.5 + fine * 0.25;

      // Upper stem gets slight rosy-bronze anthocyanin flush near flower pedicel
      const upperFlush = smoothstep(0.62, 0.98, v) * (0.5 + 0.5 * fbm2D(sx, v * 5.0, 2, 2.0, 0.5, 1300));
      const r = 34 + ridges * 11 + upperFlush * 46;
      const g = 68 + ridges * 15 - upperFlush * 10;
      const b = 22 + ridges * 6 + upperFlush * 8;

      const idx = (y * width + x) * 4;
      colorData[idx] = Math.round(clamp(r, 0, 255));
      colorData[idx + 1] = Math.round(clamp(g, 0, 255));
      colorData[idx + 2] = Math.round(clamp(b, 0, 255));
      colorData[idx + 3] = 255;
    }
  }

  const normalMap = heightToNormalTexture(
    heightField,
    width,
    height,
    2.2,
    THREE.RepeatWrapping,
    THREE.ClampToEdgeWrapping
  );

  const colorMap = new THREE.DataTexture(colorData, width, height, THREE.RGBAFormat);
  colorMap.wrapS = THREE.RepeatWrapping;
  colorMap.wrapT = THREE.ClampToEdgeWrapping;
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.generateMipmaps = true;
  colorMap.minFilter = THREE.LinearMipmapLinearFilter;
  colorMap.magFilter = THREE.LinearFilter;
  colorMap.needsUpdate = true;

  return { normalMap, colorMap };
}

export function getBotanicalTextures() {
  if (!cachedTextures) {
    cachedTextures = {
      petal: createPetalTextures(),
      leaf: createLeafTextures(),
      stem: createStemTextures(),
    };
  }
  return cachedTextures;
}
