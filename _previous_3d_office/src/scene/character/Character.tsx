/**
 * The lobby character: a rigged GLB driven by an AnimationMixer.
 *
 * - idle ↔ walk blending by measured ground speed, with the walk clip played
 *   at (speed / authored speed) so the planted foot never slides
 * - an occasional drift into a second idle pose, and blinking
 * - one-shot clips (wave, reach for the handle) blended over the base layer
 * - head / neck / chest turn toward the hovered door (additive, after the mixer)
 * - cartoon proportions: a slightly larger head and hands
 */
import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import {
  AnimationMixer,
  Color,
  DoubleSide,
  LoopOnce,
  LoopRepeat,
  Mesh,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type AnimationAction,
  type AnimationClip,
  type Bone,
  type BufferGeometry,
  type Group,
  type Material,
  type Object3D,
} from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTER } from '@/config/destinations';
import { useStore } from '@/state/store';
import { sfx } from '@/services/audio';
import { runtime } from '../runtime';
import { getLayout } from '../layout';
import { radialTexture } from '../textures';
import { creaseNormals } from './creaseNormals';
import { analyseWalk, findNode } from './walkAnalysis';
import { dressCharacter } from './outfit';

const smoothed = new WeakMap<object, BufferGeometry>();

function findClip(clips: AnimationClip[], name: string | undefined): AnimationClip | undefined {
  if (!name) return undefined;
  return clips.find((c) => c.name === name) ?? clips.find((c) => c.name.split('|').pop() === name);
}

function damp(cur: number, target: number, lambda: number, dt: number) {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}
function wrap(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
function dampAngle(cur: number, target: number, lambda: number, dt: number) {
  return cur + wrap(target - cur) * (1 - Math.exp(-lambda * dt));
}

/** Adds a soft warm rim light to a standard material (keeps the character readable against the floor). */
function addRim(m: MeshStandardMaterial, color = '#fff1d6', strength = 0.35) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.rimColor = { value: new Color(color) };
    shader.uniforms.rimStrength = { value: strength };
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;\nuniform float rimStrength;')
      .replace(
        '#include <opaque_fragment>',
        `float rimF = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
         outgoingLight += rimColor * rimF * rimStrength;
         #include <opaque_fragment>`,
      );
  };
  m.customProgramCacheKey = () => `rim-${color}-${strength}`;
}

function prepareModel(scene: Object3D) {
  const model = cloneSkinned(scene);
  const mats = new Map<string, MeshStandardMaterial>();
  let eye: MeshStandardMaterial | null = null;
  let skinColor: Color | null = null;

  model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    // soft, sculpted shading (cached per source geometry)
    const src = mesh.geometry;
    let g = smoothed.get(src);
    if (!g) {
      g = creaseNormals(src.clone(), 62);
      smoothed.set(src, g);
    }
    mesh.geometry = g;

    const remap = (m: Material) => {
      const old = m as MeshStandardMaterial;
      const hit = mats.get(old.name);
      if (hit) return hit;
      const override = CHARACTER.materialColors[old.name];
      const nm = new MeshStandardMaterial({
        name: old.name,
        color: override ? new Color(override) : old.color?.clone() ?? new Color('#cccccc'),
        roughness: old.name === CHARACTER.eyeMaterial ? 0.25 : 0.62,
        metalness: 0,
        vertexColors: false,
        map: old.map ?? null,
      });
      addRim(nm);
      mats.set(old.name, nm);
      if (old.name === CHARACTER.eyeMaterial) eye = nm;
      if (old.name === CHARACTER.skinMaterial) skinColor = nm.color.clone();
      return nm;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(remap) : remap(mesh.material);
  });

  // Wardrobe and cartoon eyes (squashed to blink). Without them the model's own
  // eye material blinks by briefly taking the skin colour.
  let eyes: Object3D[] = [];
  if (CHARACTER.outfit) {
    const outfit = dressCharacter(
      model,
      CHARACTER.outfit,
      (name, color, opts) => {
        const m = new MeshStandardMaterial({ name, color: new Color(color), roughness: opts?.roughness ?? 0.62, metalness: 0 });
        if (opts?.doubleSide) m.side = DoubleSide;
        addRim(m);
        return m;
      },
      CHARACTER.bones.head,
    );
    eyes = outfit.eyes;
  }

  return { model, eye: eyes.length ? null : (eye as MeshStandardMaterial | null), eyes, skinColor: skinColor as Color | null };
}

export function Character() {
  const gltf = useGLTF(CHARACTER.modelUrl, false, false);
  const group = useRef<Group>(null);
  const shadow = useRef<Mesh>(null);

  const rig = useMemo(() => {
    const { model, eye, eyes, skinColor } = prepareModel(gltf.scene);
    model.scale.setScalar(CHARACTER.scale);
    const clips = gltf.animations;
    const bone = (n: string) => (findNode(model, n) as Bone | undefined) ?? null;
    const lookBones = [bone(CHARACTER.bones.chest), bone(CHARACTER.bones.neck), bone(CHARACTER.bones.head)];
    // rest pose of the bones we rotate after the mixer (restored every frame so nothing accumulates)
    const rest = lookBones.map((b) => (b ? b.quaternion.clone() : null));
    const walkClip = findClip(clips, CHARACTER.clips.walk);
    const info = walkClip ? analyseWalk(model, walkClip) : null;
    const authored = CHARACTER.walkClipSpeed ?? (info ? info.speed * CHARACTER.scale : 1.2);
    const facing = info ? Math.atan2(info.forward.x, info.forward.z) : 0;
    if (!info) console.warn('[character] Could not measure the walk clip (feet not found); using defaults. Set CHARACTER.walkClipSpeed.');
    else if (import.meta.env.DEV) {
      console.info(`[character] walk clip authored at ${authored.toFixed(2)} u/s, model forward yaw ${facing.toFixed(2)} rad`);
    }
    return {
      lookBones,
      rest,
      model,
      eye,
      eyeColor: eye ? eye.color.clone() : null,
      eyes: eyes.map((o) => ({ o, sy: o.scale.y })),
      skinColor,
      clips,
      authored: Math.max(0.2, authored),
      facing,
      head: bone(CHARACTER.bones.head),
      neck: bone(CHARACTER.bones.neck),
      chest: bone(CHARACTER.bones.chest),
      hands: CHARACTER.bones.hands.map(bone).filter((b): b is Bone => !!b),
    };
  }, [gltf]);

  useEffect(() => {
    const w = window as unknown as { __portal?: Record<string, unknown> };
    if (import.meta.env.DEV && w.__portal) w.__portal.character = rig.model;
  }, [rig]);

  const anim = useMemo(() => {
    const mixer = new AnimationMixer(rig.model);
    const make = (name?: string, once = false): AnimationAction | null => {
      const clip = findClip(rig.clips, name);
      if (!clip) return null;
      const a = mixer.clipAction(clip);
      a.setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
      a.clampWhenFinished = once;
      return a;
    };
    const idle = make(CHARACTER.clips.idle);
    const idleAlt = make(CHARACTER.clips.idleAlt);
    const walk = make(CHARACTER.clips.walk);
    const oneShots = {
      wave: make(CHARACTER.clips.wave, true),
      interact: make(CHARACTER.clips.interact, true),
    };
    if (!idle) console.error(`[character] Idle clip "${CHARACTER.clips.idle}" not found. Clips: ${rig.clips.map((c) => c.name).join(', ')}`);
    if (!walk) console.error(`[character] Walk clip "${CHARACTER.clips.walk}" not found.`);
    for (const a of [idle, idleAlt, walk]) {
      if (!a) continue;
      a.play();
      a.setEffectiveWeight(0);
    }
    idle?.setEffectiveWeight(1);
    return { mixer, idle, idleAlt, walk, oneShots };
  }, [rig]);

  useEffect(() => () => {
    anim.mixer.stopAllAction();
    anim.mixer.uncacheRoot(rig.model);
  }, [anim, rig]);

  const st = useRef({
    walkW: 0,
    altW: 0,
    altTarget: 0,
    nextAlt: 6 + Math.random() * 4,
    one: null as AnimationAction | null,
    oneW: 0,
    lookYaw: 0,
    hoverSince: 0,
    lastHovered: null as string | null,
    lastWave: -10,
    blinkAt: 2,
    lastPhase: 0,
    prevDist: 0,
  });
  const tmp = useMemo(() => ({ p: new Vector3(), t: new Vector3(), q: new Quaternion(), qi: new Quaternion(), axis: new Vector3() }), []);

  useFrame(({ clock }, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const now = clock.elapsedTime;
    const s = st.current;
    const c = runtime.char;
    const g = group.current;
    if (!g) return;

    // ── locomotion along the route ──
    const prev = tmp.p.copy(c.pos);
    if (c.followPath && runtime.travel.layout) {
      const { curve, length } = runtime.travel.layout.route;
      const d = runtime.travel.dist;
      const u = Math.min(1, Math.max(0, d / length));
      curve.getPointAt(u, c.pos);
      c.pos.y = 0;
      const dd = d - s.prevDist;
      if (Math.abs(dd) > 1e-5) {
        const tan = curve.getTangentAt(u, tmp.t);
        c.yawTarget = Math.atan2(tan.x, tan.z) + (dd < 0 ? Math.PI : 0);
      }
      s.prevDist = d;
    } else {
      s.prevDist = runtime.travel.dist;
    }
    const moved = Math.hypot(c.pos.x - prev.x, c.pos.z - prev.z);
    c.speed = damp(c.speed, dt > 0 ? moved / dt : 0, 12, dt);
    c.yaw = dampAngle(c.yaw, c.yawTarget, c.followPath ? 10 : 7, dt);
    g.position.copy(c.pos);
    g.rotation.y = c.yaw - rig.facing + CHARACTER.yawOffset;
    if (shadow.current) shadow.current.position.set(c.pos.x, 0.018, c.pos.z);

    // ── one-shot requests ──
    const store = useStore.getState();
    if (store.phase === 'explore' && store.hoveredId) {
      if (s.lastHovered !== store.hoveredId) {
        s.lastHovered = store.hoveredId;
        s.hoverSince = now;
      } else if (now - s.hoverSince > 1.1 && now - s.lastWave > 8 && !s.one && c.speed < 0.05) {
        c.action = 'wave';
      }
    } else {
      s.lastHovered = null;
    }
    if (c.action) {
      const a = anim.oneShots[c.action];
      if (a) {
        if (s.one && s.one !== a) s.one.stop();
        a.reset().play();
        a.setEffectiveWeight(0);
        s.one = a;
        if (c.action === 'wave') s.lastWave = now;
      }
      c.action = null;
    }
    let oneTarget = 0;
    if (s.one) {
      const dur = s.one.getClip().duration;
      const t = s.one.time;
      oneTarget = t < dur - 0.3 && s.one.isRunning() ? 1 : 0;
      if (c.speed > 0.4) oneTarget = 0; // never wave while striding
      if (!s.one.isRunning() && s.oneW < 0.01) {
        s.one.stop();
        s.one = null;
      }
    }
    s.oneW = damp(s.oneW, oneTarget, 9, dt);

    // ── base layer: idle ↔ walk ──
    const walkTarget = Math.max(Math.min(1, c.speed / 0.45), c.stepping * 0.75);
    s.walkW = damp(s.walkW, walkTarget, 9, dt);
    if (anim.walk) {
      const ts = c.speed > 0.08 ? c.speed / rig.authored : c.stepping > 0 ? 0.9 : 1;
      anim.walk.timeScale = Math.min(2.2, ts);
    }
    if (now > s.nextAlt) {
      s.altTarget = s.altTarget > 0.5 ? 0 : 1;
      s.nextAlt = now + (s.altTarget ? 3 + Math.random() * 2 : 7 + Math.random() * 5);
    }
    s.altW = damp(s.altW, anim.idleAlt ? s.altTarget : 0, 1.5, dt);
    const base = 1 - s.oneW;
    const idleW = (1 - s.walkW) * base;
    anim.idle?.setEffectiveWeight(idleW * (1 - s.altW));
    anim.idleAlt?.setEffectiveWeight(idleW * s.altW);
    anim.walk?.setEffectiveWeight(s.walkW * base);
    s.one?.setEffectiveWeight(s.oneW);

    // footsteps
    if (anim.walk && s.walkW > 0.5 && c.speed > 0.3) {
      const ph = (anim.walk.time / anim.walk.getClip().duration) % 1;
      for (const [edge, side] of [
        [0.0, 0],
        [0.5, 1],
      ] as const) {
        const crossed = s.lastPhase <= ph ? s.lastPhase < edge + 0.001 && ph >= edge + 0.001 : ph >= edge + 0.001 || s.lastPhase < edge + 0.001;
        if (crossed) sfx.step(side);
      }
      s.lastPhase = ph;
    }

    rig.lookBones.forEach((b, i) => {
      const r = rig.rest[i];
      if (b && r) b.quaternion.copy(r);
    });
    anim.mixer.update(dt);

    // ── post-mixer: proportions ──
    rig.head?.scale.setScalar(CHARACTER.headScale);
    rig.hands.forEach((h) => h.scale.setScalar(CHARACTER.handScale));

    // ── look-at (additive, around world up) ──
    let lookTarget = 0;
    if (c.lookAt) {
      const dx = c.lookAt.x - c.pos.x;
      const dz = c.lookAt.z - c.pos.z;
      lookTarget = wrap(Math.atan2(dx, dz) - c.yaw);
    } else if (store.hoveredId && store.phase === 'explore') {
      const door = runtime.travel.layout ? null : hoveredDoor(store.hoveredId);
      if (door) lookTarget = wrap(Math.atan2(door.x - c.pos.x, door.z - c.pos.z) - c.yaw);
    } else if (c.speed < 0.05 && store.phase !== 'travel') {
      // idle glances
      lookTarget = Math.sin(now * 0.31) * 0.35 + Math.sin(now * 0.83) * 0.12;
    }
    lookTarget = Math.max(-1.25, Math.min(1.25, lookTarget));
    s.lookYaw = damp(s.lookYaw, lookTarget * (1 - s.oneW * 0.7), 4.5, dt);
    const applyYaw = (b: Bone | null, amount: number) => {
      if (!b || Math.abs(amount) < 1e-4) return;
      b.parent?.updateWorldMatrix(true, false);
      b.updateWorldMatrix(false, false);
      b.getWorldQuaternion(tmp.qi).invert();
      tmp.axis.set(0, 1, 0).applyQuaternion(tmp.qi).normalize();
      tmp.q.setFromAxisAngle(tmp.axis, amount);
      b.quaternion.multiply(tmp.q);
    };
    applyYaw(rig.chest, s.lookYaw * 0.22);
    applyYaw(rig.neck, s.lookYaw * 0.3);
    applyYaw(rig.head, s.lookYaw * 0.38);

    // ── blink: squash the cartoon eyes, or give the model's eyes the skin colour ──
    const blinking = now > s.blinkAt && now < s.blinkAt + 0.12;
    for (const e of rig.eyes) e.o.scale.y = e.sy * (blinking ? 0.1 : 1);
    if (rig.eye && rig.eyeColor && rig.skinColor) rig.eye.color.copy(blinking ? rig.skinColor : rig.eyeColor);
    if (now > s.blinkAt + 0.12) s.blinkAt = now + 2.2 + Math.random() * 3.5;
  });

  return (
    <>
      <group ref={group} dispose={null}>
        <primitive object={rig.model} />
      </group>
      <mesh ref={shadow} rotation-x={-Math.PI / 2} renderOrder={1}>
        <planeGeometry args={[1.1, 1.1]} />
        <meshBasicMaterial map={radialTexture('rgba(40,25,10,0.55)', 'rgba(40,25,10,0)')} transparent depthWrite={false} />
      </mesh>
    </>
  );
}

function hoveredDoor(id: string) {
  const l = getLayout(id);
  return l ? l.door.center : null;
}

useGLTF.preload(CHARACTER.modelUrl, false, false);
