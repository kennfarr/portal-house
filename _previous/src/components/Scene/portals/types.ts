import type * as THREE from 'three';
import type { PortalAnimState } from './shapes';

export interface FrameProps {
  anim: PortalAnimState;
  /** Shared dark architectural metal. */
  body: THREE.Material;
  /** Emissive accent in the portal's colour (intensity animated by <Portal>). */
  accent: THREE.Material;
  color: string;
}
