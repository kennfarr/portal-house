import { RoundedBox } from '@react-three/drei';
import { cylinder, potGeometry, sphere } from '../geometry';
import { mat, PALETTE } from '../materials';
import { WALL_H } from '../layout';

type V3 = [number, number, number];

/** Dome pendant hanging from a ceiling beam (beam top sits at wall height). */
export function Pendant({ position, color = PALETTE.coral, drop = 0.9 }: { position: V3; color?: string; drop?: number }) {
  const y = WALL_H - 0.12 - drop;
  return (
    <group position={[position[0], 0, position[2]]}>
      <mesh position-y={y + drop / 2} scale={[0.008, drop, 0.008]} geometry={cylinder(6)} material={mat.dark()} />
      <mesh position-y={WALL_H - 0.12} scale={[0.07, 0.03, 0.07]} geometry={cylinder(16)} material={mat.ceramic(color)} />
      <group position-y={y}>
        <mesh rotation-x={Math.PI} geometry={potGeometry(0.3, 0.06, 0.24, 'bowl')} material={mat.ceramic(color)} castShadow />
        <mesh position-y={-0.2} scale={[0.25, 0.03, 0.25]} geometry={sphere(20)} material={mat.glow('#fff0c8', 2.2)} />
      </group>
    </group>
  );
}

/** Rounded timber beam spanning two points at the top of the walls. */
export function Beam({ from, to }: { from: [number, number]; to: [number, number] }) {
  const dx = to[0] - from[0];
  const dz = to[1] - from[1];
  const len = Math.hypot(dx, dz);
  return (
    <RoundedBox
      args={[len, 0.18, 0.2]}
      radius={0.05}
      smoothness={3}
      position={[(from[0] + to[0]) / 2, WALL_H - 0.12, (from[1] + to[1]) / 2]}
      rotation-y={Math.atan2(-dz, dx)}
      castShadow
    >
      <primitive object={mat.woodDark()} attach="material" />
    </RoundedBox>
  );
}

export function FloorLamp({ position, rotation = 0, shade = PALETTE.cream }: { position: V3; rotation?: number; shade?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.02} scale={[0.18, 0.04, 0.18]} geometry={cylinder(24)} material={mat.metal()} castShadow />
      <mesh position-y={0.8} scale={[0.02, 1.6, 0.02]} geometry={cylinder(8)} material={mat.metal()} />
      <mesh position-y={1.62} geometry={potGeometry(0.2, 0.26, 0.3, 'tapered')} rotation-x={Math.PI} material={mat.fabric(shade)} castShadow />
      <mesh position-y={1.45} scale={[0.16, 0.05, 0.16]} geometry={sphere(16)} material={mat.glow('#fff0c8', 1.8)} />
    </group>
  );
}

export function DeskLamp({ position, rotation = 0, color = PALETTE.coral }: { position: V3; rotation?: number; color?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.015} scale={[0.08, 0.03, 0.08]} geometry={cylinder(20)} material={mat.plastic(color)} />
      <mesh position={[0, 0.17, -0.04]} rotation-x={-0.3} scale={[0.012, 0.32, 0.012]} geometry={cylinder(8)} material={mat.dark()} />
      <mesh position={[0, 0.32, 0.03]} rotation-x={0.9} scale={[0.012, 0.22, 0.012]} geometry={cylinder(8)} material={mat.dark()} />
      <group position={[0, 0.36, 0.12]} rotation-x={2.4}>
        <mesh geometry={potGeometry(0.08, 0.03, 0.1, 'bowl')} material={mat.plastic(color)} castShadow />
        <mesh position-y={0.09} scale={[0.06, 0.01, 0.06]} geometry={sphere(12)} material={mat.glow('#fff0c8', 2)} />
      </group>
    </group>
  );
}

/** Half-dome wall light. */
export function Sconce({ position, rotation = 0, color = PALETTE.trim }: { position: V3; rotation?: number; color?: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh scale={[0.09, 0.09, 0.02]} geometry={cylinder(20)} rotation-x={Math.PI / 2} material={mat.metal()} />
      <mesh position-z={0.06} scale={[0.12, 0.12, 0.08]} geometry={sphere(20)} material={mat.glow('#fff3d6', 1.6)} />
      <mesh position={[0, -0.02, 0.05]} scale={[0.15, 0.08, 0.1]} geometry={sphere(16)} material={mat.ceramic(color)} />
    </group>
  );
}

/** Ceiling-free "floating" ring chandelier for the lobby. */
export function RingLight({ position, radius = 0.8, drop = 0.7 }: { position: V3; radius?: number; drop?: number }) {
  const y = WALL_H - 0.12 - drop;
  return (
    <group position={[position[0], 0, position[2]]}>
      {[0, 1, 2].map((i) => (
        <mesh
          key={i}
          position={[Math.cos((i / 3) * Math.PI * 2) * radius * 0.7, y + drop / 2 + 0.05, Math.sin((i / 3) * Math.PI * 2) * radius * 0.7]}
          rotation-z={Math.cos((i / 3) * Math.PI * 2) * -0.35}
          rotation-x={Math.sin((i / 3) * Math.PI * 2) * 0.35}
          scale={[0.006, drop + 0.15, 0.006]}
          geometry={cylinder(6)}
          material={mat.dark()}
        />
      ))}
      <mesh position-y={y} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius, 0.05, 14, 64]} />
        <primitive object={mat.glow('#fff1d1', 1.8)} attach="material" />
      </mesh>
      <mesh position-y={y + 0.04} rotation-x={Math.PI / 2}>
        <torusGeometry args={[radius, 0.06, 14, 64, Math.PI * 2]} />
        <primitive object={mat.metal()} attach="material" />
      </mesh>
    </group>
  );
}
