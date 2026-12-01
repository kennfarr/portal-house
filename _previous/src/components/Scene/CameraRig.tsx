import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RESOLVED_PORTALS, getPortal } from '@/services/navigation';
import { useExperienceStore } from '@/state/useExperienceStore';
import { runtime } from './runtime';
import { SHAPE_META } from './portals/shapes';

const { lerp, clamp, damp, degToRad } = THREE.MathUtils;

/** The camera never leaves the chamber (pillars sit at r≈15.5, walls at 18.5). */
const MAX_CAMERA_Z = 15;
const MIN_FOV = 44;
const MAX_FOV = 58;

/** Outer edges of every portal structure (they swing toward the camera as each faces the centre). */
const PORTAL_EXTREMES = RESOLVED_PORTALS.flatMap((p) => {
  const half = SHAPE_META[p.shape].halfWidth * p.scale + 0.3;
  const tx = Math.cos(p.rotationY);
  const tz = -Math.sin(p.rotationY);
  return [-1, 1].map((s) => [p.position[0] + tx * half * s, p.position[2] + tz * half * s] as const);
});

function distanceToFit(fov: number, aspect: number) {
  const tanH = Math.tan(degToRad(fov / 2)) * aspect * 0.94;
  let z = 10.5;
  for (const [ex, ez] of PORTAL_EXTREMES) z = Math.max(z, ez + Math.abs(ex) / tanH);
  return z;
}

/**
 * Compose the resting shot so every portal is in frame: back the camera away
 * first, then widen the lens. If even that can't fit (portrait phones), use
 * "narrow" mode, where the camera turns toward whichever portal is previewed.
 */
function computeFraming(aspect: number) {
  let fov = MIN_FOV;
  let z = distanceToFit(fov, aspect);
  while (z > MAX_CAMERA_Z && fov < MAX_FOV) {
    fov += 1;
    z = distanceToFit(fov, aspect);
  }
  const narrow = z > MAX_CAMERA_Z;
  if (narrow) fov = lerp(60, MAX_FOV, clamp((aspect - 0.45) / 0.6, 0, 1));
  z = Math.min(z, MAX_CAMERA_Z);
  return { fov, z, y: 3.1 + (z - 10.5) * 0.36, narrow };
}

export function CameraRig({ reducedMotion }: { reducedMotion: boolean }) {
  const { camera, gl } = useThree();
  const persp = camera as THREE.PerspectiveCamera;
  const v = useMemo(
    () => ({
      pos: new THREE.Vector3(),
      target: new THREE.Vector3(),
      tmpPos: new THREE.Vector3(),
      tmpTarget: new THREE.Vector3(),
      curPos: new THREE.Vector3(0, 10, 22),
      curTarget: new THREE.Vector3(0, 3, -4),
      pointer: new THREE.Vector2(),
      up: new THREE.Vector3(0, 1, 0),
    }),
    [],
  );
  const st = useRef({ orbit: 0, drag: 0, lastPreview: null as string | null, first: true, narrow: false, lastFov: 0 });

  // Drag to look around on narrow / touch screens (portals can sit outside a portrait frame).
  useEffect(() => {
    const el = gl.domElement;
    let active = false;
    let lastX = 0;
    const down = (e: PointerEvent) => {
      if (!st.current.narrow && e.pointerType !== 'touch') return;
      active = true;
      lastX = e.clientX;
    };
    const move = (e: PointerEvent) => {
      if (!active) return;
      const phase = useExperienceStore.getState().phase;
      if (phase !== 'ready' && phase !== 'intro') return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      st.current.drag = clamp(st.current.drag - dx * 0.0045, -1.35, 1.35);
    };
    const up = () => {
      active = false;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [gl]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const cam = runtime.camera;
    const c = runtime.character;
    const aspect = state.size.width / Math.max(state.size.height, 1);
    const frame = computeFraming(aspect);
    st.current.narrow = frame.narrow;

    // ── 1. Establishing shot (with intro crane) ──
    v.pos.set(0, frame.y, frame.z);
    v.target.set(0, 1.85, -3.2);

    const s = useExperienceStore.getState();
    const interactive = s.phase === 'ready' || s.phase === 'intro';
    const preview = interactive ? getPortal(s.hoveredId) : undefined;
    if ((preview?.id ?? null) !== st.current.lastPreview) {
      st.current.lastPreview = preview?.id ?? null;
      if (preview) st.current.drag = 0;
    }
    let yaw = 0;
    if (preview) {
      const portalYaw = Math.atan2(preview.position[0], -preview.position[2]);
      yaw = portalYaw * (frame.narrow ? 0.8 : 0.07);
    }
    if (frame.narrow) yaw += st.current.drag;
    if (!interactive) st.current.drag = damp(st.current.drag, 0, 3, dt);
    st.current.orbit = damp(st.current.orbit, reducedMotion ? 0 : yaw, frame.narrow ? 3 : 1.8, dt);
    v.pos.applyAxisAngle(v.up, -st.current.orbit);
    v.target.applyAxisAngle(v.up, -st.current.orbit);

    if (cam.intro > 0) {
      // High crane inside the chamber, tilting down onto the character.
      v.tmpPos.set(0, 9.5, Math.min(frame.z + 2, MAX_CAMERA_Z));
      v.tmpTarget.set(0, 1.8, -3);
      v.pos.lerp(v.tmpPos, cam.intro);
      v.target.lerp(v.tmpTarget, cam.intro);
    }

    // Pointer parallax and a slow breathing drift (fades out during the sequence).
    const calm = (1 - cam.follow) * (reducedMotion ? 0 : 1);
    const coarse = state.pointer.x === 0 && state.pointer.y === 0;
    v.pointer.x = damp(v.pointer.x, coarse ? 0 : state.pointer.x, 2.5, dt);
    v.pointer.y = damp(v.pointer.y, coarse ? 0 : state.pointer.y, 2.5, dt);
    v.pos.x += (v.pointer.x * 0.8 + Math.sin(t * 0.13) * 0.2) * calm;
    v.pos.y += (v.pointer.y * 0.35 + Math.sin(t * 0.21) * 0.1) * calm;
    v.target.x += v.pointer.x * 0.3 * calm;

    // ── 2. Third-person follow ──
    if (cam.follow > 0) {
      const dx = cam.dirX;
      const dz = cam.dirZ;
      const dist = frame.narrow ? 5.6 : 4.6;
      const side = 0.85;
      v.tmpPos.set(c.x - dx * dist + -dz * side, 2.35, c.z - dz * dist + dx * side);
      v.tmpTarget.set(c.x + dx * 5, 1.6, c.z + dz * 5);
      v.pos.lerp(v.tmpPos, cam.follow);
      v.target.lerp(v.tmpTarget, cam.follow);
    }

    // ── 3. Push toward and through the portal ──
    const portal = RESOLVED_PORTALS[cam.portalIndex];
    if (cam.push > 0 && portal) {
      const meta = SHAPE_META[portal.shape];
      const sy = meta.surfacePosition[1] * portal.scale;
      const [nx, nz] = portal.normal;
      const [px, , pz] = portal.position;
      v.tmpPos.set(px + nx * 0.6, sy, pz + nz * 0.6);
      v.tmpTarget.set(px - nx * 6, sy, pz - nz * 6);
      v.pos.lerp(v.tmpPos, cam.push);
      v.target.lerp(v.tmpTarget, cam.push);
    }

    // Light smoothing absorbs any discontinuity; snap on the very first frame.
    if (st.current.first) {
      v.curPos.copy(v.pos);
      v.curTarget.copy(v.target);
      st.current.first = false;
    } else {
      const k = cam.push > 0.5 ? 14 : 7;
      v.curPos.x = damp(v.curPos.x, v.pos.x, k, dt);
      v.curPos.y = damp(v.curPos.y, v.pos.y, k, dt);
      v.curPos.z = damp(v.curPos.z, v.pos.z, k, dt);
      v.curTarget.x = damp(v.curTarget.x, v.target.x, k, dt);
      v.curTarget.y = damp(v.curTarget.y, v.target.y, k, dt);
      v.curTarget.z = damp(v.curTarget.z, v.target.z, k, dt);
    }
    persp.position.copy(v.curPos);
    persp.lookAt(v.curTarget);

    const fov = frame.fov + cam.fovKick;
    if (Math.abs(fov - st.current.lastFov) > 0.01) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
      st.current.lastFov = fov;
    }
  });

  return null;
}
