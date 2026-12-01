/**
 * A thin bridge between the HTML interface and the (lazy-loaded) 3D scene.
 * The UI never imports three.js; the scene registers its director here when
 * it mounts. If the scene is not running, actions fall back to plain links.
 */
import { getRoom, navigateToRoom } from '@/services/navigation';

export interface SceneActions {
  select: (id: string) => void;
  skipIntro: () => void;
  cancel: () => void;
  skip: () => void;
  reset: () => void;
}

let impl: SceneActions | null = null;

export function registerSceneActions(a: SceneActions | null) {
  impl = a;
}

export const actions: SceneActions = {
  select(id) {
    if (impl) return impl.select(id);
    const room = getRoom(id);
    if (room) navigateToRoom(room);
  },
  skipIntro: () => impl?.skipIntro(),
  cancel: () => impl?.cancel(),
  skip: () => impl?.skip(),
  reset: () => impl?.reset(),
};

/** Shared, non-reactive settings and per-frame values. */
export const motion = { reduced: false };
/** Screen position (0..1) of the selected / previewed doorway, written by the camera every frame. */
export const doorScreen = { x: 0.5, y: 0.62 };
