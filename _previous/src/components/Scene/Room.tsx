import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { RESOLVED_PORTALS } from '@/services/navigation';
import { runtime } from './runtime';

const PILLAR_RADIUS = 15.5;
const PILLAR_SLOTS = 20;
const PILLAR_HEIGHT = 15;
const WALL_RADIUS = 18.5;
const WALL_HEIGHT = 7;
const CEILING_Y = 15;
const noRaycast = () => null;

/** Portal angles measured like CylinderGeometry theta: 0 at +Z, increasing toward +X. */
const portalThetas = RESOLVED_PORTALS.map((p) => Math.atan2(p.position[0], p.position[2]));

function angularDistance(a: number, b: number) {
  const d = Math.abs(((a - b + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
  return d;
}

/** Pillar positions, leaving clear sightlines directly behind each portal. */
function pillarThetas() {
  const out: number[] = [];
  for (let i = 0; i < PILLAR_SLOTS; i++) {
    const theta = (i / PILLAR_SLOTS) * Math.PI * 2 + Math.PI / PILLAR_SLOTS;
    if (portalThetas.some((p) => angularDistance(p, theta) < 0.17)) continue;
    out.push(theta);
  }
  return out;
}

/** Wall arcs behind each portal plus the back wall; gaps open onto the vista. */
function wallArcs(): Array<[number, number]> {
  const arcs: Array<[number, number]> = portalThetas.map((t) => [t - 0.36, 0.72]);
  arcs.push([-0.95, 1.9]); // behind the camera
  return arcs;
}

export function Room() {
  const pillars = useMemo(pillarThetas, []);
  const pillarMesh = useRef<THREE.InstancedMesh>(null);
  const plinthMesh = useRef<THREE.InstancedMesh>(null);
  const capitalMesh = useRef<THREE.InstancedMesh>(null);
  const stripMesh = useRef<THREE.InstancedMesh>(null);
  const beamMesh = useRef<THREE.InstancedMesh>(null);
  const BEAMS = 24;

  const mats = useMemo(
    () => ({
      stone: new THREE.MeshStandardMaterial({ color: '#1b1e25', roughness: 0.62, metalness: 0.28 }),
      wall: new THREE.MeshStandardMaterial({ color: '#12151b', roughness: 0.85, metalness: 0.15, side: THREE.BackSide }),
      trim: new THREE.MeshStandardMaterial({ color: '#2a2b2f', roughness: 0.3, metalness: 0.9 }),
      light: new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color('#ffd9ad'), emissiveIntensity: 0 }),
      cool: new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color('#8fb8ff'), emissiveIntensity: 0, side: THREE.DoubleSide }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    const one = new THREE.Vector3(1, 1, 1);
    const pos = new THREE.Vector3();
    pillars.forEach((theta, i) => {
      const x = Math.sin(theta) * PILLAR_RADIUS;
      const z = Math.cos(theta) * PILLAR_RADIUS;
      q.setFromAxisAngle(up, theta);
      m.compose(pos.set(x, PILLAR_HEIGHT / 2, z), q, one);
      pillarMesh.current?.setMatrixAt(i, m);
      m.compose(pos.set(x, 0.35, z), q, one);
      plinthMesh.current?.setMatrixAt(i, m);
      m.compose(pos.set(x, PILLAR_HEIGHT - 0.25, z), q, one);
      capitalMesh.current?.setMatrixAt(i, m);
      const ri = PILLAR_RADIUS - 0.52;
      m.compose(pos.set(Math.sin(theta) * ri, 6.2, Math.cos(theta) * ri), q, one);
      stripMesh.current?.setMatrixAt(i, m);
    });
    for (let i = 0; i < BEAMS; i++) {
      const theta = (i / BEAMS) * Math.PI * 2;
      const r = (5.4 + PILLAR_RADIUS) / 2;
      q.setFromAxisAngle(up, theta);
      m.compose(pos.set(Math.sin(theta) * r, CEILING_Y - 0.2, Math.cos(theta) * r), q, one);
      beamMesh.current?.setMatrixAt(i, m);
    }
    for (const mesh of [pillarMesh, plinthMesh, capitalMesh, stripMesh, beamMesh]) {
      if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
    }
  }, [pillars]);

  useFrame((state) => {
    const r = runtime.world.reveal;
    const t = state.clock.elapsedTime;
    mats.light.emissiveIntensity = r * (2.2 + runtime.world.energy * 1.2);
    mats.cool.emissiveIntensity = r * (0.9 + Math.sin(t * 0.6) * 0.1);
  });

  const arcs = useMemo(wallArcs, []);

  return (
    <group>
      {/* Pillars */}
      <instancedMesh ref={pillarMesh} args={[undefined, undefined, pillars.length]} material={mats.stone} castShadow receiveShadow raycast={noRaycast}>
        <boxGeometry args={[1.0, PILLAR_HEIGHT, 1.0]} />
      </instancedMesh>
      <instancedMesh ref={plinthMesh} args={[undefined, undefined, pillars.length]} material={mats.trim} raycast={noRaycast}>
        <boxGeometry args={[1.5, 0.7, 1.5]} />
      </instancedMesh>
      <instancedMesh ref={capitalMesh} args={[undefined, undefined, pillars.length]} material={mats.trim} raycast={noRaycast}>
        <boxGeometry args={[1.45, 0.5, 1.45]} />
      </instancedMesh>
      <instancedMesh ref={stripMesh} args={[undefined, undefined, pillars.length]} material={mats.light} raycast={noRaycast}>
        <boxGeometry args={[0.07, 10.5, 0.03]} />
      </instancedMesh>

      {/* Partial walls with emissive bands */}
      {arcs.map(([start, length], i) => (
        <group key={i}>
          <mesh material={mats.wall} position={[0, WALL_HEIGHT / 2, 0]} receiveShadow raycast={noRaycast}>
            <cylinderGeometry args={[WALL_RADIUS, WALL_RADIUS, WALL_HEIGHT, 48, 1, true, start, length]} />
          </mesh>
          <mesh material={mats.trim} position={[0, WALL_HEIGHT + 0.12, 0]} raycast={noRaycast}>
            <cylinderGeometry args={[WALL_RADIUS + 0.25, WALL_RADIUS + 0.25, 0.24, 48, 1, false, start, length]} />
          </mesh>
          {[0.55, 4.6].map((y) => (
            <mesh key={y} material={mats.cool} position={[0, y, 0]} raycast={noRaycast}>
              <cylinderGeometry args={[WALL_RADIUS - 0.05, WALL_RADIUS - 0.05, 0.035, 48, 1, true, start, length]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Open ceiling lattice: oculus, concentric rings and radial beams */}
      <group position={[0, CEILING_Y, 0]}>
        <mesh material={mats.trim} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[5.2, 0.42, 16, 96]} />
        </mesh>
        <mesh material={mats.light} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.42, 0]} raycast={noRaycast}>
          <torusGeometry args={[5.0, 0.045, 8, 96]} />
        </mesh>
        <mesh material={mats.stone} rotation={[Math.PI / 2, 0, 0]} raycast={noRaycast}>
          <torusGeometry args={[10.4, 0.26, 12, 128]} />
        </mesh>
        <mesh material={mats.stone} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} raycast={noRaycast}>
          <torusGeometry args={[PILLAR_RADIUS, 0.5, 12, 160]} />
        </mesh>
        <mesh material={mats.cool} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.3, 0]} raycast={noRaycast}>
          <torusGeometry args={[10.4, 0.03, 6, 128]} />
        </mesh>
      </group>
      <instancedMesh ref={beamMesh} args={[undefined, undefined, BEAMS]} material={mats.stone} castShadow raycast={noRaycast}>
        <boxGeometry args={[0.35, 0.55, PILLAR_RADIUS - 5.4]} />
      </instancedMesh>
    </group>
  );
}
