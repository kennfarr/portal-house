/**
 * Building layout, generated from the destination list.
 *
 *          ┌──────────── back rooms (split evenly) ───────────┐
 *          │   back-left   │     back      │   back-right     │
 *  ┌───────┼───────────────┴──────D────────┴──────────────────┼───────┐
 *  │ left  D                 LOBBY  (character)               D right │
 *  └───────┴──────────────────────────────────────────────────┴───────┘
 *                          (open front, camera side: +Z)
 *
 * All values are world units (≈ metres). The character starts in the lobby and
 * every room gets a door, a walking route and camera shots derived from here.
 */
import { CatmullRomCurve3, Vector3 } from 'three';
import { ROOMS, type ResolvedDestination } from '@/services/navigation';
import type { RoomSlot } from '@/types/config';

export const WALL_H = 3.0;
export const WALL_T = 0.26;
export const LOBBY = { minX: -6.5, maxX: 6.5, minZ: -5.5, maxZ: 5.5 } as const;
export const SIDE_ROOM_W = 8.5;
export const BACK_ROOM_D = 8;
export const DOOR_W = 1.4;
export const DOOR_H = 2.45;
export const CHARACTER_START = new Vector3(0, 0, 1.3);

export interface Shot {
  pos: Vector3;
  target: Vector3;
}

export interface RoomLayout {
  id: string;
  room: ResolvedDestination;
  slot: RoomSlot;
  /** Floor centre of the room. */
  center: Vector3;
  /** Extent along the door wall (room-local X). */
  width: number;
  /** Extent away from the lobby (room-local Z). */
  depth: number;
  /** Room-local +Z points at the lobby (the door wall is at local z = depth / 2). */
  rotationY: number;
  /** Which room-local X side is open to the camera: -1, +1, or 0 (enclosed). */
  openSide: -1 | 0 | 1;
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  door: {
    /** Centre of the doorway on the wall line (y = 0). */
    center: Vector3;
    /** Unit vector from the door into the lobby. */
    normal: Vector3;
    rotationY: number;
  };
  route: {
    curve: CatmullRomCurve3;
    length: number;
    /** Distance along the route where the character stops to open the door. */
    preDoorDist: number;
    /** Distance where the character crosses the threshold. */
    doorDist: number;
  };
  /** Where the character ends up inside the room. */
  inside: Vector3;
  enterShot: Shot;
}

const BACK_ORDER: readonly RoomSlot[] = ['back-left', 'back', 'back-right'];

function distanceAlong(curve: CatmullRomCurve3, p: Vector3): number {
  const N = 600;
  const lengths = curve.getLengths(N);
  let best = 0;
  let bestD = Infinity;
  const tmp = new Vector3();
  for (let i = 0; i <= N; i++) {
    curve.getPoint(i / N, tmp);
    const d = tmp.distanceToSquared(p);
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return lengths[best] ?? 0;
}

function buildRoom(room: ResolvedDestination, backRooms: ResolvedDestination[]): RoomLayout {
  let center: Vector3;
  let width: number;
  let depth: number;
  let normal: Vector3;
  let openSide: -1 | 0 | 1;

  if (room.slot === 'left' || room.slot === 'right') {
    const s = room.slot === 'left' ? -1 : 1;
    width = LOBBY.maxZ - LOBBY.minZ;
    depth = SIDE_ROOM_W;
    center = new Vector3(s * (LOBBY.maxX + SIDE_ROOM_W / 2), 0, (LOBBY.minZ + LOBBY.maxZ) / 2);
    normal = new Vector3(-s, 0, 0);
    // The open front (+Z world) is room-local -X for the left room, +X for the right.
    openSide = s === -1 ? -1 : 1;
  } else {
    const i = backRooms.indexOf(room);
    const n = backRooms.length;
    width = (LOBBY.maxX - LOBBY.minX) / n;
    depth = BACK_ROOM_D;
    center = new Vector3(LOBBY.minX + width * (i + 0.5), 0, LOBBY.minZ - BACK_ROOM_D / 2);
    normal = new Vector3(0, 0, 1);
    openSide = 0;
  }

  const rotationY = Math.atan2(normal.x, normal.z);
  const doorCenter = center.clone().addScaledVector(normal, depth / 2);
  const preDoor = doorCenter.clone().addScaledVector(normal, 1.1);
  const approach = doorCenter.clone().addScaledVector(normal, 2.2);
  const inside = doorCenter.clone().addScaledVector(normal, -Math.min(2.3, depth * 0.36));

  const start = CHARACTER_START.clone();
  const pts = [start];
  // Skip the approach point if it would make the route double back.
  if (approach.distanceTo(start) > 0.8) pts.push(approach);
  pts.push(preDoor, doorCenter, inside);
  const curve = new CatmullRomCurve3(pts, false, 'centripetal');
  curve.arcLengthDivisions = 600;
  const length = curve.getLength();

  const half = { x: room.slot === 'left' || room.slot === 'right' ? depth / 2 : width / 2, z: room.slot === 'left' || room.slot === 'right' ? width / 2 : depth / 2 };
  const bounds = {
    minX: center.x - half.x,
    maxX: center.x + half.x,
    minZ: center.z - half.z,
    maxZ: center.z + half.z,
  };

  let enterShot: Shot;
  if (openSide !== 0) {
    enterShot = {
      pos: inside.clone().add(new Vector3(0, 5.3, 6.2)).addScaledVector(normal, 1.6),
      target: inside.clone().add(new Vector3(0, 0.9, 0)).addScaledVector(normal, -0.5),
    };
  } else {
    enterShot = {
      // lower and further back so desks and screens read face-on; still clears the wall top
      pos: inside.clone().add(new Vector3(0, 7.3, 0)).addScaledVector(normal, 5.0),
      target: inside.clone().add(new Vector3(0, 0.9, 0)).addScaledVector(normal, -1.3),
    };
  }

  return {
    id: room.id,
    room,
    slot: room.slot,
    center,
    width,
    depth,
    rotationY,
    openSide,
    bounds,
    door: { center: doorCenter, normal, rotationY },
    route: {
      curve,
      length,
      preDoorDist: distanceAlong(curve, preDoor),
      doorDist: distanceAlong(curve, doorCenter),
    },
    inside,
    enterShot,
  };
}

const backRooms = BACK_ORDER.map((slot) => ROOMS.find((r) => r.slot === slot)).filter(
  (r): r is ResolvedDestination => !!r,
);

export const ROOM_LAYOUTS: readonly RoomLayout[] = ROOMS.map((r) => buildRoom(r, backRooms));

export function getLayout(id: string | null | undefined): RoomLayout | undefined {
  return id ? ROOM_LAYOUTS.find((l) => l.id === id) : undefined;
}

export const HAS_LEFT = ROOM_LAYOUTS.some((l) => l.slot === 'left');
export const HAS_RIGHT = ROOM_LAYOUTS.some((l) => l.slot === 'right');
export const BACK_LAYOUTS = ROOM_LAYOUTS.filter((l) => l.openSide === 0).sort((a, b) => a.center.x - b.center.x);

/** Whole-building footprint (for the plinth, shadows and camera framing). */
export const FOOTPRINT = {
  minX: HAS_LEFT ? LOBBY.minX - SIDE_ROOM_W : LOBBY.minX,
  maxX: HAS_RIGHT ? LOBBY.maxX + SIDE_ROOM_W : LOBBY.maxX,
  minZ: BACK_LAYOUTS.length ? LOBBY.minZ - BACK_ROOM_D : LOBBY.minZ,
  maxZ: LOBBY.maxZ,
};

/**
 * True when (x, z) is at least `r` away from every walking route inside the lobby.
 * Lobby props use this so they never block a path, whatever the configuration.
 */
export function isClearOfRoutes(x: number, z: number, r: number): boolean {
  const p = new Vector3(x, 0, z);
  const tmp = new Vector3();
  for (const l of ROOM_LAYOUTS) {
    const steps = 60;
    for (let i = 0; i <= steps; i++) {
      const d = (l.route.doorDist * i) / steps;
      l.route.curve.getPointAt(Math.min(1, d / l.route.length), tmp);
      if (tmp.distanceTo(p) < r) return false;
    }
  }
  return true;
}

/** Camera framing for the establishing shot, fitted to the viewport aspect. */
export function overviewShot(aspect: number, fovDeg: number): Shot {
  const target = new Vector3(0, 0.6, -1.0);
  const dir = new Vector3(0, 0.66, 1).normalize();
  const vHalf = (fovDeg * Math.PI) / 360;
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  // Landscape: fit the whole building. Portrait: fit the lobby and its doors.
  const fitWidth = aspect >= 1 ? Math.min(FOOTPRINT.maxX - FOOTPRINT.minX - 1.5, LOBBY.maxX - LOBBY.minX + 9) : LOBBY.maxX - LOBBY.minX + 1.2;
  const fitDepth = FOOTPRINT.maxZ - FOOTPRINT.minZ;
  const distW = fitWidth / 2 / Math.tan(hHalf);
  const distH = (fitDepth * 0.5) / Math.tan(vHalf);
  const dist = Math.max(distW, distH, 12);
  return { pos: target.clone().addScaledVector(dir, dist), target };
}
