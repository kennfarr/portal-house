/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  PORTAL CONFIGURATION — the ONLY place destinations are defined.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  To change where a portal goes, edit its `destination` below:
 *    • External site:  { type: 'external', url: 'https://your-site.com' }
 *    • Internal route: { type: 'internal', path: '/destinations' }
 *      (internal paths must also be listed in INTERNAL_ROUTE_ALLOWLIST)
 *
 *  To add a fourth portal, append another object to PORTALS with a unique `id`,
 *  a `shape` ('monolith' | 'gate' | 'crystal'), and a floor `position` roughly
 *  7–10 units from the centre. It will automatically face the character, get a
 *  floor light-path, particles, lights, keyboard focus and a menu entry.
 *  See README.md → "Adding a portal" for placement tips.
 */
import type { CharacterConfig, PortalConfig, SiteConfig } from '@/types/portal';

export const SITE: SiteConfig = {
  brand: 'Meridian',
  tagline: 'Transit Chamber',
  introTitle: 'Choose your destination',
  introSubtitle: 'Three thresholds. One step.',
};

export const PORTALS: readonly PortalConfig[] = [
  {
    id: 'main',
    label: 'Room 01',
    name: 'Main Website',
    description: 'The flagship platform — products, stories and everything in between.',
    destination: { type: 'external', url: 'https://example.com' },
    color: '#ff8a4c',
    secondaryColor: '#ffd29a',
    position: [0, 0, -11],
    shape: 'monolith',
  },
  {
    id: 'analytics',
    label: 'Room 02',
    name: 'Analytics',
    description: 'Live dashboards, data and insight across every channel.',
    destination: { type: 'external', url: 'https://analytics.example.com' },
    color: '#45d9ff',
    secondaryColor: '#b6f3ff',
    position: [8.0, 0, -7.0],
    shape: 'gate',
  },
  {
    id: 'applications',
    label: 'Room 03',
    name: 'Applications',
    description: 'Internal tools and workspaces for the team.',
    destination: { type: 'external', url: 'https://apps.example.com' },
    color: '#a78bfa',
    secondaryColor: '#f0c6ff',
    position: [-8.4, 0, -6.6],
    shape: 'crystal',
  },
];

/** Internal routes a portal is allowed to navigate to. */
export const INTERNAL_ROUTE_ALLOWLIST: readonly string[] = ['/', '/destinations'];

/** Protocols accepted for external destinations. */
export const ALLOWED_PROTOCOLS: readonly string[] = ['https:', 'http:'];

export const CHARACTER: CharacterConfig = {
  // Drop a rigged model at public/models/character.glb and set this to
  // '/models/character.glb' to replace the procedural humanoid. See README.
  modelUrl: null,
  idleClip: 'Idle',
  walkClip: 'Walk',
  modelScale: 1,
  walkClipSpeed: 1.4,
};
