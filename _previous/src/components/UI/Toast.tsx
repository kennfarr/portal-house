import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useExperienceStore } from '@/state/useExperienceStore';

export function Toast() {
  const msg = useExperienceStore((s) => s.navigationError);
  const clear = useExperienceStore((s) => s.setNavigationError);
  useEffect(() => {
    if (!msg) return;
    const t = window.setTimeout(() => clear(null), 6000);
    return () => window.clearTimeout(t);
  }, [msg, clear]);
  return (
    <AnimatePresence>
      {msg && (
        <motion.div
          role="alert"
          className="glass fixed top-20 left-1/2 z-[80] max-w-[90vw] -translate-x-1/2 rounded-full px-5 py-3 text-sm text-bone"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
        >
          {msg}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
