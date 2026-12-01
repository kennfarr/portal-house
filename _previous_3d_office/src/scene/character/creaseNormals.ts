import { BufferAttribute, type BufferGeometry, Vector3 } from 'three';

/**
 * Recompute normals so faces meeting at less than `creaseDeg` are smoothed
 * together, while sharper edges (shoe soles, hair tufts) stay crisp.
 *
 * Low-poly exports are usually flat-shaded; this gives them the soft,
 * sculpted look of a stylised animated character without touching the
 * silhouette, the UVs or the skin weights. Positions are matched with a
 * tolerance relative to the model's size, so it works at any export scale.
 */
export function creaseNormals(geometry: BufferGeometry, creaseDeg = 60): BufferGeometry {
  const pos = geometry.getAttribute('position');
  if (!pos) return geometry;
  const index = geometry.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;
  const vi = (t: number, k: number) => (index ? index.getX(t * 3 + k) : t * 3 + k);

  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new Vector3()).length() || 1;
  const q = 1 / (size * 2e-5);
  const keyOf = (i: number) =>
    `${Math.round(pos.getX(i) * q)}|${Math.round(pos.getY(i) * q)}|${Math.round(pos.getZ(i) * q)}`;

  const faceN = new Float32Array(triCount * 3); // area-weighted
  const faceU = new Float32Array(triCount * 3); // unit
  const a = new Vector3();
  const b = new Vector3();
  const c = new Vector3();
  for (let t = 0; t < triCount; t++) {
    a.fromBufferAttribute(pos, vi(t, 0));
    b.fromBufferAttribute(pos, vi(t, 1));
    c.fromBufferAttribute(pos, vi(t, 2));
    c.sub(b);
    a.sub(b);
    c.cross(a);
    faceN[t * 3] = c.x;
    faceN[t * 3 + 1] = c.y;
    faceN[t * 3 + 2] = c.z;
    c.normalize();
    faceU[t * 3] = c.x;
    faceU[t * 3 + 1] = c.y;
    faceU[t * 3 + 2] = c.z;
  }

  const byPos = new Map<string, number[]>();
  const byVert: number[][] = Array.from({ length: pos.count }, () => []);
  for (let t = 0; t < triCount; t++) {
    for (let k = 0; k < 3; k++) {
      const v = vi(t, k);
      byVert[v]!.push(t);
      const key = keyOf(v);
      let list = byPos.get(key);
      if (!list) byPos.set(key, (list = []));
      list.push(t);
    }
  }

  const cosC = Math.cos((creaseDeg * Math.PI) / 180);
  const normals = new Float32Array(pos.count * 3);
  const ref = new Vector3();
  const acc = new Vector3();
  for (let v = 0; v < pos.count; v++) {
    const own = byVert[v]!;
    if (!own.length) continue;
    ref.set(0, 0, 0);
    for (const t of own) ref.x += faceU[t * 3]!, ref.y += faceU[t * 3 + 1]!, ref.z += faceU[t * 3 + 2]!;
    ref.normalize();
    acc.set(0, 0, 0);
    const shared = byPos.get(keyOf(v)) ?? own;
    const seen = new Set<number>();
    for (const t of shared) {
      if (seen.has(t)) continue;
      seen.add(t);
      const d = faceU[t * 3]! * ref.x + faceU[t * 3 + 1]! * ref.y + faceU[t * 3 + 2]! * ref.z;
      if (d >= cosC) {
        acc.x += faceN[t * 3]!;
        acc.y += faceN[t * 3 + 1]!;
        acc.z += faceN[t * 3 + 2]!;
      }
    }
    if (acc.lengthSq() === 0) acc.copy(ref);
    acc.normalize();
    normals[v * 3] = acc.x;
    normals[v * 3 + 1] = acc.y;
    normals[v * 3 + 2] = acc.z;
  }
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  return geometry;
}
