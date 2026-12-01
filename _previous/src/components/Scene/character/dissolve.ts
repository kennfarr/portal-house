import * as THREE from 'three';
import { NOISE_GLSL } from '../shaders/noise';

export interface DissolveUniforms {
  uDissolve: { value: number };
  uCharge: { value: number };
  uEdgeColor: { value: THREE.Color };
}

export function createDissolveUniforms(): DissolveUniforms {
  return { uDissolve: { value: 0 }, uCharge: { value: 0 }, uEdgeColor: { value: new THREE.Color('#ffffff') } };
}

/**
 * Injects a noise-driven dissolve with a glowing edge into any built-in lit
 * material. Used when the character steps through a portal.
 */
export function applyDissolve<T extends THREE.Material>(material: T, uniforms: DissolveUniforms): T {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDissolvePos;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvDissolvePos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vDissolvePos;
         uniform float uDissolve;
         uniform float uCharge;
         uniform vec3 uEdgeColor;
         ${NOISE_GLSL}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
         float dn = vnoise3(vDissolvePos * 7.0) * 0.7 + vnoise3(vDissolvePos * 23.0) * 0.3;
         float dEdge = 1.0;
         if (uDissolve > 0.0) {
           if (dn < uDissolve) discard;
           dEdge = smoothstep(0.0, 0.07, dn - uDissolve);
         }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         totalEmissiveRadiance += uEdgeColor * ((1.0 - dEdge) * 6.0 + uCharge * 0.9);`,
      );
  };
  material.customProgramCacheKey = () => 'dissolve-v1';
  return material;
}
