import { create } from 'zustand';
import { detectQualityTier, type QualityTier } from '@/services/capabilities';

/**
 * Discrete UI/interaction state. Changes here are infrequent (hover, select,
 * phase changes) so React re-renders are cheap. Per-frame animation values live
 * in the mutable `runtime` object instead (see components/Scene/runtime.ts).
 */
export type Phase =
  | 'loading' // canvas not ready
  | 'intro' // opening sequence playing
  | 'ready' // idle, interactive
  | 'transition' // walking toward a portal (cancellable)
  | 'committed' // entering the portal (not cancellable)
  | 'navigating' // redirect issued
  | 'returning'; // walking back to centre after a cancel

export type InputSource = 'pointer' | 'touch' | 'keyboard' | 'menu';

interface ExperienceState {
  phase: Phase;
  hoveredId: string | null;
  hoverSource: InputSource | null;
  selectedId: string | null;
  menuOpen: boolean;
  soundOn: boolean;
  quality: QualityTier;
  navigationError: string | null;
  /** Full-screen portal-entry overlay is showing. */
  overlayActive: boolean;

  setOverlayActive: (on: boolean) => void;
  setPhase: (phase: Phase) => void;
  setHovered: (id: string | null, source?: InputSource) => void;
  setSelected: (id: string | null) => void;
  setMenuOpen: (open: boolean) => void;
  setSoundOn: (on: boolean) => void;
  setQuality: (q: QualityTier) => void;
  setNavigationError: (msg: string | null) => void;
}

export const useExperienceStore = create<ExperienceState>()((set) => ({
  phase: 'loading',
  hoveredId: null,
  hoverSource: null,
  selectedId: null,
  menuOpen: false,
  soundOn: false,
  quality: detectQualityTier(),
  navigationError: null,
  overlayActive: false,

  setOverlayActive: (overlayActive) => set({ overlayActive }),
  setPhase: (phase) => set({ phase }),
  setHovered: (id, source) => set({ hoveredId: id, hoverSource: id ? (source ?? 'pointer') : null }),
  setSelected: (id) => set({ selectedId: id }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setSoundOn: (soundOn) => set({ soundOn }),
  setQuality: (quality) => set({ quality }),
  setNavigationError: (navigationError) => set({ navigationError }),
}));

export const isInteractivePhase = (p: Phase) => p === 'ready' || p === 'intro';
