import { AnimatePresence, motion } from 'framer-motion';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';

/**
 * Final beat of the portal entry: a radial bloom in the portal's colour that
 * expands from the centre (no harsh white flash), then the destination name.
 */
export function TransitionOverlay({ reducedMotion }: { reducedMotion: boolean }) {
  const { overlayActive, selected } = usePortalInteraction();
  const c = selected?.color ?? '#e8c79a';
  const c2 = selected?.secondaryColor ?? '#fff';

  return (
    <AnimatePresence>
      {overlayActive && selected && (
        <motion.div
          key="transition"
          className="fixed inset-0 z-[60] flex items-center justify-center"
          role="status"
          aria-live="assertive"
          initial={reducedMotion ? { opacity: 0 } : { clipPath: 'circle(0% at 50% 50%)' }}
          animate={reducedMotion ? { opacity: 1 } : { clipPath: 'circle(75% at 50% 50%)' }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          transition={{ duration: reducedMotion ? 0.35 : 0.7, ease: [0.65, 0, 0.35, 1] }}
          style={{
            background: `radial-gradient(circle at 50% 50%, color-mix(in srgb, ${c} 80%, ${c2}) 0%, ${c} 30%, color-mix(in srgb, ${c} 40%, #06080d) 65%, #06080d 100%)`,
          }}
        >
          <motion.div
            className="text-center"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: reducedMotion ? 0.1 : 0.3, duration: 0.5 }}
          >
            <div className="label text-ink/70">Entering</div>
            <div className="mt-3 font-display text-2xl tracking-[0.16em] text-ink uppercase sm:text-4xl">{selected.name}</div>
            <div className="label mt-3 text-ink/60">{selected.displayTarget}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
