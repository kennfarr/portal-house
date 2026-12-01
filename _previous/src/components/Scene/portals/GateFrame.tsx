import { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { FrameProps } from './types';

const CY = 2.45; // ring centre height (the ring sinks into a floor slot)
const R = 2.55;
const SEGMENTS = 30;
const noRaycast = () => null;

/** Room 02 — a segmented mechanical ring gate with counter-rotating rings. */
export function GateFrame({ anim, body, accent }: FrameProps) {
  const segRing = useRef<THREE.Group>(null);
  const segMesh = useRef<THREE.InstancedMesh>(null);
  const capMesh = useRef<THREE.InstancedMesh>(null);
  const arcA = useRef<THREE.Mesh>(null);
  const arcB = useRef<THREE.Mesh>(null);
  const spin = useRef({ a: 0, b: 0, s: 0 });

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3(1, 1, 1);
    const z = new THREE.Vector3(0, 0, 1);
    for (let i = 0; i < SEGMENTS; i++) {
      const a = (i / SEGMENTS) * Math.PI * 2;
      pos.set(Math.cos(a) * (R + 0.48), Math.sin(a) * (R + 0.48), 0);
      q.setFromAxisAngle(z, a);
      m.compose(pos, q, scl);
      segMesh.current?.setMatrixAt(i, m);
      pos.set(Math.cos(a) * (R + 0.74), Math.sin(a) * (R + 0.74), 0.0);
      m.compose(pos, q, scl);
      capMesh.current?.setMatrixAt(i, m);
    }
    if (segMesh.current) segMesh.current.instanceMatrix.needsUpdate = true;
    if (capMesh.current) capMesh.current.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((_, dt) => {
    const energy = 1 + anim.hover * 2 + anim.activate * 9;
    const s = spin.current;
    s.a += dt * 0.12 * energy;
    s.b -= dt * 0.22 * energy;
    s.s += dt * 0.05 * energy;
    if (segRing.current) segRing.current.rotation.z = s.s;
    if (arcA.current) arcA.current.rotation.z = s.a;
    if (arcB.current) arcB.current.rotation.z = s.b;
  });

  return (
    <group>
      <group position={[0, CY, 0]}>
        {/* Primary ring */}
        <mesh material={body} castShadow receiveShadow raycast={noRaycast}>
          <torusGeometry args={[R, 0.24, 20, 120]} />
        </mesh>
        {/* Inner light ring */}
        <mesh material={accent} position={[0, 0, 0.05]} raycast={noRaycast}>
          <torusGeometry args={[R - 0.24, 0.028, 8, 120]} />
        </mesh>
        {/* Back collar */}
        <mesh material={body} position={[0, 0, -0.32]} raycast={noRaycast}>
          <torusGeometry args={[R + 0.1, 0.16, 12, 120]} />
        </mesh>

        {/* Slowly rotating segmented outer ring */}
        <group ref={segRing}>
          <instancedMesh ref={segMesh} args={[undefined, undefined, SEGMENTS]} material={body} castShadow raycast={noRaycast}>
            <boxGeometry args={[0.32, 0.36, 0.56]} />
          </instancedMesh>
          <instancedMesh ref={capMesh} args={[undefined, undefined, SEGMENTS]} material={accent} raycast={noRaycast}>
            <boxGeometry args={[0.05, 0.22, 0.05]} />
          </instancedMesh>
        </group>

        {/* Counter-rotating arcs */}
        <mesh ref={arcA} material={accent} position={[0, 0, 0.32]} raycast={noRaycast}>
          <torusGeometry args={[R + 0.2, 0.022, 6, 120, Math.PI * 1.35]} />
        </mesh>
        <mesh ref={arcB} material={accent} position={[0, 0, 0.52]} raycast={noRaycast}>
          <torusGeometry args={[R + 0.8, 0.018, 6, 140, Math.PI * 0.7]} />
        </mesh>

        {/* Radial clamps */}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          return (
            <mesh key={i} material={body} position={[Math.cos(a) * R, Math.sin(a) * R, 0]} rotation={[0, 0, a]} raycast={noRaycast}>
              <boxGeometry args={[0.7, 0.2, 0.7]} />
            </mesh>
          );
        })}
      </group>

      {/* Side columns with arms holding the ring at 3 and 9 o'clock */}
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 3.7, 0, 0]}>
          <mesh material={body} position={[0, 2.4, 0]} castShadow receiveShadow raycast={noRaycast}>
            <boxGeometry args={[0.55, 4.8, 0.9]} />
          </mesh>
          <mesh material={body} position={[side * -0.55, CY, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.9, 0.34, 0.6]} />
          </mesh>
          <mesh material={accent} position={[0, 2.3, 0.46]} raycast={noRaycast}>
            <boxGeometry args={[0.04, 3.8, 0.02]} />
          </mesh>
          <mesh material={body} position={[0, 4.95, 0]} raycast={noRaycast}>
            <boxGeometry args={[0.75, 0.3, 1.1]} />
          </mesh>
        </group>
      ))}

      {/* Floor slot the ring descends into */}
      <mesh material={body} position={[0, 0.006, 0]} receiveShadow raycast={noRaycast}>
        <boxGeometry args={[7.2, 0.012, 1.3]} />
      </mesh>
      {[-0.66, 0.66].map((z) => (
        <mesh key={z} material={accent} position={[0, 0.014, z]} raycast={noRaycast}>
          <boxGeometry args={[7.0, 0.006, 0.025]} />
        </mesh>
      ))}
    </group>
  );
}
