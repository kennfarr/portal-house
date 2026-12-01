import { AnimatePresence, motion } from 'framer-motion';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';
import { RESOLVED_PORTALS } from '@/services/navigation';

const ease = [0.22, 1, 0.36, 1] as const;

/** Destination title card: preview on hover/tap/focus, then journey status. */
export function PortalOverlay() {
  const { phase, hovered, selected, hoverSource, select, cancel } = usePortalInteraction();
  const traveling = phase === 'transition' || phase === 'committed' || phase === 'navigating';
  const portal = traveling ? selected : phase === 'ready' || phase === 'intro' ? hovered : undefined;
  const total = String(RESOLVED_PORTALS.length).padStart(2, '0');
  const touchPreview = hoverSource === 'touch' || hoverSource === 'menu';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+96px)] sm:justify-start sm:px-8 sm:pb-10 md:pb-12">
      <AnimatePresence mode="wait">
        {portal && (
          <motion.section
            key={portal.id + (traveling ? '-go' : '')}
            aria-live="polite"
            aria-label={`${portal.name} destination`}
            initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: 10, filter: 'blur(4px)', transition: { duration: 0.2 } }}
            transition={{ duration: 0.5, ease }}
            className="pointer-events-auto w-full max-w-[440px]"
            style={{ ['--accent' as string]: portal.color }}
          >
            <div className="mb-4 flex items-center gap-3">
              <span className="label" style={{ color: portal.color }}>
                {String(portal.index + 1).padStart(2, '0')} / {total}
              </span>
              <span className="h-px w-10" style={{ background: `linear-gradient(90deg, ${portal.color}, transparent)` }} />
              <span className="label truncate text-dim">{portal.displayTarget}</span>
            </div>

            <h2 className="font-display text-[26px] leading-[1.15] tracking-[0.06em] text-bone uppercase sm:text-[34px]">
              {portal.name}
            </h2>
            <p className="mt-3 max-w-[38ch] text-[15px] leading-relaxed text-mist">
              {traveling ? (phase === 'transition' ? 'Walking to the threshold…' : 'Crossing the threshold…') : portal.description}
            </p>

            {portal.validationError && (
              <p className="label mt-3 text-red-300">Unavailable — check this destination in config/portals.ts</p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {!traveling && (
                <>
                  <button
                    type="button"
                    onClick={() => select(portal.id, hoverSource ?? 'pointer')}
                    disabled={!portal.href}
                    className="group label flex h-11 items-center gap-3 rounded-full border px-5 text-bone transition disabled:opacity-40"
                    style={{ borderColor: `${portal.color}66`, background: `${portal.color}14` }}
                  >
                    <span className="relative flex h-2 w-2" aria-hidden="true">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full opacity-60" style={{ background: portal.color }} />
                      <span className="relative inline-flex h-2 w-2 rounded-full" style={{ background: portal.color }} />
                    </span>
                    Enter world
                    <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </button>
                  <span className="label hidden text-dim sm:inline">
                    {touchPreview ? 'Tap again to enter' : 'Click the portal · or press Enter'}
                  </span>
                </>
              )}
              {phase === 'transition' && (
                <button
                  type="button"
                  onClick={() => cancel()}
                  className="glass label flex h-11 items-center gap-2 rounded-full px-5 text-mist transition hover:text-bone"
                >
                  ← Return <span className="text-dim">· Esc</span>
                </button>
              )}
              {(phase === 'committed' || phase === 'navigating') && (
                <span className="label flex items-center gap-2" style={{ color: portal.color }}>
                  <span className="relative block h-px w-24 overflow-hidden bg-white/10">
                    <span className="animate-scan absolute inset-y-0 left-0 w-1/2" style={{ background: portal.color }} />
                  </span>
                  Entering
                </span>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
