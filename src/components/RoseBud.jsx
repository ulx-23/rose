import React, { useEffect, useMemo } from 'react';
import {
  buildClosedRoseBudGeometry,
  buildReceptacleAndSepalsGeometry,
} from '../geometry/petalGeometry';
import { createRosePetalMaterial, createRoseStemMaterial } from '../materials/roseMaterials';

const RoseBud = React.memo(function RoseBud({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  quaternion = null,
  scale = 1.0,
  palette = {},
  seed = 505,
  detail = 'high',
  castShadow = true,
  receiveShadow = true,
}) {
  const { budGeometry, calyxGeometry, petalMaterial, calyxMaterial } = useMemo(() => {
    const budGeo = buildClosedRoseBudGeometry({
      petalCount: detail === 'high' ? 24 : 12,
      scale: 0.96,
      seed,
      detail,
    });

    const calyxGeo = buildReceptacleAndSepalsGeometry({
      isBud: true,
      scale: 0.96,
      seed: seed + 37,
    });

    const petalMat = createRosePetalMaterial({
      innerColor: palette.innerColor || '#c8225a',
      midColor: palette.midColor || '#eb5b89',
      outerColor: palette.outerColor || '#f79cb9',
      rimColor: palette.rimColor || '#ffd6e4',
      sssColor: palette.sssColor || '#ff3b78',
    });

    const calyxMat = createRoseStemMaterial({
      color: '#7da85c',
      roughness: 0.45,
    });

    return {
      budGeometry: budGeo,
      calyxGeometry: calyxGeo,
      petalMaterial: petalMat,
      calyxMaterial: calyxMat,
    };
  }, [seed, detail, palette.innerColor, palette.midColor, palette.outerColor]);

  useEffect(() => {
    return () => {
      budGeometry.dispose();
      calyxGeometry.dispose();
      petalMaterial.dispose();
      calyxMaterial.dispose();
    };
  }, [budGeometry, calyxGeometry, petalMaterial, calyxMaterial]);

  return (
    <group
      position={position}
      rotation={quaternion ? undefined : rotation}
      quaternion={quaternion || undefined}
      scale={scale}
    >
      <group position={[0, 0.30, 0]}>
        <mesh
          geometry={budGeometry}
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

export default RoseBud;
