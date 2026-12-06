import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

export const DEFAULT_CAMERA_POS = new THREE.Vector3(0.06, 0.66, 5.95);
export const DEFAULT_CAMERA_TARGET = new THREE.Vector3(0.0, 0.24, 0.10);

const CameraRig = React.memo(function CameraRig({
  autoRotate = false,
  resetSignal = 0,
}) {
  const controlsRef = useRef();
  const isUserInteracting = useRef(false);
  const isResetting = useRef(false);
  const { camera } = useThree();

  // Trigger smooth camera reset whenever resetSignal increments
  useEffect(() => {
    if (resetSignal > 0) {
      isResetting.current = true;
    }
  }, [resetSignal]);

  useFrame(({ clock }, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    if (isResetting.current) {
      const step = Math.min(1, delta * 5.0);
      camera.position.lerp(DEFAULT_CAMERA_POS, step);
      controls.target.lerp(DEFAULT_CAMERA_TARGET, step);
      controls.update();

      if (
        camera.position.distanceTo(DEFAULT_CAMERA_POS) < 0.008 &&
        controls.target.distanceTo(DEFAULT_CAMERA_TARGET) < 0.008
      ) {
        camera.position.copy(DEFAULT_CAMERA_POS);
        controls.target.copy(DEFAULT_CAMERA_TARGET);
        isResetting.current = false;
      }
      return;
    }

    // Subtle cinematic breathing camera drift when idle (non-intrusive to user mouse control)
    if (!isUserInteracting.current) {
      const t = clock.getElapsedTime();
      if (!autoRotate) {
        const driftAzimuth = Math.sin(t * 0.34) * 0.00028;
        const driftPolar = Math.cos(t * 0.27) * 0.00016;
        const offset = camera.position.clone().sub(controls.target);
        const spherical = new THREE.Spherical().setFromVector3(offset);
        spherical.theta += driftAzimuth;
        spherical.phi = THREE.MathUtils.clamp(spherical.phi + driftPolar, 0.45, 2.35);
        offset.setFromSpherical(spherical);
        camera.position.copy(controls.target).add(offset);
      }
      controls.update();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      target={[DEFAULT_CAMERA_TARGET.x, DEFAULT_CAMERA_TARGET.y, DEFAULT_CAMERA_TARGET.z]}
      enableDamping
      dampingFactor={0.055}
      rotateSpeed={0.72}
      zoomSpeed={0.85}
      panSpeed={0.65}
      minDistance={2.1}
      maxDistance={9.5}
      minPolarAngle={0.35}
      maxPolarAngle={2.45}
      autoRotate={autoRotate}
      autoRotateSpeed={0.75}
      onStart={() => {
        isUserInteracting.current = true;
        isResetting.current = false;
      }}
      onEnd={() => {
        isUserInteracting.current = false;
      }}
    />
  );
});

export default CameraRig;
