import * as THREE from 'three';
import { NOISE_GLSL } from './noise';

export const MAX_PORTALS = 6;

/**
 * Additive floor overlay: inlaid polar tiling, a rotating central medallion,
 * light-paths from the centre to each portal, threshold glows and a pulse wave.
 */
export function createFloorPatternMaterial() {
  const vec2s = () => Array.from({ length: MAX_PORTALS }, () => new THREE.Vector2());
  const colors = () => Array.from({ length: MAX_PORTALS }, () => new THREE.Color());
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uPulse: { value: 0 },
      uEnergy: { value: 0 },
      uChar: { value: new THREE.Vector2() },
      uCount: { value: 0 },
      uPortalPos: { value: vec2s() },
      uPortalColor: { value: colors() },
      uPortalHeat: { value: new Array(MAX_PORTALS).fill(0) },
      uGold: { value: new THREE.Color('#e8c79a') },
    },
    vertexShader: /* glsl */ `
      varying vec2 vXZ;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vXZ = wp.xz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      #define MAXP ${MAX_PORTALS}
      uniform float uTime, uReveal, uPulse, uEnergy;
      uniform vec2 uChar;
      uniform int uCount;
      uniform vec2 uPortalPos[MAXP];
      uniform vec3 uPortalColor[MAXP];
      uniform float uPortalHeat[MAXP];
      uniform vec3 uGold;
      varying vec2 vXZ;
      ${NOISE_GLSL}

      float line(float d, float w) {
        float aa = fwidth(d) * 1.2;
        return 1.0 - smoothstep(w - aa, w + aa, abs(d));
      }

      void main() {
        vec2 p = vXZ;
        float r = length(p);
        float a = atan(p.y, p.x);
        vec3 col = vec3(0.0);

        // ── Polar stone tiling (very subtle seams) ──
        float ringStep = 1.8;
        float seamR = line(fract(r / ringStep + 0.5) - 0.5, 0.012) * step(4.2, r);
        float segs = 48.0;
        float seamA = line((fract(a / 6.2831 * segs + 0.5) - 0.5) * r * 6.2831 / segs, 0.012) * step(4.2, r);
        float tileFade = smoothstep(26.0, 6.0, r);
        col += vec3(0.75, 0.7, 0.62) * (seamR + seamA) * 0.016 * tileFade;

        // ── Central medallion ──
        float m = 0.0;
        m += line(r - 0.95, 0.012) * 0.9;
        m += line(r - 1.55, 0.008) * 0.6;
        m += line(r - 3.9, 0.02) * 0.7;
        m += line(r - 4.15, 0.006) * 0.5;
        // Rotating tick ring.
        float ticks = step(0.55, fract((a + uTime * 0.05) / 6.2831 * 96.0));
        m += ticks * step(2.1, r) * step(r, 2.35) * 0.35;
        // Counter-rotating dashed ring.
        float dash = step(0.5, fract((a - uTime * 0.08) / 6.2831 * 24.0));
        m += dash * line(r - 3.05, 0.025) * 0.6;
        // Twelve radial spokes between the rings.
        float spoke = line((fract(a / 6.2831 * 12.0 + 0.5) - 0.5) * r * 0.5236, 0.01);
        m += spoke * step(1.55, r) * step(r, 3.9) * 0.25;
        col += uGold * m * (0.55 + uEnergy * 0.4);

        // Warm pool of light under the oculus.
        col += vec3(1.0, 0.82, 0.62) * exp(-r * r * 0.09) * 0.07;

        // ── Light paths toward each portal ──
        for (int i = 0; i < MAXP; i++) {
          if (i >= uCount) break;
          vec2 pp = uPortalPos[i];
          float L = length(pp);
          vec2 d = pp / L;
          float along = dot(p, d);
          float across = abs(d.x * p.y - d.y * p.x);
          float heat = uPortalHeat[i];
          float span = smoothstep(4.2, 4.8, along) * (1.0 - smoothstep(L - 2.0, L - 1.0, along));
          float rails = line(across - 0.55, 0.012) + line(across - 0.62, 0.006) * 0.6;
          float flow = step(0.55, fract(along * 0.9 - uTime * (0.4 + heat * 1.6)));
          float chevron = flow * line(across, 0.05 + 0.03 * heat) ;
          vec3 c = uPortalColor[i];
          col += c * span * (rails * (0.12 + heat * 0.9) + chevron * heat * 0.9);
          // Threshold glow on the floor in front of the portal.
          float g = exp(-dot(p - pp, p - pp) * 0.35);
          col += c * g * (0.12 + heat * 0.7);
        }

        // ── Pulse wave ──
        float wave = line(r - uPulse * 16.0, 0.06 + uPulse * 0.2) * (1.0 - uPulse);
        col += uGold * wave * 0.6;

        // Halo around the character's feet.
        float cd = length(p - uChar);
        col += vec3(1.0, 0.86, 0.68) * exp(-cd * cd * 2.5) * 0.06;

        gl_FragColor = vec4(col * uReveal, 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
}
