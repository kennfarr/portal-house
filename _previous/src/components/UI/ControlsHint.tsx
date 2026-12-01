import { AnimatePresence, motion } from 'framer-motion';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';

function Key({ children }: { children: React.ReactNode }) {
  return <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line px-1 font-mono text-[10px] text-mist">{children}</kbd>;
}

/** Discreet controls hint, bottom-right on desktop; hidden while a destination is previewed. */
export function ControlsHint() {
  const { phase, hoveredId } = usePortalInteraction();
  const show = phase === 'ready' && !hoveredId;
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          className="label pointer-events-none fixed right-8 bottom-10 z-10 hidden items-center gap-3 text-dim md:flex"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { delay: 0.6, duration: 0.8 } }}
          exit={{ opacity: 0 }}
          aria-hidden="true"
        >
          <span>Hover to preview</span>
          <span className="h-3 w-px bg-line" />
          <span>Click to enter</span>
          <span className="h-3 w-px bg-line" />
          <span className="flex items-center gap-1">
            <Key>←</Key>
            <Key>→</Key>
            <Key>↵</Key>
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
