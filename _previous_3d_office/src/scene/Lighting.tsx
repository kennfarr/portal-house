import { useEffect, useRef } from 'react';
import { Environment, Lightformer } from '@react-three/drei';
import { Vector3, type DirectionalLight } from 'three';
import { FOOTPRINT, LOBBY } from './layout';
import { SUN_DIR } from './Building';

/**
 * Warm, soft lighting: a sky/ground hemisphere fill, one shadow-casting sun,
 * a warm lobby light, and a procedural environment map (no HDR download) for
 * gentle highlights on wood, ceramics and glass. Rooms add their own light.
 */
const LIGHTS = {
  light: { hemi: ['#ffffff', '#d2d0cc', 1.35], sun: ['#fffaf2', 2.3], lobby: ['#ffeedb', 6, 11], env: 0.55 },
  // evening: dim cool moonlight through the windows, warm pools of lamp light inside
  dark: { hemi: ['#aeb9d2', '#2a2420', 0.85], sun: ['#9fb3dc', 0.9], lobby: ['#ffcf94', 11, 14], env: 0.22 },
} as const;

export function Lighting({ shadows, mapSize, theme = 'light' }: { shadows: boolean; mapSize: number; theme?: 'light' | 'dark' }) {
  const L = LIGHTS[theme];
  const sun = useRef<DirectionalLight>(null);
  const cx = (FOOTPRINT.minX + FOOTPRINT.maxX) / 2;
  const cz = (FOOTPRINT.minZ + FOOTPRINT.maxZ) / 2;
  const halfW = (FOOTPRINT.maxX - FOOTPRINT.minX) / 2 + 5;
  const halfD = (FOOTPRINT.maxZ - FOOTPRINT.minZ) / 2 + 5;

  useEffect(() => {
    const l = sun.current;
    if (!l) return;
    l.target.position.set(cx, 0, cz);
    l.target.updateMatrixWorld();
  }, [cx, cz]);

  const sunPos = SUN_DIR.clone().multiplyScalar(30).add(new Vector3(cx, 0, cz));
  const extent = Math.max(halfW, halfD) + 2;

  return (
    <>
      <hemisphereLight args={[L.hemi[0], L.hemi[1], L.hemi[2]]} />
      <directionalLight
        ref={sun}
        position={[sunPos.x, sunPos.y, sunPos.z]}
        intensity={L.sun[1]}
        color={L.sun[0]}
        castShadow={shadows}
        shadow-mapSize={[mapSize, mapSize]}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={1}
        shadow-camera-far={70}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <pointLight position={[0, 2.6, (LOBBY.minZ + LOBBY.maxZ) / 2]} color={L.lobby[0]} intensity={L.lobby[1]} distance={L.lobby[2]} decay={1.4} />
      <Environment resolution={128} frames={1} environmentIntensity={L.env}>
        <Lightformer form="rect" intensity={2.2} color="#ffffff" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={[16, 16, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#eef2f5" position={[-10, 3, 0]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="rect" intensity={1.0} color="#f6efe6" position={[10, 3, 0]} rotation-y={-Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="ring" intensity={1.2} color="#ffffff" position={[0, 4, 10]} scale={4} />
        <Lightformer form="rect" intensity={0.6} color="#dcdcda" position={[0, -2, 0]} rotation-x={-Math.PI / 2} scale={[20, 20, 1]} />
      </Environment>
    </>
  );
}
