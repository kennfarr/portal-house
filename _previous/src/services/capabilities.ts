export type QualityTier = 'high' | 'medium' | 'low';

export function detectWebGL(): boolean {
  // QA switch: ?webgl=off forces the static fallback.
  if (new URLSearchParams(window.location.search).get('webgl') === 'off') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    const ok = !!gl;
    // Release the probe context right away.
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function isCoarsePointer(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}

/** Initial quality guess; PerformanceMonitor in the scene can lower it at runtime. */
export function detectQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const params = new URLSearchParams(window.location.search);
  const forced = params.get('quality');
  if (forced === 'high' || forced === 'medium' || forced === 'low') return forced;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = isCoarsePointer();
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;

  if (coarse || small) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  if (cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export interface QualitySettings {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  reflections: boolean;
  postprocessing: boolean;
  dustCount: number;
  portalParticleCount: number;
}

export const QUALITY: Record<QualityTier, QualitySettings> = {
  high: { dpr: [1, 1.75], shadows: true, shadowMapSize: 1024, reflections: true, postprocessing: true, dustCount: 1400, portalParticleCount: 520 },
  medium: { dpr: [1, 1.5], shadows: true, shadowMapSize: 512, reflections: false, postprocessing: true, dustCount: 800, portalParticleCount: 320 },
  low: { dpr: [1, 1.25], shadows: false, shadowMapSize: 256, reflections: false, postprocessing: false, dustCount: 350, portalParticleCount: 160 },
};
