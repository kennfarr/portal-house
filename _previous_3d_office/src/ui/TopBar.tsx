import { SITE } from '@/config/destinations';
import { useStore } from '@/state/store';
import { actions } from '@/state/actions';
import { setSoundEnabled } from '@/services/audio';
import { LogoMark, MenuIcon, SoundIcon, ThemeIcon } from './icons';

export function TopBar() {
  const phase = useStore((s) => s.phase);
  const soundOn = useStore((s) => s.soundOn);
  const menuOpen = useStore((s) => s.menuOpen);
  const theme = useStore((s) => s.theme);
  const dark = theme === 'dark';

  const toggleSound = () => {
    const next = !useStore.getState().soundOn;
    setSoundEnabled(next);
    useStore.getState().setSoundOn(next);
  };

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-3 p-3 sm:p-5">
      <div className="panel pointer-events-auto flex items-center gap-2.5 rounded-2xl py-1.5 pr-4 pl-1.5">
        <LogoMark className="size-9" />
        <div className="leading-tight">
          <p className="font-display text-lg font-semibold tracking-tight">{SITE.brand}</p>
          <p className="text-[11px] font-bold tracking-wider text-ink-soft uppercase">{SITE.tagline}</p>
        </div>
      </div>

      <nav aria-label="Experience controls" className="pointer-events-auto flex items-center gap-2">
        {phase === 'intro' && (
          <button type="button" onClick={() => actions.skipIntro()} className="btn panel h-11 px-4 text-sm">
            Skip intro
          </button>
        )}
        <button
          type="button"
          role="switch"
          aria-checked={dark}
          aria-label="Dark mode"
          title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={() => useStore.getState().setTheme(dark ? 'light' : 'dark')}
          className="btn panel size-11"
        >
          <ThemeIcon dark={dark} />
        </button>
        <button
          type="button"
          onClick={toggleSound}
          aria-pressed={soundOn}
          aria-label={soundOn ? 'Turn sound off' : 'Turn sound on'}
          title={soundOn ? 'Sound on' : 'Sound off'}
          className="btn panel size-11"
        >
          <SoundIcon on={soundOn} />
        </button>
        <button
          type="button"
          onClick={() => useStore.getState().setMenuOpen(!menuOpen)}
          aria-haspopup="dialog"
          aria-expanded={menuOpen}
          aria-controls="destination-menu"
          className="btn panel h-11 px-4 text-sm"
        >
          <MenuIcon />
          <span className="hidden sm:inline">All rooms</span>
        </button>
      </nav>
    </header>
  );
}
