import { useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useExperienceStore } from '@/state/useExperienceStore';
import {
  cancelTransition,
  cycleHover,
  hoverPortal,
  resetExperience,
  selectPortal,
  skipIntro,
} from '@/components/Scene/director';
import { getPortal } from '@/services/navigation';

/** UI-facing view of the interaction state plus the director's actions. */
export function usePortalInteraction() {
  const state = useExperienceStore(
    useShallow((s) => ({
      phase: s.phase,
      hoveredId: s.hoveredId,
      hoverSource: s.hoverSource,
      selectedId: s.selectedId,
      menuOpen: s.menuOpen,
      overlayActive: s.overlayActive,
      navigationError: s.navigationError,
    })),
  );
  return {
    ...state,
    hovered: getPortal(state.hoveredId),
    selected: getPortal(state.selectedId),
    hover: hoverPortal,
    select: selectPortal,
    cancel: cancelTransition,
    skipIntro,
    cycle: cycleHover,
  };
}

function isTypingTarget(el: EventTarget | null) {
  const node = el as HTMLElement | null;
  if (!node) return false;
  const tag = node.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || node.isContentEditable;
}

function isActivatable(el: EventTarget | null) {
  const node = el as HTMLElement | null;
  if (!node || node === document.body) return false;
  return node.tagName === 'BUTTON' || node.tagName === 'A' || node.getAttribute('role') === 'button';
}

/**
 * Global keyboard controls:
 *   ← → ↑ ↓  cycle the highlighted portal
 *   Enter / Space  enter the highlighted portal
 *   Escape  cancel the walk, close the menu, or clear the highlight
 */
export function useKeyboardControls() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      const s = useExperienceStore.getState();

      if (e.key === 'Escape') {
        if (s.menuOpen) return s.setMenuOpen(false);
        if (s.phase === 'transition') return void cancelTransition();
        if (s.phase === 'intro') return skipIntro();
        if (s.hoveredId) return hoverPortal(null, 'keyboard');
        return;
      }
      if (s.menuOpen) return; // menu handles its own focus
      if (s.phase !== 'ready' && s.phase !== 'intro') return;

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        cycleHover(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        cycleHover(-1);
      } else if ((e.key === 'Enter' || e.key === ' ') && !isActivatable(e.target)) {
        if (s.hoveredId) {
          e.preventDefault();
          selectPortal(s.hoveredId, 'keyboard');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** Restore a usable scene when the page comes back from the back/forward cache. */
export function useBfcacheRestore() {
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) resetExperience();
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
}
