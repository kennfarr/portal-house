import { AnimationMixer, PropertyBinding, Vector3, type AnimationClip, type Object3D } from 'three';

/** Find a node by its authored name or the loader-sanitised one ("Foot.L" → "FootL"). */
export function findNode(root: Object3D, name: string): Object3D | undefined {
  return root.getObjectByName(name) ?? root.getObjectByName(PropertyBinding.sanitizeNodeName(name));
}

const FOOT_PAIRS: [string, string][] = [
  ['Foot.L', 'Foot.R'],
  ['LeftFoot', 'RightFoot'],
  ['mixamorigLeftFoot', 'mixamorigRightFoot'],
  ['foot.L', 'foot.R'],
  ['LowerLeg.L_end', 'LowerLeg.R_end'],
];

export interface WalkInfo {
  /** Ground speed the clip was authored at (units/second, in model space). */
  speed: number;
  /** Model-space forward direction (horizontal, unit). */
  forward: Vector3;
}

/**
 * Measure how fast an in-place walk clip "moves": the planted foot slides
 * backward at exactly the ground speed. Playing the clip at
 * (actual speed / authored speed) then keeps the feet locked to the floor.
 */
export function analyseWalk(root: Object3D, clip: AnimationClip): WalkInfo | null {
  let feet: Object3D[] = [];
  for (const [l, r] of FOOT_PAIRS) {
    const a = findNode(root, l);
    const b = findNode(root, r);
    if (a && b) {
      feet = [a, b];
      break;
    }
  }
  if (feet.length < 2) return null;

  const mixer = new AnimationMixer(root);
  const action = mixer.clipAction(clip);
  action.play();
  const N = 120;
  const dt = clip.duration / N;
  const samples: [Vector3, Vector3][] = [];
  const inv = root.matrixWorld.clone().invert();
  for (let k = 0; k <= N; k++) {
    mixer.setTime(k * dt);
    root.updateMatrixWorld(true);
    samples.push([
      feet[0]!.getWorldPosition(new Vector3()).applyMatrix4(inv),
      feet[1]!.getWorldPosition(new Vector3()).applyMatrix4(inv),
    ]);
  }
  action.stop();
  mixer.uncacheRoot(root);

  const minY = Math.min(...samples.flatMap(([a, b]) => [a.y, b.y]));
  const maxY = Math.max(...samples.flatMap(([a, b]) => [a.y, b.y]));
  const tol = (maxY - minY) * 0.18 + 1e-6;

  const speeds: number[] = [];
  const dir = new Vector3();
  for (let k = 0; k < N; k++) {
    for (const f of [0, 1] as const) {
      const p0 = samples[k]![f];
      const p1 = samples[k + 1]![f];
      if (p0.y - minY > tol || p1.y - minY > tol) continue; // only planted feet
      const v = new Vector3(p1.x - p0.x, 0, p1.z - p0.z).divideScalar(dt);
      const s = v.length();
      if (s < 1e-6) continue;
      speeds.push(s);
      dir.add(v);
    }
  }
  if (speeds.length < 4) return null;
  speeds.sort((x, y) => x - y);
  const speed = speeds[Math.floor(speeds.length / 2)]!;
  const forward = dir.negate().setY(0).normalize();
  return { speed, forward };
}
