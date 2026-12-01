import { RESOLVED_PORTALS } from '@/services/navigation';

/**
 * Mutable, per-frame animation state shared by the scene director (GSAP) and
 * the render loop (useFrame). Deliberately NOT React state: GSAP tweens these
 * plain numbers and components read them every frame without re-rendering.
 */

/** Heading (rotation.y) at rest: the character faces -Z, toward Room 01. */
export const HOME_HEADING = Math.PI;

export interface PortalRuntime {
  /** 0..1 — intro reveal of the structure. */
  reveal: number;
  /** 0..1 — energy surge when selected and entered. */
  activate: number;
  /** 0..1 — dimming when another portal is selected. */
  dim: number;
  /** 0..1 — particle convergence into the surface. */
  converge: number;
}

export const runtime = {
  character: {
    x: 0,
    z: 0,
    heading: HOME_HEADING,
    /** 1 = solid, 0 = fully dissolved into the portal. */
    presence: 1,
    /** Extra emissive "charge" as the character enters the light. */
    charge: 0,
    /** Measured ground speed (units/s), written by the character each frame. */
    speed: 0,
  },
  camera: {
    /** 0 = establishing composition, 1 = third-person follow. */
    follow: 0,
    /** 0..1 — push toward and through the selected portal. */
    push: 0,
    /** 1 = high intro crane pose, 0 = resting pose. */
    intro: 1,
    /** Additional FOV (degrees) for the warp at portal entry. */
    fovKick: 0,
    /** Unit approach direction (x, z) of the current walk. */
    dirX: 0,
    dirZ: -1,
    /** Index of the selected portal, -1 when none. */
    portalIndex: -1,
  },
  world: {
    /** 0..1 — global light level (intro fade-in). */
    reveal: 0,
    /** 0..1 — extra ambient energy during a transition. */
    energy: 0,
    /** 0..1 — floor ring pulse. */
    pulse: 0,
  },
  portals: RESOLVED_PORTALS.map<PortalRuntime>(() => ({ reveal: 0, activate: 0, dim: 0, converge: 0 })),
};

export type Runtime = typeof runtime;

/** Restore the resting state (used on cancel-complete and bfcache restore). */
export function resetRuntime(revealed: boolean) {
  const c = runtime.character;
  c.x = 0;
  c.z = 0;
  c.heading = HOME_HEADING;
  c.presence = 1;
  c.charge = 0;
  const cam = runtime.camera;
  cam.follow = 0;
  cam.push = 0;
  cam.intro = revealed ? 0 : 1;
  cam.fovKick = 0;
  cam.portalIndex = -1;
  runtime.world.reveal = revealed ? 1 : 0;
  runtime.world.energy = 0;
  runtime.world.pulse = 0;
  for (const p of runtime.portals) {
    p.reveal = revealed ? 1 : 0;
    p.activate = 0;
    p.dim = 0;
    p.converge = 0;
  }
}
