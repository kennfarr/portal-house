import { useEffect, useMemo, useRef, type ComponentType } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import type { PortalShape, ResolvedPortal } from '@/types/portal';
import { useExperienceStore } from '@/state/useExperienceStore';
import { hoverPortal, selectPortal } from '../director';
import { runtime } from '../runtime';
import { createPortalSurfaceMaterial } from '../shaders/portalSurface';
import { createPortalParticleMaterial, createSeedGeometry } from '../shaders/particles';
import { SHAPE_META, type PortalAnimState } from './shapes';
import { MonolithFrame } from './MonolithFrame';
import { GateFrame } from './GateFrame';
import { CrystalFrame } from './CrystalFrame';
import type { FrameProps } from './types';

/** Register new portal archetypes here. */
const FRAMES: Record<PortalShape, ComponentType<FrameProps>> = {
  monolith: MonolithFrame,
  gate: GateFrame,
  crystal: CrystalFrame,
};

const noRaycast = () => null;
const damp = THREE.MathUtils.damp;

function createHaloMaterial(color: string) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color(color) }, uIntensity: { value: 0 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; uniform float uIntensity; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * vec2(1.0, 0.8);
        float d = length(p);
        float g = exp(-d * d * 14.0) * 0.8 + exp(-d * 5.0) * 0.2;
        gl_FragColor = vec4(uColor * g * uIntensity, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

interface PortalProps {
  portal: ResolvedPortal;
  particleCount: number;
}

export function Portal({ portal, particleCount }: PortalProps) {
  const meta = SHAPE_META[portal.shape];
  const Frame = FRAMES[portal.shape];
  const inner = useRef<THREE.Group>(null);
  const surfaceRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const anim = useMemo<PortalAnimState>(() => ({ hover: 0, activate: 0, dim: 0, reveal: 0 }), []);
  const camLocal = useMemo(() => new THREE.Vector3(), []);

  const mats = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({ color: '#191c23', metalness: 0.8, roughness: 0.34 });
    const accent = new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color(portal.color), emissiveIntensity: 0 });
    const surface = createPortalSurfaceMaterial(meta.mode, portal.color, portal.secondaryColor, meta.surfaceHalf);
    const particles = createPortalParticleMaterial(portal.color, portal.secondaryColor, meta.particleSize, meta.surfacePosition[1]);
    const halo = createHaloMaterial(portal.color);
    return { body, accent, surface, particles, halo };
  }, [portal.color, portal.secondaryColor, meta]);

  const surfaceGeo = useMemo(() => meta.createSurface(), [meta]);
  const particleGeo = useMemo(() => createSeedGeometry(particleCount), [particleCount]);

  useEffect(
    () => () => {
      Object.values(mats).forEach((m) => m.dispose());
    },
    [mats],
  );
  useEffect(() => () => surfaceGeo.dispose(), [surfaceGeo]);
  useEffect(() => () => particleGeo.dispose(), [particleGeo]);

  const disabled = !portal.href;

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const s = useExperienceStore.getState();
    const rt = runtime.portals[portal.index]!;
    const interactive = s.phase === 'ready' || s.phase === 'intro';
    const targetHover = (interactive && s.hoveredId === portal.id) || s.selectedId === portal.id ? 1 : 0;
    anim.hover = damp(anim.hover, targetHover, 5, dt);
    anim.activate = rt.activate;
    anim.dim = rt.dim;
    anim.reveal = rt.reveal;

    const t = state.clock.elapsedTime;
    const dimK = 1 - anim.dim * 0.78;
    const rev = anim.reveal;
    const flicker = 1 + Math.sin(t * 2.3 + portal.index) * 0.04 + Math.sin(t * 7.1) * 0.015;

    mats.accent.emissiveIntensity = (1.4 + anim.hover * 2.2 + anim.activate * 7) * dimK * rev * flicker * (disabled ? 0.25 : 1);

    const su = mats.surface.uniforms;
    su.uTime!.value = t;
    su.uHover!.value = anim.hover;
    su.uActivate!.value = anim.activate;
    su.uDim!.value = anim.dim;
    su.uReveal!.value = rev * (disabled ? 0.35 : 1);
    if (surfaceRef.current) {
      camLocal.copy(state.camera.position);
      surfaceRef.current.worldToLocal(camLocal);
      su.uCamLocal!.value.copy(camLocal);
    }

    const pu = mats.particles.uniforms;
    pu.uTime!.value = t;
    pu.uHover!.value = anim.hover;
    pu.uActivate!.value = anim.activate;
    pu.uConverge!.value = rt.converge;
    pu.uDim!.value = anim.dim;
    pu.uReveal!.value = rev;
    pu.uPixelRatio!.value = state.viewport.dpr;

    mats.halo.uniforms.uIntensity!.value = (0.22 + anim.hover * 0.35 + anim.activate * 1.4) * dimK * rev;

    if (lightRef.current) {
      lightRef.current.intensity = (9 + anim.hover * 14 + anim.activate * 38) * dimK * rev * flicker;
    }
    // Structures rise gently out of the floor during the intro.
    if (inner.current) {
      const e = 1 - Math.pow(1 - rev, 3);
      inner.current.position.y = (1 - e) * -1.4;
    }
  });

  /* ── Interaction ── */
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    if (e.pointerType === 'touch') return; // touch uses tap-to-preview
    hoverPortal(portal.id, 'pointer');
    document.body.style.cursor = 'pointer';
  };
  const onOut = (e: ThreeEvent<PointerEvent>) => {
    if (e.pointerType === 'touch') return;
    document.body.style.cursor = '';
    if (useExperienceStore.getState().hoveredId === portal.id) hoverPortal(null, 'pointer');
  };
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 12) return; // it was a drag, not a tap
    const pointerType = (e.nativeEvent as PointerEvent).pointerType;
    if (pointerType === 'touch') {
      const s = useExperienceStore.getState();
      if (s.hoveredId !== portal.id) {
        hoverPortal(portal.id, 'touch'); // first tap previews
        return;
      }
      selectPortal(portal.id, 'touch'); // second tap enters
      return;
    }
    selectPortal(portal.id, 'pointer');
  };
  useEffect(() => () => void (document.body.style.cursor = ''), []);

  const [hw, hh, hd] = meta.hitSize;

  return (
    <group position={[portal.position[0], portal.position[1], portal.position[2]]} rotation={[0, portal.rotationY, 0]} scale={portal.scale}>
      <group ref={inner}>
        <Frame anim={anim} body={mats.body} accent={mats.accent} color={portal.color} />
        <mesh ref={surfaceRef} geometry={surfaceGeo} material={mats.surface} position={meta.surfacePosition} raycast={noRaycast} />
        <points geometry={particleGeo} material={mats.particles} frustumCulled={false} raycast={noRaycast} />
        <mesh material={mats.halo} position={[0, meta.surfacePosition[1], -1.6]} raycast={noRaycast}>
          <planeGeometry args={[14, 12]} />
        </mesh>
      </group>
      <pointLight ref={lightRef} color={portal.color} position={[0, meta.surfacePosition[1], 2.2]} distance={18} decay={1.6} intensity={0} />
      {/* Generous invisible hit area — decorative meshes never block it. */}
      <mesh position={[0, hh / 2, 0.4]} onPointerOver={onOver} onPointerOut={onOut} onClick={onClick}>
        <boxGeometry args={[hw, hh, hd]} />
        <meshBasicMaterial visible={false} />
      </mesh>
    </group>
  );
}
