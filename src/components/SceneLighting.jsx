import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Environment, Lightformer } from '@react-three/drei';
import {
  DepthOfField,
  EffectComposer,
  N8AO,
  SMAA,
  ToneMapping,
  Vignette,
} from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';

const SceneLighting = React.memo(function SceneLighting({ dofEnabled = true }) {
  const dofTarget = useMemo(() => new THREE.Vector3(0, 0.30, 0.28), []);

  return (
    <>
      {/* Soft natural ambient & sky-foliage hemisphere illumination */}
      <ambientLight intensity={0.22} color="#fff4f7" />
      <hemisphereLight
        args={['#e3f0ff', '#102613', 0.62]}
        position={[0, 10, 0]}
      />

      {/* Primary soft natural garden sunlight with high-res contact shadows */}
      <directionalLight
        position={[4.5, 6.0, 3.6]}
        intensity={2.45}
        color="#fff7ed"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={0.5}
        shadow-camera-far={16}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
        shadow-bias={-0.0003}
        shadow-normalBias={0.02}
        shadow-radius={4}
      />

      {/* Gentle backlit / side-rim fill to accentuate petal Subsurface Scattering */}
      <directionalLight
        position={[-3.6, 3.8, -4.2]}
        intensity={0.85}
        color="#ffeaf1"
      />

      {/* Subtle warm front-bottom bounce from sunlit garden petals/foliage */}
      <directionalLight
        position={[0.5, -2.5, 3.5]}
        intensity={0.28}
        color="#ffdce7"
      />

      {/* 100% Procedural GPU Garden HDRI Environment (zero external network fetches) */}
      <Environment frames={1} resolution={256}>
        <color attach="background" args={['#142a18']} />
        {/* Overhead diffused sunlit clouds */}
        <Lightformer
          form="circle"
          intensity={2.4}
          color="#fff9f0"
          scale={[8, 8, 1]}
          position={[4, 7, 3]}
          target={[0, 0, 0]}
        />
        {/* Cool open garden sky zenith */}
        <Lightformer
          form="rect"
          intensity={1.15}
          color="#dcecff"
          scale={[12, 12, 1]}
          position={[-3, 8, -2]}
          target={[0, 0, 0]}
        />
        {/* Surrounding lush green garden bounce */}
        <Lightformer
          form="ring"
          intensity={0.95}
          color="#2b542c"
          scale={[14, 14, 1]}
          position={[0, -4, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        />
        {/* Soft romantic rose-blush rim accent */}
        <Lightformer
          form="circle"
          intensity={0.6}
          color="#ffd9e5"
          scale={[6, 6, 1]}
          position={[-5, 2, -4]}
          target={[0, 0, 0]}
        />
      </Environment>

      {/* Photographic Post-Processing Pipeline */}
      <EffectComposer multisampling={4} enableNormalPass={false}>
        <N8AO
          aoRadius={0.42}
          distanceFalloff={0.85}
          intensity={1.15}
          color="#2c0f1b"
          quality="medium"
        />
        {dofEnabled && (
          <DepthOfField
            target={dofTarget}
            worldFocusRange={4.6}
            bokehScale={7.8}
            height={720}
          />
        )}
        <Vignette eskil={false} offset={0.20} darkness={0.46} />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <SMAA />
      </EffectComposer>
    </>
  );
});

export default SceneLighting;
