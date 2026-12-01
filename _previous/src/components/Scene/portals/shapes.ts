import * as THREE from 'three';
import type { PortalShape } from '@/types/portal';

/** Mutable per-portal animation values, written by <Portal> each frame and read by its frame. */
export interface PortalAnimState {
  hover: number;
  activate: number;
  dim: number;
  reveal: number;
}

export interface ShapeMeta {
  /** Shader mode for the energy surface. */
  mode: number;
  /** Local position of the energy surface centre. */
  surfacePosition: [number, number, number];
  /** Half extents of the surface (x, y), used to normalise the shader. */
  surfaceHalf: [number, number];
  /** Generous, invisible click target: [width, height, depth], centred at height/2. */
  hitSize: [number, number, number];
  /** Half of the structure's full width, used for camera framing. */
  halfWidth: number;
  /** Particle cloud width/height. */
  particleSize: [number, number];
  createSurface: () => THREE.BufferGeometry;
}

/** Pointed, faceted arch outline for the crystalline portal (local, y from 0). */
export const CRYSTAL_OUTLINE: ReadonlyArray<[number, number]> = [
  [-1.3, 0],
  [-1.55, 2.5],
  [-1.2, 4.1],
  [-0.45, 5.15],
  [0, 5.6],
  [0.45, 5.15],
  [1.2, 4.1],
  [1.55, 2.5],
  [1.3, 0],
];

export const SHAPE_META: Record<PortalShape, ShapeMeta> = {
  monolith: {
    mode: 0,
    surfacePosition: [0, 2.6, -0.3],
    surfaceHalf: [1.3, 2.6],
    hitSize: [5.6, 8.2, 3.2],
    halfWidth: 2.8,
    particleSize: [2.2, 6.5],
    createSurface: () => new THREE.PlaneGeometry(2.6, 5.2, 1, 1),
  },
  gate: {
    mode: 1,
    surfacePosition: [0, 2.45, 0],
    surfaceHalf: [2.3, 2.3],
    hitSize: [7.6, 5.8, 3.2],
    halfWidth: 4.0,
    particleSize: [2.6, 5.2],
    createSurface: () => new THREE.CircleGeometry(2.3, 72),
  },
  crystal: {
    mode: 2,
    surfacePosition: [0, 2.8, 0],
    surfaceHalf: [1.55, 2.8],
    hitSize: [5.2, 7.2, 3.2],
    halfWidth: 2.7,
    particleSize: [2.0, 6.0],
    createSurface: () => {
      const shape = new THREE.Shape();
      CRYSTAL_OUTLINE.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
      shape.closePath();
      const geo = new THREE.ShapeGeometry(shape);
      geo.translate(0, -2.8, 0);
      return geo;
    },
  },
};
