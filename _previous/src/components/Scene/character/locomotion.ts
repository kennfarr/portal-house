import * as THREE from 'three';
import { runtime } from '../runtime';
import { WALK_SPEED } from '../director';

/** Leg length from hip joint to ankle (procedural rig), used for stride maths. */
export const LEG_LENGTH = 0.91;
/** Peak thigh swing (radians) at full walking speed. */
export const MAX_THIGH = 0.5;

export interface LocomotionState {
  lastX: number;
  lastZ: number;
  lastHeading: number;
  /** Smoothed ground speed (units/s). */
  speed: number;
  /** 0 = idle pose, 1 = full walk cycle. */
  gait: number;
  /** Current thigh amplitude, matched to speed. */
  amplitude: number;
  /** Walk-cycle phase (radians). */
  phase: number;
  /** Turning-in-place shuffle amount 0..1. */
  turn: number;
  initialised: boolean;
}

export function createLocomotion(): LocomotionState {
  return { lastX: 0, lastZ: 0, lastHeading: 0, speed: 0, gait: 0, amplitude: 0, phase: 0, turn: 0, initialised: false };
}

function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Advance locomotion from the character's runtime position. The phase advances
 * by distance travelled divided by stride length, so the planted foot moves
 * backward exactly as fast as the body moves forward — no foot sliding — even
 * while GSAP eases the speed up and down.
 */
export function stepLocomotion(l: LocomotionState, dt: number) {
  const c = runtime.character;
  if (!l.initialised) {
    l.lastX = c.x;
    l.lastZ = c.z;
    l.lastHeading = c.heading;
    l.initialised = true;
  }
  const dist = Math.hypot(c.x - l.lastX, c.z - l.lastZ);
  const dHeading = Math.abs(angleDelta(l.lastHeading, c.heading));
  l.lastX = c.x;
  l.lastZ = c.z;
  l.lastHeading = c.heading;

  const safeDt = Math.max(dt, 1e-4);
  const instSpeed = dist / safeDt;
  l.speed = THREE.MathUtils.damp(l.speed, instSpeed, 12, dt);
  c.speed = l.speed;

  const speedK = THREE.MathUtils.clamp(l.speed / WALK_SPEED, 0, 1);
  l.turn = THREE.MathUtils.damp(l.turn, THREE.MathUtils.clamp(dHeading / safeDt / 2.5, 0, 1), 8, dt);
  const targetGait = Math.max(Math.sqrt(speedK), l.turn * 0.55);
  l.gait = THREE.MathUtils.damp(l.gait, targetGait, 10, dt);
  l.amplitude = THREE.MathUtils.lerp(0.14, MAX_THIGH, speedK);

  // Half a cycle (π) per step; step length ≈ 2·L·sin(A).
  const stepLength = 2 * LEG_LENGTH * Math.sin(Math.max(l.amplitude, 0.14));
  l.phase += (dist / stepLength) * Math.PI + dHeading * 1.6;
}
