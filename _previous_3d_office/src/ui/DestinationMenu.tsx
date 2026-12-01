import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ROOMS } from '@/services/navigation';
import { useStore } from '@/state/store';
import { actions } from '@/state/actions';
import { ArrowIcon, CloseIcon, RoomIcon } from './icons';
import { textOn } from '@/theme/theme';

/**
 * Accessible list of every destination. Items are real links: a plain click
 * plays the walk animation, Ctrl/⌘/middle-click opens the site in a new tab.
 */
export function DestinationMenu() {
  const open = useStore((s) => s.menuOpen);
  const phase = useStore((s) => s.phase);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const el = panel.current;
    const first = el?.querySelector<HTMLElement>('a,button');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        useStore.getState().setMenuOpen(false);
      }
      if (e.key === 'Tab' && el) {
        const items = [...el.querySelectorAll<HTMLElement>('a[href],button:not([disabled])')];
        if (!items.length) return;
        const firstI = items[0]!;
        const lastI = items[items.length - 1]!;
        if (e.shiftKey && document.activeElement === firstI) {
          e.preventDefault();
          lastI.focus();
        } else if (!e.shiftKey && document.activeElement === lastI) {
          e.preventDefault();
          firstI.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  const close = () => useStore.getState().setMenuOpen(false);

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="menu" className="fixed inset-0 z-50 flex items-start justify-end p-3 sm:p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-ink/25 backdrop-blur-[2px]" onClick={close} aria-hidden="true" />
          <motion.div
            ref={panel}
            id="destination-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="destination-menu-title"
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="panel relative mt-14 w-full max-w-sm rounded-3xl p-4"
          >
            <div className="mb-3 flex items-center justify-between pl-2">
              <h2 id="destination-menu-title" className="font-display text-xl font-semibold">
                All rooms
              </h2>
              <button type="button" onClick={close} className="btn size-10 hover:bg-sand" aria-label="Close room list">
                <CloseIcon />
              </button>
            </div>
            <ul className="flex flex-col gap-2">
              {ROOMS.map((r) => (
                <li key={r.id}>
                  {r.href ? (
                    <a
                      href={r.href}
                      onClick={(e) => {
                        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
                        e.preventDefault();
                        close();
                        if (useStore.getState().phase === 'explore') actions.select(r.id);
                      }}
                      className="group flex items-center gap-3 rounded-2xl border-[1.5px] border-line bg-paper p-3 transition-colors hover:border-transparent hover:bg-sand"
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white" style={{ background: r.accentColor, color: textOn(r.accentColor) }}>
                        <RoomIcon type={r.roomType} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-extrabold tracking-wider text-ink-soft uppercase">{r.label}</span>
                        <span className="block font-display text-base leading-tight font-semibold">{r.name}</span>
                        <span className="block truncate text-xs font-semibold text-ink-soft">{r.displayTarget}</span>
                      </span>
                      <ArrowIcon className="size-5 text-ink-soft transition-transform group-hover:translate-x-1" />
                    </a>
                  ) : (
                    <div className="flex items-center gap-3 rounded-2xl border-[1.5px] border-dashed border-line p-3 opacity-60">
                      <span className="grid size-11 place-items-center rounded-xl bg-line text-white">
                        <RoomIcon type={r.roomType} />
                      </span>
                      <span>
                        <span className="block font-display font-semibold">{r.name}</span>
                        <span className="block text-xs font-semibold">Unavailable</span>
                      </span>
                    </div>
                  )}
                </li>
              ))}
            </ul>
            {phase !== 'explore' && phase !== 'loading' && (
              <p className="mt-3 px-2 text-xs font-semibold text-ink-soft">Links open directly while the lobby is busy.</p>
            )}
            <p className="mt-3 px-2 text-xs text-ink-soft">
              Prefer no 3D? See the <a className="font-bold underline" href="/destinations">simple room list</a>.
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
