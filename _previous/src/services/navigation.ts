import { ALLOWED_PROTOCOLS, INTERNAL_ROUTE_ALLOWLIST, PORTALS } from '@/config/portals';
import type { Destination, PortalConfig, ResolvedPortal } from '@/types/portal';

export interface ValidationResult {
  ok: boolean;
  href: string | null;
  display: string;
  error: string | null;
}

/** Validate a configured destination. Rejects javascript:, data:, credentials, unknown routes. */
export function validateDestination(dest: Destination): ValidationResult {
  if (dest.type === 'internal') {
    const path = dest.path.trim();
    if (!path.startsWith('/') || path.startsWith('//')) {
      return { ok: false, href: null, display: path, error: `Internal path must start with a single "/": ${path}` };
    }
    if (!INTERNAL_ROUTE_ALLOWLIST.includes(path)) {
      return { ok: false, href: null, display: path, error: `Internal path is not in INTERNAL_ROUTE_ALLOWLIST: ${path}` };
    }
    return { ok: true, href: path, display: path, error: null };
  }

  let url: URL;
  try {
    url = new URL(dest.url.trim());
  } catch {
    return { ok: false, href: null, display: dest.url, error: `Not a valid absolute URL: ${dest.url}` };
  }
  if (!ALLOWED_PROTOCOLS.includes(url.protocol)) {
    return { ok: false, href: null, display: dest.url, error: `Protocol not allowed (${url.protocol}): ${dest.url}` };
  }
  if (url.username || url.password) {
    return { ok: false, href: null, display: url.host, error: 'URLs with embedded credentials are not allowed.' };
  }
  const display = url.host + (url.pathname !== '/' ? url.pathname : '');
  return { ok: true, href: url.href, display, error: null };
}

function resolvePortal(p: PortalConfig, index: number): ResolvedPortal {
  const v = validateDestination(p.destination);
  if (!v.ok) console.error(`[portals] "${p.id}" is disabled: ${v.error}`);
  const [x, , z] = p.position;
  const len = Math.hypot(x, z) || 1;
  // Normal points from the portal toward the room centre.
  const normal = [-x / len, -z / len] as const;
  // Portal's local +Z faces the centre unless overridden.
  const rotationY = p.rotationY ?? Math.atan2(normal[0], normal[1]);
  return {
    ...p,
    index,
    rotationY,
    scale: p.scale ?? 1,
    href: v.href,
    displayTarget: v.display,
    normal,
    validationError: v.error,
  };
}

function checkUniqueIds(list: readonly PortalConfig[]) {
  const seen = new Set<string>();
  for (const p of list) {
    if (seen.has(p.id)) console.error(`[portals] Duplicate portal id "${p.id}". Ids must be unique.`);
    seen.add(p.id);
  }
}

checkUniqueIds(PORTALS);

/** Validated, derived portal list — import this everywhere instead of PORTALS. */
export const RESOLVED_PORTALS: readonly ResolvedPortal[] = PORTALS.map(resolvePortal);

export function getPortal(id: string | null | undefined): ResolvedPortal | undefined {
  if (!id) return undefined;
  return RESOLVED_PORTALS.find((p) => p.id === id);
}

type InternalNavigate = (path: string) => void;
let internalNavigate: InternalNavigate | null = null;

/** Registered once by the router so the scene director can navigate internally. */
export function registerInternalNavigate(fn: InternalNavigate | null) {
  internalNavigate = fn;
}

/**
 * Perform the real navigation. Re-validates at call time.
 * Returns false if navigation could not be performed.
 */
export function navigateToPortal(portal: ResolvedPortal): boolean {
  const v = validateDestination(portal.destination);
  if (!v.ok || !v.href) {
    console.error(`[navigation] Blocked navigation for "${portal.id}": ${v.error}`);
    return false;
  }
  try {
    if (portal.destination.type === 'internal') {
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
