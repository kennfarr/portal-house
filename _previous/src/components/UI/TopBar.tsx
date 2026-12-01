import { AnimatePresence, motion } from 'framer-motion';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';
import { useExperienceStore } from '@/state/useExperienceStore';
import { BrandMark } from './BrandMark';
import { SoundToggle } from './SoundToggle';

function contextLabel(phase: string, hoveredName?: string, selectedName?: string) {
  switch (phase) {
    case 'loading':
      return 'Calibrating';
    case 'intro':
      return 'Arrival';
    case 'transition':
      return `En route · ${selectedName ?? ''}`;
    case 'committed':
    case 'navigating':
      return `Crossing · ${selectedName ?? ''}`;
    case 'returning':
      return 'Returning to centre';
    default:
      return hoveredName ? `Previewing · ${hoveredName}` : 'Choose a destination';
  }
}

export function TopBar() {
  const { phase, hovered, selected } = usePortalInteraction();
  const setMenuOpen = useExperienceStore((s) => s.setMenuOpen);
  const menuOpen = useExperienceStore((s) => s.menuOpen);
  const label = contextLabel(phase, hovered?.name, selected?.name);
  const busy = phase === 'transition' || phase === 'committed' || phase === 'navigating' || phase === 'returning';

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-4 px-4 pt-4 sm:px-8 sm:pt-7">
      <div className="pointer-events-auto flex items-center gap-6">
        <a href="/" aria-label="Meridian — home" className="rounded-md">
          <BrandMark />
        </a>
        <div className="hidden h-7 w-px bg-line md:block" aria-hidden="true" />
        <div className="hidden min-w-0 md:block" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.25 }}
              className="label truncate text-mist"
            >
              <span className="mr-2 text-dim">Chamber /</span>
              {label}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
      <div className="pointer-events-auto flex items-center gap-2">
        <SoundToggle />
        <button
          type="button"
          onClick={() => setMenuOpen(!menuOpen)}
          disabled={busy}
          aria-expanded={menuOpen}
          aria-controls="destination-menu"
          aria-label="Destinations"
          className="glass label flex h-10 items-center gap-2.5 rounded-full px-3.5 text-bone sm:px-4 transition hover:border-gold/40 disabled:opacity-40"
        >
          <span className="flex flex-col gap-[3px]" aria-hidden="true">
            <span className="block h-px w-3.5 bg-current" />
            <span className="block h-px w-2.5 bg-current" />
          </span>
          <span className="hidden sm:inline">Destinations</span>
        </button>
      </div>
    </header>
  );
}
