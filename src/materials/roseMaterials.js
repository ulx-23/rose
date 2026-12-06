import * as THREE from 'three';
import { getBotanicalTextures } from '../utils/proceduralTextures';

// Shared animated uniforms updated every frame for cohesive wind & sun direction
export const sharedBotanicalUniforms = {
  uTime: { value: 0 },
  uWindStrength: { value: 1.0 },
  uSunDirWorld: { value: new THREE.Vector3(0.54, 0.72, 0.43).normalize() },
};

/**
 * Creates a photorealistic Rose Petal PBR material with:
 * - Multi-stop living pink gradients (warm rose-crimson heart -> rose pink cup -> soft pink outer petals -> pale blush rim)
 * - Reverse-side (abaxial) soft silky blush differentiation so curled petal lips catch light naturally
 * - Translucent Subsurface Scattering (warm coral-rose backlit transmission + silky wrap diffuse)
 * - Saturated chromatic inter-petal cavity bounce (living rose-pink shadows, never grey/chalky)
 */
export function createRosePetalMaterial(palette = {}) {
  const textures = getBotanicalTextures();

  const innerHeartColor = new THREE.Color(palette.innerColor || '#d62964');
  const midRoseColor = new THREE.Color(palette.midColor || '#f26d99');
  const outerBlushColor = new THREE.Color(palette.outerColor || '#fbb4cc');
  const rimHighlightColor = new THREE.Color(palette.rimColor || '#ffe0eb');
  const baseClawColor = new THREE.Color(palette.clawColor || '#f9d5b8');
  const sssColor = new THREE.Color(palette.sssColor || '#ff3b78');

  const material = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    roughness: 0.58,
    metalness: 0.0,
    normalMap: textures.petal.normalMap,
    normalScale: new THREE.Vector2(0.42, 0.42),
    roughnessMap: textures.petal.roughnessMap,
    sheen: 0.42,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color('#ff9ebc'), // Soft pink velvet sheen, never chalky white!
    clearcoat: 0.0,
    reflectivity: 0.24,
    envMapIntensity: 0.52,
    side: THREE.DoubleSide,
  });

  material.customProgramCacheKey = () =>
    `rose-petal-sss-v2-${innerHeartColor.getHexString()}-${outerBlushColor.getHexString()}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedBotanicalUniforms.uTime;
    shader.uniforms.uWindStrength = sharedBotanicalUniforms.uWindStrength;
    shader.uniforms.uSunDirWorld = sharedBotanicalUniforms.uSunDirWorld;
    shader.uniforms.uDetailMap = { value: textures.petal.detailMap };
    shader.uniforms.uInnerColor = { value: innerHeartColor };
    shader.uniforms.uMidColor = { value: midRoseColor };
    shader.uniforms.uOuterColor = { value: outerBlushColor };
    shader.uniforms.uRimColor = { value: rimHighlightColor };
    shader.uniforms.uClawColor = { value: baseClawColor };
    shader.uniforms.uSssColor = { value: sssColor };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        attribute float aLayerFactor;
        attribute float aPetalSeed;
        attribute float aCavityFactor;

        varying vec2 vPetalUv;
        varying float vLayerFactor;
        varying float vPetalSeed;
        varying float vCavityFactor;

        uniform float uTime;
        uniform float uWindStrength;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vPetalUv = uv;
        vLayerFactor = aLayerFactor;
        vPetalSeed = aPetalSeed;
        vCavityFactor = aCavityFactor;

        // Subtle organic breeze flutter on outer petal margins
        float flutterAmp = pow(uv.y, 2.2) * (0.12 + 0.88 * aLayerFactor) * 0.012 * uWindStrength;
        float flutterWave = sin(uTime * 1.95 + aPetalSeed * 19.0 + position.x * 5.0)
                          + 0.45 * cos(uTime * 3.1 + aPetalSeed * 31.0 + position.z * 6.0);
        transformed += objectNormal * (flutterWave * flutterAmp);
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vPetalUv;
        varying float vLayerFactor;
        varying float vPetalSeed;
        varying float vCavityFactor;

        uniform sampler2D uDetailMap;
        uniform vec3 uSunDirWorld;
        uniform vec3 uInnerColor;
        uniform vec3 uMidColor;
        uniform vec3 uOuterColor;
        uniform vec3 uRimColor;
        uniform vec3 uClawColor;
        uniform vec3 uSssColor;
        `
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 detail = texture2D(uDetailMap, vPetalUv).rgb;
        float veinMask = detail.r;
        float pigmentNoise = detail.g;
        float uEdge = abs(vPetalUv.x - 0.5) * 2.0;

        // Rich progression: deep rose-pink heart -> classic rose-pink middle -> soft pink outer petals
        vec3 layerBase = mix(uInnerColor, uMidColor, smoothstep(0.0, 0.45, vLayerFactor));
        layerBase = mix(layerBase, uOuterColor, smoothstep(0.40, 0.95, vLayerFactor));

        // Base of each petal inside the cup holds deeper rose pigment; upper margin softens into pale pink
        float deepBase = (1.0 - smoothstep(0.12, 0.68, vPetalUv.y)) * (1.0 - 0.35 * vLayerFactor);
        vec3 petalCol = mix(layerBase, uInnerColor, deepBase * 0.38);

        float rimBlend = smoothstep(0.68, 1.0, vPetalUv.y) * (0.38 + 0.62 * vLayerFactor);
        petalCol = mix(petalCol, uRimColor, rimBlend * 0.58);

        // Subtle warm creamy-peach nectar tint right at hidden basal attachment (v < 0.13)
        float clawMask = (1.0 - smoothstep(0.0, 0.13, vPetalUv.y)) * (1.0 - uEdge * 0.5);
        petalCol = mix(petalCol, uClawColor, clawMask * 0.55);

        // Delicate darker rose radial venation & organic cellular variation
        vec3 veinTint = mix(uInnerColor, uMidColor, 0.25);
        petalCol = mix(petalCol, veinTint, veinMask * (0.18 - 0.06 * vLayerFactor));
        petalCol *= 0.95 + 0.10 * pigmentNoise + (vPetalSeed - 0.5) * 0.06;

        // Reverse (abaxial) petal face is slightly lighter soft-blush pink so rolled rims glow naturally
        if (!gl_FrontFacing) {
          petalCol = mix(petalCol, uRimColor, 0.22 + 0.16 * vLayerFactor);
        }

        diffuseColor.rgb *= petalCol;
        `
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec3 detailSSS = texture2D(uDetailMap, vPetalUv).rgb;
        float thinness = detailSSS.b;

        vec3 sunDirView = normalize((viewMatrix * vec4(uSunDirWorld, 0.0)).xyz);

        // 1. Translucent backlit Subsurface Scattering + silky wrap-around diffuse
        vec3 transLight = normalize(sunDirView + geometryNormal * 0.42);
        float backScatter = pow(clamp(dot(geometryViewDir, -transLight), 0.0, 1.0), 2.8);
        float sideWrap = clamp((dot(geometryNormal, sunDirView) + 0.62) / 1.62, 0.0, 1.0);

        vec3 sssContribution = uSssColor * diffuseColor.rgb * (
          backScatter * thinness * 0.78 +
          sideWrap * (0.22 + thinness * 0.18)
        );
        reflectedLight.directDiffuse += sssContribution;

        // 2. Warm saturated inter-petal multi-bounce radiance inside deep rose folds
        float cavity = clamp(vCavityFactor, 0.0, 1.0);
        float aoFactor = mix(1.0, 0.42, cavity);
        vec3 warmRoseBounce = uInnerColor * diffuseColor.rgb * (cavity * 0.42);

        reflectedLight.indirectDiffuse = reflectedLight.indirectDiffuse * aoFactor + warmRoseBounce;
        reflectedLight.directDiffuse = reflectedLight.directDiffuse * mix(1.0, 0.62, cavity * 0.8) + warmRoseBounce * 0.35;
        reflectedLight.indirectSpecular *= mix(1.0, 0.18, cavity);
        reflectedLight.directSpecular *= mix(0.65, 0.25, cavity);

        // 3. Soft velvety epidermal papillae grazing rim highlight
        float fresnel = pow(1.0 - clamp(abs(dot(geometryNormal, geometryViewDir)), 0.0, 1.0), 3.8);
        reflectedLight.indirectDiffuse += mix(diffuseColor.rgb, uRimColor, 0.55) * fresnel * 0.09 * (1.0 - cavity * 0.65);
        `
      );
  };

  return material;
}

export function createRoseLeafMaterial(options = {}) {
  const textures = getBotanicalTextures();
  const tintColor = new THREE.Color(options.tint || '#ffffff');
  const sssGreen = new THREE.Color('#5ea822');

  const material = new THREE.MeshPhysicalMaterial({
    color: tintColor,
    map: textures.leaf.colorMap,
    normalMap: textures.leaf.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.leaf.roughnessMap,
    roughness: 0.82,
    metalness: 0.0,
    clearcoat: 0.42,
    clearcoatRoughness: 0.28,
    sheen: 0.14,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#9ec97e'),
    envMapIntensity: 0.85,
    side: THREE.DoubleSide,
  });

  material.customProgramCacheKey = () => `rose-leaf-sss-v2-${tintColor.getHexString()}`;

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSunDirWorld = sharedBotanicalUniforms.uSunDirWorld;
    shader.uniforms.uLeafSss = { value: sssGreen };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vLeafUv;
        `
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vLeafUv = uv;
        `
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec2 vLeafUv;
        uniform vec3 uSunDirWorld;
        uniform vec3 uLeafSss;
        `
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (!gl_FrontFacing) {
          diffuseColor.rgb = mix(diffuseColor.rgb * 1.15, vec3(0.24, 0.37, 0.19), 0.36);
        }
        `
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        if (!gl_FrontFacing) {
          roughnessFactor = clamp(roughnessFactor + 0.28, 0.0, 0.92);
        }
        `
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        vec3 sunDirView = normalize((viewMatrix * vec4(uSunDirWorld, 0.0)).xyz);
        vec3 transDir = normalize(sunDirView + geometryNormal * 0.35);
        float leafTrans = pow(clamp(dot(geometryViewDir, -transDir), 0.0, 1.0), 3.2);
        reflectedLight.directDiffuse += uLeafSss * diffuseColor.rgb * leafTrans * 0.48;
        `
      );
  };

  return material;
}

export function createRoseStemMaterial(options = {}) {
  const textures = getBotanicalTextures();
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(options.color || '#ffffff'),
    map: textures.stem.colorMap,
    normalMap: textures.stem.normalMap,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: options.roughness ?? 0.50,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.48,
    sheen: 0.16,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#86b065'),
    envMapIntensity: 0.75,
  });
}

export function createRoseThornMaterial() {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#985a42'),
    roughness: 0.38,
    metalness: 0.0,
    clearcoat: 0.26,
    clearcoatRoughness: 0.34,
    sheen: 0.2,
    sheenColor: new THREE.Color('#dc9074'),
    vertexColors: true,
    envMapIntensity: 0.75,
  });
}
