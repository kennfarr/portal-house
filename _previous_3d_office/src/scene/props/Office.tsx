/**
 * Office furniture in the style of the reference: light birch cubby shelving
 * with books, boxes, vases and little plants; low cabinets under the windows;
 * white cone table lamps; laptops; a bordered rug. Everything is built from
 * rounded primitives and shared materials.
 */
import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { cylinder, potGeometry, sphere } from '../geometry';
import { mat, PALETTE, shade } from '../materials';
import { screenTexture } from '../textures';
import { Plant } from './Plants';

type V3 = [number, number, number];
interface Placed {
  position?: V3;
  rotation?: number;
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

const BOOK_COLORS = ['#2c2c2c', '#1b1b1b', '#5c5c5c', '#9c9c9c', '#f4f4f2', '#d6d6d4'] as const;

type CellKind = 'books' | 'box' | 'vase' | 'plant' | 'door' | 'empty' | 'binders';

/** One cube's contents, in cell-local space (origin at the cell's bottom centre, +z toward the viewer). */
function CellContents({ kind, s, seed, accent }: { kind: CellKind; s: number; seed: number; accent: string }) {
  const r = useMemo(() => mulberry(seed), [seed]);
  const items = useMemo(() => {
    const out: { p: V3; sz: V3; c: string; tilt?: number }[] = [];
    if (kind === 'books' || kind === 'binders') {
      let x = -s / 2 + 0.04;
      const n = kind === 'binders' ? 4 : 5 + Math.floor(r() * 4);
      const run = r() > 0.5 ? BOOK_COLORS[Math.floor(r() * 3)]! : null; // a run of matching spines, like the reference
      for (let i = 0; i < n && x < s / 2 - 0.05; i++) {
        const bw = kind === 'binders' ? 0.07 : 0.03 + r() * 0.03;
        const bh = s * (kind === 'binders' ? 0.78 : 0.55 + r() * 0.3);
        out.push({ p: [x + bw / 2, bh / 2, 0], sz: [bw, bh, s * 0.7], c: run ?? BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]! });
        x += bw + 0.005;
      }
      if (x < s / 2 - 0.12 && r() > 0.4) {
        // a leaning book
        out.push({ p: [x + 0.06, s * 0.27, 0], sz: [0.03, s * 0.58, s * 0.66], c: BOOK_COLORS[Math.floor(r() * BOOK_COLORS.length)]!, tilt: -0.35 });
      }
    }
    return out;
  }, [kind, s, r]);

  if (kind === 'books' || kind === 'binders') {
    return (
      <>
        {items.map((b, i) => (
          <mesh key={i} position={b.p} rotation-z={b.tilt ?? 0} scale={b.sz} material={mat.plastic(b.c)} castShadow>
            <boxGeometry />
          </mesh>
        ))}
      </>
    );
  }
  if (kind === 'box') {
    return (
      <RoundedBox args={[s * 0.72, s * 0.55, s * 0.7]} radius={0.02} smoothness={2} position-y={s * 0.275} castShadow>
        <primitive object={mat.plastic(PALETTE.trim)} attach="material" />
      </RoundedBox>
    );
  }
  if (kind === 'vase') {
    return (
      <>
        <mesh geometry={potGeometry(s * 0.14, s * 0.18, s * 0.42, 'round')} material={mat.ceramic(PALETTE.trim)} castShadow />
        <mesh position={[s * 0.25, 0, 0.02]} geometry={potGeometry(s * 0.1, s * 0.12, s * 0.26, 'round')} material={mat.ceramic(shade(accent, 0.15))} castShadow />
      </>
    );
  }
  if (kind === 'plant') {
    return <Plant kind="bush" position={[0, 0, 0]} scale={s * 0.75} potColor={PALETTE.trim} potShape="round" seed={seed} />;
  }
  if (kind === 'door') {
    return (
      <group position-z={s * 0.38}>
        <RoundedBox args={[s - 0.03, s - 0.03, 0.025]} radius={0.01} smoothness={2} position-y={s / 2} castShadow>
          <primitive object={mat.birch()} attach="material" />
        </RoundedBox>
        <mesh position={[s * 0.3, s * 0.5, 0.02]} rotation-x={Math.PI / 2} scale={[0.015, 0.03, 0.015]} geometry={cylinder(10)} material={mat.metal(PALETTE.metalGrey)} />
      </group>
    );
  }
  return null;
}

/**
 * Open cube shelving in light birch. `cells` picks each cube's contents
 * (row-major from the top-left); otherwise they are chosen from the seed.
 */
export function CubbyShelf({
  position,
  rotation = 0,
  cols = 4,
  rows = 4,
  cell = 0.42,
  d = 0.36,
  seed = 1,
  accent = PALETTE.seat,
  backs = true,
}: Placed & { cols?: number; rows?: number; cell?: number; d?: number; seed?: number; accent?: string; backs?: boolean }) {
  const t = 0.035;
  const w = cols * cell + t;
  const h = rows * cell + t;
  const kinds = useMemo(() => {
    const r = mulberry(seed);
    const bag: CellKind[] = ['books', 'books', 'books', 'box', 'vase', 'plant', 'door', 'binders', 'empty'];
    return Array.from({ length: cols * rows }, () => bag[Math.floor(r() * bag.length)]!);
  }, [cols, rows, seed]);
  const frame = mat.birch();
  return (
    <group position={position} rotation-y={rotation}>
      {/* back panels: a few cubes are backed in white for contrast */}
      {backs && (
        <RoundedBox args={[w, h, 0.02]} radius={0.008} smoothness={2} position={[0, h / 2 + 0.06, -d / 2 + 0.01]} receiveShadow>
          <primitive object={mat.birchDark()} attach="material" />
        </RoundedBox>
      )}
      {Array.from({ length: cols + 1 }, (_, i) => (
        <RoundedBox key={`v${i}`} args={[t, h, d]} radius={0.01} smoothness={2} position={[-w / 2 + t / 2 + i * cell, h / 2 + 0.06, 0]} castShadow receiveShadow>
          <primitive object={frame} attach="material" />
        </RoundedBox>
      ))}
      {Array.from({ length: rows + 1 }, (_, k) => (
        <RoundedBox key={`h${k}`} args={[w, t, d]} radius={0.01} smoothness={2} position={[0, 0.06 + t / 2 + k * cell, 0]} castShadow receiveShadow>
          <primitive object={frame} attach="material" />
        </RoundedBox>
      ))}
      {/* plinth */}
      <mesh position={[0, 0.03, 0.01]} scale={[w - 0.04, 0.06, d - 0.04]} material={mat.birchDark()}>
        <boxGeometry />
      </mesh>
      {kinds.map((k, i) => {
        const c = i % cols;
        const rr = rows - 1 - Math.floor(i / cols);
        const x = -w / 2 + t + c * cell + (cell - t) / 2;
        const y = 0.06 + t + rr * cell;
        const backed = backs && (i * 7 + seed) % 5 === 0;
        return (
          <group key={i} position={[x, y, 0]}>
            {backed && (
              <mesh position={[0, (cell - t) / 2, -d / 2 + 0.025]} scale={[cell - t, cell - t, 0.01]} material={mat.plastic(PALETTE.cubeBack)}>
                <boxGeometry />
              </mesh>
            )}
            <CellContents kind={k} s={cell - t} seed={seed * 31 + i} accent={accent} />
          </group>
        );
      })}
    </group>
  );
}

/** Low birch sideboard that sits under a window: closed doors and open cubes. */
export function LowCabinet({ position, rotation = 0, w = 2.2, h = 0.58, d = 0.42, seed = 3 }: Placed & { w?: number; h?: number; d?: number; seed?: number }) {
  const n = Math.max(2, Math.round(w / 0.55));
  const cw = w / n;
  const r = mulberry(seed);
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[w, h, d]} radius={0.025} smoothness={3} position-y={h / 2} castShadow receiveShadow>
        <primitive object={mat.birchDark()} attach="material" />
      </RoundedBox>
      <RoundedBox args={[w + 0.04, 0.035, d + 0.04]} radius={0.012} smoothness={2} position-y={h + 0.017} castShadow receiveShadow>
        <primitive object={mat.birch()} attach="material" />
      </RoundedBox>
      {Array.from({ length: n }, (_, i) => {
        const x = -w / 2 + cw * (i + 0.5);
        const open = r() > 0.55;
        return open ? (
          <group key={i} position={[x, 0.05, d / 2 - 0.2]}>
            <CellContents kind={r() > 0.5 ? 'books' : 'binders'} s={Math.min(cw, h) - 0.08} seed={seed * 13 + i} accent={PALETTE.seat} />
          </group>
        ) : (
          <group key={i} position={[x, h / 2, d / 2 + 0.006]}>
            <RoundedBox args={[cw - 0.03, h - 0.07, 0.02]} radius={0.008} smoothness={2}>
              <primitive object={mat.birch()} attach="material" />
            </RoundedBox>
            <mesh position={[cw * 0.3, 0.12, 0.018]} scale={[0.012, 0.07, 0.012]} geometry={cylinder(8)} material={mat.metal(PALETTE.metalGrey)} />
          </group>
        );
      })}
    </group>
  );
}

/** White cone-shade table lamp. */
export function TableLamp({ position, rotation = 0, shade: shadeColor = '#ffffff', h = 0.42 }: Placed & { shade?: string; h?: number }) {
  return (
    <group position={position} rotation-y={rotation}>
      <mesh position-y={0.012} scale={[0.07, 0.024, 0.07]} geometry={cylinder(20)} material={mat.plastic(PALETTE.trim)} castShadow />
      <mesh position-y={h * 0.45} scale={[0.012, h * 0.9, 0.012]} geometry={cylinder(8)} material={mat.metal(PALETTE.metalGrey)} />
      <mesh position-y={h} rotation-x={Math.PI} geometry={potGeometry(0.07, 0.17, 0.2, 'tapered')} material={mat.fabric(shadeColor)} castShadow />
      <mesh position-y={h - 0.17} scale={[0.12, 0.03, 0.12]} geometry={sphere(14)} material={mat.glow('#fff2d2', 1.6)} />
    </group>
  );
}

/** Open laptop with a lit screen. */
export function Laptop({ position, rotation = 0, accent = PALETTE.seat }: Placed & { accent?: string }) {
  const tex = screenTexture('design', accent);
  return (
    <group position={position} rotation-y={rotation}>
      <RoundedBox args={[0.42, 0.02, 0.29]} radius={0.008} smoothness={2} position-y={0.01} castShadow>
        <primitive object={mat.dark()} attach="material" />
      </RoundedBox>
      <mesh position={[0, 0.021, 0.02]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.36, 0.15]} />
        <meshStandardMaterial color="#2c2a30" roughness={0.6} />
      </mesh>
      <group position={[0, 0.02, -0.14]} rotation-x={-0.28}>
        <RoundedBox args={[0.42, 0.28, 0.014]} radius={0.008} smoothness={2} position-y={0.14} castShadow>
          <primitive object={mat.dark()} attach="material" />
        </RoundedBox>
        <mesh position={[0, 0.14, 0.008]}>
          <planeGeometry args={[0.38, 0.24]} />
          <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={0.5} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/** A low tray of things on a shelf top: a lamp, a plant and a topiary, spaced along `w`. */
export function ShelfTop({ position, rotation = 0, w, seed = 1 }: Placed & { w: number; seed?: number }) {
  const r = mulberry(seed);
  const slots = Math.max(2, Math.floor(w / 0.6));
  return (
    <group position={position} rotation-y={rotation}>
      {Array.from({ length: slots }, (_, i) => {
        const x = -w / 2 + (w / slots) * (i + 0.5);
        const pick = (i + seed) % 3;
        return pick === 0 ? (
          <TableLamp key={i} position={[x, 0, 0]} />
        ) : pick === 1 ? (
          <Plant key={i} kind="fern" position={[x, 0, 0]} scale={0.42} potColor={i % 2 ? PALETTE.terracotta : PALETTE.trim} potShape="round" seed={seed + i} />
        ) : (
          <Plant key={i} kind="topiary" position={[x, 0, 0]} scale={0.5 + r() * 0.1} potColor={PALETTE.trim} seed={seed + i} />
        );
      })}
    </group>
  );
}
