import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FrameProps } from './types';

const W = 2.6; // opening width
const H = 5.2; // opening height
const noRaycast = () => null;

/** Thin rectangular outline built from four boxes. */
function Outline({ w, h, t, z, material }: { w: number; h: number; t: number; z: number; material: THREE.Material }) {
  return (
    <group position={[0, h / 2, z]}>
      <mesh material={material} position={[0, h / 2, 0]} raycast={noRaycast}>
        <boxGeometry args={[w + t, t, t]} />
      </mesh>
      <mesh material={material} position={[-w / 2, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[t, h, t]} />
      </mesh>
      <mesh material={material} position={[w / 2, 0, 0]} raycast={noRaycast}>
        <boxGeometry args={[t, h, t]} />
      </mesh>
    </group>
  );
}

/** Room 01 — a monumental rectangular gateway with recessed, breathing jamb lights. */
export function MonolithFrame({ anim, body, accent }: FrameProps) {
  const jambs = useRef<THREE.Group>(null);
  const shards = useRef<THREE.Group>(null);

  const shardData = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        x: (i - 3) * 0.62 + (Math.random() - 0.5) * 0.2,
        y: 8.6 + Math.random() * 1.2,
        s: 0.14 + Math.random() * 0.22,
        speed: 0.3 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
      })),
    [],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const energy = 1 + anim.hover * 1.5 + anim.activate * 4;
    if (jambs.current) {
      jambs.current.children.forEach((child, i) => {
        child.position.z = 0.75 - i * 0.5 + Math.sin(t * 0.9 * energy + i * 1.1) * 0.06 - anim.activate * i * 0.15;
      });
    }
    if (shards.current) {
      shards.current.children.forEach((child, i) => {
        const d = shardData[i]!;
        child.position.y = d.y + Math.sin(t * d.speed + d.phase) * 0.25 + anim.activate * 0.8;
        child.rotation.x = t * d.speed * 0.6 * energy;
        child.rotation.y = t * d.speed * 0.9;
      });
    }
  });

  return (
    <group>
      {/* Pylons */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * (W / 2 + 0.6), 0, 0]}>
          <mesh material={body} position={[0, 3.7, 0]} castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[1.2, 7.4, 1.6]} />
          </mesh>
          {/* Base plinth */}
          <mesh material={body} position={[0, 0.3, 0]} raycast={noRaycast}>
            <boxGeometry args={[1.5, 0.6, 1.9]} />
          </mesh>
          {/* Front light strip */}
          <mesh material={accent} position={[side * -0.32, 3.6, 0.81]} raycast={noRaycast}>
            <boxGeometry args={[0.05, 6.2, 0.03]} />
          </mesh>
          {/* Inner-face fluting */}
          {[-0.45, 0, 0.45].map((z) => (
            <mesh key={z} material={body} position={[side * -0.61, 3.4, z]} raycast={noRaycast}>
              <boxGeometry args={[0.04, 6.4, 0.18]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Lintel & recessed panel */}
      <mesh material={body} position={[0, H + 0.5, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[W, 1.0, 1.6]} />
      </mesh>
      <mesh material={body} position={[0, 6.8, -0.15]} raycast={noRaycast}>
        <boxGeometry args={[W, 1.2, 1.3]} />
      </mesh>
      <mesh material={accent} position={[0, H + 0.05, 0.81]} raycast={noRaycast}>
        <boxGeometry args={[W - 0.2, 0.03, 0.02]} />
      </mesh>

      {/* Stepped crown */}
      <mesh material={body} position={[0, 7.575, 0]} castShadow raycast={noRaycast}>
        <boxGeometry args={[5.4, 0.35, 1.9]} />
      </mesh>
      <mesh material={body} position={[0, 7.9, 0]} raycast={noRaycast}>
        <boxGeometry args={[4.1, 0.3, 1.5]} />
      </mesh>
      <mesh material={accent} position={[0, 7.6, 0.96]} raycast={noRaycast}>
        <boxGeometry args={[3.4, 0.035, 0.02]} />
      </mesh>

      {/* Recessed, breathing jamb outlines lining the opening */}
      <group ref={jambs}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <Outline w={W - i * 0.08} h={H - i * 0.06} t={0.045} z={0} material={accent} />
          </group>
        ))}
      </group>

      {/* Threshold */}
      <mesh material={body} position={[0, 0.015, 0.2]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[W + 0.2, 0.03, 2.2]} />
      </mesh>
      <mesh material={accent} position={[0, 0.032, 1.2]} raycast={noRaycast}>
        <boxGeometry args={[W, 0.01, 0.03]} />
      </mesh>

      {/* Floating fragments above the crown */}
      <group ref={shards}>
        {shardData.map((d, i) => (
          <mesh key={i} material={i % 3 === 0 ? accent : body} position={[d.x, d.y, 0]} scale={d.s} raycast={noRaycast}>
            <boxGeometry args={[1, 1.6, 1]} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
