import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { SITE } from '@/config/portals';
import { BrandMark } from './BrandMark';
import { DestinationList } from './DestinationMenu';

interface Props {
  /** Why the static page is shown — tailors the explanatory line. */
  reason: 'route' | 'no-webgl' | 'error';
  onRetry?: () => void;
}

const MESSAGES: Record<Props['reason'], string> = {
  route: 'Every destination, without the walk.',
  'no-webgl': 'Your browser or device can’t display the 3D chamber, so here is the direct route.',
  error: 'The 3D chamber hit a problem, so here is the direct route.',
};

/**
 * Accessible, dependency-light navigation used as the /destinations route and as
 * the fallback when WebGL is unavailable or the scene fails.
 */
export function StaticDestinations({ reason, onRetry }: Props) {
  useEffect(() => {
    document.body.classList.add('scrollable');
    return () => document.body.classList.remove('scrollable');
  }, []);

  return (
    <div
      className="min-h-full w-full"
      style={{
        background:
          'radial-gradient(1200px 600px at 50% -10%, rgba(232,199,154,0.10), transparent 60%), radial-gradient(800px 500px at 90% 110%, rgba(69,217,255,0.06), transparent 60%), radial-gradient(700px 500px at 0% 100%, rgba(167,139,250,0.07), transparent 60%), #06080d',
      }}
    >
      <div className="mx-auto flex min-h-full max-w-2xl flex-col px-5 py-8 sm:px-8 sm:py-12">
        <header className="flex items-center justify-between">
          <BrandMark />
          {reason === 'route' && (
            <Link to="/" className="label rounded-full border border-line px-4 py-2.5 text-mist transition hover:text-bone">
              ← Chamber
            </Link>
          )}
        </header>
        <main className="flex flex-1 flex-col justify-center py-12">
          <p className="label text-gold/80">{SITE.introSubtitle}</p>
          <h1 className="mt-4 font-display text-2xl tracking-[0.16em] text-bone uppercase sm:text-3xl">{SITE.introTitle}</h1>
          <p className="mt-4 max-w-[46ch] text-[15px] leading-relaxed text-mist">{MESSAGES[reason]}</p>
          <nav aria-label="Destinations" className="mt-10">
            <DestinationList mode="static" />
          </nav>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="label mt-8 self-start rounded-full border border-line px-5 py-3 text-mist transition hover:text-bone"
            >
              Try the 3D chamber again
            </button>
          )}
        </main>
      </div>
    </div>
  );
}
