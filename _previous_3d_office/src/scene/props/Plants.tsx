import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { leafGeometry, potGeometry, sphere, cylinder } from '../geometry';
import { mat, PALETTE } from '../materials';

type V3 = [number, number, number];

export type PlantKind = 'monstera' | 'bush' | 'snake' | 'fern' | 'palm' | 'topiary';

interface PlantProps {
  kind?: PlantKind;
  position?: V3;
  rotation?: number;
  scale?: number;
  potColor?: string;
  potShape?: 'round' | 'tapered' | 'bowl';
  /** Shared mutable 0..1 value that makes the leaves wiggle (e.g. when a nearby door is hovered). */
  excite?: { current: number };
  seed?: number;
}

/** Stylised potted plant with a gentle idle sway. */
export function Plant({
  kind = 'monstera',
  position = [0, 0, 0],
  rotation = 0,
  scale = 1,
  potColor = PALETTE.terracotta,
  potShape = 'tapered',
  excite,
  seed = 1,
}: PlantProps) {
  const leaves = useRef<Group>(null);
  const phase = seed * 1.7;
  const potH = kind === 'bush' || kind === 'topiary' ? 0.42 : kind === 'snake' ? 0.5 : kind === 'palm' ? 0.52 : 0.46;
  const potR = kind === 'snake' ? 0.24 : kind === 'palm' ? 0.3 : 0.28;

  useFrame(({ clock }) => {
    const g = leaves.current;
    if (!g) return;
    const t = clock.elapsedTime + phase;
    const e = excite?.current ?? 0;
    g.rotation.z = Math.sin(t * 0.9) * 0.025 + Math.sin(t * 9) * 0.06 * e;
    g.rotation.x = Math.sin(t * 0.7 + 1) * 0.02 + Math.cos(t * 8) * 0.04 * e;
    const s = 1 + Math.sin(t * 10) * 0.025 * e;
    g.scale.set(s, 1 + (s - 1) * -0.6, s);
  });

  const parts = useMemo(() => {
    const r = mulberry(seed);
    if (kind === 'monstera') {
      return Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + r() * 0.5;
        const tilt = 0.5 + r() * 0.55;
        const len = 0.45 + r() * 0.4;
        return { a, tilt, len, s: 0.75 + r() * 0.45, m: i % 3 === 0 ? 'light' : i % 3 === 1 ? 'mid' : 'dark' };
      });
    }
    if (kind === 'palm') {
      // areca palm: tall arching fronds from a cluster of stems
      return Array.from({ length: 11 }, (_, i) => ({
        a: (i / 11) * Math.PI * 2 + r() * 0.5,
        tilt: 0.25 + r() * 0.55,
        len: 0.75 + r() * 0.55,
        s: 0.8 + r() * 0.3,
        m: i % 3 === 0 ? 'light' : i % 3 === 1 ? 'mid' : 'dark',
      }));
    }
    if (kind === 'topiary') {
      return Array.from({ length: 14 }, (_, i) => {
        const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
        const th = Math.PI * (1 + Math.sqrt(5)) * i;
        return { a: th, tilt: phi, len: 0, s: 0.11 + r() * 0.05, m: i % 2 ? 'light' : 'mid' };
      });
    }
    if (kind === 'snake' || kind === 'fern') {
      return Array.from({ length: kind === 'fern' ? 12 : 9 }, (_, i) => ({
        a: (i / (kind === 'fern' ? 12 : 9)) * Math.PI * 2 + r() * 0.4,
        tilt: kind === 'fern' ? 0.9 + r() * 0.4 : 0.08 + r() * 0.22,
        len: 0,
        s: 0.75 + r() * 0.5,
        m: i % 2 ? 'mid' : 'dark',
      }));
    }
    return Array.from({ length: 7 }, (_, i) => ({
      a: (i / 7) * Math.PI * 2,
      tilt: r(),
      len: r(),
      s: 0.7 + r() * 0.35,
      m: i % 2 ? 'light' : 'mid',
    }));
  }, [kind, seed]);

  const leafMat = (m: string) => (m === 'light' ? mat.leafLight() : m === 'dark' ? mat.leafDark() : mat.leaf());

  return (
    <group position={position} rotation-y={rotation} scale={scale}>
      <mesh geometry={potGeometry(potR, potR * 0.72, potH, potShape)} material={mat.ceramic(potColor)} castShadow receiveShadow />
      <mesh position-y={potH - 0.03} rotation-x={-Math.PI / 2} material={mat.soil()}>
        <circleGeometry args={[potR * 0.95, 20]} />
      </mesh>
      <group ref={leaves} position-y={potH - 0.02}>
        {kind === 'monstera' &&
          parts.map((p, i) => (
            <group key={i} rotation-y={p.a}>
              <mesh
                position={[0, p.len / 2, Math.sin(p.tilt) * p.len * 0.25]}
                rotation-x={p.tilt * 0.4}
                scale={[0.012, p.len, 0.012]}
                geometry={cylinder(6)}
                material={mat.leafDark()}
              />
              <mesh
                position={[0, p.len * 0.95, Math.sin(p.tilt) * p.len * 0.5]}
                rotation-x={p.tilt}
                scale={p.s}
                geometry={leafGeometry('heart')}
                material={leafMat(p.m)}
                castShadow
              />
            </group>
          ))}
        {(kind === 'snake' || kind === 'fern') &&
          parts.map((p, i) => (
            <group key={i} rotation-y={p.a}>
              <mesh
                rotation-x={p.tilt}
                position-z={0.04}
                scale={kind === 'fern' ? [p.s * 1.1, p.s * 0.9, p.s] : [p.s * 1.1, p.s * 1.5, p.s]}
                geometry={leafGeometry('long')}
                material={leafMat(p.m)}
                castShadow
              />
            </group>
          ))}
        {kind === 'palm' &&
          parts.map((p, i) => (
            <group key={i} rotation-y={p.a}>
              {/* stem */}
              <mesh position={[0, p.len * 0.35, Math.sin(p.tilt) * p.len * 0.17]} rotation-x={p.tilt * 0.5} scale={[0.01, p.len * 0.7, 0.01]} geometry={cylinder(5)} material={mat.leafDark()} />
              {/* arching frond: leaflets pairs along a curve that droops at the tip */}
              {Array.from({ length: 7 }, (_, k) => {
                const t = (k + 1) / 8;
                const bend = p.tilt + t * t * 1.3;
                const y = p.len * (0.45 + Math.sin(t * 2.2) * 0.55);
                const z = Math.sin(p.tilt) * p.len * 0.2 + t * p.len * 0.75;
                const ls = p.s * (0.75 - Math.abs(t - 0.45) * 0.6);
                return [-1, 1].map((sd) => (
                  <mesh
                    key={`${k}${sd}`}
                    position={[0, y, z]}
                    rotation={[bend + 0.3, 0, sd * 1.05]}
                    scale={[ls * 0.55, ls * 0.75, ls]}
                    geometry={leafGeometry('long')}
                    material={leafMat(p.m)}
                    castShadow={k % 2 === 0}
                  />
                ));
              })}
            </group>
          ))}
        {kind === 'topiary' && (
          <>
            <mesh position-y={0.36} scale={0.34} geometry={sphere(28)} material={mat.leaf()} castShadow />
            {parts.map((p, i) => (
              <mesh
                key={i}
                position={[Math.sin(p.tilt) * Math.cos(p.a) * 0.32, 0.36 + Math.cos(p.tilt) * 0.32, Math.sin(p.tilt) * Math.sin(p.a) * 0.32]}
                scale={p.s}
                geometry={sphere(14)}
                material={leafMat(p.m)}
              />
            ))}
          </>
        )}
        {kind === 'bush' && (
          <>
            <mesh position-y={0.34} scale={0.36} geometry={sphere(28)} material={mat.leaf()} castShadow />
            {parts.map((p, i) => (
              <mesh
                key={i}
                position={[Math.cos(p.a) * 0.2, 0.2 + p.tilt * 0.25, Math.sin(p.a) * 0.2]}
                scale={0.2 * p.s}
                geometry={sphere(20)}
                material={leafMat(p.m)}
                castShadow
              />
            ))}
          </>
        )}
      </group>
    </group>
  );
}

/** Outdoor rounded tree. */
export function Tree({ position, scale = 1, seed = 1 }: { position: V3; scale?: number; seed?: number }) {
  const blobs = useMemo(() => {
    const r = mulberry(seed);
    return Array.from({ length: 5 }, (_, i) => ({
      p: [(r() - 0.5) * 1.4, 2.6 + r() * 1.0 + (i === 0 ? 0.6 : 0), (r() - 0.5) * 1.4] as V3,
      s: 0.8 + r() * 0.5,
      c: i % 2 ? PALETTE.sage : PALETTE.sageDark,
    }));
  }, [seed]);
  return (
    <group position={position} scale={scale}>
      <mesh position-y={1.1} scale={[0.16, 2.2, 0.16]} geometry={cylinder(10)} material={mat.walnut()} castShadow />
      {blobs.map((b, i) => (
        <mesh key={i} position={b.p} scale={b.s} geometry={sphere(24)} material={mat.fabric(b.c)} castShadow />
      ))}
    </group>
  );
}

export function Shrub({ position, scale = 1, color = PALETTE.sage }: { position: V3; scale?: number; color?: string }) {
  return (
    <group position={position} scale={scale}>
      <mesh position-y={0.35} scale={[0.6, 0.45, 0.6]} geometry={sphere(20)} material={mat.fabric(color)} castShadow />
      <mesh position={[0.45, 0.25, 0.1]} scale={[0.4, 0.32, 0.4]} geometry={sphere(16)} material={mat.fabric(PALETTE.sageDark)} castShadow />
    </group>
  );
}

function mulberry(seed: number) {
  let a = seed * 2654435761;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
