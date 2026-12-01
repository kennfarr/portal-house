/**
 * Shared types for the portal configuration.
 * The data itself lives in `src/config/destinations.ts`; never duplicate it.
 */

/** Furniture and decoration set used inside a room. */
export type RoomType = 'creative-office' | 'analytics-studio' | 'collaboration-room' | 'trading-room';

/**
 * Where a room sits around the lobby.
 *  - `left` / `right`: a room on each side of the lobby (one each).
 *  - `back-left` / `back` / `back-right`: rooms behind the lobby. When more than
 *    one back slot is used, the back of the building is split between them.
 */
export type RoomSlot = 'left' | 'back-left' | 'back' | 'back-right' | 'right';

export interface DestinationConfig {
  /** Unique, URL-safe identifier. */
  id: string;
  /** Room name shown on the door sign, the overlay and the menu. */
  name: string;
  /** One-sentence description. */
  description: string;
  /**
   * Where the room leads.
   *  - An absolute http(s) URL opens with `window.location.assign()`.
   *  - A path starting with "/" is an internal route handled by React Router
   *    (it must also be listed in `INTERNAL_ROUTES`).
   */
  destination: string;
  /** Room accent colour (hex). Used for the door, sign, rug, lights and transition. */
  accentColor: string;
  /** Accent used in dark mode (doors, signs, chips, transition). Defaults to `accentColor`. */
  accentColorDark?: string;
  /** Which furniture set to build inside the room. */
  roomType: RoomType;
  /** Where the room sits. Each slot can only be used once. */
  slot: RoomSlot;
}

export interface CharacterConfig {
  /** Path to the rigged GLB/GLTF inside `public/`, e.g. "/models/character.glb". */
  modelUrl: string;
  /**
   * Animation clip names. Matched exactly, or as the part after "|"
   * (Blender/FBX exports often name clips "Armature|Walk").
   */
  clips: {
    idle: string;
    /** Optional second idle that the character drifts into now and then. */
    idleAlt?: string;
    walk: string;
    /** Optional greeting played after the intro and when you linger on a door. */
    wave?: string;
    /** Optional reach-forward clip played while opening a door. */
    interact?: string;
  };
  /** Uniform scale so the character is about 1.8–1.9 units tall. */
  scale: number;
  /**
   * Ground speed (units/second) the walk clip was authored at.
   * `null` measures it from the clip's foot movement when the model loads.
   */
  walkClipSpeed: number | null;
  /** Extra Y rotation (radians) if the model does not face +Z. */
  yawOffset: number;
  /** Cartoon proportions: scale applied to the head and hand bones. */
  headScale: number;
  handScale: number;
  /** Bone names used for looking around, blinking-free proportions, etc. */
  bones: {
    head: string;
    neck: string;
    chest: string;
    hands: readonly string[];
  };
  /**
   * Material recolouring, keyed by the material name inside the model.
   * Anything not listed keeps its original colour.
   */
  materialColors: Record<string, string>;
  /** Material that holds the eyes; it briefly takes the skin colour to blink. */
  eyeMaterial?: string;
  skinMaterial?: string;
  /**
   * Optional wardrobe added at load time from the model's own skinned meshes
   * (an open blazer, belt, rolled cuffs, bigger eyes, two-tone sneakers).
   * Remove it to show the model as authored. See src/scene/character/outfit.ts.
   */
  outfit?: import('@/scene/character/outfit').OutfitConfig;
}

export interface SiteConfig {
  brand: string;
  tagline: string;
  introTitle: string;
  introSubtitle: string;
}
