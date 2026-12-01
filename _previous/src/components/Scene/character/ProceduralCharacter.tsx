import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '@/state/useExperienceStore';
import { getPortal, RESOLVED_PORTALS } from '@/services/navigation';
import { playStep } from '@/services/audio';
import { runtime } from '../runtime';
import { createLocomotion, stepLocomotion, LEG_LENGTH, MAX_THIGH } from './locomotion';
import { applyDissolve, createDissolveUniforms } from './dissolve';

const HIP_Y = 0.98;
const ANKLE_Y = 0.07;
const noRaycast = () => null;

type Joint =
  | 'hips'
  | 'spine'
  | 'chest'
  | 'neck'
  | 'head'
  | 'shoulderL'
  | 'shoulderR'
  | 'elbowL'
  | 'elbowR'
  | 'hipL'
  | 'hipR'
  | 'kneeL'
  | 'kneeR'
  | 'ankleL'
  | 'ankleR';

function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * A stylised ceramic-and-graphite traveller built from primitives, with a
 * procedural idle (breathing, weight shift) and a speed-matched walk cycle.
 * Swap for a rigged GLB via `CHARACTER.modelUrl` in config/portals.ts.
 */
export function ProceduralCharacter() {
  const root = useRef<THREE.Group>(null);
  const joints = useRef<Partial<Record<Joint, THREE.Group>>>({});
  const bind = (name: Joint) => (g: THREE.Group | null) => {
    if (g) joints.current[name] = g;
  };
  const loco = useMemo(createLocomotion, []);
  const look = useRef({ yaw: 0, pitch: 0, lastStepSign: 1 });

  const dissolve = useMemo(createDissolveUniforms, []);
  const mats = useMemo(() => {
    const shell = applyDissolve(
      new THREE.MeshPhysicalMaterial({ color: '#e7e1d6', roughness: 0.36, metalness: 0.04, clearcoat: 0.7, clearcoatRoughness: 0.25, sheen: 0.3 }),
      dissolve,
    );
    const joint = applyDissolve(new THREE.MeshStandardMaterial({ color: '#23262d', roughness: 0.42, metalness: 0.7 }), dissolve);
    const glow = applyDissolve(
      new THREE.MeshStandardMaterial({ color: '#000000', emissive: new THREE.Color('#ffd2a1'), emissiveIntensity: 3 }),
      dissolve,
    );
    return { shell, joint, glow };
  }, [dissolve]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  const geo = useMemo(
    () => ({
      pelvis: new THREE.CapsuleGeometry(0.12, 0.1, 6, 16),
      abdomen: new THREE.CapsuleGeometry(0.11, 0.12, 6, 16),
      chest: new THREE.CapsuleGeometry(0.13, 0.14, 8, 20),
      neck: new THREE.CapsuleGeometry(0.045, 0.06, 4, 10),
      head: new THREE.SphereGeometry(0.115, 28, 20),
      visor: new THREE.CapsuleGeometry(0.018, 0.13, 4, 8),
      upperArm: new THREE.CapsuleGeometry(0.05, 0.2, 6, 12),
      forearm: new THREE.CapsuleGeometry(0.042, 0.18, 6, 12),
      hand: new THREE.CapsuleGeometry(0.038, 0.05, 4, 10),
      thigh: new THREE.CapsuleGeometry(0.072, 0.3, 6, 14),
      shin: new THREE.CapsuleGeometry(0.056, 0.32, 6, 14),
      foot: new THREE.CapsuleGeometry(0.045, 0.14, 4, 10),
      ball: new THREE.SphereGeometry(1, 14, 10),
      core: new THREE.OctahedronGeometry(0.035, 0),
      spineLine: new THREE.CapsuleGeometry(0.01, 0.32, 3, 6),
      blob: new THREE.PlaneGeometry(1.6, 1.6),
    }),
    [],
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  const blobMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uOpacity: { value: 0.6 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform float uOpacity; varying vec2 vUv; void main(){ float d = length(vUv - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, d); gl_FragColor = vec4(0.0, 0.0, 0.0, a * a * uOpacity); }`,
      }),
    [],
  );
  useEffect(() => () => blobMat.dispose(), [blobMat]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    const c = runtime.character;
    const j = joints.current;
    if (!root.current || !j.hips) return;

    stepLocomotion(loco, dt);
    const g = loco.gait;
    const A = loco.amplitude;
    const ampK = A / MAX_THIGH;
    const ph = loco.phase;
    const sL = Math.sin(ph);
    const cL = Math.cos(ph);
    const sR = -sL;

    root.current.position.set(c.x, 0, c.z);
    root.current.rotation.y = c.heading;

    // ── Idle layer ──
    const breathe = Math.sin(t * 1.6);
    const shift = Math.sin(t * 0.42);
    const idleKneeL = 0.05 + 0.08 * Math.max(0, shift);
    const idleKneeR = 0.05 + 0.08 * Math.max(0, -shift);

    // ── Walk layer ──
    const thighL = -A * sL;
    const thighR = -A * sR;
    const swingL = Math.pow(Math.max(0, Math.cos(ph - 0.35)), 2);
    const swingR = Math.pow(Math.max(0, Math.cos(ph + Math.PI - 0.35)), 2);
    const kneeL = 0.06 + 1.15 * ampK * swingL;
    const kneeR = 0.06 + 1.15 * ampK * swingR;

    const mix = THREE.MathUtils.lerp;
    j.hipL!.rotation.x = mix(-0.02 + shift * 0.02, thighL, g);
    j.hipR!.rotation.x = mix(-0.02 - shift * 0.02, thighR, g);
    j.kneeL!.rotation.x = mix(idleKneeL, kneeL, g);
    j.kneeR!.rotation.x = mix(idleKneeR, kneeR, g);
    // Keep the planted foot flat; lift the toe through the swing.
    j.ankleL!.rotation.x = -(j.hipL!.rotation.x + j.kneeL!.rotation.x) * 0.92 - swingL * 0.25 * g;
    j.ankleR!.rotation.x = -(j.hipR!.rotation.x + j.kneeR!.rotation.x) * 0.92 - swingR * 0.25 * g;

    // Hip height follows the stance leg geometry, so feet stay on the floor.
    const stanceAngle = A * Math.abs(sL);
    const walkHipY = ANKLE_Y + LEG_LENGTH * Math.cos(stanceAngle) - 0.012 + 0.012 * Math.cos(2 * ph);
    const idleHipY = HIP_Y - 0.008 - Math.abs(shift) * 0.012;
    j.hips.position.y = mix(idleHipY, walkHipY, g);
    j.hips.position.x = mix(shift * 0.028, 0, g);
    j.hips.rotation.z = mix(shift * 0.035, cL * 0.035 * ampK, g);
    j.hips.rotation.y = mix(0, sL * -0.12 * ampK, g);

    // Torso counter-rotation, lean and breathing.
    j.spine!.rotation.x = mix(0.02, 0.07 * ampK, g);
    j.spine!.rotation.y = mix(0, sL * 0.2 * ampK, g);
    j.spine!.rotation.z = mix(-shift * 0.03, -cL * 0.03 * ampK, g);
    j.chest!.rotation.x = breathe * 0.015;
    j.chest!.scale.set(1 + breathe * 0.012, 1 + breathe * 0.008, 1 + breathe * 0.015);

    // Arms swing opposite the legs.
    j.shoulderL!.rotation.x = mix(0.04 + breathe * 0.01, 0.55 * ampK * sL, g);
    j.shoulderR!.rotation.x = mix(0.04 + breathe * 0.01, 0.55 * ampK * sR, g);
    j.shoulderL!.rotation.z = mix(-0.09 - shift * 0.02, -0.12, g);
    j.shoulderR!.rotation.z = mix(0.09 - shift * 0.02, 0.12, g);
    j.elbowL!.rotation.x = mix(-0.14, -0.28 - 0.35 * Math.max(0, -sL) * ampK, g);
    j.elbowR!.rotation.x = mix(-0.14, -0.28 - 0.35 * Math.max(0, -sR) * ampK, g);

    // ── Attention: look toward the hovered (or selected) portal ──
    const s = useExperienceStore.getState();
    const focus = getPortal(s.selectedId ?? s.hoveredId);
    let targetYaw = 0;
    let targetPitch = 0.04;
    if (focus) {
      const ang = Math.atan2(focus.position[0] - c.x, focus.position[2] - c.z);
      targetYaw = THREE.MathUtils.clamp(angleDelta(c.heading, ang), -1.2, 1.2);
      targetPitch = -0.06;
    } else {
      targetYaw = Math.sin(t * 0.23) * 0.12; // idle glances
    }
    look.current.yaw = THREE.MathUtils.damp(look.current.yaw, targetYaw * (1 - g * 0.7), 4, dt);
    look.current.pitch = THREE.MathUtils.damp(look.current.pitch, targetPitch, 4, dt);
    j.neck!.rotation.y = look.current.yaw * 0.4;
    j.head!.rotation.y = look.current.yaw * 0.6;
    j.head!.rotation.x = look.current.pitch + mix(0, -0.05, g);
    j.chest!.rotation.y = look.current.yaw * 0.18;

    // ── Footsteps ──
    const sign = sL >= 0 ? 1 : -1;
    if (sign !== look.current.lastStepSign) {
      look.current.lastStepSign = sign;
      if (g > 0.5 && loco.speed > 0.4) playStep();
    }

    // ── Portal entry dissolve ──
    dissolve.uDissolve.value = 1 - c.presence;
    dissolve.uCharge.value = c.charge;
    const p = RESOLVED_PORTALS[runtime.camera.portalIndex];
    if (p) dissolve.uEdgeColor.value.set(p.secondaryColor);
    blobMat.uniforms.uOpacity!.value = 0.55 * c.presence * runtime.world.reveal;
  });

  const { shell, joint, glow } = mats;

  const arm = (side: 1 | -1) => (
    <group ref={bind(side === -1 ? 'shoulderL' : 'shoulderR')} position={[side * 0.215, 0.22, 0]}>
      <mesh geometry={geo.ball} material={joint} scale={0.064} castShadow raycast={noRaycast} />
      <mesh geometry={geo.upperArm} material={shell} position={[0, -0.15, 0]} castShadow raycast={noRaycast} />
      <group ref={bind(side === -1 ? 'elbowL' : 'elbowR')} position={[0, -0.3, 0]}>
        <mesh geometry={geo.ball} material={joint} scale={0.048} raycast={noRaycast} />
        <mesh geometry={geo.forearm} material={shell} position={[0, -0.14, 0]} castShadow raycast={noRaycast} />
        <mesh geometry={geo.hand} material={joint} position={[0, -0.3, 0.005]} scale={[0.85, 1, 0.55]} castShadow raycast={noRaycast} />
      </group>
    </group>
  );

  const leg = (side: 1 | -1) => (
    <group ref={bind(side === -1 ? 'hipL' : 'hipR')} position={[side * 0.1, -0.02, 0]}>
      <mesh geometry={geo.thigh} material={shell} position={[0, -0.23, 0]} castShadow raycast={noRaycast} />
      <group ref={bind(side === -1 ? 'kneeL' : 'kneeR')} position={[0, -0.46, 0]}>
        <mesh geometry={geo.ball} material={joint} scale={0.058} raycast={noRaycast} />
        <mesh geometry={geo.shin} material={shell} position={[0, -0.22, 0]} castShadow raycast={noRaycast} />
        <group ref={bind(side === -1 ? 'ankleL' : 'ankleR')} position={[0, -0.45, 0]}>
          <mesh geometry={geo.foot} material={joint} position={[0, -0.025, 0.05]} rotation={[Math.PI / 2, 0, 0]} scale={[1.05, 1, 0.75]} castShadow raycast={noRaycast} />
        </group>
      </group>
    </group>
  );

  return (
    <group ref={root}>
      <mesh geometry={geo.blob} material={blobMat} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.008, 0]} raycast={noRaycast} />
      <group ref={bind('hips')} position={[0, HIP_Y, 0]}>
        <mesh geometry={geo.pelvis} material={shell} position={[0, 0.02, 0]} scale={[1.35, 1, 0.85]} castShadow raycast={noRaycast} />
        <mesh geometry={geo.ball} material={glow} position={[0, 0.03, 0.105]} scale={[0.09, 0.006, 0.01]} raycast={noRaycast} />
        {leg(-1)}
        {leg(1)}
        <group ref={bind('spine')} position={[0, 0.08, 0]}>
          <mesh geometry={geo.abdomen} material={joint} position={[0, 0.1, 0]} scale={[1.1, 1, 0.78]} castShadow raycast={noRaycast} />
          <group ref={bind('chest')} position={[0, 0.2, 0]}>
            <mesh geometry={geo.chest} material={shell} position={[0, 0.12, 0]} scale={[1.4, 1, 0.8]} castShadow raycast={noRaycast} />
            <mesh geometry={geo.core} material={glow} position={[0, 0.15, 0.105]} scale={[1, 1.4, 0.5]} raycast={noRaycast} />
            <mesh geometry={geo.spineLine} material={glow} position={[0, 0.1, -0.1]} raycast={noRaycast} />
            {arm(-1)}
            {arm(1)}
            <group ref={bind('neck')} position={[0, 0.3, 0]}>
              <mesh geometry={geo.neck} material={joint} position={[0, 0.04, 0]} raycast={noRaycast} />
              <group ref={bind('head')} position={[0, 0.1, 0]}>
                <mesh geometry={geo.head} material={shell} position={[0, 0.06, 0]} scale={[0.88, 1.08, 0.98]} castShadow raycast={noRaycast} />
                <mesh geometry={geo.visor} material={glow} position={[0, 0.075, 0.098]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.6]} raycast={noRaycast} />
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
