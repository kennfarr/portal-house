/**
 * Mutable per-frame animation state, shared by the GSAP director (which tweens
 * it) and the scene components (which read it in useFrame). Keeping it outside
 * React means animation never causes re-renders.
 */
import { Vector3 } from 'three';
import { CHARACTER_START, ROOM_LAYOUTS, type RoomLayout } from './layout';

export type CameraMode = 'intro' | 'overview' | 'follow' | 'enter';
export type OneShot = 'wave' | 'interact';

function freshDoors() {
  return Object.fromEntries(ROOM_LAYOUTS.map((l) => [l.id, { open: 0 }])) as Record<string, { open: number }>;
}
function freshRooms() {
  return Object.fromEntries(ROOM_LAYOUTS.map((l) => [l.id, { light: 0, sparkle: 0 }])) as Record<
    string,
    { light: number; sparkle: number }
  >;
}

export const runtime = {
  char: {
    pos: CHARACTER_START.clone(),
    /** Facing angle: 0 looks toward +Z (the camera). */
    yaw: 0,
    yawTarget: 0,
    /** Measured ground speed, units/second. */
    speed: 0,
    /** 0..1: shuffle the feet while turning on the spot. */
    stepping: 0,
    /** Point the head (and a little of the torso) turns toward. */
    lookAt: null as Vector3 | null,
    /** One-shot animation requested by the director; the character consumes it. */
    action: null as OneShot | null,
    /** True while the position is driven by the travel route. */
    followPath: false,
  },
  travel: {
    layout: null as RoomLayout | null,
    dist: 0,
  },
  cam: {
    mode: 'intro' as CameraMode,
    /** 0 → 1 over the intro move. */
    intro: 0,
    /** 0 → 1 push toward the room at the very end. */
    push: 0,
  },
  doors: freshDoors(),
  rooms: freshRooms(),
  /** Normalised pointer position (-1..1) for subtle parallax. */
  pointer: { x: 0, y: 0 },
};

export function resetRuntime() {
  runtime.char.pos.copy(CHARACTER_START);
  runtime.char.yaw = 0;
  runtime.char.yawTarget = 0;
  runtime.char.speed = 0;
  runtime.char.stepping = 0;
  runtime.char.lookAt = null;
  runtime.char.action = null;
  runtime.char.followPath = false;
  runtime.travel.layout = null;
  runtime.travel.dist = 0;
  runtime.cam.mode = 'overview';
  runtime.cam.intro = 1;
  runtime.cam.push = 0;
  Object.values(runtime.doors).forEach((d) => (d.open = 0));
  Object.values(runtime.rooms).forEach((r) => {
    r.light = 0;
    r.sparkle = 0;
  });
}
