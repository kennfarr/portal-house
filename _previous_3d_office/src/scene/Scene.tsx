/**
 * The 3D scene (lazy-loaded chunk). Wires quality settings, lights, building,
 * rooms, doors, character and camera together, and starts the intro once
 * every asset has loaded.
 */
import { Suspense, useEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import { EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import { NeutralToneMapping, PCFShadowMap } from 'three';
import gsap from 'gsap';
import { useStore } from '@/state/store';
import { QUALITY, type QualityTier } from '@/services/capabilities';
import { ROOM_LAYOUTS } from './layout';
import { Building } from './Building';
import { Lobby } from './Lobby';
import { Room } from './Room';
import { Door } from './Door';
import { Character } from './character/Character';
import { CameraRig } from './CameraRig';
import { Lighting } from './Lighting';
import { cancelTravel, resetExperience, selectRoom, skipIntro, skipTravel, startIntro } from './director';
import { registerSceneActions } from '@/state/actions';
import { runtime } from './runtime';
import { applySceneTheme, SCENE_BACKGROUND } from './theme';


function StartWhenReady() {
  useEffect(() => {
    // Runs once every suspended asset (the character GLB) is ready.
    const id = window.setTimeout(() => startIntro(), 60);
    return () => window.clearTimeout(id);
  }, []);
  return null;
}

function ContextWatch({ onLost }: { onLost: () => void }) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    const el = gl.domElement;
    const handler = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    el.addEventListener('webglcontextlost', handler);
    return () => el.removeEventListener('webglcontextlost', handler);
  }, [gl, onLost]);
  return null;
}

const LOWER: Record<QualityTier, QualityTier> = { high: 'medium', medium: 'low', low: 'low' };

export default function Scene({ onContextLost }: { onContextLost: () => void }) {
  const quality = useStore((s) => s.quality);
  const theme = useStore((s) => s.theme);
  const q = QUALITY[quality];
  // Swap the palette before the themed children re-mount (keyed by theme below).
  useMemo(() => applySceneTheme(theme), [theme]);
  const bg = SCENE_BACKGROUND[theme];

  useEffect(() => {
    if (import.meta.env.DEV) (window as unknown as Record<string, unknown>).__portal = { gsap, runtime, store: useStore };
    registerSceneActions({ select: selectRoom, skipIntro, cancel: cancelTravel, skip: skipTravel, reset: resetExperience });
    return () => registerSceneActions(null);
  }, []);

  return (
    <Canvas
      className="!fixed inset-0"
      shadows={q.shadows ? { type: PCFShadowMap } : false}
      dpr={q.dpr}
      gl={{ antialias: !q.ambientOcclusion, powerPreference: 'high-performance', toneMapping: NeutralToneMapping, toneMappingExposure: 1.0 }}
      camera={{ fov: 34, near: 0.3, far: 220, position: [0, 18, 30] }}
      onPointerMove={(e) => {
        if (e.pointerType !== 'mouse') return;
        runtime.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
        runtime.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
      }}
      onPointerMissed={() => {
        const st = useStore.getState();
        if (st.phase === 'explore') st.setHovered(null);
      }}
      aria-hidden="true"
    >
      <color attach="background" args={[bg]} />
      <fog attach="fog" args={[bg, 40, 90]} />
      <ContextWatch onLost={onContextLost} />
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => {
          const st = useStore.getState();
          if (st.quality !== 'low') st.setQuality(LOWER[st.quality]);
        }}
      />
      <Lighting key={`light-${theme}`} shadows={q.shadows} mapSize={q.shadowMapSize} theme={theme} />
      <Suspense fallback={null}>
        {/* everything that bakes palette colours re-mounts on a theme switch; the character stays */}
        <group key={theme}>
          <Building />
          <Lobby />
          {ROOM_LAYOUTS.map((l) => (
            <group key={l.id}>
              <Room layout={l} />
              <Door layout={l} />
            </group>
          ))}
        </group>
        <Character />
        <StartWhenReady />
      </Suspense>
      <CameraRig />
      {q.ambientOcclusion && (
        <EffectComposer multisampling={4} enableNormalPass={false}>
          <N8AO halfRes aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} color="#1e1e1e" quality="medium" />
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
