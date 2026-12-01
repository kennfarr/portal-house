import { useEffect, useState } from 'react';
import { ROOMS_SPATIAL } from '@/services/navigation';
import { useStore } from '@/state/store';
import { actions, motion } from '@/state/actions';
import { sfx } from '@/services/audio';

function initialReduced(): boolean {
  if (typeof window === 'undefined') return false;
  const param = new URLSearchParams(window.location.search).get('motion');
  if (param === 'reduce') return true;
  if (param === 'full') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Tracks prefers-reduced-motion (override with ?motion=reduce|full) and shares it with the director. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(initialReduced);
  motion.reduced = reduced;
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    const onChange = () => setReduced(initialReduced());
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function isTyping(el: EventTarget | null) {
  const t = el as HTMLElement | null;
  return !!t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
}

/**
 * Keyboard:  ← → (↑ ↓) browse rooms · Enter / Space go · Esc skip intro / cancel walk / clear preview.
 * Buttons and links keep their native Enter/Space behaviour.
 */
export function useKeyboardControls() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      const st = useStore.getState();
      if (st.menuOpen) return;
      const onControl = (e.target as HTMLElement | null)?.closest?.('button,a');

      if (e.key === 'Escape') {
        if (st.phase === 'intro') actions.skipIntro();
        else if (st.phase === 'travel') actions.cancel();
        else if (st.phase === 'explore') st.setHovered(null);
        return;
      }
      if (st.phase === 'intro' && (e.key === 'Enter' || e.key === ' ') && !onControl) {
        if (st.hoveredId) actions.select(st.hoveredId);
        else actions.skipIntro();
        return;
      }
      if (st.phase !== 'explore') return;

      const dir = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (dir) {
        e.preventDefault();
        const list = ROOMS_SPATIAL;
        const i = list.findIndex((r) => r.id === st.hoveredId);
        const next = list[(i < 0 ? (dir > 0 ? 0 : list.length - 1) : (i + dir + list.length) % list.length)]!;
        st.setHovered(next.id);
        sfx.hover(next.index);
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && st.hoveredId && !onControl) {
        e.preventDefault();
        actions.select(st.hoveredId);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}

/** After Back/Forward from a destination, the page may come from the bfcache mid-transition: reset it. */
export function useBfcacheRestore() {
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) actions.reset();
    };
    window.addEventListener('pageshow', onShow);
    return () => window.removeEventListener('pageshow', onShow);
  }, []);
}
