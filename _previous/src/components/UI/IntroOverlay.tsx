import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SITE } from '@/config/portals';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';

/**
 * The opening title. Appears as the room powers up and retires on the first
 * interaction or after a few seconds. A skip control is always available.
 */
export function IntroOverlay() {
  const { phase, hoveredId, skipIntro } = usePortalInteraction();
  const [visible, setVisible] = useState(false);
  const [retired, setRetired] = useState(false);

  useEffect(() => {
    if (phase === 'intro' && !retired) {
      const t = window.setTimeout(() => setVisible(true), 900);
      return () => window.clearTimeout(t);
    }
    if (phase === 'ready' && !retired) {
      setVisible(true);
      const t = window.setTimeout(() => setRetired(true), 5200);
      return () => window.clearTimeout(t);
    }
    if (phase !== 'intro' && phase !== 'ready' && phase !== 'loading') setRetired(true);
    return undefined;
  }, [phase, retired]);

  useEffect(() => {
    if (hoveredId) setRetired(true);
  }, [hoveredId]);

  const show = visible && !retired;

  return (
    <>
      <AnimatePresence>
        {show && (
          <motion.div
            key="intro"
            className="pointer-events-none fixed inset-x-0 top-[12vh] z-10 flex flex-col items-center px-6 text-center"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, y: -8, filter: 'blur(6px)', transition: { duration: 0.6 } }}
            transition={{ duration: 1.2 }}
          >
            <motion.div
              className="label mb-5 text-gold/80"
              initial={{ opacity: 0, letterSpacing: '0.6em' }}
              animate={{ opacity: 1, letterSpacing: '0.32em' }}
              transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
            >
              {SITE.introSubtitle}
            </motion.div>
            <motion.p
              className="font-display text-[22px] tracking-[0.22em] text-bone uppercase sm:text-[28px] lg:text-[36px]"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1.4, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              style={{ textShadow: '0 0 40px rgba(232,199,154,0.25)' }}
            >
              {SITE.introTitle}
            </motion.p>
            <motion.div
              className="mt-6 h-px w-40"
              style={{ background: 'linear-gradient(90deg, transparent, rgba(232,199,154,0.7), transparent)' }}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.6, delay: 0.5, ease: [0.22, 1, 0.36, 1] }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {phase === 'intro' && (
          <motion.button
            key="skip"
            type="button"
            onClick={skipIntro}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: { delay: 0.4 } }}
            exit={{ opacity: 0 }}
            className="glass label fixed right-4 bottom-[calc(env(safe-area-inset-bottom)+84px)] z-30 h-10 rounded-full px-5 text-mist transition hover:text-bone sm:right-8 sm:bottom-10"
          >
            Skip intro <span className="text-dim">· Esc</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
