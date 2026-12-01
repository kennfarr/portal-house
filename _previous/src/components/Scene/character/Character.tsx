import { Component, Suspense, type ReactNode } from 'react';
import { CHARACTER } from '@/config/portals';
import { ProceduralCharacter } from './ProceduralCharacter';
import { GLBCharacter } from './GLBCharacter';

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(err: unknown) {
    console.warn('[character] Could not load the GLB model, using the procedural character instead.', err);
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * Character entry point. Uses the GLB from config when provided; falls back to
 * the procedural humanoid while loading and if the model fails.
 */
export function Character() {
  if (!CHARACTER.modelUrl) return <ProceduralCharacter />;
  return (
    <ModelBoundary fallback={<ProceduralCharacter />}>
      <Suspense fallback={<ProceduralCharacter />}>
        <GLBCharacter url={CHARACTER.modelUrl} />
      </Suspense>
    </ModelBoundary>
  );
}
