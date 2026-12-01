export type QualityTier = 'high' | 'medium' | 'low';

export function detectWebGL(): boolean {
  // QA switch: ?webgl=off forces the static fallback.
  if (new URLSearchParams(window.location.search).get('webgl') === 'off') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    const ok = !!gl;
    (gl as WebGLRenderingContext | null)?.getExtension('WEBGL_lose_context')?.loseContext();
    return ok;
  } catch {
    return false;
  }
}

export function isCoarsePointer(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}

/** Initial quality guess. The scene's PerformanceMonitor can lower it at runtime. */
export function detectQualityTier(): QualityTier {
  if (typeof window === 'undefined') return 'medium';
  const forced = new URLSearchParams(window.location.search).get('quality');
  if (forced === 'high' || forced === 'medium' || forced === 'low') return forced;

  const nav = navigator as Navigator & { deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  if (isCoarsePointer() || small) return cores >= 8 && memory >= 6 ? 'medium' : 'low';
  if (cores <= 4 || memory <= 4) return 'medium';
  return 'high';
}

export interface QualitySettings {
  dpr: [number, number];
  shadows: boolean;
  shadowMapSize: number;
  ambientOcclusion: boolean;
  /** Multiplier for particle counts (sparkles, dust). */
  particles: number;
}

export const QUALITY: Record<QualityTier, QualitySettings> = {
  high: { dpr: [1, 2], shadows: true, shadowMapSize: 2048, ambientOcclusion: true, particles: 1 },
  medium: { dpr: [1, 1.5], shadows: true, shadowMapSize: 1024, ambientOcclusion: false, particles: 0.6 },
  low: { dpr: [1, 1.25], shadows: false, shadowMapSize: 512, ambientOcclusion: false, particles: 0.3 },
};
