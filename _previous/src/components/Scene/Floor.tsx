import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { RESOLVED_PORTALS } from '@/services/navigation';
import { useExperienceStore } from '@/state/useExperienceStore';
import { runtime } from './runtime';
import { createFloorPatternMaterial, MAX_PORTALS } from './shaders/floorPattern';

const noRaycast = () => null;
const damp = THREE.MathUtils.damp;

export function Floor({ reflections }: { reflections: boolean }) {
  const pattern = useMemo(() => {
    const m = createFloorPatternMaterial();
    const u = m.uniforms;
    const list = RESOLVED_PORTALS.slice(0, MAX_PORTALS);
    u.uCount!.value = list.length;
    list.forEach((p, i) => {
      (u.uPortalPos!.value as THREE.Vector2[])[i]!.set(p.position[0], p.position[2]);
      (u.uPortalColor!.value as THREE.Color[])[i]!.set(p.color);
    });
    return m;
  }, []);
  useEffect(() => () => pattern.dispose(), [pattern]);
  const heat = useMemo(() => new Array<number>(MAX_PORTALS).fill(0), []);

  const fallbackFloor = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#0e1117', roughness: 0.28, metalness: 0.65, envMapIntensity: 0.6 }),
    [],
  );
  useEffect(() => () => fallbackFloor.dispose(), [fallbackFloor]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const u = pattern.uniforms;
    const s = useExperienceStore.getState();
    u.uTime!.value = state.clock.elapsedTime;
    u.uReveal!.value = runtime.world.reveal;
    u.uPulse!.value = runtime.world.pulse;
    u.uEnergy!.value = runtime.world.energy;
    (u.uChar!.value as THREE.Vector2).set(runtime.character.x, runtime.character.z);
    const arr = u.uPortalHeat!.value as number[];
    RESOLVED_PORTALS.slice(0, MAX_PORTALS).forEach((p, i) => {
      const rt = runtime.portals[i]!;
      const hovered = s.hoveredId === p.id || s.selectedId === p.id ? 1 : 0;
      heat[i] = damp(heat[i]!, hovered, 5, dt);
      arr[i] = (heat[i]! * 0.8 + rt.activate * 1.2) * (1 - rt.dim * 0.85) * rt.reveal;
    });
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow raycast={noRaycast}>
        <circleGeometry args={[70, 96]} />
        {reflections ? (
          <MeshReflectorMaterial
            blur={[380, 120]}
            resolution={512}
            mixBlur={1}
            mixStrength={2.4}
            mixContrast={1.1}
            roughness={0.82}
            depthScale={1.1}
            minDepthThreshold={0.35}
            maxDepthThreshold={1.4}
            color="#0f1218"
            metalness={0.55}
            mirror={0}
          />
        ) : (
          <primitive object={fallbackFloor} attach="material" />
        )}
      </mesh>
      {/* Inlaid medallion & light-paths */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={pattern} raycast={noRaycast}>
        <planeGeometry args={[46, 46, 1, 1]} />
      </mesh>
      {/* Brass inlay rings around the centre */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]} raycast={noRaycast}>
        <ringGeometry args={[3.88, 4.18, 128]} />
        <meshStandardMaterial color="#6d5a40" metalness={1} roughness={0.25} />
      </mesh>
    </group>
  );
}
