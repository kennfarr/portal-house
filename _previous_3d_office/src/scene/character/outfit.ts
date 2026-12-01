/**
 * Wardrobe for the lobby character, built at load time from the model's own
 * skinned meshes so every added piece deforms with the skeleton:
 *
 * - an open blazer: a slightly inflated copy of the shirt (minus a strip down
 *   the front so the tee shows), long sleeves from the upper/lower arm skin,
 *   and a hem that reaches over the hips
 * - a leather belt and rolled trouser cuffs (bands of the trousers)
 * - bigger, friendlier eyes: a white of the eye, a larger iris and a catchlight
 * - two-tone sneakers (light laces, darker soles) via vertex colours
 *
 * A "shell" is a filtered copy of a source mesh: it keeps the source's skin
 * indices and weights and is bound to the same skeleton with the same bind
 * matrix, so it follows every animation with no extra work.
 */
import {
  BufferAttribute,
  BufferGeometry,
  CircleGeometry,
  DoubleSide,
  Color,
  Euler,
  Group,
  Matrix3,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Quaternion,
  SkinnedMesh,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type Bone,
  type Object3D,
} from 'three';

export interface OutfitConfig {
  /** Source materials (by name) on the model. */
  shirt: string;
  trousers: string;
  skin: string;
  eye: string;
  /** Optional: lifted a little to sit above the larger eyes. */
  eyebrows?: string;
  /** Optional: trimmed short (the ponytail is removed). */
  hair?: string;
  soles: string;
  /** Colours of the added pieces. */
  blazer: string;
  belt: string;
  cuff: string;
  laces: string;
  sole: string;
  sclera: string;
  iris: string;
}

interface Tri {
  /** World-space centroid in the bind pose (model at the origin, metres). */
  c: Vector3;
  /** Names of the dominant bone of each corner. */
  bones: [string, string, string];
}

type Keep = (t: Tri) => boolean;
/** Moves a vertex (world space, bind pose). `n` is its welded unit normal. */
type Shape = (p: Vector3, n: Vector3) => void;

/** Averaged normals per position, so inflating a mesh with hard edges never opens cracks. */
function weldedNormals(g: BufferGeometry): Float32Array {
  const pos = g.getAttribute('position');
  const nor = g.getAttribute('normal');
  g.computeBoundingBox();
  const size = g.boundingBox!.getSize(new Vector3()).length() || 1;
  const q = 1 / (size * 2e-5);
  const key = (i: number) => `${Math.round(pos.getX(i) * q)}|${Math.round(pos.getY(i) * q)}|${Math.round(pos.getZ(i) * q)}`;
  const acc = new Map<string, Vector3>();
  const v = new Vector3();
  for (let i = 0; i < pos.count; i++) {
    const k = key(i);
    let a = acc.get(k);
    if (!a) acc.set(k, (a = new Vector3()));
    a.add(v.fromBufferAttribute(nor, i));
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i))!;
    v.copy(a).normalize();
    out[i * 3] = v.x;
    out[i * 3 + 1] = v.y;
    out[i * 3 + 2] = v.z;
  }
  return out;
}

function dominantBone(src: SkinnedMesh, i: number): string {
  const si = src.geometry.getAttribute('skinIndex');
  const sw = src.geometry.getAttribute('skinWeight');
  let best = 0;
  let bw = -1;
  for (let k = 0; k < 4; k++) {
    const w = sw.getComponent(i, k);
    if (w > bw) {
      bw = w;
      best = si.getComponent(i, k);
    }
  }
  return src.skeleton.bones[best]?.name ?? '';
}

/** A filtered, reshaped copy of `src` bound to the same skeleton. Returns null if nothing is kept. */
function shell(src: SkinnedMesh, material: MeshStandardMaterial, keep: Keep, shape: Shape): SkinnedMesh | null {
  const g = src.geometry.clone();
  const pos = g.getAttribute('position') as BufferAttribute;
  const index = g.getIndex();
  const triCount = index ? index.count / 3 : pos.count / 3;
  const vi = (t: number, k: number) => (index ? index.getX(t * 3 + k) : t * 3 + k);

  const toWorld = src.matrixWorld;
  const toLocal = src.matrixWorld.clone().invert();
  const normalToWorld = new Matrix3().getNormalMatrix(toWorld);
  const welded = weldedNormals(g);
  const bones = Array.from({ length: pos.count }, (_, i) => dominantBone(src, i));

  const kept: number[] = [];
  const used = new Uint8Array(pos.count);
  const p = new Vector3();
  const tri: Tri = { c: new Vector3(), bones: ['', '', ''] };
  for (let t = 0; t < triCount; t++) {
    tri.c.set(0, 0, 0);
    for (let k = 0; k < 3; k++) {
      const v = vi(t, k);
      tri.c.add(p.fromBufferAttribute(pos, v).applyMatrix4(toWorld));
      tri.bones[k] = bones[v]!;
    }
    tri.c.multiplyScalar(1 / 3);
    if (!keep(tri)) continue;
    for (let k = 0; k < 3; k++) {
      const v = vi(t, k);
      kept.push(v);
      used[v] = 1;
    }
  }
  if (!kept.length) return null;

  const n = new Vector3();
  const bind = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    if (!used[i]) continue;
    p.fromBufferAttribute(pos, i).applyMatrix4(toWorld);
    n.set(welded[i * 3]!, welded[i * 3 + 1]!, welded[i * 3 + 2]!).applyMatrix3(normalToWorld).normalize();
    shape(p, n);
    bind.set([p.x, p.y, p.z], i * 3);
    p.applyMatrix4(toLocal);
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  // bind-pose position (metres, model space) for shaders that cut or shade by body region
  g.setAttribute('bindPos', new BufferAttribute(bind, 3));
  g.setIndex(kept);
  g.computeBoundingSphere();

  const mesh = new SkinnedMesh(g, material);
  mesh.name = `${src.name}_${material.name}`;
  mesh.position.copy(src.position);
  mesh.quaternion.copy(src.quaternion);
  mesh.scale.copy(src.scale);
  mesh.bind(src.skeleton, src.bindMatrix);
  mesh.castShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Discard the front strip of the blazer (where the tee shows) and darken a
 * narrow band along its edges so the lapels read as folded cloth.
 */
function cutOpening(m: MeshStandardMaterial, midZ: number, waistY: number) {
  const prev = m.onBeforeCompile;
  const f = (x: number) => x.toFixed(4);
  m.onBeforeCompile = (shader, renderer) => {
    prev.call(m, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 bindPos;\nvarying vec3 vBind;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBind = bindPos;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBind;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         {
           float front = smoothstep(${f(midZ - 0.01)}, ${f(midZ + 0.03)}, vBind.z);
           float halfW = mix(0.045, 0.085, smoothstep(${f(waistY + 0.12)}, ${f(waistY + 0.5)}, vBind.y));
           float edge = abs(vBind.x) - halfW;
           if (front > 0.5 && edge < 0.0) discard;
           // straight hem
           if (vBind.y < ${f(waistY - 0.12)} - 0.015 * front) discard;
           // lapel fold: a darker band just outside the cut
           float lapel = front * (1.0 - smoothstep(0.0, 0.03, edge)) * smoothstep(${f(waistY + 0.1)}, ${f(waistY + 0.3)}, vBind.y);
           diffuseColor.rgb *= 1.0 - 0.18 * lapel;
         }`,
      );
  };
  m.customProgramCacheKey = () => 'blazer-cut';
}

export interface Outfit {
  /** The added eyes; squash them vertically to blink. */
  eyes: Group[];
}

/**
 * Dress the model. `makeMaterial` gives every added piece the same shading as
 * the rest of the character (rim light etc.).
 */
export function dressCharacter(
  model: Object3D,
  cfg: OutfitConfig,
  makeMaterial: MakeMaterial,
  headBone?: string,
): Outfit {
  model.updateMatrixWorld(true);
  const meshes: SkinnedMesh[] = [];
  model.traverse((o) => {
    if ((o as SkinnedMesh).isSkinnedMesh) meshes.push(o as SkinnedMesh);
  });
  const byMat = (name: string) => meshes.filter((m) => (m.material as MeshStandardMaterial).name === name);
  const add = (src: SkinnedMesh, m: SkinnedMesh | null) => m && src.parent?.add(m);

  // Torso measurements from the shirt (bind pose).
  const shirts = byMat(cfg.shirt);
  let midZ = 0.06;
  if (shirts[0]) {
    const s = shirts[0];
    s.geometry.computeBoundingBox();
    const b = s.geometry.boundingBox!.clone().applyMatrix4(s.matrixWorld);
    midZ = (b.min.z + b.max.z) / 2;
  }
  const trousers = byMat(cfg.trousers);
  let waistY = 1.0;
  let hemY = 0.15;
  for (const t of trousers) {
    t.geometry.computeBoundingBox();
    const b = t.geometry.boundingBox!.clone().applyMatrix4(t.matrixWorld);
    waistY = b.max.y;
    hemY = b.min.y;
  }

  // ── blazer ──
  // The open front is cut in the fragment shader from the bind-pose position,
  // so the lapel edges are clean curves rather than the mesh's triangle steps.
  const blazer = makeMaterial('Blazer', cfg.blazer, { doubleSide: true, roughness: 0.82 });
  cutOpening(blazer, midZ, waistY);
  const inflate = (d: number) => (p: Vector3, n: Vector3) => {
    p.addScaledVector(n, d);
  };
  for (const s of shirts) add(s, shell(s, blazer, () => true, inflate(0.017)));
  const isArm = (b: string) => /^(Upper|Lower)Arm/.test(b);
  for (const s of byMat(cfg.skin)) {
    add(s, shell(s, blazer, (t) => t.bones.every(isArm), inflate(0.022)));
  }
  // hem over the hips: the top of the trousers, flared slightly outward
  for (const t of trousers) {
    add(
      t,
      shell(
        t,
        blazer,
        (tri) => tri.c.y > waistY - 0.2,
        (p, n) => {
          const lift = smoothstep(waistY - 0.2, waistY, p.y);
          p.addScaledVector(n, 0.032 - lift * 0.012);
        },
      ),
    );
  }

  // ── belt and cuffs ──
  const belt = makeMaterial('Belt', cfg.belt, { roughness: 0.45 });
  const cuff = makeMaterial('Cuff', cfg.cuff, { roughness: 0.9 });
  for (const t of trousers) {
    add(t, shell(t, belt, (tri) => tri.c.y > waistY - 0.045, inflate(0.007)));
    add(t, shell(t, cuff, (tri) => tri.c.y < hemY + 0.12, inflate(0.013)));
  }

  // ── eyes: round cartoon eyes on the head bone, replacing the flat ones ──
  const eyes: Group[] = [];
  const head = headBone ? findBone(meshes, headBone) : null;
  for (const b of cfg.eyebrows ? byMat(cfg.eyebrows) : []) {
    // own copy of the geometry (the smoothed source is cached and shared)
    b.geometry = b.geometry.clone();
    const pos = b.geometry.getAttribute('position');
    const inv = b.matrixWorld.clone().invert();
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(b.matrixWorld);
      v.y += 0.006;
      v.z += 0.002;
      v.applyMatrix4(inv);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    pos.needsUpdate = true;
  }
  // ── short hair: drop the ponytail (hair behind and below the back of the skull) ──
  for (const h of cfg.hair ? byMat(cfg.hair) : []) {
    const g = h.geometry.clone();
    const pos = g.getAttribute('position');
    const idx = g.getIndex();
    const tris = idx ? idx.count / 3 : pos.count / 3;
    const vi = (t: number, k: number) => (idx ? idx.getX(t * 3 + k) : t * 3 + k);
    const keep: number[] = [];
    const v = new Vector3();
    const c = new Vector3();
    for (let t = 0; t < tris; t++) {
      c.set(0, 0, 0);
      for (let k = 0; k < 3; k++) c.add(v.fromBufferAttribute(pos, vi(t, k)).applyMatrix4(h.matrixWorld));
      c.multiplyScalar(1 / 3);
      if (c.z < -0.075 && c.y < 1.7) continue;
      for (let k = 0; k < 3; k++) keep.push(vi(t, k));
    }
    g.setIndex(keep);
    h.geometry = g;
    // the inside of the hair shell fills where the tail was attached
    (h.material as MeshStandardMaterial).side = DoubleSide;
  }

  for (const e of head ? byMat(cfg.eye) : []) {
    eyes.push(...addEyes(e, head!, cfg, makeMaterial));
    e.visible = false;
    e.geometry.computeBoundingBox();
    const eyeY = e.geometry.boundingBox!.clone().applyMatrix4(e.matrixWorld).getCenter(new Vector3()).y;
    addSmile(byMat(cfg.skin), head!, eyeY, makeMaterial);
  }

  // ── sneakers: light laces, darker soles (vertex colours on the "soles" material) ──
  for (const f of byMat(cfg.soles)) {
    const g = f.geometry;
    const pos = g.getAttribute('position');
    const colors = new Float32Array(pos.count * 3);
    const laces = new Color(cfg.laces);
    const sole = new Color(cfg.sole);
    const v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(f.matrixWorld);
      const c = v.y < 0.045 ? sole : laces;
      colors.set([c.r, c.g, c.b], i * 3);
    }
    g.setAttribute('color', new BufferAttribute(colors, 3));
    const m = (f.material as MeshStandardMaterial).clone();
    m.color.set('#ffffff');
    m.vertexColors = true;
    m.onBeforeCompile = (f.material as MeshStandardMaterial).onBeforeCompile;
    m.customProgramCacheKey = () => 'rim-soles';
    f.material = m;
  }

  return { eyes };
}

function findBone(meshes: SkinnedMesh[], name: string): Bone | null {
  const clean = name.replace(/[.\s]/g, '');
  for (const m of meshes) {
    const b = m.skeleton.bones.find((x) => x.name === name || x.name === clean);
    if (b) return b;
  }
  return null;
}

type MakeMaterial = (name: string, color: string, opts?: { doubleSide?: boolean; roughness?: number }) => MeshStandardMaterial;

/**
 * Two glossy eyes (white, brown iris, pupil, catchlight) parented to the head
 * bone at the positions of the model's own eyes, facing along the face.
 */
/**
 * Matrix taking a bind-pose (model-space) placement into head-bone space.
 * The bones' rest pose isn't the bind pose, so go through the skinning
 * transform itself: world = meshWorld · bindInv · headWorld · headBoneInverse · bind · local
 */
function bindToHead(mesh: SkinnedMesh, head: Bone): Matrix4 {
  head.updateWorldMatrix(true, false);
  const hi = mesh.skeleton.bones.indexOf(head);
  const m = new Matrix4().copy(head.matrixWorld).invert().multiply(mesh.matrixWorld).multiply(mesh.bindMatrixInverse);
  if (hi >= 0) m.multiply(head.matrixWorld).multiply(mesh.skeleton.boneInverses[hi]!);
  return m.multiply(mesh.bindMatrix).multiply(mesh.matrixWorld.clone().invert());
}

/** A small curved smile on the front of the face, below the nose. */
function addSmile(skins: SkinnedMesh[], head: Bone, eyeY: number, makeMaterial: MakeMaterial) {
  let best: Vector3 | null = null;
  let host: SkinnedMesh | null = null;
  const v = new Vector3();
  for (const s of skins) {
    const pos = s.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(s.matrixWorld);
      if (Math.abs(v.x) > 0.02 || v.y < eyeY - 0.095 || v.y > eyeY - 0.07) continue;
      if (!best || v.z > best.z) {
        best = v.clone();
        host = s;
      }
    }
  }
  if (!best || !host) return;
  const arc = Math.PI * 0.5;
  const smile = new Mesh(new TorusGeometry(0.02, 0.0024, 8, 20, arc), makeMaterial('Smile', '#8c4636', { roughness: 0.5 }));
  smile.rotation.z = -Math.PI / 2 - arc / 2; // the arc hangs below its centre
  const g = new Group();
  g.name = 'Smile';
  g.add(smile);
  const place = new Matrix4().compose(best.set(0, best.y + 0.016, best.z - 0.001), new Quaternion().setFromEuler(new Euler(-0.12, 0, 0)), new Vector3(1, 1, 1));
  new Matrix4().multiplyMatrices(bindToHead(host, head), place).decompose(g.position, g.quaternion, g.scale);
  head.add(g);
}

function addEyes(e: SkinnedMesh, head: Bone, cfg: OutfitConfig, makeMaterial: MakeMaterial): Group[] {
  const pos = e.geometry.getAttribute('position');
  const toHead = bindToHead(e, head);

  const sclera = makeMaterial('EyeWhite', cfg.sclera, { roughness: 0.18 });
  const iris = makeMaterial('Iris', cfg.iris, { roughness: 0.2 });
  const pupil = makeMaterial('Pupil', '#1a110c', { roughness: 0.15 });
  const glint = new MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
  const ball = new SphereGeometry(1, 24, 16);
  const disc = new CircleGeometry(1, 24);

  return [-1, 1].map((side) => {
    const c = new Vector3();
    const n = new Vector3();
    const v = new Vector3();
    let count = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(e.matrixWorld);
      if (Math.sign(v.x) !== side) continue;
      c.add(v);
      count++;
    }
    c.multiplyScalar(1 / Math.max(1, count));
    // face forward (+Z in the bind pose), toed out a touch to follow the curve of the face
    n.set(side * 0.14, 0.04, 1).normalize();

    const g = new Group();
    g.name = side < 0 ? 'EyeR' : 'EyeL';
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), n);
    c.y -= 0.009; // a little lower, clear of the brow
    const bindPlacement = new Matrix4().compose(c.addScaledVector(n, 0.001), q, new Vector3(1, 1, 1));
    new Matrix4().multiplyMatrices(toHead, bindPlacement).decompose(g.position, g.quaternion, g.scale);

    // in metres, eye-local: +Z out of the face
    const add = (geo: SphereGeometry | CircleGeometry, m: MeshStandardMaterial | MeshBasicMaterial, p: [number, number, number], s: [number, number, number]) => {
      const mesh = new Mesh(geo, m);
      mesh.position.set(...p);
      mesh.scale.set(...s);
      g.add(mesh);
    };
    add(ball, sclera, [0, 0, 0], [0.021, 0.025, 0.011]);
    add(disc, iris, [side * 0.001, -0.001, 0.0109], [0.0145, 0.0165, 1]);
    add(disc, pupil, [side * 0.001, -0.001, 0.0111], [0.0075, 0.0088, 1]);
    add(disc, glint, [side * 0.001 + 0.005, 0.0055, 0.0113], [0.0036, 0.0036, 1]);
    head.add(g);
    return g;
  });
}
