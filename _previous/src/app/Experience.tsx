import { Component, lazy, Suspense, useCallback, useState, type ReactNode } from 'react';
import { detectWebGL } from '@/services/capabilities';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useBfcacheRestore, useKeyboardControls } from '@/hooks/usePortalInteraction';
import { useExperienceStore } from '@/state/useExperienceStore';
import { SITE } from '@/config/portals';
import { TopBar } from '@/components/UI/TopBar';
import { IntroOverlay } from '@/components/UI/IntroOverlay';
import { PortalOverlay } from '@/components/UI/PortalOverlay';
import { LoadingScreen } from '@/components/UI/LoadingScreen';
import { DestinationMenu } from '@/components/UI/DestinationMenu';
import { MobileSelector } from '@/components/UI/MobileSelector';
import { TransitionOverlay } from '@/components/UI/TransitionOverlay';
import { ControlsHint } from '@/components/UI/ControlsHint';
import { Toast } from '@/components/UI/Toast';
import { StaticDestinations } from '@/components/UI/StaticDestinations';

// The heavy 3D bundle loads lazily so the fallback stays light.
const PortalScene = lazy(() => import('@/components/Scene/PortalScene'));

class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.error('[scene] 3D scene failed; showing static navigation.', err);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

type Mode = 'scene' | 'no-webgl' | 'error';

export function Experience() {
  const reducedMotion = useReducedMotion();
  const [mode, setMode] = useState<Mode>(() => (detectWebGL() ? 'scene' : 'no-webgl'));
  const [attempt, setAttempt] = useState(0);
  useKeyboardControls();
  useBfcacheRestore();

  const onFail = useCallback(() => setMode('error'), []);
  const retry = useCallback(() => {
    useExperienceStore.getState().setPhase('loading');
    setAttempt((a) => a + 1);
    setMode(detectWebGL() ? 'scene' : 'no-webgl');
  }, []);

  if (mode !== 'scene') return <StaticDestinations reason={mode} onRetry={retry} />;

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink">
      <h1 className="sr-only">
        {SITE.brand} — {SITE.introTitle}
      </h1>
      <a
        href="#destination-menu"
        onClick={(e) => {
          e.preventDefault();
          useExperienceStore.getState().setMenuOpen(true);
        }}
        className="label sr-only z-[90] rounded-full bg-ink px-4 py-3 text-bone focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to destination list
      </a>

      <SceneBoundary key={attempt} onError={onFail}>
        <Suspense fallback={null}>
          <PortalScene reducedMotion={reducedMotion} onContextLost={onFail} />
        </Suspense>
      </SceneBoundary>

      {/* Subtle film-like vignette & top/bottom gradients for legibility */}
      <div
        className="pointer-events-none fixed inset-0 z-[5]"
        aria-hidden="true"
        style={{
          background:
            'linear-gradient(180deg, rgba(6,8,13,0.55) 0%, transparent 18%, transparent 70%, rgba(6,8,13,0.65) 100%)',
        }}
      />

      <TopBar />
      <IntroOverlay />
      <PortalOverlay />
      <ControlsHint />
      <MobileSelector />
      <DestinationMenu />
      <TransitionOverlay reducedMotion={reducedMotion} />
      <Toast />
      <LoadingScreen />
    </div>
  );
}
