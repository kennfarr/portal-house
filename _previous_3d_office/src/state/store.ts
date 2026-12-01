import { create } from 'zustand';
import { detectQualityTier, type QualityTier } from '@/services/capabilities';
import { applyRoomTheme } from '@/services/navigation';
import { applyDocumentTheme, initialTheme, saveTheme, type Theme } from '@/theme/theme';

const startTheme = initialTheme();
applyRoomTheme(startTheme);
applyDocumentTheme(startTheme);

/**
 *  loading     → assets downloading
 *  intro       → establishing camera move (skippable)
 *  explore     → rooms can be previewed and selected
 *  travel      → character is walking to the chosen room (cancellable until the door opens)
 *  transition  → colour wipe playing, navigation about to happen
 */
export type Phase = 'loading' | 'intro' | 'explore' | 'travel' | 'transition';

interface State {
  phase: Phase;
  hoveredId: string | null;
  selectedId: string | null;
  /** True once the character has reached the door: from here travel can be skipped but not cancelled. */
  committed: boolean;
  menuOpen: boolean;
  soundOn: boolean;
  quality: QualityTier;
  toast: string | null;
  theme: Theme;
  setTheme: (t: Theme) => void;
  setPhase: (p: Phase) => void;
  setHovered: (id: string | null) => void;
  setSelected: (id: string | null) => void;
  setCommitted: (v: boolean) => void;
  setMenuOpen: (v: boolean) => void;
  setSoundOn: (v: boolean) => void;
  setQuality: (q: QualityTier) => void;
  showToast: (msg: string | null) => void;
}

export const useStore = create<State>((set) => ({
  phase: 'loading',
  hoveredId: null,
  selectedId: null,
  committed: false,
  menuOpen: false,
  soundOn: false,
  quality: detectQualityTier(),
  toast: null,
  theme: startTheme,
  setTheme: (theme) => {
    applyRoomTheme(theme);
    applyDocumentTheme(theme);
    saveTheme(theme);
    set({ theme });
  },
  setPhase: (phase) => set({ phase }),
  setHovered: (hoveredId) => set({ hoveredId }),
  setSelected: (selectedId) => set({ selectedId }),
  setCommitted: (committed) => set({ committed }),
  setMenuOpen: (menuOpen) => set({ menuOpen }),
  setSoundOn: (soundOn) => set({ soundOn }),
  setQuality: (quality) => set({ quality }),
  showToast: (toast) => set({ toast }),
}));
