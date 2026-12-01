import { AnimatePresence, motion } from 'framer-motion';
import { SITE } from '@/config/destinations';
import { useStore } from '@/state/store';

/** "Where would you like to go?" Shown once the lobby is revealed, until a room is previewed. */
export function IntroMessage() {
  const phase = useStore((s) => s.phase);
  const hovered = useStore((s) => s.hoveredId);
  const show = phase === 'explore' && !hovered;
  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-20 flex justify-center px-4 sm:top-24">
      <AnimatePresence>
        {show && (
          <motion.div
            key="intro"
            initial={{ opacity: 0, y: -12, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
            className="panel max-w-md rounded-3xl px-6 py-4 text-center"
            role="status"
          >
            <h2 className="font-display text-2xl leading-tight font-semibold sm:text-[28px]">{SITE.introTitle}</h2>
            <p className="mt-1 text-sm font-semibold text-ink-soft">
              <span className="hidden [@media(pointer:fine)]:inline">{SITE.introSubtitle}</span>
              <span className="[@media(pointer:fine)]:hidden">Tap a door to peek inside, tap again to step through.</span>
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
