/**
 * Scene side of the light / dark switch: swap the palette in place, then
 * dispose every cached material and drawn texture so the re-mounted scene
 * rebuilds them in the new colours. Geometry and the character are kept.
 */
import { materialCache, PALETTE, SCENE_PALETTES, themeState, type SceneTheme } from './materials';
import { clearTextureCache } from './textures';

export function applySceneTheme(theme: SceneTheme) {
  if (themeState.current === theme && PALETTE.wall === SCENE_PALETTES[theme].wall) return;
  Object.assign(PALETTE, SCENE_PALETTES[theme]);
  themeState.current = theme;
  materialCache.forEach((m) => m.dispose());
  materialCache.clear();
  clearTextureCache();
}

export const SCENE_BACKGROUND: Record<SceneTheme, string> = { light: '#ececea', dark: '#0f1013' };
