/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  DESTINATIONS: the only file you need to edit to change where rooms lead.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  • Change a URL:   edit `destination` (absolute http/https URL, or an internal
 *                    path like "/destinations" that is listed in INTERNAL_ROUTES).
 *  • Rename a room:  edit `name` / `description`. The door sign redraws itself.
 *  • Add a room:     append an object with a unique `id` and a free `slot`
 *                    ('left' | 'back-left' | 'back' | 'back-right' | 'right').
 *                    The building, door, path, camera shots, menu and keyboard
 *                    controls are all generated from this list.
 *
 *  See README.md → "Customising destinations".
 */
import type { CharacterConfig, DestinationConfig, SiteConfig } from '@/types/config';

export const SITE: SiteConfig = {
  brand: 'Brightside',
  tagline: 'Studio & Co.',
  introTitle: 'Where would you like to go?',
  introSubtitle: 'Hover a door to peek inside. Click to step through.',
};

export const DESTINATIONS: readonly DestinationConfig[] = [
  {
    id: 'main',
    name: 'Main Website',
    description: 'Explore the main platform, with products, stories and news.',
    destination: 'https://example.com',
    accentColor: '#1c1c1c',
    accentColorDark: '#ecebe8',
    roomType: 'creative-office',
    slot: 'left',
  },
  {
    id: 'trading',
    name: 'Trading',
    description: 'Follow the markets with live charts, watchlists and order books.',
    destination: 'https://analytics.example.com',
    accentColor: '#4a4a4a',
    accentColorDark: '#b8b8b6',
    roomType: 'trading-room',
    slot: 'back',
  },
  {
    id: 'applications',
    name: 'Applications',
    description: 'Access internal applications and team tools.',
    destination: 'https://apps.example.com',
    accentColor: '#767676',
    accentColorDark: '#8e8e8c',
    roomType: 'collaboration-room',
    slot: 'right',
  },
];

/** Internal routes a room may lead to. Each needs a route in `src/app/router.tsx`. */
export const INTERNAL_ROUTES: readonly string[] = ['/', '/destinations'];

/** Protocols accepted for external destinations. */
export const ALLOWED_PROTOCOLS: readonly string[] = ['https:', 'http:'];

/**
 * The lobby character. Defaults to "Casual Character" from Quaternius'
 * Ultimate Modular Men pack (CC0). See public/models/README.md to swap it.
 */
export const CHARACTER: CharacterConfig = {
  modelUrl: '/models/character.glb',
  clips: {
    idle: 'Idle',
    idleAlt: 'Idle_Neutral',
    walk: 'Walk',
    wave: 'Wave',
    interact: 'Interact',
  },
  scale: 1,
  walkClipSpeed: null,
  yawOffset: 0,
  headScale: 1.18,
  handScale: 1.08,
  bones: {
    head: 'Head',
    neck: 'Neck',
    chest: 'Chest',
    hands: ['Wrist.L', 'Wrist.R'],
  },
  // Look: grey open blazer over a peach tee, navy cropped trousers, white sneakers.
  materialColors: {
    LightBrown: '#fbe2cd', // tee → pale peach
    White: '#ffffff', // laces & soles (tinted by the outfit's vertex colours)
    Red_Dark: '#f4f3f1', // sneakers → white
    LightBlue: '#33426b', // trousers → navy
    Skin: '#eeb48e',
    Skin_Darker: '#eeb48e', // clean-shaven
    Hair: '#3a2820',
    Eyebrows: '#2e2019',
    Eye: '#3b2416',
  },
  outfit: {
    shirt: 'LightBrown',
    trousers: 'LightBlue',
    skin: 'Skin',
    eye: 'Eye',
    eyebrows: 'Eyebrows',
    hair: 'Hair',
    soles: 'White',
    blazer: '#717d8b',
    belt: '#7a4b2e',
    cuff: '#3b4b78',
    laces: '#8fb0e6',
    sole: '#6b5446',
    sclera: '#fbf8f4',
    iris: '#4a2c1a',
  },
  eyeMaterial: 'Eye',
  skinMaterial: 'Skin',
};
