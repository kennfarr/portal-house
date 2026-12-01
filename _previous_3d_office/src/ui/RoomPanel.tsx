import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ROOMS_SPATIAL, getRoom } from '@/services/navigation';
import { useStore } from '@/state/store';
import { actions } from '@/state/actions';
import { sfx } from '@/services/audio';
import { ArrowIcon, RoomIcon } from './icons';
import { textOn } from '@/theme/theme';

/**
 * Bottom of the screen: the preview card for the hovered/tapped room (with an
 * "Enter room" button), the room chips (touch-friendly selection), and the
 * travel status with Cancel / Skip.
 */
export function RoomPanel() {
  const phase = useStore((s) => s.phase);
  const hoveredId = useStore((s) => s.hoveredId);
  const selectedId = useStore((s) => s.selectedId);
  const committed = useStore((s) => s.committed);
  const hovered = getRoom(hoveredId);
  const selected = getRoom(selectedId);
  const pointerKind = useRef<string>('mouse');

  const traveling = phase === 'travel' || phase === 'transition';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 px-3 pb-[max(12px,env(safe-area-inset-bottom))] sm:pb-6">
      <AnimatePresence mode="wait">
        {phase === 'explore' && hovered && (
          <motion.section
            key={hovered.id}
            aria-live="polite"
            aria-label={`${hovered.label}: ${hovered.name}`}
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="panel pointer-events-auto relative w-full max-w-xl overflow-hidden rounded-3xl"
          >
            <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: hovered.accentColor, color: textOn(hovered.accentColor) }} />
            <div className="flex items-center gap-3 py-3 pr-3 pl-4 sm:gap-4 sm:pl-5">
              <div
                className="grid size-11 shrink-0 place-items-center rounded-2xl text-white shadow-[var(--shadow-soft)]"
                style={{ background: hovered.accentColor, color: textOn(hovered.accentColor) }}
              >
                <RoomIcon type={hovered.roomType} className="size-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold tracking-wider text-ink-soft uppercase">
                  {hovered.label} <span className="font-bold normal-case opacity-80">· {hovered.href ? hovered.displayTarget : 'unavailable'}</span>
                </p>
                <h2 className="font-display text-lg leading-tight font-semibold sm:text-xl">{hovered.name}</h2>
                <p className="line-clamp-2 text-[13px] leading-snug text-ink-soft">{hovered.description}</p>
              </div>
              <button
                type="button"
                disabled={!hovered.href}
                onClick={() => actions.select(hovered.id)}
                aria-label={`Enter ${hovered.name}`}
                className="btn h-11 shrink-0 px-4 text-white shadow-[var(--shadow-soft)] disabled:cursor-not-allowed disabled:opacity-50 sm:px-5"
                style={{ background: hovered.accentColor, color: textOn(hovered.accentColor) }}
              >
                <span className="hidden sm:inline">Enter room</span>
                <span className="sm:hidden">Enter</span>
                <ArrowIcon />
              </button>
            </div>
          </motion.section>
        )}

        {traveling && selected && (
          <motion.section
            key="travel"
            role="status"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="panel pointer-events-auto flex items-center gap-3 rounded-full py-2 pr-2 pl-3"
          >
            <span className="grid size-8 place-items-center rounded-full text-white" style={{ background: selected.accentColor, color: textOn(selected.accentColor) }}>
              <RoomIcon type={selected.roomType} className="size-4" />
            </span>
            <span className="font-display text-sm font-semibold sm:text-base">
              {phase === 'transition' ? 'Opening' : 'Heading to'} {selected.name}…
            </span>
            {phase === 'travel' && !committed && (
              <button type="button" onClick={() => actions.cancel()} className="btn h-9 border-[1.5px] border-line bg-paper px-3 text-sm">
                Cancel
              </button>
            )}
            {phase === 'travel' && (
              <button type="button" onClick={() => actions.skip()} className="btn h-9 bg-ink px-3 text-sm text-cream">
                Skip
              </button>
            )}
          </motion.section>
        )}
      </AnimatePresence>

      {(phase === 'explore' || phase === 'intro') && (
        <nav aria-label="Rooms" className="pointer-events-auto">
          <ul className="flex flex-wrap justify-center gap-2">
            {ROOMS_SPATIAL.map((r) => {
              const active = hoveredId === r.id;
              return (
                <li key={r.id}>
                  <button
                    type="button"
                    disabled={!r.href}
                    aria-label={`${r.name}. ${r.description}`}
                    aria-current={active ? 'true' : undefined}
                    onPointerDown={(e) => (pointerKind.current = e.pointerType)}
                    onPointerEnter={(e) => {
                      if (e.pointerType === 'mouse' && phase === 'explore' && !active) {
                        useStore.getState().setHovered(r.id);
                        sfx.hover(r.index);
                      }
                    }}
                    onFocus={() => {
                      if (phase === 'explore' && !active) useStore.getState().setHovered(r.id);
                    }}
                    onClick={() => {
                      if (phase !== 'explore' && phase !== 'intro') return;
                      if (pointerKind.current !== 'mouse' && !active) {
                        useStore.getState().setHovered(r.id);
                        sfx.hover(r.index);
                        return;
                      }
                      actions.select(r.id);
                    }}
                    className="btn panel h-11 gap-2 py-0 pr-4 pl-1.5 text-sm transition-[transform,background-color,box-shadow] disabled:opacity-50"
                    style={active ? { background: r.accentColor, color: textOn(r.accentColor), borderColor: r.accentColor, boxShadow: 'var(--shadow-pop)' } : undefined}
                  >
                    <span
                      className="grid size-8 place-items-center rounded-full"
                      style={{ background: active ? 'rgb(127 127 127 / 0.22)' : r.accentColor, color: textOn(r.accentColor) }}
                    >
                      <RoomIcon type={r.roomType} className="size-4" />
                    </span>
                    {r.name}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}
