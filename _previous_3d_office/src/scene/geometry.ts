/** Reusable geometry builders for the soft, rounded architectural style. */
import {
  CylinderGeometry,
  ExtrudeGeometry,
  LatheGeometry,
  Path,
  Shape,
  SphereGeometry,
  Vector2,
  type BufferGeometry,
} from 'three';

const cache = new Map<string, BufferGeometry>();
function cached<T extends BufferGeometry>(key: string, build: () => T): T {
  const hit = cache.get(key);
  if (hit) return hit as T;
  const g = build();
  cache.set(key, g);
  return g;
}

/** Door-style outline: straight sides with a semicircular top. Origin at bottom centre. */
export function archPath<T extends Path>(p: T, w: number, h: number, cx = 0, cy = 0): T {
  const r = w / 2;
  p.moveTo(cx - r, cy);
  p.lineTo(cx + r, cy);
  p.lineTo(cx + r, cy + h - r);
  p.absarc(cx, cy + h - r, r, 0, Math.PI, false);
  p.lineTo(cx - r, cy);
  return p;
}

export function roundedRectPath<T extends Path>(p: T, cx: number, cy: number, w: number, h: number, r: number): T {
  const x = cx - w / 2;
  const y = cy - h / 2;
  const rr = Math.min(r, w / 2, h / 2);
  p.moveTo(x + rr, y);
  p.lineTo(x + w - rr, y);
  p.quadraticCurveTo(x + w, y, x + w, y + rr);
  p.lineTo(x + w, y + h - rr);
  p.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  p.lineTo(x + rr, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - rr);
  p.lineTo(x, y + rr);
  p.quadraticCurveTo(x, y, x + rr, y);
  return p;
}

/** A shape extruded with soft bevelled edges, centred on its thickness. */
export function softExtrude(shape: Shape, depth: number, bevel = 0.03, curveSegments = 24): ExtrudeGeometry {
  const g = new ExtrudeGeometry(shape, {
    depth: Math.max(0.001, depth - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments,
  });
  g.translate(0, 0, -(depth - bevel * 2) / 2);
  g.computeVertexNormals();
  return g;
}

/** Arch-shaped panel (doors, mirrors). */
export function archPanel(w: number, h: number, depth: number, bevel = 0.025) {
  return cached(`archPanel|${w}|${h}|${depth}|${bevel}`, () => softExtrude(archPath(new Shape(), w, h), depth, bevel));
}

/** Arch-shaped frame ring: outer arch minus inner arch. */
export function archFrame(innerW: number, innerH: number, border: number, depth: number) {
  return cached(`archFrame|${innerW}|${innerH}|${border}|${depth}`, () => {
    // An upside-down U: the frame has no bottom bar.
    const r = innerW / 2;
    const u = new Shape();
    const R = r + border;
    u.moveTo(-R, 0);
    u.lineTo(-R, innerH - r);
    u.absarc(0, innerH - r, R, Math.PI, 0, true);
    u.lineTo(R, 0);
    u.lineTo(r, 0);
    u.lineTo(r, innerH - r);
    u.absarc(0, innerH - r, r, 0, Math.PI, false);
    u.lineTo(-r, 0);
    u.lineTo(-R, 0);
    return softExtrude(u, depth, 0.025, 32);
  });
}

/** Rounded-rectangle frame ring (window frames). */
export function rectFrame(innerW: number, innerH: number, border: number, depth: number, radius: number) {
  return cached(`rectFrame|${innerW}|${innerH}|${border}|${depth}|${radius}`, () => {
    const s = roundedRectPath(new Shape(), 0, 0, innerW + border * 2, innerH + border * 2, radius + border);
    s.holes.push(roundedRectPath(new Path(), 0, 0, innerW, innerH, radius));
    return softExtrude(s, depth, 0.02);
  });
}

export function roundedPlate(w: number, h: number, depth: number, radius: number, bevel = 0.02) {
  return cached(`plate|${w}|${h}|${depth}|${radius}|${bevel}`, () =>
    softExtrude(roundedRectPath(new Shape(), 0, 0, w, h, radius), depth, bevel),
  );
}

/** Ceramic planter profile, lathed. */
export function potGeometry(rTop: number, rBottom: number, height: number, kind: 'round' | 'tapered' | 'bowl' = 'tapered') {
  return cached(`pot|${rTop}|${rBottom}|${height}|${kind}`, () => {
    const pts: Vector2[] = [];
    const lip = 0.025;
    pts.push(new Vector2(0, 0));
    pts.push(new Vector2(rBottom * 0.85, 0));
    pts.push(new Vector2(rBottom, 0.02));
    const steps = 10;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      let r: number;
      if (kind === 'round') r = rBottom + (rTop - rBottom) * t + Math.sin(t * Math.PI) * rTop * 0.18;
      else if (kind === 'bowl') r = rBottom + (rTop - rBottom) * Math.sin((t * Math.PI) / 2);
      else r = rBottom + (rTop - rBottom) * t;
      pts.push(new Vector2(r, 0.02 + (height - 0.04) * t));
    }
    pts.push(new Vector2(rTop + lip, height));
    pts.push(new Vector2(rTop + lip * 0.6, height + lip * 0.8));
    pts.push(new Vector2(rTop - lip * 0.5, height + lip * 0.6));
    pts.push(new Vector2(rTop - lip, height - 0.02));
    pts.push(new Vector2(0.001, height - 0.02));
    return new LatheGeometry(pts, 28);
  });
}

export function sphere(detail = 24) {
  return cached(`sphere|${detail}`, () => new SphereGeometry(1, detail, Math.round(detail * 0.75)));
}

export function cylinder(segments = 20) {
  return cached(`cyl|${segments}`, () => new CylinderGeometry(1, 1, 1, segments));
}

/** Heart-shaped leaf with a central notch (monstera-ish), lying in XY, base at origin. */
export function leafGeometry(kind: 'heart' | 'long' = 'heart') {
  return cached(`leaf|${kind}`, () => {
    const s = new Shape();
    if (kind === 'heart') {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.22, 0.02, 0.32, 0.2, 0.26, 0.38);
      s.bezierCurveTo(0.22, 0.5, 0.08, 0.56, 0.02, 0.5);
      s.lineTo(0, 0.44);
      s.lineTo(-0.02, 0.5);
      s.bezierCurveTo(-0.08, 0.56, -0.22, 0.5, -0.26, 0.38);
      s.bezierCurveTo(-0.32, 0.2, -0.22, 0.02, 0, 0);
    } else {
      s.moveTo(0, 0);
      s.bezierCurveTo(0.09, 0.1, 0.09, 0.5, 0, 0.75);
      s.bezierCurveTo(-0.09, 0.5, -0.09, 0.1, 0, 0);
    }
    const g = softExtrude(s, 0.012, 0.004, 12);
    // gentle cupping so leaves are not perfectly flat
    const pos = g.attributes.position!;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, pos.getZ(i) + x * x * 0.9 - y * 0.08);
    }
    g.computeVertexNormals();
    return g;
  });
}
