/**
 * Shared colour palette and cached materials. Everything in the building uses
 * these, so identical surfaces share one material (fewer shader programs and
 * state changes) and the whole look can be tuned in one place.
 */
import {
  Color,
  DoubleSide,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type Texture,
} from 'three';

/**
 * Monochrome, modern-minimal palette: white walls, black and charcoal
 * furniture, soft greys for textiles. The amber wood floor (floor*) and the
 * plants (leaf*) are the only warm/natural colours, for a homely accent.
 * Older names (coral, teal, sky...) are kept so every prop picks up the theme.
 */
const LIGHT = {
  wall: '#f5f5f3',
  wallShade: '#e7e7e5',
  trim: '#ffffff',
  honey: '#d4d4d2',
  honeyLight: '#e4e4e2',
  honeyDark: '#9c9c9a',
  walnut: '#3a3a3a',
  teal: '#2b2b2b',
  tealDark: '#1a1a1a',
  sky: '#c4c4c4',
  coral: '#3c3c3c',
  sage: '#a3a3a3',
  sageDark: '#6f6f6f',
  lavender: '#cfcfcf',
  yellow: '#e9e9e9',
  pink: '#d6d6d6',
  ink: '#161616',
  charcoal: '#262626',
  leaf: '#5f9a5b',
  leafLight: '#7db36f',
  leafDark: '#3f7646',
  terracotta: '#1f1f1f',
  cream: '#f7f7f6',
  plinth: '#dededc',
  // furniture
  birch: '#232323',
  birchDark: '#191919',
  desk: '#f4f4f2',
  seat: '#2c2c2c',
  seatDark: '#1b1b1b',
  pot: '#1e1e1e',
  // the one warm material: natural oak floor planks
  floor: '#c19a6b',
  floorLight: '#d4b388',
  floorDark: '#9c7a52',
  rugBeige: '#e6e6e4',
  rugBorder: '#2a2a2a',
  rugLine: '#9a9a9a',
  frame: '#1c1c1c',
  cubeBack: '#f1f1ef',
  metalGrey: '#8a8a8a',
} as const;
/**
 * Dark mode: an evening interior. Charcoal walls, the furniture roles flipped
 * (pale chairs, sofas and doors against near-black shelving), smoked-oak
 * floor, and warm lamp light against cool moonlight. Plants stay green.
 */
const DARK: Record<keyof typeof LIGHT, string> = {
  wall: '#3b3d42',
  wallShade: '#313338',
  trim: '#4c4e54',
  honey: '#4a4b50',
  honeyLight: '#5a5b60',
  honeyDark: '#2a2b2f',
  walnut: '#1e1f22',
  teal: '#e2e2e0',
  tealDark: '#bdbdbb',
  sky: '#5c5e64',
  coral: '#cfcfcd',
  sage: '#6d6f75',
  sageDark: '#4a4c51',
  lavender: '#55575c',
  yellow: '#3d3e43',
  pink: '#4d4f54',
  ink: '#0f1012',
  charcoal: '#141518',
  leaf: '#4f8a4c',
  leafLight: '#68a05e',
  leafDark: '#356a3c',
  terracotta: '#d8d8d6',
  cream: '#d9d9d7',
  plinth: '#222327',
  birch: '#131416',
  birchDark: '#0d0e10',
  desk: '#34353a',
  seat: '#cdcdcb',
  seatDark: '#a9a9a7',
  pot: '#dcdcda',
  floor: '#7b5a3c',
  floorLight: '#8f6b48',
  floorDark: '#5d4229',
  rugBeige: '#222327',
  rugBorder: '#cfcfcd',
  rugLine: '#55565b',
  frame: '#0d0e10',
  cubeBack: '#3a3b40',
  metalGrey: '#6b6d72',
};

export type SceneTheme = 'light' | 'dark';
export const SCENE_PALETTES: Record<SceneTheme, Record<keyof typeof LIGHT, string>> = { light: LIGHT, dark: DARK };

/** The active palette. Swapped in place by `applySceneTheme` (scene/theme.ts) before the scene re-mounts. */
export const PALETTE: Record<keyof typeof LIGHT, string> = { ...LIGHT };
/** Which theme PALETTE currently holds. */
export const themeState: { current: SceneTheme } = { current: 'light' };

/** Exported so a theme switch can dispose and rebuild every material. */
export const materialCache = new Map<string, MeshStandardMaterial | MeshPhysicalMaterial>();
const cache = materialCache;

interface PaintOpts {
  roughness?: number;
  metalness?: number;
  emissive?: string;
  emissiveIntensity?: number;
  map?: Texture | null;
  transparent?: boolean;
  opacity?: number;
  doubleSide?: boolean;
  /** Use a unique (uncached) material, e.g. when it will be animated. */
  unique?: boolean;
}

/** A matte-to-satin standard material. Cached by colour + options. */
export function paint(color: string, opts: PaintOpts = {}): MeshStandardMaterial {
  const key = `std|${color}|${JSON.stringify({ ...opts, map: opts.map?.uuid ?? null })}`;
  if (!opts.unique) {
    const hit = cache.get(key);
    if (hit) return hit as MeshStandardMaterial;
  }
  const m = new MeshStandardMaterial({
    color: new Color(color),
    roughness: opts.roughness ?? 0.72,
    metalness: opts.metalness ?? 0,
    emissive: new Color(opts.emissive ?? '#000000'),
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    map: opts.map ?? null,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  if (opts.doubleSide) m.side = DoubleSide;
  if (!opts.unique) cache.set(key, m);
  return m;
}

/** Common surfaces. */
export const mat = {
  wall: () => paint(PALETTE.wall, { roughness: 0.92 }),
  trim: () => paint(PALETTE.trim, { roughness: 0.6 }),
  wood: () => paint(PALETTE.honey, { roughness: 0.48 }),
  woodLight: () => paint(PALETTE.honeyLight, { roughness: 0.5 }),
  woodDark: () => paint(PALETTE.honeyDark, { roughness: 0.5 }),
  walnut: () => paint(PALETTE.walnut, { roughness: 0.5 }),
  birch: () => paint(PALETTE.birch, { roughness: 0.55 }),
  birchDark: () => paint(PALETTE.birchDark, { roughness: 0.55 }),
  frame: () => paint(PALETTE.frame, { roughness: 0.45, metalness: 0.2 }),
  fabric: (c: string) => paint(c, { roughness: 0.95 }),
  plastic: (c: string) => paint(c, { roughness: 0.38 }),
  ceramic: (c: string) => paint(c, { roughness: 0.32 }),
  metal: (c = '#9a9a9a') => paint(c, { roughness: 0.35, metalness: 0.75 }),
  dark: () => paint(PALETTE.charcoal, { roughness: 0.5 }),
  leaf: () => paint(PALETTE.leaf, { roughness: 0.6, doubleSide: true }),
  leafLight: () => paint(PALETTE.leafLight, { roughness: 0.6, doubleSide: true }),
  leafDark: () => paint(PALETTE.leafDark, { roughness: 0.6, doubleSide: true }),
  soil: () => paint('#6b4a35', { roughness: 1 }),
  glow: (c = '#fff1cc', i = 1.6) => paint(c, { emissive: c, emissiveIntensity: i, roughness: 0.4 }),
  glass: () => {
    const key = 'glass';
    const hit = cache.get(key);
    if (hit) return hit as MeshPhysicalMaterial;
    const m = new MeshPhysicalMaterial({
      color: new Color('#cfeaf5'),
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      depthWrite: false,
    });
    cache.set(key, m);
    return m;
  },
};

/** Lighten (amt > 0) or darken (amt < 0) a hex colour, returning hex. */
export function shade(hex: string, amt: number): string {
  const c = new Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amt)));
  return `#${c.getHexString()}`;
}

/** Mix two hex colours. */
export function mix(a: string, b: string, t: number): string {
  return `#${new Color(a).lerp(new Color(b), t).getHexString()}`;
}
