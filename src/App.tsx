import { lazy, Suspense, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { Physics } from '@react-three/rapier';
import { CameraRig } from './components/canvas/CameraRig';
import { CampusLayout } from './components/canvas/Campus/CampusLayout';
import { Environment } from './components/canvas/Environment';
import { Player } from './components/canvas/Player';
import { ControlPanel } from './components/ui/ControlPanel';
import { Instructions } from './components/ui/Instructions';
import { LoadingScreen } from './components/ui/LoadingScreen';
import { useAudioManager } from './hooks/useAudioManager';

const Hotspot = lazy(() =>
  import('./components/canvas/Hotspot').then((m) => ({ default: m.Hotspot }))
);
const NPC = lazy(() =>
  import('./components/canvas/NPC').then((m) => ({ default: m.NPC }))
);
const Motorbike = lazy(() =>
  import('./components/canvas/Motorbike').then((m) => ({ default: m.Motorbike }))
);
const CampusCrowd = lazy(() =>
  import('./components/canvas/CampusCrowd').then((m) => ({ default: m.CampusCrowd }))
);
const Minimap = lazy(() =>
  import('./components/ui/Minimap').then((m) => ({ default: m.Minimap }))
);
const QuestTracker = lazy(() =>
  import('./components/ui/QuestTracker').then((m) => ({ default: m.QuestTracker }))
);
const DialogueBox = lazy(() =>
  import('./components/ui/DialogueBox').then((m) => ({ default: m.DialogueBox }))
);
const MobileControls = lazy(() =>
  import('./components/ui/MobileControls').then((m) => ({ default: m.MobileControls }))
);

export function App() {
  const { startProceduralMusic, stopProceduralMusic } = useAudioManager();

  // Start procedural background music (fallback if no music files)
  useEffect(() => {
    startProceduralMusic();
    return () => stopProceduralMusic();
  }, [startProceduralMusic, stopProceduralMusic]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <Canvas
        shadows="basic"
        dpr={[1, 1.25]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 60, near: 0.25, far: 1000, position: [0, 8, 75] }}
      >
        <Suspense fallback={null}>
          <Environment />
          <Physics gravity={[0, -20, 0]}>
            <CampusLayout />
            <Player />
            <Suspense fallback={null}>
              <NPC />
              <CampusCrowd />
              <Motorbike />
            </Suspense>
          </Physics>
          <Suspense fallback={null}>
            <Hotspot />
          </Suspense>
          <CameraRig />
        </Suspense>
      </Canvas>

      <Instructions />
      <ControlPanel />
      <Suspense fallback={null}>
        <QuestTracker />
        <Minimap />
        <MobileControls />
        <DialogueBox />
      </Suspense>
      <LoadingScreen />
    </div>
  );
}

export default App;
