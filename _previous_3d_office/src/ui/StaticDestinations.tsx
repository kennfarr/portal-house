import { SITE } from '@/config/destinations';
import { ROOMS } from '@/services/navigation';
import { ArrowIcon, LogoMark, RoomIcon } from './icons';
import { textOn } from '@/theme/theme';

const MESSAGES = {
  'no-webgl': "Your browser can't show the 3D lobby, so here are the rooms as a simple list.",
  error: 'The 3D lobby hit a snag, so here are the rooms as a simple list.',
  route: 'Every room, no 3D required.',
} as const;

/** The no-3D fallback: also served at /destinations. */
export function StaticDestinations({ reason, onRetry }: { reason: keyof typeof MESSAGES; onRetry?: () => void }) {
  return (
    <main className="min-h-full bg-sand px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center gap-3">
          <LogoMark className="size-11" />
          <div>
            <p className="font-display text-xl font-semibold">{SITE.brand}</p>
            <p className="text-xs font-bold tracking-wider text-ink-soft uppercase">{SITE.tagline}</p>
          </div>
        </div>
        <h1 className="mt-8 font-display text-3xl font-semibold sm:text-4xl">{SITE.introTitle}</h1>
        <p className="mt-2 font-semibold text-ink-soft">{MESSAGES[reason]}</p>
        <ul className="mt-8 flex flex-col gap-3">
          {ROOMS.map((r) => (
            <li key={r.id}>
              {r.href ? (
                <a href={r.href} className="panel group flex items-center gap-4 rounded-3xl p-4 transition-transform hover:-translate-y-0.5">
                  <span className="grid size-14 shrink-0 place-items-center rounded-2xl text-white" style={{ background: r.accentColor, color: textOn(r.accentColor) }}>
                    <RoomIcon type={r.roomType} className="size-7" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-extrabold tracking-wider text-ink-soft uppercase">{r.label}</span>
                    <span className="block font-display text-lg leading-tight font-semibold">{r.name}</span>
                    <span className="block text-sm text-ink-soft">{r.description}</span>
                  </span>
                  <ArrowIcon className="size-6 text-ink-soft transition-transform group-hover:translate-x-1" />
                </a>
              ) : (
                <div className="flex items-center gap-4 rounded-3xl border-2 border-dashed border-line p-4 opacity-60">
                  <span className="font-display font-semibold">{r.name}</span>
                  <span className="text-sm">Unavailable</span>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap gap-3">
          {onRetry && (
            <button type="button" onClick={onRetry} className="btn bg-ink px-5 py-3 text-cream">
              Try the 3D lobby again
            </button>
          )}
          {reason === 'route' && (
            <a href="/" className="btn bg-ink px-5 py-3 text-cream">
              Visit the 3D lobby
            </a>
          )}
        </div>
      </div>
    </main>
  );
}
