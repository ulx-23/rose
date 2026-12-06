import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { buildRoseLeafletGeometry } from '../geometry/foliageGeometry';
import { createSeededRandom } from '../utils/noise';
import RoseFlower from './RoseFlower';
import RoseBud from './RoseBud';
import RoseStem from './RoseStem';

/**
 * 100% 3D Natural Rose Garden Background:
 * - Surrounding procedural 3D botanical garden dome (deep forest green foliage shadows + dappled canopy light)
 * - 380+ instanced 3D serrated garden leaves arranged in lush dark-green shrub mounds
 * - Multiple distant 3D multi-petal pink roses & buds that blur naturally via optical Depth of Field
 */
const GardenBackground = React.memo(function GardenBackground() {
  const shrubLeavesRef = useRef();

  // 1. Custom 3D Garden Enclosure Dome Shader (zero 2D images, rich dark-green garden ambiance)
  const domeMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uDeepGreen: { value: new THREE.Color('#09170c') },
        uMidGreen: { value: new THREE.Color('#132c18') },
        uCanopyGreen: { value: new THREE.Color('#234627') },
        uSunDapple: { value: new THREE.Color('#4d743e') },
        uSoftSky: { value: new THREE.Color('#39563c') },
      },
      vertexShader: `
        varying vec3 vWorldDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldDir = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        varying vec3 vWorldDir;
        uniform vec3 uDeepGreen;
        uniform vec3 uMidGreen;
        uniform vec3 uCanopyGreen;
        uniform vec3 uSunDapple;
        uniform vec3 uSoftSky;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise3(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          vec3 d = normalize(vWorldDir);
          float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);

          // Organic layered garden foliage clouds
          float n1 = noise3(d * 4.2);
          float n2 = noise3(d * 9.5 + vec3(2.3, 1.1, 4.7));
          float canopy = n1 * 0.65 + n2 * 0.35;

          vec3 col = mix(uDeepGreen, uMidGreen, smoothstep(0.28, 0.62, h));
          col = mix(col, uCanopyGreen, canopy * smoothstep(0.25, 0.85, h));

          // Dappled garden sunlight filtering through upper-right tree canopy
          float sunAlign = max(0.0, dot(d, normalize(vec3(0.45, 0.55, -0.65))));
          float dapple = pow(canopy, 2.4) * smoothstep(0.32, 0.92, h) * (0.45 + 0.55 * sunAlign);
          col = mix(col, uSunDapple, dapple * 0.65);

          // Soft upper sky-filtered garden light
          col = mix(col, uSoftSky, smoothstep(0.72, 1.0, h) * 0.45);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  // 2. Instanced 3D Dark-Green Shrub Leaves in the Garden Background
  const { leafGeo, leafMat, instanceData } = useMemo(() => {
    const geo = buildRoseLeafletGeometry({
      length: 0.75,
      width: 0.46,
      arch: 0.14,
      vFold: 0.05,
      twist: 0.08,
      teethCount: 9,
      uSegs: 8,
      vSegs: 12,
    });

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.74,
      metalness: 0.0,
      envMapIntensity: 0.35,
      side: THREE.DoubleSide,
    });

    const rand = createSeededRandom(777);
    const count = 420;
    const matrices = [];
    const colors = [];

    // Shrub mound centers surrounding the background garden arc
    const mounds = [
      [-4.2, 0.6, -6.8],
      [-1.8, 1.5, -7.6],
      [1.6, 1.2, -7.2],
      [4.2, 0.5, -6.6],
      [-3.2, -1.6, -6.2],
      [0.2, -1.8, -6.6],
      [3.2, -1.5, -6.0],
      [-5.6, -0.2, -8.2],
      [5.6, 0.1, -8.0],
      [0.0, 2.8, -8.8],
    ];

    const paletteGreens = [
      new THREE.Color('#07160a'),
      new THREE.Color('#0d2211'),
      new THREE.Color('#132f17'),
      new THREE.Color('#1a3d1f'),
      new THREE.Color('#234c26'),
    ];

    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const m = mounds[i % mounds.length];
      const spreadR = 1.65 + rand() * 1.4;
      const theta = rand() * Math.PI * 2.0;
      const phi = (rand() - 0.5) * Math.PI * 0.85;

      dummy.position.set(
        m[0] + Math.cos(theta) * Math.cos(phi) * spreadR,
        m[1] + Math.sin(phi) * spreadR * 0.85,
        m[2] + Math.sin(theta) * Math.cos(phi) * spreadR * 0.7
      );
      dummy.rotation.set(
        (rand() - 0.5) * 1.6,
        rand() * Math.PI * 2.0,
        (rand() - 0.5) * 1.4
      );
      const s = 0.85 + rand() * 0.95;
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      matrices.push(dummy.matrix.clone());

      const baseC = paletteGreens[Math.floor(rand() * paletteGreens.length)].clone();
      baseC.multiplyScalar(0.85 + rand() * 0.35);
      colors.push(baseC);
    }

    return { leafGeo: geo, leafMat: mat, instanceData: { count, matrices, colors } };
  }, []);

  useEffect(() => {
    if (!shrubLeavesRef.current) return;
    instanceData.matrices.forEach((mat, i) => {
      shrubLeavesRef.current.setMatrixAt(i, mat);
      shrubLeavesRef.current.setColorAt(i, instanceData.colors[i]);
    });
    shrubLeavesRef.current.instanceMatrix.needsUpdate = true;
    if (shrubLeavesRef.current.instanceColor) {
      shrubLeavesRef.current.instanceColor.needsUpdate = true;
    }
  }, [instanceData]);

  useEffect(() => {
    return () => {
      domeMaterial.dispose();
      leafGeo.dispose();
      leafMat.dispose();
    };
  }, [domeMaterial, leafGeo, leafMat]);

  // 3. Distant 3D Pink Garden Roses & Buds (blurred naturally into soft pink bokeh by DOF)
  const distantFlowers = useMemo(
    () => [
      {
        id: 'bg-1',
        type: 'bloom',
        stem: [
          [-3.1, -2.8, -6.6],
          [-2.95, -0.9, -6.4],
          [-2.75, 0.95, -6.2],
        ],
        scale: 0.48,
        rot: [0.35, 0.3, -0.1],
        palette: { innerColor: '#d93870', midColor: '#f47ca3', outerColor: '#fcc2d5' },
      },
      {
        id: 'bg-2',
        type: 'bloom',
        stem: [
          [-1.6, -2.4, -7.8],
          [-1.5, 0.1, -7.6],
          [-1.35, 1.95, -7.4],
        ],
        scale: 0.44,
        rot: [0.42, 0.15, 0.08],
        palette: { innerColor: '#df4278', midColor: '#f688ac', outerColor: '#fdcade' },
      },
      {
        id: 'bg-3',
        type: 'bloom',
        stem: [
          [2.6, -2.6, -6.8],
          [2.75, -0.4, -6.6],
          [2.85, 1.35, -6.4],
        ],
        scale: 0.50,
        rot: [0.38, -0.28, 0.1],
        palette: { innerColor: '#d43269', midColor: '#f2769e', outerColor: '#fbbdd1' },
      },
      {
        id: 'bg-4',
        type: 'bloom',
        stem: [
          [3.8, -2.9, -7.4],
          [3.65, -1.2, -7.2],
          [3.55, -0.25, -7.0],
        ],
        scale: 0.44,
        rot: [0.44, -0.35, -0.08],
        palette: { innerColor: '#df4479', midColor: '#f589ad', outerColor: '#fccbdf' },
      },
      {
        id: 'bg-5',
        type: 'bloom',
        stem: [
          [-3.9, -3.0, -7.5],
          [-3.8, -1.6, -7.3],
          [-3.65, -0.65, -7.1],
        ],
        scale: 0.42,
        rot: [0.4, 0.4, 0.05],
        palette: { innerColor: '#cf3067', midColor: '#ef719a', outerColor: '#fab8ce' },
      },
      {
        id: 'bg-6',
        type: 'bloom',
        stem: [
          [0.55, -2.6, -8.2],
          [0.62, -0.5, -8.0],
          [0.68, 1.75, -7.9],
        ],
        scale: 0.40,
        rot: [0.36, -0.1, 0.04],
        palette: { innerColor: '#dc3d74', midColor: '#f382a7', outerColor: '#fcc5d8' },
      },
      {
        id: 'bg-7',
        type: 'bud',
        stem: [
          [-2.05, -2.4, -5.5],
          [-2.0, -0.5, -5.4],
          [-1.92, 1.35, -5.2],
        ],
        scale: 0.78,
        rot: [0.2, 0.2, -0.12],
        palette: { innerColor: '#ca3c6b', midColor: '#e77298', outerColor: '#f6b3c8' },
      },
      {
        id: 'bg-8',
        type: 'bud',
        stem: [
          [1.85, -2.5, -5.8],
          [1.9, -0.8, -5.7],
          [1.98, 0.72, -5.5],
        ],
        scale: 0.75,
        rot: [0.22, -0.22, 0.14],
        palette: { innerColor: '#c83968', midColor: '#e56d94', outerColor: '#f4aec4' },
      },
    ],
    []
  );

  return (
    <group>
      {/* Surrounding 3D Garden Canopy Dome */}
      <mesh material={domeMaterial} scale={28}>
        <sphereGeometry args={[1, 40, 32]} />
      </mesh>

      {/* 420 Instanced 3D Serrated Dark-Green Shrub Leaves */}
      <instancedMesh
        ref={shrubLeavesRef}
        args={[leafGeo, leafMat, instanceData.count]}
      />

      {/* Distant 3D Pink Garden Roses & Buds */}
      {distantFlowers.map((item, idx) => (
        <RoseStem
          key={item.id}
          points={item.stem}
          radiusStart={0.055}
          radiusEnd={0.036}
          stemColor="#2d542c"
          thornCount={0}
          headOffsetRotation={item.rot}
          swayPhase={idx * 1.1}
          swayAmplitude={0.55}
          seed={800 + idx}
        >
          {item.type === 'bloom' ? (
            <RoseFlower
              scale={item.scale}
              petalCount={26}
              openness={0.98}
              palette={item.palette}
              detail="low"
              seed={850 + idx}
              castShadow={false}
              receiveShadow={false}
            />
          ) : (
            <RoseBud
              scale={item.scale}
              palette={item.palette}
              detail="low"
              seed={880 + idx}
              castShadow={false}
              receiveShadow={false}
            />
          )}
        </RoseStem>
      ))}
    </group>
  );
});

export default GardenBackground;
