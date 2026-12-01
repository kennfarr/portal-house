import { PROPS, SOLIDS, WORLD, type Rect } from './world';

/** The character's feet: what collides with walls and furniture. */
export const FOOT = { halfW: 8, up: 6, down: 2 } as const;

/** How close (world units) the feet must be to an object to use it. */
export const REACH = 20;

function footRect(x: number, y: number): Rect {
  return { x: x - FOOT.halfW, y: y - FOOT.up, w: FOOT.halfW * 2, h: FOOT.up + FOOT.down };
}

function overlaps(a: Rect, b: Rect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function blocked(x: number, y: number) {
  if (x < 0 || y < 0 || x > WORLD.w || y > WORLD.h) return true;
  const f = footRect(x, y);
  return SOLIDS.some((s) => overlaps(f, s));
}

/**
 * Moves by (dx, dy), one axis at a time so you slide along walls instead of
 * sticking to them. Long steps are split so you can never tunnel through a wall.
 */
export function move(x: number, y: number, dx: number, dy: number) {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 4));
  const sx = dx / steps;
  const sy = dy / steps;
  for (let i = 0; i < steps; i++) {
    if (sx && !blocked(x + sx, y)) x += sx;
    if (sy && !blocked(x, y + sy)) y += sy;
  }
  return { x, y };
}

function distanceToRect(px: number, py: number, r: Rect) {
  const cx = Math.max(r.x, Math.min(px, r.x + r.w));
  const cy = Math.max(r.y, Math.min(py, r.y + r.h));
  return Math.hypot(px - cx, py - cy);
}

const ITEM_PROPS = PROPS.filter((p) => p.item);

/** The usable object closest to the feet, if one is within reach. */
export function nearestItem(x: number, y: number): string | null {
  let best: string | null = null;
  let bestD = REACH;
  const fy = y - FOOT.up / 2;
  for (const p of ITEM_PROPS) {
    const d = distanceToRect(x, fy, p.rect);
    if (d <= bestD) {
      bestD = d;
      best = p.item ?? null;
    }
  }
  return best;
}

export const PROP_BY_ITEM: Record<string, Rect> = Object.fromEntries(
  ITEM_PROPS.map((p) => [p.item as string, p.rect]),
);
