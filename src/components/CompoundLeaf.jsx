import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { buildCompoundLeafGeometry } from '../geometry/foliageGeometry';
import {
  createRoseLeafMaterial,
  createRoseStemMaterial,
  sharedBotanicalUniforms,
} from '../materials/roseMaterials';

const CompoundLeaf = React.memo(function CompoundLeaf({
  position = [0, 0, 0],
  quaternion = null,
  rotation = [0, 0, 0],
  scale = 1.0,
  leafletCount = 5,
  arch = 0.24,
  tint = '#ffffff',
  seed = 404,
  windPhase = 0,
  castShadow = true,
  receiveShadow = true,
}) {
  const leafGroupRef = useRef();

  const { leafletsGeometry, rachisGeometry, leafMaterial, rachisMaterial } = useMemo(() => {
    const { leafletsGeometry: lGeo, rachisGeometry: rGeo } = buildCompoundLeafGeometry({
      leafletCount,
      scale: 1.0,
      arch,
      seed,
    });

    const lMat = createRoseLeafMaterial({ tint });
    const rMat = createRoseStemMaterial({ color: '#8ab368', roughness: 0.5 });

    return {
      leafletsGeometry: lGeo,
      rachisGeometry: rGeo,
      leafMaterial: lMat,
      rachisMaterial: rMat,
    };
  }, [leafletCount, arch, tint, seed]);

  useEffect(() => {
    return () => {
      leafletsGeometry.dispose();
      rachisGeometry.dispose();
      leafMaterial.dispose();
      rachisMaterial.dispose();
    };
  }, [leafletsGeometry, rachisGeometry, leafMaterial, rachisMaterial]);

  // Subtle secondary breeze oscillation at the petiole attachment node
  useFrame(({ clock }) => {
    if (!leafGroupRef.current) return;
    const t = clock.getElapsedTime();
    const w = sharedBotanicalUniforms.uWindStrength.value;
    leafGroupRef.current.rotation.x = Math.sin(t * 1.55 + windPhase) * 0.032 * w;
    leafGroupRef.current.rotation.z = Math.cos(t * 1.25 + windPhase * 1.3) * 0.026 * w;
  });

  return (
    <group
      position={position}
      quaternion={quaternion || undefined}
      rotation={quaternion ? undefined : rotation}
      scale={scale}
    >
      <group ref={leafGroupRef}>
        <mesh
          geometry={leafletsGeometry}
          material={leafMaterial}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        />
        <mesh
          geometry={rachisGeometry}
          material={rachisMaterial}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        />
      </group>
    </group>
  );
});

export default CompoundLeaf;
