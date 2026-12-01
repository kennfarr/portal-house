import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CRYSTAL_OUTLINE } from './shapes';
import type { FrameProps } from './types';

const noRaycast = () => null;

interface Shard {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  scale: THREE.Vector3;
}

/** Deterministic PRNG so the sculpture is identical on every load. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildShards(): Shard[] {
  const rand = mulberry32(7);
  const shards: Shard[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const pts = CRYSTAL_OUTLINE.map(([x, y]) => new THREE.Vector2(x, y));

  // Shards along the arch outline, pointing outward.
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i]!;
    const b = pts[i + 1]!;
    const seg = b.clone().sub(a);
    const len = seg.length();
    const n = new THREE.Vector2(seg.y, -seg.x).normalize(); // outward for this winding
    if (n.x * (a.x + b.x) < 0 && Math.abs(a.x + b.x) > 0.01) n.negate();
    const count = Math.max(2, Math.round(len / 0.32));
    for (let k = 0; k < count; k++) {
      const t = (k + rand() * 0.6) / count;
      const p = a.clone().lerp(b, t);
      const dir = new THREE.Vector3(n.x + (rand() - 0.5) * 0.6, n.y + (rand() - 0.5) * 0.6 + 0.25, (rand() - 0.5) * 0.9).normalize();
      const length = 0.5 + rand() * 1.1;
      const thick = 0.12 + rand() * 0.12;
      shards.push({
        pos: new THREE.Vector3(p.x + dir.x * length * 0.45, p.y + dir.y * length * 0.45, dir.z * length * 0.3),
        quat: new THREE.Quaternion().setFromUnitVectors(up, dir),
        scale: new THREE.Vector3(thick, length, thick * (0.7 + rand() * 0.6)),
      });
    }
  }
  // Monumental clusters at each foot.
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const dir = new THREE.Vector3(side * (0.25 + rand() * 0.7), 1, (rand() - 0.5) * 0.8).normalize();
      const length = 1.2 + rand() * 2.4;
      const thick = 0.22 + rand() * 0.22;
      shards.push({
        pos: new THREE.Vector3(side * (1.55 + rand() * 0.7), length * 0.38, (rand() - 0.5) * 1.1),
        quat: new THREE.Quaternion().setFromUnitVectors(up, dir),
        scale: new THREE.Vector3(thick, length, thick),
      });
    }
  }
  return shards;
}

/** Room 03 — a sculptural pointed arch grown from faceted crystal. */
export function CrystalFrame({ anim, accent, color }: FrameProps) {
  const shardMesh = useRef<THREE.InstancedMesh>(null);
  const orbit = useRef<THREE.InstancedMesh>(null);
  const shards = useMemo(buildShards, []);

  const crystal = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#2b2340',
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.18,
        roughness: 0.14,
        metalness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
        iridescence: 0.7,
        iridescenceIOR: 1.6,
        flatShading: true,
      }),
    [color],
  );
  useEffect(() => () => crystal.dispose(), [crystal]);

  const outline = useMemo(() => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 0; i < CRYSTAL_OUTLINE.length - 1; i++) {
      const [ax, ay] = CRYSTAL_OUTLINE[i]!;
      const [bx, by] = CRYSTAL_OUTLINE[i + 1]!;
      path.add(new THREE.LineCurve3(new THREE.Vector3(ax, ay, 0.03), new THREE.Vector3(bx, by, 0.03)));
    }
    return new THREE.TubeGeometry(path, 160, 0.035, 6, false);
  }, []);
  useEffect(() => () => outline.dispose(), [outline]);

  const ORBIT_COUNT = 9;
  const orbitData = useMemo(() => {
    const rand = mulberry32(21);
    return Array.from({ length: ORBIT_COUNT }, () => ({
      r: 2.2 + rand() * 1.0,
      y: 3.2 + rand() * 3.2,
      speed: 0.15 + rand() * 0.25,
      phase: rand() * Math.PI * 2,
      s: 0.12 + rand() * 0.18,
    }));
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    shards.forEach((s, i) => {
      m.compose(s.pos, s.quat, s.scale);
      shardMesh.current?.setMatrixAt(i, m);
    });
    if (shardMesh.current) shardMesh.current.instanceMatrix.needsUpdate = true;
  }, [shards]);

  const tmp = useMemo(() => ({ m: new THREE.Matrix4(), p: new THREE.Vector3(), q: new THREE.Quaternion(), e: new THREE.Euler(), s: new THREE.Vector3() }), []);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const energy = 1 + anim.hover * 1.5 + anim.activate * 5;
    crystal.emissiveIntensity = (0.16 + anim.hover * 0.35 + anim.activate * 1.6) * (1 - anim.dim * 0.7) * anim.reveal;
    if (!orbit.current) return;
    orbitData.forEach((d, i) => {
      const a = d.phase + t * d.speed * energy;
      const r = d.r * (1 - anim.activate * 0.45);
      tmp.p.set(Math.cos(a) * r, d.y + Math.sin(t * 0.7 + d.phase) * 0.2, Math.sin(a) * r * 0.5);
      tmp.e.set(t * d.speed * 2, t * d.speed * 3, 0);
      tmp.q.setFromEuler(tmp.e);
      tmp.s.set(d.s * 0.6, d.s * 1.8, d.s * 0.6);
      tmp.m.compose(tmp.p, tmp.q, tmp.s);
      orbit.current!.setMatrixAt(i, tmp.m);
    });
    orbit.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh ref={shardMesh} args={[undefined, undefined, shards.length]} material={crystal} castShadow raycast={noRaycast}>
        <octahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <instancedMesh ref={orbit} args={[undefined, undefined, ORBIT_COUNT]} material={crystal} raycast={noRaycast}>
        <octahedronGeometry args={[1, 0]} />
      </instancedMesh>
      <mesh geometry={outline} material={accent} raycast={noRaycast} />
      <mesh geometry={outline} material={accent} position={[0, 0, -0.35]} scale={[1.12, 1.06, 1]} raycast={noRaycast} />
      {/* Faceted dais */}
      <mesh material={crystal} position={[0, 0.02, 0.2]} rotation={[0, Math.PI / 6, 0]} receiveShadow raycast={noRaycast}>
        <cylinderGeometry args={[2.1, 2.3, 0.04, 6]} />
      </mesh>
    </group>
  );
}
