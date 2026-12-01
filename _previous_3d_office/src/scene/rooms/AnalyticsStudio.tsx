import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Mesh } from 'three';
import { cylinder, sphere } from '../geometry';
import { mat, mix, PALETTE, shade } from '../materials';
import { Desk, Keyboard, Monitor, Mug, OfficeChair, Rug, Table, WallScreen } from '../props/Furniture';
import { CubbyShelf, Laptop, LowCabinet, ShelfTop, TableLamp } from '../props/Office';
import { Plant } from '../props/Plants';
import type { InteriorProps } from './types';

/** Five rounded bars that rise and fall like a live chart. */
function DataSculpture({ position, accent }: { position: [number, number, number]; accent: string }) {
  const bars = useRef<(Mesh | null)[]>([]);
  const cols = [accent, PALETTE.yellow, shade(accent, -0.15), PALETTE.teal, mix(accent, '#fff', 0.35)];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    bars.current.forEach((b, i) => {
      if (!b) return;
      const h = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(t * 0.9 + i * 1.3)) + i * 0.08;
      b.scale.y = h;
      b.position.y = 0.42 + h / 2;
    });
  });
  return (
    <group position={position}>
      <mesh position-y={0.2} scale={[0.75, 0.4, 0.75]} geometry={cylinder(40)} material={mat.ceramic(PALETTE.trim)} castShadow receiveShadow />
      <mesh position-y={0.41} scale={[0.78, 0.03, 0.78]} geometry={cylinder(40)} material={mat.wood()} />
      {cols.map((c, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bars.current[i] = m;
          }}
          position={[-0.44 + i * 0.22, 0.8, 0]}
          scale={[0.085, 0.6, 0.085]}
          geometry={cylinder(16)}
          material={mat.plastic(c)}
          castShadow
        />
      ))}
    </group>
  );
}

function Globe({ position }: { position: [number, number, number] }) {
  const g = useRef<Group>(null);
  useFrame((_, dt) => {
    if (g.current) g.current.rotation.y += dt * 0.3;
  });
  return (
    <group position={position}>
      <mesh position-y={0.03} scale={[0.12, 0.06, 0.12]} geometry={cylinder(20)} material={mat.metal()} />
      <mesh position-y={0.18} scale={[0.015, 0.26, 0.015]} geometry={cylinder(8)} material={mat.metal()} />
      <group ref={g} position-y={0.4} rotation-z={0.4}>
        <mesh scale={0.2} geometry={sphere(28)} material={mat.ceramic(PALETTE.sky)} castShadow />
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[Math.cos(i * 1.7) * 0.15, Math.sin(i * 2.3) * 0.1, Math.sin(i * 1.7) * 0.15]} scale={[0.09, 0.07, 0.09]} geometry={sphere(12)} material={mat.ceramic(PALETTE.sage)} />
        ))}
      </group>
    </group>
  );
}

/** Room 02: a calm analytics studio: wall screens, birch workstations with teal chairs, cube shelving. */
export function AnalyticsStudio({ w, d, accent, compact }: InteriorProps) {
  const far = -d / 2 + 0.13;
  const side = w / 2 - 0.13;
  const deskX = Math.min(2.8, w / 2 - 1.4);
  const screens: [number, 'line' | 'bars'][] = compact ? [[0, 'line']] : [[-(w / 4 + 0.45), 'line'], [w / 4 + 0.45, 'bars']];
  return (
    <group>
      <Rug position={[0, 0, -1.3]} w={3.4} round pattern="border" colors={[PALETTE.rugBeige, PALETTE.rugBorder, PALETTE.rugLine]} />

      {screens.map(([x, kind]) => (
        <WallScreen key={x} position={[x, 1.8, far + 0.04]} kind={kind} accent={accent} w={compact ? 1.4 : 1.9} h={compact ? 0.8 : 1.1} />
      ))}

      {/* low cabinet under the far window */}
      {!compact && (
        <>
          <LowCabinet position={[0, 0, far + 0.24]} w={2.8} seed={31} />
          <ShelfTop position={[0, 0.6, far + 0.24]} w={2.6} seed={4} />
        </>
      )}

      {/* two workstations facing the lobby glass */}
      {(compact ? [0.4] : [-1, 1]).map((s) => {
        const x = compact ? 0 : s * deskX;
        return (
          <group key={s}>
            <Desk position={[x, 0, 0.25]} w={2.0} d={0.9} />
            <Monitor position={[x - 0.42, 0.76, 0.1]} rotation={0.15} kind={s < 0 ? 'bars' : 'donut'} accent={accent} />
            <Laptop position={[x + 0.4, 0.76, 0.22]} rotation={-0.2} accent={accent} />
            <Keyboard position={[x - 0.35, 0.765, 0.5]} />
            <Mug position={[x + 0.85, 0.76, 0.45]} color={accent} />
            <OfficeChair position={[x, 0, 1.05]} rotation={Math.PI + s * 0.2} />
          </group>
        );
      })}

      {!compact && <DataSculpture position={[0, 0, -1.3]} accent={accent} />}

      {/* side walls: cube shelves beside the windows, a cabinet beneath them */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <CubbyShelf position={[s * (side - 0.2), 0, -(d / 2 - 1.0)]} rotation={-s * (Math.PI / 2)} cols={4} rows={4} seed={40 + s} accent={accent} />
          <TableLamp position={[s * (side - 0.2), 1.79, -(d / 2 - 0.55)]} />
          <Plant kind="topiary" position={[s * (side - 0.2), 1.79, -(d / 2 - 1.5)]} scale={0.48} potColor={PALETTE.trim} seed={44 + s} />
          {!compact && <LowCabinet position={[s * (side - 0.24), 0, 0]} rotation={-s * (Math.PI / 2)} w={2.0} seed={50 + s} />}
        </group>
      ))}
      <Table position={[side - 0.5, 0, 2.3]} rx={0.3} rz={0.3} h={0.55} top={PALETTE.trim} />
      <Globe position={[side - 0.5, 0.55, 2.3]} />

      <Plant kind="palm" position={[-side + 0.55, 0, far + 0.6]} scale={1.3} potColor={PALETTE.pot} seed={22} />
      <Plant kind="palm" position={[side - 0.55, 0, far + 0.6]} scale={1.2} potColor={PALETTE.pot} seed={23} />
      <Plant kind="topiary" position={[-side + 0.45, 0, 2.4]} scale={1.0} potColor={PALETTE.trim} seed={24} />
    </group>
  );
}
