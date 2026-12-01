/**
 * The building shell: plinth, floor, walls (with arched door openings and
 * rounded windows), window glass, exterior garden. Everything is generated
 * from `layout.ts`, so adding a room needs no changes here.
 */
import { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import { AdditiveBlending, DoubleSide, Shape, Vector3, type ExtrudeGeometry } from 'three';
import {
  BACK_LAYOUTS,
  BACK_ROOM_D,
  DOOR_H,
  DOOR_W,
  FOOTPRINT,
  HAS_LEFT,
  HAS_RIGHT,
  LOBBY,
  ROOM_LAYOUTS,
  SIDE_ROOM_W,
  WALL_H,
  WALL_T,
} from './layout';
import { rectFrame, roundedRectPath, softExtrude } from './geometry';
import { mat, PALETTE, themeState } from './materials';
import { daylightTexture, shaftTexture, woodFloor } from './textures';

type P2 = [number, number];

interface Hole {
  kind: 'door' | 'window' | 'glass';
  /** Centre along the wall, measured from `a`. */
  u: number;
  width: number;
  height: number;
  bottom: number;
}

interface WallSpec {
  key: string;
  a: P2;
  b: P2;
  holes: Hole[];
  exterior: boolean;
}

/** Sun direction (toward the light), shared with Lighting. */
export const SUN_DIR = new Vector3(-0.55, 0.78, 0.32).normalize();

/** Tall factory-style windows with slim slate frames and a grid of panes. */
function windowHole(u: number, width = 2.0): Hole {
  return { kind: 'window', u, width: width * 1.25, height: 2.0, bottom: 0.68 };
}

function buildWalls(): WallSpec[] {
  const walls: WallSpec[] = [];
  const doorHole = (u: number): Hole => ({ kind: 'door', u, width: DOOR_W, height: DOOR_H, bottom: 0 });
  const lobbyDepth = LOBBY.maxZ - LOBBY.minZ;

  // Lobby side walls: a door if there's a room, otherwise windows to the garden.
  walls.push({
    key: 'lobby-left',
    a: [LOBBY.minX, LOBBY.maxZ],
    b: [LOBBY.minX, LOBBY.minZ],
    holes: HAS_LEFT ? [doorHole(lobbyDepth / 2)] : [windowHole(lobbyDepth * 0.28), windowHole(lobbyDepth * 0.72)],
    exterior: !HAS_LEFT,
  });
  walls.push({
    key: 'lobby-right',
    a: [LOBBY.maxX, LOBBY.maxZ],
    b: [LOBBY.maxX, LOBBY.minZ],
    holes: HAS_RIGHT ? [doorHole(lobbyDepth / 2)] : [windowHole(lobbyDepth * 0.28), windowHole(lobbyDepth * 0.72)],
    exterior: !HAS_RIGHT,
  });

  // Lobby back wall: doors to the back rooms with glass partitions between them.
  const backHoles: Hole[] = [];
  const doorUs = BACK_LAYOUTS.map((l) => l.door.center.x - LOBBY.minX);
  doorUs.forEach((u) => backHoles.push(doorHole(u)));
  if (BACK_LAYOUTS.length) {
    const edges = [0.3, ...doorUs.flatMap((u) => [u - DOOR_W / 2 - 0.25, u + DOOR_W / 2 + 0.25]), LOBBY.maxX - LOBBY.minX - 0.3];
    for (let i = 0; i < edges.length; i += 2) {
      const s = edges[i]! + 0.35;
      const e = edges[i + 1]! - 0.35;
      if (e - s > 1.2) backHoles.push({ kind: 'glass', u: (s + e) / 2, width: e - s, height: 1.55, bottom: 0.85 });
    }
  } else {
    backHoles.push(windowHole(3), windowHole(8));
  }
  walls.push({ key: 'lobby-back', a: [LOBBY.minX, LOBBY.minZ], b: [LOBBY.maxX, LOBBY.minZ], holes: backHoles, exterior: !BACK_LAYOUTS.length });

  for (const s of [-1, 1] as const) {
    if (s === -1 ? !HAS_LEFT : !HAS_RIGHT) continue;
    const inner = s === -1 ? LOBBY.minX : LOBBY.maxX;
    const outer = inner + s * SIDE_ROOM_W;
    walls.push({
      key: `side-${s}-back`,
      a: [inner, LOBBY.minZ],
      b: [outer, LOBBY.minZ],
      holes: [windowHole(SIDE_ROOM_W / 2, 2.2)],
      exterior: true,
    });
    walls.push({
      key: `side-${s}-outer`,
      a: [outer, LOBBY.maxZ],
      b: [outer, LOBBY.minZ],
      holes: [windowHole(lobbyDepth * 0.27), windowHole(lobbyDepth * 0.73)],
      exterior: true,
    });
  }

  if (BACK_LAYOUTS.length) {
    const farZ = LOBBY.minZ - BACK_ROOM_D;
    walls.push({
      key: 'back-far',
      a: [LOBBY.minX, farZ],
      b: [LOBBY.maxX, farZ],
      holes: BACK_LAYOUTS.map((l) => windowHole(l.center.x - LOBBY.minX, Math.min(2.6, l.width - 1.4))),
      exterior: true,
    });
    for (const x of [LOBBY.minX, LOBBY.maxX]) {
      walls.push({ key: `back-side-${x}`, a: [x, LOBBY.minZ], b: [x, farZ], holes: [windowHole(BACK_ROOM_D / 2, 1.8)], exterior: true });
    }
    BACK_LAYOUTS.slice(1).forEach((l) => {
      const x = l.bounds.minX;
      walls.push({ key: `divider-${l.id}`, a: [x, LOBBY.minZ], b: [x, farZ], holes: [], exterior: false });
    });
  }
  return walls;
}

/** Extruded wall outline; doors are notches in the bottom edge, windows are holes. */
function wallGeometry(len: number, holes: Hole[]): ExtrudeGeometry {
  const ext = WALL_T / 2;
  const s = new Shape();
  const doors = holes.filter((h) => h.kind === 'door').sort((a, b) => a.u - b.u);
  s.moveTo(-ext, 0);
  for (const d of doors) {
    const r = d.width / 2;
    s.lineTo(d.u - r, 0);
    s.lineTo(d.u - r, d.height - r);
    s.absarc(d.u, d.height - r, r, Math.PI, 0, true);
    s.lineTo(d.u + r, 0);
  }
  s.lineTo(len + ext, 0);
  s.lineTo(len + ext, WALL_H);
  s.lineTo(-ext, WALL_H);
  s.lineTo(-ext, 0);
  for (const h of holes) {
    if (h.kind === 'door') continue;
    s.holes.push(roundedRectPath(new Shape(), h.u, h.bottom + h.height / 2, h.width, h.height, h.kind === 'glass' ? 0.25 : 0.06));
  }
  return softExtrude(s, WALL_T, 0.035, 20);
}

function Wall({ spec }: { spec: WallSpec }) {
  const [ax, az] = spec.a;
  const [bx, bz] = spec.b;
  const len = Math.hypot(bx - ax, bz - az);
  const rot = Math.atan2(-(bz - az), bx - ax);
  const geom = useMemo(() => wallGeometry(len, spec.holes), [len, spec.holes]);
  const sunFacing = useMemo(() => {
    // outward normal for exterior walls: perpendicular pointing away from building centre
    const n = new Vector3(-(bz - az), 0, bx - ax).normalize();
    const mid = new Vector3((ax + bx) / 2, 0, (az + bz) / 2);
    const c = new Vector3((FOOTPRINT.minX + FOOTPRINT.maxX) / 2, 0, (FOOTPRINT.minZ + FOOTPRINT.maxZ) / 2);
    if (n.dot(mid.sub(c)) < 0) n.negate();
    // which local Z side of the wall faces the interior
    const localZ = new Vector3(Math.sin(rot), 0, Math.cos(rot));
    return { facing: n.dot(SUN_DIR) > 0.25, inSign: localZ.dot(n) > 0 ? -1 : 1 };
  }, [ax, az, bx, bz, rot]);

  return (
    <group position={[ax, 0, az]} rotation-y={rot}>
      <mesh geometry={geom} material={mat.wall()} castShadow receiveShadow />
      {/* skirting board on both faces */}
      {[-1, 1].map((side) => (
        <RoundedBox key={side} args={[len, 0.12, 0.04]} radius={0.015} smoothness={2} position={[len / 2, 0.06, side * (WALL_T / 2 + 0.01)]}>
          <primitive object={mat.trim()} attach="material" />
        </RoundedBox>
      ))}
      {spec.holes.map((h, i) => (h.kind === 'door' ? null : <WindowFill key={i} hole={h} exterior={spec.exterior} shaft={spec.exterior && sunFacing.facing && themeState.current === 'light'} inSign={sunFacing.inSign} />))}
    </group>
  );
}

function WindowFill({ hole, exterior, shaft, inSign }: { hole: Hole; exterior: boolean; shaft: boolean; inSign: number }) {
  const cy = hole.bottom + hole.height / 2;
  const radius = hole.kind === 'glass' ? 0.25 : 0.06;
  const frameMat = exterior ? mat.frame() : mat.trim();
  const frame = rectFrame(hole.width - 0.07, hole.height - 0.07, 0.07, WALL_T + 0.06, Math.max(0.02, radius - 0.04));
  // pane grid: roughly 0.5 m columns, 0.5 m rows
  const cols = exterior ? Math.max(2, Math.round(hole.width / 0.5)) : 2;
  const rows = exterior ? Math.max(2, Math.round(hole.height / 0.5)) : 1;
  return (
    <group position={[hole.u, cy, 0]}>
      <mesh geometry={frame} material={frameMat} castShadow />
      <mesh material={mat.glass()}>
        <shapeGeometry args={[roundedRectPath(new Shape(), 0, 0, hole.width - 0.05, hole.height - 0.05, radius)]} />
      </mesh>
      {/* soft daylight behind the panes (no view of the outside, just bright sky) */}
      {exterior && (
        <mesh position-z={-inSign * (WALL_T / 2 + 0.02)}>
          <planeGeometry args={[hole.width - 0.04, hole.height - 0.04]} />
          <meshBasicMaterial map={daylightTexture()} side={DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {/* mullions and transoms */}
      {Array.from({ length: cols - 1 }, (_, i) => (
        <mesh key={`c${i}`} position-x={-hole.width / 2 + (hole.width / cols) * (i + 1)} scale={[0.035, hole.height - 0.08, 0.05]} material={frameMat}>
          <boxGeometry />
        </mesh>
      ))}
      {Array.from({ length: rows - 1 }, (_, i) => (
        <mesh key={`r${i}`} position-y={-hole.height / 2 + (hole.height / rows) * (i + 1)} scale={[hole.width - 0.08, 0.035, 0.05]} material={frameMat}>
          <boxGeometry />
        </mesh>
      ))}
      {/* sill: a birch ledge inside, a slim slate one outside */}
      {[-1, 1].map((side) => (
        <RoundedBox
          key={side}
          args={[hole.width + 0.2, 0.05, side * inSign > 0 || !exterior ? 0.2 : 0.1]}
          radius={0.02}
          position={[0, -hole.height / 2 - 0.04, side * (WALL_T / 2 + (side * inSign > 0 || !exterior ? 0.07 : 0.03))]}
          castShadow
        >
          <primitive object={exterior ? (side * inSign > 0 ? mat.birch() : mat.frame()) : mat.trim()} attach="material" />
        </RoundedBox>
      ))}
      {shaft && (
        <group scale-z={inSign}>
          <LightShaft width={hole.width} height={hole.height} />
        </group>
      )}
    </group>
  );
}

/** Soft additive light shaft falling into the room from a sunny window. */
function LightShaft({ width, height }: { width: number; height: number }) {
  const tex = shaftTexture();
  return (
    <mesh position={[0, -0.6, 1.1]} rotation-x={-0.95}>
      <planeGeometry args={[width * 0.95, height * 2.2]} />
      <meshBasicMaterial map={tex} transparent opacity={0.28} depthWrite={false} blending={AdditiveBlending} side={DoubleSide} toneMapped={false} />
    </mesh>
  );
}

interface Area {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/** Lobby + every room: floors and plinths follow the real rooms, not a bounding box. */
const AREAS: Area[] = [LOBBY, ...ROOM_LAYOUTS.map((l) => l.bounds)];

function FloorPiece({ area }: { area: Area }) {
  const w = area.maxX - area.minX;
  const d = area.maxZ - area.minZ;
  const tex = useMemo(() => {
    const t = woodFloor().clone();
    t.repeat.set(w / 4, d / 4);
    // align planks across pieces (world-space UVs)
    t.offset.set(area.minX / 4, -area.maxZ / 4);
    t.needsUpdate = true;
    return t;
  }, [w, d, area.minX, area.maxZ]);
  return (
    <mesh position={[(area.minX + area.maxX) / 2, 0, (area.minZ + area.maxZ) / 2]} rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={tex} roughness={0.42} metalness={0} envMapIntensity={0.9} />
    </mesh>
  );
}

function Plinth() {
  const m = 0.45;
  return (
    <>
      {AREAS.map((a, i) => (
        <RoundedBox
          key={i}
          args={[a.maxX - a.minX + m * 2, 0.6, a.maxZ - a.minZ + m * 2]}
          radius={0.22}
          smoothness={4}
          position={[(a.minX + a.maxX) / 2, -0.302, (a.minZ + a.maxZ) / 2]}
          receiveShadow
        >
          <primitive object={mat.ceramic(PALETTE.plinth)} attach="material" />
        </RoundedBox>
      ))}
    </>
  );
}

export function Building() {
  const walls = useMemo(buildWalls, []);
  return (
    <group>
      <Plinth />
      {AREAS.map((a, i) => (
        <FloorPiece key={i} area={a} />
      ))}
      {walls.map((w) => (
        <Wall key={w.key} spec={w} />
      ))}
    </group>
  );
}
