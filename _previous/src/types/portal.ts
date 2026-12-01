/**
 * Shared types for portal destinations and scene configuration.
 * Portal data itself lives in `src/config/portals.ts` — never duplicate it.
 */

/** Visual archetype of a portal structure. Add a new shape by extending this union
 *  and registering a frame component in `components/Scene/portals/index.ts`. */
export type PortalShape = 'monolith' | 'gate' | 'crystal';

/** An external website (opened with `window.location.assign`). */
export interface ExternalDestination {
  type: 'external';
  /** Must be an absolute http(s) URL. Validated before navigation. */
  url: string;
}

/** An internal route inside this app (handled by React Router). */
export interface InternalDestination {
  type: 'internal';
  /** Must be one of `INTERNAL_ROUTE_ALLOWLIST` in `config/portals.ts`. */
  path: string;
}

export type Destination = ExternalDestination | InternalDestination;

export type Vec3 = readonly [number, number, number];

export interface PortalConfig {
  /** Unique, URL-safe identifier. */
  id: string;
  /** Display name shown in the overlay and menus. */
  name: string;
  /** Short label shown above the name, e.g. "Room 01". */
  label: string;
  /** One-sentence description. */
  description: string;
  destination: Destination;
  /** Primary accent colour (hex). Drives frame, energy surface, lights and particles. */
  color: string;
  /** Secondary colour used for gradients in the energy surface (hex). */
  secondaryColor: string;
  /** World position of the portal threshold on the floor (y is usually 0). */
  position: Vec3;
  /**
   * Optional Y rotation in radians. When omitted the portal automatically faces
   * the centre of the room, which is almost always what you want.
   */
  rotationY?: number;
  shape: PortalShape;
  /** Uniform scale for the whole structure. Default 1. */
  scale?: number;
}

/** A portal after validation, with derived values pre-computed once. */
export interface ResolvedPortal extends PortalConfig {
  index: number;
  rotationY: number;
  scale: number;
  /** Validated href, or null if the destination failed validation. */
  href: string | null;
  /** Human-friendly host/path for display, e.g. "analytics.example.com". */
  displayTarget: string;
  /** Unit vector (x, z) pointing from the portal into the room. */
  normal: readonly [number, number];
  validationError: string | null;
}

export interface CharacterConfig {
  /**
   * Optional path to a rigged GLB/GLTF (e.g. "/models/character.glb").
   * Leave `null` to use the built-in procedural humanoid.
   */
  modelUrl: string | null;
  /** Animation clip names inside the GLB. */
  idleClip: string;
  walkClip: string;
  /** Scale applied to the GLB so it is ~1.8 units tall. */
  modelScale: number;
  /** Ground speed (units/sec) the GLB walk clip was authored at; used to sync playback and avoid foot sliding. */
  walkClipSpeed: number;
}

export interface SiteConfig {
  brand: string;
  tagline: string;
  introTitle: string;
  introSubtitle: string;
}
