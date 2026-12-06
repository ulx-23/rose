import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { sharedBotanicalUniforms } from '../materials/roseMaterials';
import RoseFlower from './RoseFlower';
import RoseBud from './RoseBud';
import RoseStem from './RoseStem';

const RoseBushComposition = React.memo(function RoseBushComposition({ windEnabled = true }) {
  const bushGroupRef = useRef();

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    sharedBotanicalUniforms.uTime.value = t;

    const targetWind = windEnabled ? 1.0 : 0.0;
    sharedBotanicalUniforms.uWindStrength.value +=
      (targetWind - sharedBotanicalUniforms.uWindStrength.value) * Math.min(1, delta * 3.0);

    if (bushGroupRef.current) {
      const w = sharedBotanicalUniforms.uWindStrength.value;
      bushGroupRef.current.rotation.z = Math.sin(t * 0.56) * 0.011 * w;
      bushGroupRef.current.rotation.x = Math.cos(t * 0.45) * 0.007 * w;
    }
  });

  const stemConfigs = useMemo(
    () => ({
      mainCanePoints: [
        [0.04, -3.2, -0.30],
        [0.01, -2.35, -0.22],
        [-0.02, -1.55, -0.14],
        [-0.02, -0.92, -0.08],
      ],

      // 1. HERO ROSE (Center-Upper Main Bloom)
      rose1Points: [
        [-0.02, -1.55, -0.14],
        [-0.12, -0.82, -0.06],
        [-0.18, -0.06, 0.04],
        [-0.17, 0.48, 0.14],
        [-0.14, 0.80, 0.24],
      ],
      rose1Leaves: [
        { t: 0.25, azimuth: -1.85, pitch: 0.32, scale: 1.25, leafletCount: 5, tint: '#ffffff', arch: 0.25, seed: 11 },
        { t: 0.50, azimuth: 1.65, pitch: 0.36, scale: 1.15, leafletCount: 5, tint: '#e6f4dc', arch: 0.22, seed: 12 },
        { t: 0.74, azimuth: -1.25, pitch: 0.44, scale: 0.96, leafletCount: 3, tint: '#f7e5d9', arch: 0.18, seed: 13 },
        { t: 0.84, azimuth: 2.25, pitch: 0.46, scale: 0.86, leafletCount: 3, tint: '#edf6e4', arch: 0.16, seed: 14 },
      ],
      rose1Palette: {
        innerColor: '#d42660',
        midColor: '#f36d99',
        outerColor: '#fcb6cd',
        rimColor: '#ffe3ec',
        sssColor: '#ff3877',
      },

      // 2. RIGHT ROSE (Mid-Right Full Open Bloom)
      rose2Points: [
        [0.01, -1.75, -0.16],
        [0.26, -1.12, -0.04],
        [0.58, -0.52, 0.10],
        [0.82, -0.10, 0.24],
        [0.95, 0.18, 0.36],
      ],
      rose2Leaves: [
        { t: 0.28, azimuth: 0.55, pitch: 0.28, scale: 1.28, leafletCount: 5, tint: '#dff0d5', arch: 0.26, seed: 21 },
        { t: 0.54, azimuth: -0.92, pitch: 0.34, scale: 1.16, leafletCount: 5, tint: '#ffffff', arch: 0.23, seed: 22 },
        { t: 0.76, azimuth: 0.85, pitch: 0.42, scale: 0.94, leafletCount: 3, tint: '#f6e7dc', arch: 0.18, seed: 23 },
      ],
      rose2Palette: {
        innerColor: '#dc316a',
        midColor: '#f67ca4',
        outerColor: '#fdc2d5',
        rimColor: '#ffe8f0',
        sssColor: '#ff4782',
      },

      // 3. LOWER-LEFT ROSE (Freshly Cupped Medium-Large Bloom)
      rose3Points: [
        [-0.01, -1.80, -0.16],
        [-0.32, -1.24, -0.08],
        [-0.66, -0.70, 0.0],
        [-0.90, -0.32, 0.08],
        [-1.02, -0.04, 0.18],
      ],
      rose3Leaves: [
        { t: 0.26, azimuth: -2.25, pitch: 0.26, scale: 1.26, leafletCount: 5, tint: '#d9ecd0', arch: 0.27, seed: 31 },
        { t: 0.52, azimuth: 2.05, pitch: 0.34, scale: 1.12, leafletCount: 5, tint: '#ffffff', arch: 0.23, seed: 32 },
        { t: 0.77, azimuth: -1.55, pitch: 0.40, scale: 0.92, leafletCount: 3, tint: '#f5e6db', arch: 0.18, seed: 33 },
      ],
      rose3Palette: {
        innerColor: '#c92059',
        midColor: '#ee6390',
        outerColor: '#faadc6',
        rimColor: '#ffdfe9',
        sssColor: '#ff3372',
      },

      // 4. UNOPENED ROSEBUD (Upper-Right Graceful Kuncup Mawar)
      budPoints: [
        [0.01, -1.42, -0.15],
        [0.24, -0.66, -0.13],
        [0.50, 0.08, -0.10],
        [0.69, 0.72, -0.07],
        [0.82, 1.22, -0.04],
      ],
      budLeaves: [
        { t: 0.36, azimuth: 0.42, pitch: 0.38, scale: 1.10, leafletCount: 5, tint: '#e4f2da', arch: 0.22, seed: 41 },
        { t: 0.62, azimuth: -1.12, pitch: 0.44, scale: 0.94, leafletCount: 3, tint: '#f7e3d6', arch: 0.18, seed: 42 },
        { t: 0.80, azimuth: 1.05, pitch: 0.48, scale: 0.78, leafletCount: 3, tint: '#f9ded0', arch: 0.15, seed: 43 },
      ],
      budPalette: {
        innerColor: '#c21d55',
        midColor: '#e95384',
        outerColor: '#f898b7',
        rimColor: '#ffd4e2',
        sssColor: '#ff3372',
      },

      // Supporting center-front & left-back leafy shoots for lush garden bush volume
      foliageShoot1Points: [
        [0.03, -2.20, -0.20],
        [0.06, -1.45, 0.12],
        [-0.02, -0.78, 0.30],
      ],
      foliageShoot1Leaves: [
        { t: 0.38, azimuth: 0.25, pitch: 0.22, scale: 1.32, leafletCount: 5, tint: '#ffffff', arch: 0.28, seed: 51 },
        { t: 0.72, azimuth: -0.65, pitch: 0.30, scale: 1.20, leafletCount: 5, tint: '#e2f1d8', arch: 0.24, seed: 52 },
        { t: 0.96, azimuth: 1.45, pitch: 0.36, scale: 1.05, leafletCount: 5, tint: '#eef6e6', arch: 0.21, seed: 53 },
      ],

      foliageShoot2Points: [
        [-0.04, -2.05, -0.22],
        [-0.45, -1.25, -0.28],
        [-0.78, -0.45, -0.32],
      ],
      foliageShoot2Leaves: [
        { t: 0.45, azimuth: 2.6, pitch: 0.32, scale: 1.24, leafletCount: 5, tint: '#d8ebd0', arch: 0.26, seed: 61 },
        { t: 0.88, azimuth: -2.2, pitch: 0.42, scale: 1.10, leafletCount: 5, tint: '#e8f4df', arch: 0.22, seed: 62 },
      ],
    }),
    []
  );

  return (
    <group ref={bushGroupRef} position={[0, -0.14, 0]}>
      {/* Woody-green basal main stem anchor */}
      <RoseStem
        points={stemConfigs.mainCanePoints}
        radiusStart={0.095}
        radiusEnd={0.072}
        stemColor="#6d9450"
        thornCount={7}
        thornScale={1.15}
        swayPhase={0.0}
        swayAmplitude={0.35}
        seed={90}
      />

      {/* Supporting lush rose foliage shoots */}
      <RoseStem
        points={stemConfigs.foliageShoot1Points}
        radiusStart={0.058}
        radiusEnd={0.034}
        stemColor="#78a158"
        thornCount={5}
        thornScale={0.85}
        leaves={stemConfigs.foliageShoot1Leaves}
        swayPhase={1.9}
        swayAmplitude={0.85}
        seed={95}
      />
      <RoseStem
        points={stemConfigs.foliageShoot2Points}
        radiusStart={0.055}
        radiusEnd={0.032}
        stemColor="#749c54"
        thornCount={5}
        thornScale={0.85}
        leaves={stemConfigs.foliageShoot2Leaves}
        swayPhase={2.8}
        swayAmplitude={0.85}
        seed={98}
      />

      {/* 1. Hero Blooming Pink Rose (Center-Upper) */}
      <RoseStem
        points={stemConfigs.rose1Points}
        radiusStart={0.072}
        radiusEnd={0.048}
        stemColor="#7ca65c"
        thornCount={10}
        thornScale={1.0}
        leaves={stemConfigs.rose1Leaves}
        headOffsetRotation={[0.30, 0.05, -0.04]}
        swayPhase={0.4}
        swayAmplitude={1.0}
        seed={101}
      >
        <RoseFlower
          scale={0.76}
          petalCount={62}
          openness={0.94}
          palette={stemConfigs.rose1Palette}
          seed={101}
        />
      </RoseStem>

      {/* 2. Second Blooming Pink Rose (Right Mid-Height, Fuller Open) */}
      <RoseStem
        points={stemConfigs.rose2Points}
        radiusStart={0.068}
        radiusEnd={0.046}
        stemColor="#80aa5f"
        thornCount={9}
        thornScale={0.95}
        leaves={stemConfigs.rose2Leaves}
        headOffsetRotation={[0.34, 0.16, -0.08]}
        swayPhase={1.5}
        swayAmplitude={1.08}
        seed={202}
      >
        <RoseFlower
          scale={0.70}
          petalCount={58}
          openness={1.02}
          palette={stemConfigs.rose2Palette}
          seed={202}
        />
      </RoseStem>

      {/* 3. Third Blooming Pink Rose (Lower-Left, Fresh Goblet Cup) */}
      <RoseStem
        points={stemConfigs.rose3Points}
        radiusStart={0.064}
        radiusEnd={0.044}
        stemColor="#79a359"
        thornCount={9}
        thornScale={0.9}
        leaves={stemConfigs.rose3Leaves}
        headOffsetRotation={[0.30, -0.18, 0.08]}
        swayPhase={2.6}
        swayAmplitude={0.95}
        seed={303}
      >
        <RoseFlower
          scale={0.64}
          petalCount={54}
          openness={0.86}
          palette={stemConfigs.rose3Palette}
          seed={303}
        />
      </RoseStem>

      {/* 4. Unopened Pink Rosebud (Upper-Right Kuncup Mawar) */}
      <RoseStem
        points={stemConfigs.budPoints}
        radiusStart={0.054}
        radiusEnd={0.036}
        stemColor="#84ae63"
        thornCount={8}
        thornScale={0.82}
        leaves={stemConfigs.budLeaves}
        headOffsetRotation={[0.14, -0.10, -0.12]}
        swayPhase={3.4}
        swayAmplitude={1.18}
        seed={404}
      >
        <RoseBud
          scale={0.90}
          palette={stemConfigs.budPalette}
          seed={404}
        />
      </RoseStem>
    </group>
  );
});

export default RoseBushComposition;
