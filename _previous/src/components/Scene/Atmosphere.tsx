import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { runtime } from './runtime';
import { NOISE_GLSL } from './shaders/noise';
import { createDustMaterial, createSeedGeometry } from './shaders/particles';

const noRaycast = () => null;

/** Gradient sky with a faint nebula and stars. */
function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { uTime: { value: 0 }, uReveal: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime, uReveal;
          varying vec3 vDir;
          ${NOISE_GLSL}
          void main() {
            vec3 d = normalize(vDir);
            float h = d.y;
            vec3 zenith = vec3(0.012, 0.016, 0.03);
            vec3 mid = vec3(0.03, 0.045, 0.07);
            vec3 horizon = vec3(0.11, 0.12, 0.14);
            vec3 warm = vec3(0.22, 0.13, 0.08);
            vec3 col = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            col = mix(col, zenith, smoothstep(0.18, 0.75, h));
            // Warm glow band behind Room 01 (toward -Z).
            float toward = max(0.0, -d.z);
            col += warm * exp(-abs(h - 0.02) * 18.0) * pow(toward, 3.0) * 0.9;
            // Faint nebula.
            vec2 uv = d.xz / (h + 1.2) * 3.0;
            float n = fbm(uv + uTime * 0.004);
            col += vec3(0.08, 0.06, 0.14) * smoothstep(0.45, 0.9, n) * smoothstep(0.05, 0.4, h) * 0.6;
            // Stars.
            vec2 sp = vec2(atan(d.z, d.x) * 120.0, h * 160.0);
            float s = hash12(floor(sp));
            float star = step(0.9965, s) * smoothstep(0.02, 0.2, h);
            float tw = 0.6 + 0.4 * sin(uTime * 2.0 + s * 300.0);
            col += vec3(0.9, 0.92, 1.0) * star * tw * 0.8;
            // Below the horizon fade into fog colour.
            col = mix(vec3(0.043, 0.066, 0.098) * 0.9, col, smoothstep(-0.08, 0.02, h));
            gl_FragColor = vec4(col * (0.25 + uReveal * 0.75), 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    mat.uniforms.uTime!.value = state.clock.elapsedTime;
    mat.uniforms.uReveal!.value = runtime.world.reveal;
  });
  return (
    <mesh material={mat} renderOrder={-10} frustumCulled={false} raycast={noRaycast}>
      <sphereGeometry args={[220, 48, 24]} />
    </mesh>
  );
}

/** Distant monolithic skyline and a vast slowly-turning ring on the horizon. */
function DistantWorld() {
  const towers = useRef<THREE.InstancedMesh>(null);
  const beacons = useRef<THREE.InstancedMesh>(null);
  const ring = useRef<THREE.Group>(null);
  const COUNT = 54;
  const BEACONS = 12;

  const data = useMemo(() => {
    let seed = 11;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    return Array.from({ length: COUNT }, () => {
      const a = rand() * Math.PI * 2;
      const r = 42 + rand() * 80;
      return { x: Math.sin(a) * r, z: Math.cos(a) * r, w: 2 + rand() * 6, h: 8 + rand() * 46, d: 2 + rand() * 6, rot: rand() * Math.PI };
    });
  }, []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    data.forEach((t, i) => {
      q.setFromAxisAngle(up, t.rot);
      m.compose(new THREE.Vector3(t.x, t.h / 2 - 2, t.z), q, new THREE.Vector3(t.w, t.h, t.d));
      towers.current?.setMatrixAt(i, m);
      if (i < BEACONS) {
        m.compose(new THREE.Vector3(t.x, t.h - 1.6, t.z), q, new THREE.Vector3(0.5, 0.5, 0.5));
        beacons.current?.setMatrixAt(i, m);
      }
    });
    if (towers.current) towers.current.instanceMatrix.needsUpdate = true;
    if (beacons.current) beacons.current.instanceMatrix.needsUpdate = true;
  }, [data]);

  const mats = useMemo(
    () => ({
      tower: new THREE.MeshStandardMaterial({ color: '#0c0f15', roughness: 0.9, metalness: 0.1 }),
      beacon: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ff9a62').multiplyScalar(3), toneMapped: false }),
      ring: new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffcf9e').multiplyScalar(0.9), fog: true }),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  useFrame((state) => {
    if (ring.current) ring.current.rotation.z = state.clock.elapsedTime * 0.01;
    mats.beacon.opacity = 1;
    const blink = 0.4 + 0.6 * Math.max(0, Math.sin(state.clock.elapsedTime * 1.2));
    mats.beacon.color.setRGB(3 * blink * runtime.world.reveal, 1.8 * blink * runtime.world.reveal, 1.1 * blink * runtime.world.reveal);
  });

  return (
    <group>
      <instancedMesh ref={towers} args={[undefined, undefined, COUNT]} material={mats.tower} raycast={noRaycast}>
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>
      <instancedMesh ref={beacons} args={[undefined, undefined, BEACONS]} material={mats.beacon} raycast={noRaycast}>
        <sphereGeometry args={[1, 8, 6]} />
      </instancedMesh>
      <group position={[0, 26, -150]} rotation={[0.25, 0, 0]}>
        <group ref={ring}>
          <mesh material={mats.ring} raycast={noRaycast}>
            <torusGeometry args={[46, 0.35, 8, 200]} />
          </mesh>
          <mesh material={mats.ring} raycast={noRaycast}>
            <torusGeometry args={[52, 0.12, 6, 200, Math.PI * 1.2]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** A soft volumetric-style shaft of light pouring through the oculus. */
function LightShaft() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec3 vNormalV;
          varying vec3 vViewPos;
          varying vec2 vUv;
          varying vec3 vWorld;
          void main() {
            vUv = uv;
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            vec4 mv = viewMatrix * wp;
            vViewPos = mv.xyz;
            vNormalV = normalize(normalMatrix * normal);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime, uIntensity;
          varying vec3 vNormalV;
          varying vec3 vViewPos;
          varying vec2 vUv;
          varying vec3 vWorld;
          ${NOISE_GLSL}
          void main() {
            vec3 v = normalize(-vViewPos);
            float facing = pow(abs(dot(normalize(vNormalV), v)), 2.2);
            float vertical = smoothstep(0.0, 0.35, vUv.y) * (0.55 + 0.45 * vUv.y);
            float ang = atan(vWorld.z, vWorld.x);
            float streaks = 0.65 + 0.35 * vnoise(vec2(ang * 6.0, vWorld.y * 0.15 - uTime * 0.05));
            float a = facing * vertical * streaks * uIntensity;
            gl_FragColor = vec4(vec3(1.0, 0.86, 0.68) * a, 1.0);
            #include <colorspace_fragment>
          }
        `,
      }),
    [],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    mat.uniforms.uTime!.value = state.clock.elapsedTime;
    mat.uniforms.uIntensity!.value = 0.075 * runtime.world.reveal * (1 - runtime.world.energy * 0.4);
  });
  return (
    <mesh material={mat} position={[0, 7.5, 0]} raycast={noRaycast}>
      <cylinderGeometry args={[4.6, 3.2, 15, 64, 1, true]} />
    </mesh>
  );
}

function Dust({ count }: { count: number }) {
  const geo = useMemo(() => createSeedGeometry(count), [count]);
  const mat = useMemo(createDustMaterial, []);
  useEffect(() => () => geo.dispose(), [geo]);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame((state) => {
    mat.uniforms.uTime!.value = state.clock.elapsedTime;
    mat.uniforms.uEnergy!.value = runtime.world.energy;
    mat.uniforms.uReveal!.value = runtime.world.reveal;
    mat.uniforms.uPixelRatio!.value = state.viewport.dpr;
  });
  return <points geometry={geo} material={mat} frustumCulled={false} raycast={noRaycast} />;
}

export function Atmosphere({ dustCount }: { dustCount: number }) {
  return (
    <>
      <SkyDome />
      <DistantWorld />
      <LightShaft />
      <Dust count={dustCount} />
    </>
  );
}
