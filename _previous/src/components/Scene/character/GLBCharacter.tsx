import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { CHARACTER } from '@/config/portals';
import { RESOLVED_PORTALS } from '@/services/navigation';
import { runtime } from '../runtime';
import { createLocomotion, stepLocomotion } from './locomotion';
import { applyDissolve, createDissolveUniforms } from './dissolve';

/**
 * Optional rigged character. Loaded only when `CHARACTER.modelUrl` is set.
 * Expects an idle and a walk clip (names configurable). Weights are blended
 * from the measured ground speed and the walk clip's playback rate is scaled
 * to `walkClipSpeed` so the feet stay planted.
 */
export function GLBCharacter({ url }: { url: string }) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(url);
  const model = useMemo(() => scene.clone(true), [scene]);
  const { actions } = useAnimations(animations, group);
  const loco = useMemo(createLocomotion, []);
  const dissolve = useMemo(createDissolveUniforms, []);

  useEffect(() => {
    model.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.raycast = () => undefined;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      list.forEach((m) => applyDissolve(m, dissolve));
    });
  }, [model, dissolve]);

  useEffect(() => {
    const idle = actions[CHARACTER.idleClip];
    const walk = actions[CHARACTER.walkClip];
    if (!idle || !walk) {
      console.warn(
        `[character] GLB is missing "${CHARACTER.idleClip}" or "${CHARACTER.walkClip}" clip. Available:`,
        Object.keys(actions),
      );
    }
    idle?.reset().play();
    walk?.reset().play();
    walk?.setEffectiveWeight(0);
    return () => {
      idle?.stop();
      walk?.stop();
    };
  }, [actions]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const c = runtime.character;
    stepLocomotion(loco, dt);
    if (group.current) {
      group.current.position.set(c.x, 0, c.z);
      group.current.rotation.y = c.heading;
    }
    const idle = actions[CHARACTER.idleClip];
    const walk = actions[CHARACTER.walkClip];
    if (idle && walk) {
      walk.setEffectiveWeight(loco.gait);
      idle.setEffectiveWeight(1 - loco.gait);
      walk.timeScale = loco.gait > 0.05 ? Math.max(0.4, loco.speed / CHARACTER.walkClipSpeed) : 1;
    }
    dissolve.uDissolve.value = 1 - c.presence;
    dissolve.uCharge.value = c.charge;
    const p = RESOLVED_PORTALS[runtime.camera.portalIndex];
    if (p) dissolve.uEdgeColor.value.set(p.secondaryColor);
  });

  return (
    <group ref={group}>
      <primitive object={model} scale={CHARACTER.modelScale} />
    </group>
  );
}
