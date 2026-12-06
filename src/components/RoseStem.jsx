import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import {
  buildStemThornsGeometry,
  buildTaperedTubeGeometry,
} from '../geometry/foliageGeometry';
import {
  createRoseStemMaterial,
  createRoseThornMaterial,
  sharedBotanicalUniforms,
} from '../materials/roseMaterials';
import { lerp } from '../utils/noise';
import CompoundLeaf from './CompoundLeaf';

const RoseStem = React.memo(function RoseStem({
  points = [
    [0, -3, 0],
    [0, 0, 0],
  ],
  radiusStart = 0.072,
  radiusEnd = 0.048,
  stemColor = '#93ba72',
  thornCount = 10,
  thornScale = 1.0,
  leaves = [],
  headOffsetRotation = [0, 0, 0],
  swayPhase = 0,
  swayAmplitude = 1.0,
  seed = 303,
  children,
}) {
  const branchRef = useRef();
  const basePivot = useMemo(() => new THREE.Vector3(...points[0]), [points]);

  const {
    stemGeometry,
    thornsGeometry,
    stemMaterial,
    thornMaterial,
    leafAttachments,
    tipPosition,
    tipQuaternion,
  } = useMemo(() => {
    // Express curve relative to basePivot so wind sway pivots naturally from branch base!
    const relPoints = points.map(
      (p) => new THREE.Vector3(p[0] - basePivot.x, p[1] - basePivot.y, p[2] - basePivot.z)
    );
    const curve = new THREE.CatmullRomCurve3(relPoints, false, 'catmullrom', 0.45);

    const { geometry: sGeo } = buildTaperedTubeGeometry(curve, {
      radiusStart,
      radiusEnd,
      tubularSegments: 52,
      radialSegments: 14,
    });

    const tGeo = buildStemThornsGeometry(curve, {
      radiusStart,
      radiusEnd,
      thornCount,
      thornScale,
      tMin: 0.06,
      tMax: 0.86,
      seed,
    });

    const sMat = createRoseStemMaterial({ color: stemColor, roughness: 0.52 });
    const tMat = createRoseThornMaterial();

    // Compute exact flush attachment transforms for each compound leaf along the curved stem
    const upRef = new THREE.Vector3(0, 0, 1);
    const computedLeaves = leaves.map((leaf, idx) => {
      const t = leaf.t ?? 0.5;
      const nodePos = curve.getPointAt(t);
      const tangent = curve.getTangentAt(t).normalize();

      const normal = new THREE.Vector3().crossVectors(tangent, upRef);
      if (normal.lengthSq() < 0.001) normal.set(1, 0, 0);
      normal.normalize();
      const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();

      const az = leaf.azimuth ?? idx * 2.4;
      const radialDir = normal
        .clone()
        .multiplyScalar(Math.cos(az))
        .addScaledVector(binormal, Math.sin(az))
        .normalize();

      const rAtNode = lerp(radiusStart, radiusEnd, Math.pow(t, 0.85));
      const attachPos = nodePos.clone().addScaledVector(radialDir, rAtNode * 0.9);

      // Local +Z of CompoundLeaf extends outward along radialDir, tilted upward by pitch
      const pitch = leaf.pitch ?? 0.35; // positive lifts leaf slightly upward from horizontal
      const leafDir = radialDir
        .clone()
        .multiplyScalar(Math.cos(pitch))
        .addScaledVector(tangent, Math.sin(pitch))
        .normalize();

      const sideAxis = new THREE.Vector3().crossVectors(tangent, leafDir).normalize();
      const leafUp = new THREE.Vector3().crossVectors(leafDir, sideAxis).normalize();

      const basis = new THREE.Matrix4().makeBasis(sideAxis, leafUp, leafDir);
      const quat = new THREE.Quaternion().setFromRotationMatrix(basis);

      if (leaf.roll) {
        const rollQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), leaf.roll);
        quat.multiply(rollQ);
      }

      return {
        ...leaf,
        key: `leaf-${idx}-${seed}`,
        position: [attachPos.x, attachPos.y, attachPos.z],
        quaternion: quat,
        windPhase: seed * 0.17 + idx * 1.3,
      };
    });

    // Compute exact stem tip position & tangent orientation for mounting RoseFlower / RoseBud
    const endPos = curve.getPointAt(1.0);
    const endTangent = curve.getTangentAt(1.0).normalize();
    const alignQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      endTangent
    );
    const extraQuat = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(headOffsetRotation[0], headOffsetRotation[1], headOffsetRotation[2], 'YXZ')
    );
    alignQuat.multiply(extraQuat);

    return {
      stemGeometry: sGeo,
      thornsGeometry: tGeo,
      stemMaterial: sMat,
      thornMaterial: tMat,
      leafAttachments: computedLeaves,
      tipPosition: [endPos.x, endPos.y, endPos.z],
      tipQuaternion: alignQuat,
    };
  }, [points, basePivot, radiusStart, radiusEnd, stemColor, thornCount, thornScale, leaves, headOffsetRotation, seed]);

  useEffect(() => {
    return () => {
      stemGeometry.dispose();
      if (thornsGeometry) thornsGeometry.dispose();
      stemMaterial.dispose();
      thornMaterial.dispose();
    };
  }, [stemGeometry, thornsGeometry, stemMaterial, thornMaterial]);

  // Smooth organic wind sway of individual rose stem around its woody base joint
  useFrame(({ clock }) => {
    if (!branchRef.current) return;
    const t = clock.getElapsedTime();
    const w = sharedBotanicalUniforms.uWindStrength.value * swayAmplitude;
    const swayZ = (Math.sin(t * 0.92 + swayPhase) * 0.018 + Math.sin(t * 1.85 + swayPhase * 1.7) * 0.007) * w;
    const swayX = (Math.cos(t * 0.76 + swayPhase * 0.8) * 0.013 + Math.sin(t * 1.45 + swayPhase) * 0.005) * w;
    branchRef.current.rotation.z = swayZ;
    branchRef.current.rotation.x = swayX;
  });

  return (
    <group position={[basePivot.x, basePivot.y, basePivot.z]}>
      <group ref={branchRef}>
        <mesh geometry={stemGeometry} material={stemMaterial} castShadow receiveShadow />
        {thornsGeometry && (
          <mesh geometry={thornsGeometry} material={thornMaterial} castShadow receiveShadow />
        )}

        {leafAttachments.map((leaf) => (
          <CompoundLeaf
            key={leaf.key}
            position={leaf.position}
            quaternion={leaf.quaternion}
            scale={leaf.scale ?? 1.0}
            leafletCount={leaf.leafletCount ?? 5}
            arch={leaf.arch ?? 0.24}
            tint={leaf.tint ?? '#ffffff'}
            seed={leaf.seed ?? seed + 11}
            windPhase={leaf.windPhase}
          />
        ))}

        {children && (
          <group position={tipPosition} quaternion={tipQuaternion}>
            {children}
          </group>
        )}
      </group>
    </group>
  );
});

export default RoseStem;
