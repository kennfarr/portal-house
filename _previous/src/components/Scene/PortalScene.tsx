import { Suspense, useEffect, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AdaptiveDpr, PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { RESOLVED_PORTALS } from '@/services/navigation';
import { QUALITY } from '@/services/capabilities';
import { useExperienceStore } from '@/state/useExperienceStore';
import { hoverPortal, playIntro, disposeDirector } from './director';
import { Room } from './Room';
import { Floor } from './Floor';
import { Lighting } from './Lighting';
import { Atmosphere } from './Atmosphere';
import { Portal } from './portals/Portal';
import { Character } from './character/Character';
import { CameraRig } from './CameraRig';
import { Effects } from './Effects';

/** Starts the intro once shaders have compiled and a few frames have rendered. */
function SceneReady() {
  const frames = useRef(0);
  const started = useRef(false);
  useFrame(() => {
    if (started.current) return;
    frames.current += 1;
    if (frames.current >= 3) {
      started.current = true;
      playIntro();
    }
  });
  return null;
}

interface PortalSceneProps {
  reducedMotion: boolean;
  onContextLost: () => void;
}

export default function PortalScene({ reducedMotion, onContextLost }: PortalSceneProps) {
  const quality = useExperienceStore((s) => s.quality);
  const setQuality = useExperienceStore((s) => s.setQuality);
  const q = QUALITY[quality];

  useEffect(() => () => disposeDirector(), []);

  return (
    <Canvas
      className="!fixed inset-0"
      shadows={q.shadows}
      dpr={q.dpr}
      gl={{ antialias: !q.postprocessing, powerPreference: 'high-performance', alpha: false, stencil: false }}
      camera={{ fov: 44, near: 0.1, far: 500, position: [0, 10, 22] }}
      onCreated={({ gl, scene }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
        scene.fog = new THREE.FogExp2('#0b1119', 0.0135);
        gl.domElement.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          onContextLost();
        });
      }}
      onPointerMissed={() => hoverPortal(null)}
      aria-hidden="true"
    >
      <color attach="background" args={['#05070b']} />
      <PerformanceMonitor
        onDecline={() => {
          const current = useExperienceStore.getState().quality;
          if (current === 'high') setQuality('medium');
          else if (current === 'medium') setQuality('low');
        }}
        flipflops={2}
      />
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <Atmosphere dustCount={q.dustCount} />
        <Room />
        <Floor reflections={q.reflections} />
        <Lighting shadows={q.shadows} shadowMapSize={q.shadowMapSize} />
        {RESOLVED_PORTALS.map((p) => (
          <Portal key={p.id} portal={p} particleCount={q.portalParticleCount} />
        ))}
        <Character />
        <CameraRig reducedMotion={reducedMotion} />
        {q.postprocessing && <Effects grain={quality === 'high'} />}
        <SceneReady />
      </Suspense>
    </Canvas>
  );
}
