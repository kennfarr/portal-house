import * as THREE from 'three';
import { NOISE_GLSL } from './noise';

/**
 * Energy surface for all portal archetypes. Each mode renders a "window into
 * another space" using parallax depth layers driven by the camera position in
 * the portal's local frame, so the interior shifts convincingly as you move.
 *   mode 0 — monolith: rising curtains of ember light
 *   mode 1 — gate: a receding vortex tunnel
 *   mode 2 — crystal: drifting prismatic facets
 */
export function createPortalSurfaceMaterial(mode: number, color: string, color2: string, halfSize: [number, number]) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
    uniforms: {
      uTime: { value: 0 },
      uHover: { value: 0 },
      uActivate: { value: 0 },
      uDim: { value: 0 },
      uReveal: { value: 0 },
      uColor: { value: new THREE.Color(color) },
      uColor2: { value: new THREE.Color(color2) },
      uCamLocal: { value: new THREE.Vector3(0, 0, 10) },
      uHalf: { value: new THREE.Vector2(...halfSize) },
      uMode: { value: mode },
    },
    vertexShader: /* glsl */ `
      varying vec3 vLocal;
      void main() {
        vLocal = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime, uHover, uActivate, uDim, uReveal;
      uniform vec3 uColor, uColor2, uCamLocal;
      uniform vec2 uHalf;
      uniform int uMode;
      varying vec3 vLocal;
      ${NOISE_GLSL}

      // Pattern sampled at a given virtual depth behind the surface.
      vec3 layer(vec2 p, float depth, float t) {
        if (uMode == 0) {
          float n = fbm(vec2(p.x * 1.6 + depth * 3.1, p.y * 0.55 - t * 0.35 - depth));
          float streak = pow(0.5 + 0.5 * sin(p.x * 9.0 + n * 7.0 + depth * 4.0), 6.0);
          float rise = smoothstep(0.35, 0.95, fbm(vec2(p.x * 3.0, p.y * 1.2 - t * 0.8 + depth * 5.0)));
          return mix(uColor, uColor2, rise) * (streak * 0.55 + rise * 0.6) ;
        } else if (uMode == 1) {
          float r = length(p);
          float a = atan(p.y, p.x);
          float z = 1.0 / max(r, 0.04) + depth * 2.0;
          float spin = a * 3.0 + z * 1.4 - t * (1.0 + uActivate * 4.0);
          float arms = pow(0.5 + 0.5 * sin(spin + fbm(vec2(a * 2.0, z * 0.6)) * 3.0), 3.0);
          float rings = pow(0.5 + 0.5 * sin(z * 6.0 - t * 3.0), 10.0);
          float core = exp(-r * 1.4);
          return mix(uColor, uColor2, core) * (arms * 0.6 + rings * 0.45) * (0.4 + core);
        } else {
          vec2 q = p * 1.35 + vec2(depth * 1.7, -t * 0.08 + depth);
          vec2 ip = floor(q);
          vec2 fp = fract(q);
          float d1 = 8.0, d2 = 8.0;
          vec2 cell = vec2(0.0);
          for (int j = -1; j <= 1; j++)
          for (int i = -1; i <= 1; i++) {
            vec2 g = vec2(float(i), float(j));
            vec2 o = hash22(ip + g);
            o = 0.5 + 0.45 * sin(t * 0.6 + 6.2831 * o);
            float d = length(g + o - fp);
            if (d < d1) { d2 = d1; d1 = d; cell = ip + g; } else if (d < d2) { d2 = d; }
          }
          float edge = 1.0 - smoothstep(0.0, 0.08, d2 - d1);
          float shimmer = 0.5 + 0.5 * sin(hash12(cell) * 40.0 + t * 1.8);
          vec3 prism = 0.5 + 0.5 * cos(6.2831 * (hash12(cell) + vec3(0.0, 0.33, 0.67)));
          vec3 tint = mix(uColor, uColor2, shimmer);
          tint = mix(tint, prism, 0.18);
          return tint * (edge * 0.55 + shimmer * 0.2);
        }
      }

      void main() {
        float t = uTime;
        vec2 p = vLocal.xy / uHalf.y; // normalised: y in [-1, 1]
        // View ray in portal space for parallax depth.
        vec3 v = normalize(vLocal - uCamLocal);
        vec2 par = v.xy / max(abs(v.z), 0.25);

        vec3 col = vec3(0.0);
        float w = 1.0;
        for (int k = 0; k < 4; k++) {
          float depth = float(k) * 0.55 + 0.2;
          col += layer(p + par * depth * 0.35, depth, t) * w;
          w *= 0.62;
        }

        // Deep interior tint so the doorway reads as a space, not a hole.
        vec3 base = uColor * 0.07 + uColor2 * 0.02;

        // Edge glow (distance to the rectangle / circle boundary).
        vec2 a = abs(vLocal.xy) / uHalf;
        float edgeDist = uMode == 1 ? 1.0 - length(vLocal.xy) / uHalf.y : 1.0 - max(a.x, a.y);
        float rim = exp(-max(edgeDist, 0.0) * 14.0);

        float energy = 0.42 + uHover * 0.55 + uActivate * 1.8;
        vec3 outCol = base + col * energy * (1.0 - uActivate * 0.35) + mix(uColor2, uColor, uActivate) * rim * (0.6 + uHover * 0.8 + uActivate * 1.2);

        // Activation floods the surface with light from the centre outward.
        float flood = smoothstep(1.3, 0.0, length(p) - uActivate * 1.6) * uActivate;
        outCol = mix(outCol, uColor * 1.35 + uColor2 * 0.45, flood * 0.8);

        // Soft breathing.
        outCol *= 0.92 + 0.08 * sin(t * 1.3);

        float dim = 1.0 - uDim * 0.75;
        float alpha = uReveal * (0.94 + 0.06 * uActivate);
        gl_FragColor = vec4(outCol * dim * uReveal, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
