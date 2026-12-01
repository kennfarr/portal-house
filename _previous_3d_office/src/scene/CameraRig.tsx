/**
 * Third-person camera. It never touches walls: every shot is either outside
 * the open front of the building or above wall height (the building has no
 * ceiling, like a diorama), and the camera height is clamped above the walls.
 *
 *  intro     a sweeping reveal, driven by runtime.cam.intro (GSAP)
 *  overview  the establishing shot, fitted to the viewport, with hover lean + parallax
 *  follow    trails the character while they walk to the door
 *  enter     rises to frame the room the character is walking into, then pushes in
 */
import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Fog, PerspectiveCamera, Vector3 } from 'three';
import { useStore } from '@/state/store';
import { getLayout, overviewShot, WALL_H } from './layout';
import { runtime } from './runtime';
import { doorScreen } from '@/state/actions';

/** QA: ?cam=char frames the character up close; ?cam=<roomId> frames that room. */
const DEBUG_CAM = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('cam') : null;

function dampV(cur: Vector3, target: Vector3, lambda: number, dt: number) {
  return cur.lerp(target, 1 - Math.exp(-lambda * dt));
}

export function CameraRig() {
  const { camera, size, scene } = useThree();
  const cam = camera as PerspectiveCamera;
  const state = useRef({ init: false, pos: new Vector3(), target: new Vector3(), fov: 36 });
  const v = useMemo(
    () => ({ pos: new Vector3(), target: new Vector3(), off: new Vector3(), right: new Vector3(), tmp: new Vector3(), up: new Vector3(0, 1, 0) }),
    [],
  );

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const s = state.current;
    const aspect = size.width / Math.max(1, size.height);
    const fov = aspect < 0.75 ? 50 : aspect < 1.15 ? 42 : 34;
    const ov = overviewShot(aspect, fov);
    const mode = runtime.cam.mode;
    const store = useStore.getState();
    let lambda = 2.4;

    if (mode === 'intro') {
      // orbit in from a higher, rotated vantage point
      const t = runtime.cam.intro;
      const rel = ov.pos.clone().sub(ov.target);
      const dist = rel.length();
      const elev0 = Math.asin(rel.y / dist);
      const az = (1 - t) * 0.6;
      const elev = elev0 + (1 - t) * 0.45;
      const d = dist * (1 + (1 - t) * 0.5);
      v.target.copy(ov.target).add(v.tmp.set(0, (1 - t) * 1.5, 0));
      v.pos.set(Math.sin(az) * Math.cos(elev) * d, Math.sin(elev) * d, Math.cos(az) * Math.cos(elev) * d).add(v.target);
      lambda = 30;
    } else if (mode === 'follow') {
      const c = runtime.char.pos;
      const layout = runtime.travel.layout;
      v.target.set(c.x, 1.0, c.z);
      if (layout) v.target.lerp(v.tmp.copy(layout.door.center).setY(1.0), 0.22);
      const far = aspect < 0.75 ? 1.5 : 1;
      v.pos.copy(v.target).add(v.off.set(0, 4.6 * far, 6.4 * far));
      lambda = 2.6;
    } else if (mode === 'enter') {
      const layout = runtime.travel.layout ?? getLayout(store.selectedId);
      if (layout) {
        const far = aspect < 0.75 ? 1.35 : 1;
        v.target.copy(layout.enterShot.target);
        v.pos.copy(layout.enterShot.pos).sub(v.target).multiplyScalar(far).add(v.target);
        v.pos.lerp(v.target, runtime.cam.push * 0.38);
      }
      lambda = 1.7 + runtime.cam.push * 2;
    } else {
      v.pos.copy(ov.pos);
      v.target.copy(ov.target);
      // lean toward the previewed room
      const hovered = getLayout(store.hoveredId);
      if (hovered && store.phase === 'explore') {
        v.tmp.copy(hovered.door.center).setY(1.2);
        v.target.lerp(v.tmp, 0.18);
        v.pos.lerp(v.tmp.add(v.off.set(0, 7, 9)), 0.07);
      }
      // gentle pointer parallax
      v.right.subVectors(v.target, v.pos).cross(v.up).normalize();
      v.pos.addScaledVector(v.right, runtime.pointer.x * 0.6);
      v.pos.y += runtime.pointer.y * 0.35;
      lambda = 2.2;
    }

    if (DEBUG_CAM && mode === 'overview') {
      const room = getLayout(DEBUG_CAM);
      if (room) {
        v.pos.copy(room.enterShot.pos);
        v.target.copy(room.enterShot.target);
      } else {
        const c = runtime.char.pos;
        const back = DEBUG_CAM === 'charback' ? -1 : 1;
        const face = DEBUG_CAM === 'face';
        v.target.set(c.x, face ? 1.45 : 1.05, c.z);
        v.pos.set(c.x + (face ? 0.2 : 0.55) * back, face ? 1.6 : 1.3, c.z + (face ? 1.5 : 2.4) * back);
      }
    }

    // never dip below the top of the walls
    if (!DEBUG_CAM) v.pos.y = Math.max(v.pos.y, WALL_H + 0.8);

    if (!s.init || (DEBUG_CAM && mode === 'overview')) {
      s.pos.copy(v.pos);
      s.target.copy(v.target);
      s.fov = fov;
      s.init = true;
    } else {
      dampV(s.pos, v.pos, lambda, dt);
      dampV(s.target, v.target, lambda * 1.15, dt);
      s.fov += (fov - s.fov) * (1 - Math.exp(-4 * dt));
    }
    cam.position.copy(s.pos);
    cam.lookAt(s.target);
    if (Math.abs(cam.fov - s.fov) > 0.01) {
      cam.fov = s.fov;
      cam.updateProjectionMatrix();
    }
    // where is the relevant doorway on screen? (the transition wipe grows from it)
    const focus = getLayout(store.selectedId ?? store.hoveredId);
    if (focus) {
      v.tmp.copy(focus.door.center).setY(1.1).project(cam);
      doorScreen.x = Math.min(1, Math.max(0, (v.tmp.x + 1) / 2));
      doorScreen.y = Math.min(1, Math.max(0, (1 - v.tmp.y) / 2));
    }
    const fog = scene.fog as Fog | null;
    if (fog) {
      const d = s.pos.distanceTo(s.target);
      fog.near = d + 14;
      fog.far = d + 60;
    }
  });

  return null;
}
