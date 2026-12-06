import React, { Suspense, useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import RoseBushComposition from './components/RoseBushComposition';
import GardenBackground from './components/GardenBackground';
import SceneLighting from './components/SceneLighting';
import CameraRig, { DEFAULT_CAMERA_POS } from './components/CameraRig';
import ControlsUI from './components/ControlsUI';

function App() {
  const [autoRotate, setAutoRotate] = useState(false);
  const [windEnabled, setWindEnabled] = useState(true);
  const [dofEnabled, setDofEnabled] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);

  const handleResetCamera = useCallback(() => {
    setAutoRotate(false);
    setResetSignal((prev) => prev + 1);
  }, []);

  const handleToggleAutoRotate = useCallback(() => {
    setAutoRotate((prev) => !prev);
  }, []);

  const handleToggleWind = useCallback(() => {
    setWindEnabled((prev) => !prev);
  }, []);

  const handleToggleDof = useCallback(() => {
    setDofEnabled((prev) => !prev);
  }, []);

  return (
    <main className="app-viewport">
      <Canvas
        shadows="soft"
        dpr={[1, 2]}
        camera={{
          position: [DEFAULT_CAMERA_POS.x, DEFAULT_CAMERA_POS.y, DEFAULT_CAMERA_POS.z],
          fov: 36,
          near: 0.1,
          far: 70,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
        }}
      >
        <color attach="background" args={['#0d2011']} />

        <Suspense fallback={null}>
          <GardenBackground />
          <RoseBushComposition windEnabled={windEnabled} />
          <SceneLighting dofEnabled={dofEnabled} />
        </Suspense>

        <CameraRig autoRotate={autoRotate} resetSignal={resetSignal} />
      </Canvas>

      <ControlsUI
        autoRotate={autoRotate}
        onToggleAutoRotate={handleToggleAutoRotate}
        onResetCamera={handleResetCamera}
        windEnabled={windEnabled}
        onToggleWind={handleToggleWind}
        dofEnabled={dofEnabled}
        onToggleDof={handleToggleDof}
      />
    </main>
  );
}

export default App;
