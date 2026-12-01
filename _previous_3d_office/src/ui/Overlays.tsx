import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE } from '@/config/destinations';
import { useStore } from '@/state/store';
import { DoorIcon } from './icons';

/** Cream curtain with a bouncing door; it fades away to reveal the building. */
export function LoadingScreen() {
  const phase = useStore((s) => s.phase);
  return (
    <AnimatePresence>
      {phase === 'loading' && (
        <motion.div
          key="loading"
          className="fixed inset-0 z-[70] grid place-items-center bg-sand"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeOut' } }}
          role="status"
          aria-label="Loading the lobby"
        >
          <div className="flex flex-col items-center gap-5">
            <div className="text-coral" style={{ animation: 'door-bob 1.4s ease-in-out infinite' }}>
              <DoorIcon className="h-16 w-12" />
            </div>
            <p className="font-display text-2xl font-semibold">{SITE.brand}</p>
            <div className="h-2.5 w-48 overflow-hidden rounded-full bg-line">
              <div className="h-full w-1/3 rounded-full bg-teal" style={{ animation: 'loading-slide 1.3s ease-in-out infinite' }} />
            </div>
            <p className="text-sm font-semibold text-ink-soft">Unlocking the front door…</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Keyboard hint (desktop only). */
export function ControlsHint() {
  const phase = useStore((s) => s.phase);
  return (
    <AnimatePresence>
      {phase === 'explore' && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.6 } }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed bottom-6 left-6 z-10 hidden items-center gap-1.5 text-xs font-bold text-ink-soft lg:flex [@media(pointer:coarse)]:!hidden"
        >
          <span className="kbd">←</span>
          <span className="kbd">→</span> browse rooms <span className="mx-1 opacity-40">·</span>
          <span className="kbd">Enter</span> go <span className="mx-1 opacity-40">·</span>
          <span className="kbd">Esc</span> back
        </motion.p>
      )}
    </AnimatePresence>
  );
}

export function Toast() {
  const toast = useStore((s) => s.toast);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => useStore.getState().showToast(null), 4200);
    return () => window.clearTimeout(t);
  }, [toast]);
  return (
    <div className="pointer-events-none fixed inset-x-0 top-24 z-[80] flex justify-center px-4" aria-live="assertive">
      <AnimatePresence>
        {toast && (
          <motion.p
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-full bg-ink px-5 py-3 text-sm font-bold text-cream shadow-[var(--shadow-pop)]"
          >
            {toast}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
