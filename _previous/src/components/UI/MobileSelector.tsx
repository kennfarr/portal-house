import { RESOLVED_PORTALS } from '@/services/navigation';
import { usePortalInteraction } from '@/hooks/usePortalInteraction';

/**
 * Compact destination chips for touch / narrow screens. First tap previews
 * (the camera turns to face that portal), the overlay's button enters.
 */
export function MobileSelector() {
  const { phase, hoveredId, hover } = usePortalInteraction();
  const interactive = phase === 'ready' || phase === 'intro';
  if (!interactive) return null;

  return (
    <nav
      aria-label="Quick destinations"
      className="fixed inset-x-0 bottom-0 z-20 flex justify-center gap-2 px-3 pb-[calc(env(safe-area-inset-bottom)+20px)] md:hidden"
    >
      {RESOLVED_PORTALS.map((p) => {
        const active = hoveredId === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => hover(active ? null : p.id, 'touch')}
            aria-pressed={active}
            className="glass flex h-12 min-w-0 flex-1 basis-0 items-center justify-center gap-2 rounded-full px-3 transition"
            style={active ? { borderColor: `${p.color}aa`, background: `${p.color}22` } : undefined}
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: p.color, boxShadow: `0 0 10px ${p.color}` }} />
            <span className="truncate text-[12.5px] font-medium tracking-wide text-bone">{p.name}</span>
          </button>
        );
      })}
    </nav>
  );
}
