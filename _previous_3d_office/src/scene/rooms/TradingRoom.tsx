import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import type { Group, Texture } from 'three';
import { cylinder, roundedPlate, sphere } from '../geometry';
import { mat, mix, PALETTE } from '../materials';
import { BookStack, Desk, Frame, Keyboard, Mug, OfficeChair, Rug, Sofa, Table } from '../props/Furniture';
import { CubbyShelf, LowCabinet, ShelfTop, TableLamp } from '../props/Office';
import { DeskLamp, FloorLamp } from '../props/Lamps';
import { Plant } from '../props/Plants';
import { tickerTapeTexture, tradingTexture, type TradingKind } from '../textures';
import type { InteriorProps } from './types';

type V3 = [number, number, number];

/** A slim-bezel screen showing a market texture. */
function Screen({ position, rotation = [0, 0, 0], w, h, map }: { position: V3; rotation?: V3; w: number; h: number; map: Texture }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={roundedPlate(w + 0.04, h + 0.04, 0.03, 0.02)} material={mat.dark()} castShadow />
      <mesh position-z={0.026}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={map} emissive="#ffffff" emissiveMap={map} emissiveIntensity={0.7} roughness={0.35} />
      </mesh>
    </group>
  );
}

/**
 * A trader's monitor wall: 3 × 2 screens on a pole mount, the outer columns
 * angled in. Faces +Z (toward whoever sits at the desk).
 */
function MonitorArray({ position, seed, cols = 3 }: { position: V3; seed: number; cols?: number }) {
  const sw = 0.58;
  const sh = 0.36;
  const kinds: TradingKind[] = ['candles', 'watchlist', 'line', 'heatmap', 'candles', 'depth'];
  const yRows = [0.42, 0.82];
  return (
    <group position={position}>
      {/* pole and cross bars */}
      <mesh position-y={0.55} scale={[0.025, 1.1, 0.025]} geometry={cylinder(10)} material={mat.dark()} />
      <mesh position-y={0.02} scale={[0.14, 0.03, 0.1]} geometry={cylinder(16)} material={mat.dark()} />
      {yRows.map((y) => (
        <mesh key={y} position={[0, y, -0.03]} rotation-z={Math.PI / 2} scale={[0.015, cols * (sw + 0.02), 0.015]} geometry={cylinder(8)} material={mat.dark()} />
      ))}
      {yRows.map((y, row) =>
        Array.from({ length: cols }, (_, c) => {
          const off = c - (cols - 1) / 2;
          const yaw = -off * 0.32;
          const x = off * (sw + 0.015) * Math.cos(off * 0.32);
          const z = Math.abs(off) * Math.sin(0.32) * (sw * 0.5);
          const kind = kinds[(row * cols + c + seed) % kinds.length]!;
          return <Screen key={`${row}${c}`} position={[x, y, z]} rotation={[row ? 0.08 : -0.04, yaw, 0]} w={sw} h={sh} map={tradingTexture(kind, seed * 7 + row * cols + c)} />;
        }),
      )}
    </group>
  );
}

/** Scrolling LED ticker across the top of the far wall. */
function TickerTape({ position, w }: { position: V3; w: number }) {
  const tex = useRef(tickerTapeTexture().clone());
  tex.current.repeat.set(w / 4, 1);
  tex.current.needsUpdate = true;
  useFrame((_, dt) => {
    tex.current.offset.x = (tex.current.offset.x + dt * 0.04) % 1;
  });
  return (
    <group position={position}>
      <mesh geometry={roundedPlate(w + 0.08, 0.26, 0.04, 0.03)} material={mat.dark()} />
      <mesh position-z={0.026}>
        <planeGeometry args={[w, 0.2]} />
        <meshBasicMaterial map={tex.current} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A grey cat curled up asleep (breathing slowly). */
function SleepingCat({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  const body = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (body.current) body.current.scale.y = 1 + Math.sin(clock.elapsedTime * 1.6) * 0.035;
  });
  const fur = mat.fabric('#77777a');
  const light = mat.fabric('#e4e4e4');
  return (
    <group position={position} rotation-y={rotation}>
      <group ref={body}>
        <mesh position-y={0.09} scale={[0.2, 0.1, 0.15]} geometry={sphere(20)} material={fur} castShadow />
        <mesh position={[0.15, 0.1, 0.06]} scale={0.085} geometry={sphere(18)} material={fur} castShadow />
        <mesh position={[0.2, 0.08, 0.1]} scale={[0.04, 0.03, 0.035]} geometry={sphere(10)} material={light} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[0.15 + s * 0.035, 0.18, 0.04]} rotation={[0, 0, -s * 0.3]} scale={[0.025, 0.05, 0.02]} geometry={cylinder(4)} material={fur} />
        ))}
        {/* tail wrapped around the front */}
        <mesh position={[-0.02, 0.04, 0.12]} rotation={[Math.PI / 2, 0, 0.2]} scale={[1, 1, 1]} material={fur}>
          <torusGeometry args={[0.15, 0.025, 8, 20, Math.PI * 0.9]} />
        </mesh>
      </group>
    </group>
  );
}

/** Knitted throw draped over a chair back and seat. */
function Throw({ position, rotation = 0, color }: { position: V3; rotation?: number; color: string }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.5, 0.5, 0.04]} radius={0.018} smoothness={2} position={[0, 0.12, -0.04]} rotation-x={-0.15} castShadow>
        <primitive object={mat.fabric(color)} attach="material" />
      </RoundedBox>
      <RoundedBox args={[0.5, 0.04, 0.32]} radius={0.018} smoothness={2} position={[0, -0.14, 0.12]} castShadow>
        <primitive object={mat.fabric(color)} attach="material" />
      </RoundedBox>
      {[-0.15, 0, 0.15].map((x) => (
        <mesh key={x} position={[x, 0.12, -0.015]} rotation-x={-0.15} scale={[0.04, 0.5, 0.01]} material={mat.fabric(PALETTE.cream)}>
          <boxGeometry />
        </mesh>
      ))}
    </group>
  );
}

/** Espresso machine with a little stack of cups. */
function CoffeeStation({ position, rotation = 0 }: { position: V3; rotation?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.34, 0.38, 0.3]} radius={0.04} smoothness={3} position-y={0.19} castShadow>
        <primitive object={mat.plastic('#c9ced3')} attach="material" />
      </RoundedBox>
      <RoundedBox args={[0.3, 0.06, 0.28]} radius={0.02} smoothness={2} position-y={0.4} castShadow>
        <primitive object={mat.dark()} attach="material" />
      </RoundedBox>
      <mesh position={[0, 0.25, 0.16]} scale={[0.03, 0.06, 0.03]} geometry={cylinder(10)} material={mat.dark()} />
      <Mug position={[0, 0.04, 0.17]} color={PALETTE.cream} />
      <Mug position={[0.26, 0, 0.05]} color={PALETTE.coral} />
      <Mug position={[0.34, 0, -0.06]} color={PALETTE.seat} />
    </group>
  );
}

/**
 * Room 02 as a trading room: three desks with six-screen monitor walls,
 * big chart screens and a scrolling ticker on the far wall, kept homey with
 * a rug, warm lamps, plants, a reading corner with a throw and a sleeping cat,
 * and a coffee station.
 */
export function TradingRoom({ w, d, accent, compact }: InteriorProps) {
  const far = -d / 2 + 0.13;
  const side = w / 2 - 0.13;
  const deskZ = -0.6;
  const deskXs = compact ? [0] : [-Math.min(3.6, w / 2 - 2.2), 0, Math.min(3.6, w / 2 - 2.2)];
  const bigX = Math.min(4.1, w / 2 - 1.9);
  return (
    <group>
      <Rug position={[0, 0, deskZ + 0.25]} w={compact ? 3.4 : Math.min(10, w - 2.4)} d={3.2} pattern="border" colors={[PALETTE.rugBeige, PALETTE.rugBorder, PALETTE.rugLine]} />

      {/* trading desks */}
      {deskXs.map((x, i) => (
        <group key={x}>
          <Desk position={[x, 0, deskZ]} w={2.5} d={0.95} />
          <MonitorArray position={[x, 0.76, deskZ - 0.3]} seed={i + 1} cols={compact ? 2 : 3} />
          <Keyboard position={[x - 0.1, 0.765, deskZ + 0.22]} />
          <mesh position={[x + 0.35, 0.775, deskZ + 0.24]} scale={[0.035, 0.02, 0.055]} geometry={sphere(12)} material={mat.dark()} />
          <Mug position={[x + 0.85, 0.76, deskZ + 0.15]} color={[PALETTE.coral, PALETTE.yellow, accent][i % 3]!} />
          <DeskLamp position={[x - 1.0, 0.76, deskZ - 0.15]} rotation={0.6} color={PALETTE.seat} />
          <Plant kind="bush" position={[x + 1.05, 0.76, deskZ - 0.25]} scale={0.26} potColor={PALETTE.trim} potShape="round" seed={90 + i} />
          <BookStack position={[x - 0.75, 0.76, deskZ + 0.25]} rotation={0.3} colors={[PALETTE.seat, PALETTE.cream, accent]} />
          <OfficeChair position={[x, 0, deskZ + 0.95]} rotation={Math.PI + (i - 1) * 0.15} />
        </group>
      ))}

      {/* far wall: chart screens either side of the window, ticker above */}
      {!compact &&
        [-1, 1].map((s) => (
          <Screen key={s} position={[s * bigX, 1.72, far + 0.04]} w={2.3} h={1.3} map={tradingTexture(s < 0 ? 'candles' : 'heatmap', s < 0 ? 11 : 12)} />
        ))}
      <TickerTape position={[0, 2.84, far + 0.03]} w={Math.min(w - 1.2, 11)} />
      <LowCabinet position={[0, 0, far + 0.24]} w={compact ? 2.0 : 3.0} seed={33} />
      <ShelfTop position={[0, 0.6, far + 0.24]} w={compact ? 1.8 : 2.8} seed={6} />

      {/* reading corner on the left: armchair with a throw and a sleeping cat */}
      <group>
        <Sofa position={[-side + 0.65, 0, d / 2 - 1.55]} rotation={Math.PI / 2 - 0.35} w={1.1} color={mix(PALETTE.seat, '#ffffff', 0.12)} pillow={PALETTE.yellow} />
        <Throw position={[-side + 0.55, 0.62, d / 2 - 1.55]} rotation={Math.PI / 2 - 0.35} color={PALETTE.coral} />
        <SleepingCat position={[-side + 0.85, 0.5, d / 2 - 1.45]} rotation={0.8} />
        <Table position={[-side + 0.75, 0, d / 2 - 0.55]} rx={0.3} rz={0.3} h={0.5} />
        <Mug position={[-side + 0.7, 0.5, d / 2 - 0.6]} color={accent} />
        <BookStack position={[-side + 0.85, 0.5, d / 2 - 0.45]} />
        <FloorLamp position={[-side + 0.35, 0, d / 2 - 2.45]} shade={PALETTE.cream} />
        <Frame position={[-side + 0.02, 1.75, d / 2 - 1.55]} rotation={Math.PI / 2} w={0.7} h={0.5} seed={7} colors={[PALETTE.seat, PALETTE.yellow, accent, PALETTE.coral]} />
      </group>

      {/* side walls: shelves in the far corners, cabinets under the windows */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <CubbyShelf position={[s * (side - 0.2), 0, -(d / 2 - 1.0)]} rotation={-s * (Math.PI / 2)} cols={4} rows={4} seed={100 + s} accent={accent} />
          <TableLamp position={[s * (side - 0.2), 1.79, -(d / 2 - 0.55)]} />
          <Plant kind="topiary" position={[s * (side - 0.2), 1.79, -(d / 2 - 1.5)]} scale={0.48} potColor={PALETTE.trim} seed={104 + s} />
          {!compact && <LowCabinet position={[s * (side - 0.24), 0, 0]} rotation={-s * (Math.PI / 2)} w={2.0} seed={110 + s} />}
        </group>
      ))}
      {/* coffee on the right-hand cabinet */}
      {!compact && <CoffeeStation position={[side - 0.24, 0.6, 0.2]} rotation={-Math.PI / 2} />}
      {!compact && <Plant kind="fern" position={[-side + 0.24, 0.6, 0.3]} scale={0.45} potColor={PALETTE.terracotta} potShape="round" seed={120} />}

      <Plant kind="palm" position={[side - 0.6, 0, d / 2 - 0.75]} scale={1.2} potColor={PALETTE.pot} seed={121} />
      <Plant kind="monstera" position={[side - 0.55, 0, 1.75]} scale={1.05} potColor={PALETTE.cream} seed={122} />
    </group>
  );
}
