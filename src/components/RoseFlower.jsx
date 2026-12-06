import React, { useEffect, useMemo } from 'react';
import { buildReceptacleAndSepalsGeometry, buildRoseBloomGeometry } from '../geometry/petalGeometry';
import { createRosePetalMaterial, createRoseStemMaterial } from '../materials/roseMaterials';

const RoseFlower = React.memo(function RoseFlower({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  quaternion = null,
  scale = 1.0,
  petalCount = 56,
  openness = 1.0,
  palette = {},
  seed = 101,
  detail = 'high',
  castShadow = true,
  receiveShadow = true,
}) {
  const { bloomGeometry, calyxGeometry, petalMaterial, calyxMaterial } = useMemo(() => {
    const bloomGeo = buildRoseBloomGeometry({
      petalCount,
      openness,
      scale: 1.0,
      seed,
      detail,
    });

    const calyxGeo = buildReceptacleAndSepalsGeometry({
      isBud: false,
      scale: 1.0,
      seed: seed + 50,
    });

    const petalMat = createRosePetalMaterial(palette);
    const calyxMat = createRoseStemMaterial({
      color: '#9ec47c',
      roughness: 0.48,
    });

    return {
      bloomGeometry: bloomGeo,
      calyxGeometry: calyxGeo,
      petalMaterial: petalMat,
      calyxMaterial: calyxMat,
    };
  }, [
    petalCount,
    openness,
    seed,
    detail,
    palette.innerColor,
    palette.midColor,
    palette.outerColor,
    palette.rimColor,
    palette.sssColor,
  ]);

  useEffect(() => {
    return () => {
      bloomGeometry.dispose();
      calyxGeometry.dispose();
      petalMaterial.dispose();
      calyxMaterial.dispose();
    };
  }, [bloomGeometry, calyxGeometry, petalMaterial, calyxMaterial]);

  return (
    <group
      position={position}
      rotation={quaternion ? undefined : rotation}
      quaternion={quaternion || undefined}
      scale={scale}
    >
      {/* Offset by +0.31 along Y so bottom of receptacle (-0.34) seats seamlessly into stem tip */}
      <group position={[0, 0.31, 0]}>
        <mesh
          geometry={bloomGeometry}
          material={petalMaterial}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        />
        <mesh
          geometry={calyxGeometry}
          material={calyxMaterial}
          castShadow={castShadow}
          receiveShadow={receiveShadow}
        />
      </group>
    </group>
  );
});

export default RoseFlower;
