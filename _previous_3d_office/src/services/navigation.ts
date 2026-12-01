import { ALLOWED_PROTOCOLS, DESTINATIONS, INTERNAL_ROUTES } from '@/config/destinations';
import type { DestinationConfig, RoomSlot } from '@/types/config';

export interface ValidationResult {
  ok: boolean;
  href: string | null;
  /** Short, human-friendly form, e.g. "analytics.example.com". */
  display: string;
  internal: boolean;
  error: string | null;
}

/** Validate a configured destination. Only http(s) URLs and allow-listed internal paths pass. */
export function validateDestination(raw: string): ValidationResult {
  const value = raw.trim();
  if (value.startsWith('/')) {
    if (value.startsWith('//')) {
      return { ok: false, href: null, display: value, internal: true, error: `Protocol-relative URLs are not allowed: ${value}` };
    }
    if (!INTERNAL_ROUTES.includes(value)) {
      return { ok: false, href: null, display: value, internal: true, error: `Internal path is not listed in INTERNAL_ROUTES: ${value}` };
    }
    return { ok: true, href: value, display: value, internal: true, error: null };
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return { ok: false, href: null, display: value, internal: false, error: `Not a valid absolute URL: ${value}` };
  }
  if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
    return { ok: false, href: null, display: value, internal: false, error: `Protocol not allowed (${url.protocol}): ${value}` };
  }
  if (url.username || url.password) {
    return { ok: false, href: null, display: url.host, internal: false, error: 'URLs with embedded credentials are not allowed.' };
  }
  const display = url.host + (url.pathname !== '/' ? url.pathname : '');
  return { ok: true, href: url.href, display, internal: false, error: null };
}

export interface ResolvedDestination extends DestinationConfig {
  /** Accents for each theme; `accentColor` holds the active one (see applyRoomTheme). */
  accentLight: string;
  accentDark: string;
  index: number;
  /** "Room 01", "Room 02", … */
  label: string;
  href: string | null;
  internal: boolean;
  displayTarget: string;
  validationError: string | null;
}

const SLOT_ORDER: readonly RoomSlot[] = ['left', 'back-left', 'back', 'back-right', 'right'];

function resolveAll(list: readonly DestinationConfig[]): ResolvedDestination[] {
  const ids = new Set<string>();
  const slots = new Set<RoomSlot>();
  const out: ResolvedDestination[] = [];
  list.forEach((d) => {
    if (ids.has(d.id)) {
      console.error(`[destinations] Duplicate id "${d.id}" ignored. Ids must be unique.`);
      return;
    }
    if (!SLOT_ORDER.includes(d.slot)) {
      console.error(`[destinations] "${d.id}" has an unknown slot "${d.slot}" and was ignored.`);
      return;
    }
    if (slots.has(d.slot)) {
      console.error(`[destinations] Slot "${d.slot}" is already used; "${d.id}" was ignored.`);
      return;
    }
    ids.add(d.id);
    slots.add(d.slot);
    const v = validateDestination(d.destination);
    if (!v.ok) console.error(`[destinations] "${d.id}" is disabled: ${v.error}`);
    const index = out.length;
    out.push({
      ...d,
      accentLight: d.accentColor,
      accentDark: d.accentColorDark ?? d.accentColor,
      index,
      label: `Room ${String(index + 1).padStart(2, '0')}`,
      href: v.href,
      internal: v.internal,
      displayTarget: v.display,
      validationError: v.error,
    });
  });
  return out;
}

/** Validated destination list: import this everywhere instead of DESTINATIONS. */
export const ROOMS: readonly ResolvedDestination[] = resolveAll(DESTINATIONS);

/** Point every room's `accentColor` at the light or dark variant. */
export function applyRoomTheme(theme: 'light' | 'dark') {
  for (const r of ROOMS) (r as ResolvedDestination).accentColor = theme === 'dark' ? r.accentDark : r.accentLight;
}

/** Rooms in left-to-right order around the lobby (used for arrow-key browsing). */
export const ROOMS_SPATIAL: readonly ResolvedDestination[] = [...ROOMS].sort(
  (a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot),
);

export function getRoom(id: string | null | undefined): ResolvedDestination | undefined {
  if (!id) return undefined;
  return ROOMS.find((r) => r.id === id);
}

type InternalNavigate = (path: string) => void;
let internalNavigate: InternalNavigate | null = null;

/** Registered by the router so non-React code can navigate internally. */
export function registerInternalNavigate(fn: InternalNavigate | null) {
  internalNavigate = fn;
}

/** Perform the real navigation, re-validating first. Returns false if it could not happen. */
export function navigateToRoom(room: ResolvedDestination): boolean {
  const v = validateDestination(room.destination);
  if (!v.ok || !v.href) {
    console.error(`[navigation] Blocked navigation for "${room.id}": ${v.error}`);
    return false;
  }
  try {
    if (v.internal) {
      if (!internalNavigate) return false;
      internalNavigate(v.href);
    } else {
      window.location.assign(v.href);
    }
    return true;
  } catch (err) {
    console.error('[navigation] Navigation failed', err);
    return false;
  }
}
