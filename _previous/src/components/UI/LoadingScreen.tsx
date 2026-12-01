import { AnimatePresence, motion } from 'framer-motion';
import { useExperienceStore } from '@/state/useExperienceStore';
import { BrandGlyph } from './BrandMark';

/** Minimal loader shown only until the first frames render. */
export function LoadingScreen() {
  const phase = useExperienceStore((s) => s.phase);
  return (
    <AnimatePresence>
      {phase === 'loading' && (
        <motion.div
          key="loader"
          className="pointer-events-none fixed inset-0 z-[70] flex flex-col items-center justify-center bg-ink"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.9, ease: 'easeOut' } }}
          role="status"
          aria-label="Loading the transit chamber"
        >
          <motion.div
            className="text-gold"
            animate={{ rotate: 360 }}
            transition={{ duration: 8, repeat: Infinity, ease: 'linear' }}
          >
            <BrandGlyph size={40} />
          </motion.div>
          <div className="relative mt-8 h-px w-40 overflow-hidden bg-white/10">
            <span className="animate-scan absolute inset-y-0 left-0 w-1/3 bg-gold/80" />
          </div>
          <div className="label mt-4 text-dim">Calibrating chamber</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
