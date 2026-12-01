import * as THREE from 'three';

/**
 * GPU-animated particle materials. Positions are computed entirely in the
 * vertex shader from per-particle seeds, so there is zero per-frame CPU work
 * beyond updating a handful of uniforms.
 */

const SOFT_POINT_FRAG = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColor2;
  varying float vAlpha;
  varying float vMix;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uColor, uColor2, vMix) * a * vAlpha, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Seeds: x, y, z, w uniform in [0, 1). */
export function createSeedGeometry(count: number) {
  const geo = new THREE.BufferGeometry();
  const seeds = new Float32Array(count * 4);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  // Positions are generated in the shader; supply a dummy attribute for three.
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 60);
  return geo;
}

/** Particles that drift around a portal and converge into its surface on activation. */
export function createPortalParticleMaterial(color: string, color2: string, size: [number, number], centerY: number) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uActivate: { value: 0 },
      uConverge: { value: 0 },
      uDim: { value: 0 },
      uReveal: { value: 0 },
      uPixelRatio: { value: 1 },
      uSize: { value: new THREE.Vector2(...size) },
      uCenterY: { value: centerY },
      uColor: { value: new THREE.Color(color) },
      uColor2: { value: new THREE.Color(color2) },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime, uHover, uActivate, uConverge, uDim, uReveal, uPixelRatio, uCenterY;
      uniform vec2 uSize;
      varying float vAlpha;
      varying float vMix;
      void main() {
        float speed = 0.25 + aSeed.z * 0.55;
        speed *= 1.0 + uHover * 1.2 + uActivate * 2.5;
        float h = uSize.y + 1.5;
        float y = mod(aSeed.y * h + uTime * speed, h);
        float ang = aSeed.x * 6.2831 + uTime * (0.15 + aSeed.w * 0.25);
        float rad = uSize.x * (0.55 + aSeed.w * 0.6);
        vec3 drift = vec3(cos(ang) * rad, y, 0.3 + sin(ang) * 0.9 + aSeed.z * 1.2);

        // Converge: spiral into the surface centre with a per-particle delay.
        float c = clamp(uConverge * 1.7 - aSeed.z * 0.7, 0.0, 1.0);
        c = c * c * (3.0 - 2.0 * c);
        float swirl = ang + c * 6.0;
        float r2 = (1.0 - c) * rad * 0.6;
        vec3 target = vec3(cos(swirl) * r2, uCenterY + sin(swirl) * r2 * 1.4, -0.2);
        vec3 pos = mix(drift, target, c);

        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        float fade = smoothstep(0.0, 0.8, y) * smoothstep(h, h - 1.2, y);
        float base = 0.35 + uHover * 0.5 + uActivate * 1.5;
        vAlpha = mix(fade, 1.0, c) * base * uReveal * (1.0 - uDim * 0.8) * (0.4 + aSeed.w * 0.6);
        vMix = aSeed.y;
        float sz = (0.6 + aSeed.x * 1.6) * (1.0 + uActivate * 0.8);
        gl_PointSize = sz * uPixelRatio * (90.0 / -mv.z);
      }
    `,
    fragmentShader: SOFT_POINT_FRAG,
  });
}

/** Slow ambient dust filling the chamber. */
export function createDustMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uEnergy: { value: 0 },
      uReveal: { value: 0 },
      uPixelRatio: { value: 1 },
      uColor: { value: new THREE.Color('#ffe2bf') },
      uColor2: { value: new THREE.Color('#9fc6ff') },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSeed;
      uniform float uTime, uEnergy, uReveal, uPixelRatio;
      varying float vAlpha;
      varying float vMix;
      void main() {
        float r = sqrt(aSeed.x) * 15.0;
        float a = aSeed.y * 6.2831 + uTime * (0.01 + aSeed.w * 0.02) * (1.0 + uEnergy * 2.0);
        float h = 12.0;
        float y = mod(aSeed.z * h + uTime * (0.05 + aSeed.w * 0.08) * (1.0 + uEnergy * 3.0), h);
        vec3 pos = vec3(cos(a) * r, y, sin(a) * r);
        pos.x += sin(uTime * 0.3 + aSeed.z * 20.0) * 0.25;
        pos.z += cos(uTime * 0.25 + aSeed.x * 20.0) * 0.25;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mv;
        // Brighter inside the central light shaft.
        float shaft = smoothstep(4.5, 1.0, length(pos.xz));
        float fade = smoothstep(0.0, 1.0, y) * smoothstep(h, h - 2.0, y);
        vAlpha = fade * (0.18 + shaft * 0.6 + uEnergy * 0.3) * uReveal;
        vMix = step(0.7, aSeed.w);
        gl_PointSize = (0.5 + aSeed.w * 1.4) * uPixelRatio * (70.0 / -mv.z);
      }
    `,
    fragmentShader: SOFT_POINT_FRAG,
  });
}
