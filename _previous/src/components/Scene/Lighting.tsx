import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { runtime } from './runtime';

interface LightingProps {
  shadows: boolean;
  shadowMapSize: number;
}

/**
 * A deliberately small light rig: one shadow-casting key from the oculus,
 * a cool rim, a warm fill and a hemisphere ambient. Portal lights live in <Portal>.
 * Reflections come from a procedural environment (no HDR download).
 */
export function Lighting({ shadows, shadowMapSize }: LightingProps) {
  const key = useRef<THREE.SpotLight>(null);
  const rim = useRef<THREE.DirectionalLight>(null);
  const fill = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);

  useEffect(() => {
    if (key.current) {
      key.current.target.position.set(0, 0, 0);
      key.current.target.updateMatrixWorld();
    }
  }, []);

  useFrame(() => {
    const r = runtime.world.reveal;
    const e = runtime.world.energy;
    // Ease-in curve so the room "powers up" during the intro.
    const lr = r * r * (3 - 2 * r);
    if (key.current) key.current.intensity = 420 * lr * (1 - e * 0.35);
    if (rim.current) rim.current.intensity = 0.9 * lr;
    if (fill.current) fill.current.intensity = 0.35 * lr;
    if (hemi.current) hemi.current.intensity = (0.08 + 0.45 * lr) * (1 - e * 0.3);
  });

  return (
    <>
      <hemisphereLight ref={hemi} args={['#8fa4c8', '#1c1510', 0.5]} />
      <spotLight
        ref={key}
        position={[0, 19, 0.5]}
        angle={0.36}
        penumbra={0.85}
        decay={2}
        distance={40}
        color="#ffe3c2"
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.02}
        shadow-camera-near={10}
        shadow-camera-far={24}
      />
      <directionalLight ref={rim} position={[-8, 9, -14]} color="#7fa6ff" intensity={0.9} />
      <directionalLight ref={fill} position={[5, 6, 12]} color="#ffd8b0" intensity={0.35} />

      {/* Procedural reflection environment — studio-like softboxes tinted to the scene. */}
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#05070b']} />
        <Lightformer form="ring" intensity={2.5} color="#ffdcb4" position={[0, 12, 0]} rotation={[Math.PI / 2, 0, 0]} scale={6} />
        <Lightformer form="rect" intensity={1.2} color="#ff8a4c" position={[0, 3, -12]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#45d9ff" position={[11, 3, -3]} rotation={[0, -Math.PI / 2, 0]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#a78bfa" position={[-11, 3, -4]} rotation={[0, Math.PI / 2, 0]} scale={[4, 6, 1]} />
        <Lightformer form="rect" intensity={0.4} color="#9ab4ff" position={[0, 4, 14]} rotation={[0, Math.PI, 0]} scale={[20, 3, 1]} />
      </Environment>
    </>
  );
}
