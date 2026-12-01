import { useEffect, useRef, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { RESOLVED_PORTALS } from '@/services/navigation';
import { useExperienceStore } from '@/state/useExperienceStore';
import { hoverPortal, selectPortal } from '@/components/Scene/director';
import type { ResolvedPortal } from '@/types/portal';

interface ListProps {
  /** 'scene' runs the cinematic sequence; 'static' navigates directly. */
  mode: 'scene' | 'static';
  onPicked?: () => void;
}

function isPlainClick(e: MouseEvent) {
  return e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;
}

/** Semantic, keyboard-accessible list of every destination. Real links underneath. */
export function DestinationList({ mode, onPicked }: ListProps) {
  const navigate = useNavigate();

  const onClick = (p: ResolvedPortal) => (e: MouseEvent<HTMLAnchorElement>) => {
    if (!p.href) {
      e.preventDefault();
      return;
    }
    if (!isPlainClick(e)) return; // let new-tab / modified clicks through
    if (mode === 'scene') {
      e.preventDefault();
      onPicked?.();
      selectPortal(p.id, 'menu');
    } else if (p.destination.type === 'internal') {
      e.preventDefault();
      navigate(p.href);
    }
  };

  return (
    <ul className="flex flex-col gap-3" role="list">
      {RESOLVED_PORTALS.map((p) => (
        <li key={p.id}>
          <a
            href={p.href ?? undefined}
            aria-disabled={!p.href}
            onClick={onClick(p)}
            onFocus={() => mode === 'scene' && hoverPortal(p.id, 'keyboard')}
            onMouseEnter={() => mode === 'scene' && hoverPortal(p.id, 'menu')}
            aria-describedby={`dest-desc-${p.id}`}
            className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border border-line bg-white/[0.02] p-4 transition hover:bg-white/[0.05] focus-visible:bg-white/[0.06] aria-disabled:cursor-not-allowed aria-disabled:opacity-50 sm:p-5"
            style={{ ['--c' as string]: p.color }}
          >
            <span
              className="absolute inset-y-0 left-0 w-[3px] opacity-60 transition group-hover:opacity-100"
              style={{ background: p.color, boxShadow: `0 0 18px ${p.color}` }}
              aria-hidden="true"
            />
            <span className="label w-8 shrink-0" style={{ color: p.color }}>
              {String(p.index + 1).padStart(2, '0')}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[15px] tracking-[0.08em] text-bone uppercase">{p.name}</span>
              <span id={`dest-desc-${p.id}`} className="mt-1 block text-[13.5px] leading-snug text-mist">
                {p.href ? p.description : 'Unavailable — destination failed validation.'}
              </span>
              <span className="label mt-2 block truncate text-dim">{p.displayTarget}</span>
            </span>
            <span aria-hidden="true" className="text-lg text-dim transition group-hover:translate-x-1 group-hover:text-bone">
              →
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/** Slide-in panel (desktop) / sheet (mobile) used inside the 3D experience. */
export function DestinationMenu() {
  const open = useExperienceStore((s) => s.menuOpen);
  const setOpen = useExperienceStore((s) => s.setMenuOpen);
  const panel = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>('a[href]')?.focus(), 60);
      return () => window.clearTimeout(t);
    }
    returnFocus.current?.focus?.();
    return undefined;
  }, [open]);

  // Keep Tab focus inside the open panel.
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key !== 'Tab' || !panel.current) return;
    const items = Array.from(panel.current.querySelectorAll<HTMLElement>('a[href], button'));
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            key="scrim"
            className="fixed inset-0 z-40 bg-ink/50"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <motion.div
            key="panel"
            ref={panel}
            id="destination-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="destination-menu-title"
            onKeyDown={onKeyDown}
            className="glass fixed inset-x-3 bottom-3 z-50 max-h-[80vh] overflow-y-auto rounded-3xl p-5 sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:w-[420px] sm:p-7"
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 24 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="mb-6 flex items-start justify-between gap-4">
              <div>
                <div className="label text-gold/80">Index</div>
                <h2 id="destination-menu-title" className="mt-2 font-display text-lg tracking-[0.14em] text-bone uppercase">
                  Destinations
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="label h-9 rounded-full border border-line px-4 text-mist transition hover:text-bone"
              >
                Close <span className="text-dim">· Esc</span>
              </button>
            </div>
            <DestinationList mode="scene" onPicked={() => setOpen(false)} />
            <p className="mt-6 text-[12.5px] leading-relaxed text-dim">
              Use ← → to highlight a portal in the room and Enter to step through. Ctrl/⌘-click opens a destination in a new tab.
            </p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
