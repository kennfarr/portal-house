import { Component, lazy, Suspense, useCallback, useState, type ReactNode } from 'react';
import { SITE } from '@/config/destinations';
import { detectWebGL } from '@/services/capabilities';
import { useStore } from '@/state/store';
import { useBfcacheRestore, useKeyboardControls, useReducedMotion } from '@/hooks/useExperienceControls';
import { TopBar } from '@/ui/TopBar';
import { IntroMessage } from '@/ui/IntroMessage';
import { RoomPanel } from '@/ui/RoomPanel';
import { DestinationMenu } from '@/ui/DestinationMenu';
import { TransitionOverlay } from '@/ui/TransitionOverlay';
import { ControlsHint, LoadingScreen, Toast } from '@/ui/Overlays';
import { StaticDestinations } from '@/ui/StaticDestinations';

// three.js and the scene load lazily, so the fallback page stays light.
const Scene = lazy(() => import('@/scene/Scene'));

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error('[scene] The 3D scene failed; showing the simple room list instead.', err);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Mode = 'scene' | 'no-webgl' | 'error';

export function Experience() {
  useReducedMotion();
  useKeyboardControls();
  useBfcacheRestore();
  const [mode, setMode] = useState<Mode>(() => (detectWebGL() ? 'scene' : 'no-webgl'));
  const [attempt, setAttempt] = useState(0);
  const theme = useStore((s) => s.theme);
  // count switches so the veil only plays on a change, not on first load
  const [switches, setSwitches] = useState({ theme, n: 0 });
  if (switches.theme !== theme) setSwitches({ theme, n: switches.n + 1 });

  const onFail = useCallback(() => setMode('error'), []);
  const retry = useCallback(() => {
    useStore.getState().setPhase('loading');
    setAttempt((a) => a + 1);
    setMode(detectWebGL() ? 'scene' : 'no-webgl');
  }, []);

  if (mode !== 'scene') return <StaticDestinations reason={mode} onRetry={retry} />;

  return (
    <div className="fixed inset-0 overflow-hidden bg-sand">
      <h1 className="sr-only">
        {SITE.brand}: {SITE.introTitle}
      </h1>
      <a
        href="#destination-menu"
        onClick={(e) => {
          e.preventDefault();
          useStore.getState().setMenuOpen(true);
        }}
        className="sr-only z-[90] rounded-full bg-ink px-4 py-3 font-bold text-cream focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to the room list
      </a>

      <SceneBoundary key={attempt} onError={onFail}>
        <Suspense fallback={null}>
          <Scene onContextLost={onFail} />
        </Suspense>
      </SceneBoundary>

      <TopBar />
      <IntroMessage />
      <RoomPanel />
      <ControlsHint />
      <DestinationMenu />
      <TransitionOverlay />
      <Toast />
      <LoadingScreen />
      {switches.n > 0 && <div key={switches.n} className="theme-veil" aria-hidden="true" />}
    </div>
  );
}
