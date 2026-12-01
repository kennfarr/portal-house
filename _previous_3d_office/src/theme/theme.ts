/**
 * Light / dark theme. Light is the default; the visitor's choice is
 * remembered. `?theme=dark|light` forces one (handy for QA and screenshots).
 * This module is UI-side only (no three.js).
 */
export type Theme = 'light' | 'dark';

const KEY = 'brightside-theme';

export function initialTheme(): Theme {
  if (typeof window === 'undefined') return 'light';
  const q = new URLSearchParams(window.location.search).get('theme');
  if (q === 'dark' || q === 'light') return q;
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    /* storage unavailable (private mode): fall back to light */
  }
  return 'light';
}

export function saveTheme(t: Theme) {
  try {
    window.localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
}

/** Page chrome that lives outside React: <html data-theme>, color-scheme and the browser UI colour. */
export function applyDocumentTheme(t: Theme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = t;
  root.style.colorScheme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t === 'dark' ? '#0f1013' : '#ececea');
}

/** Relative luminance of a #rrggbb colour (WCAG). */
function luminance(hex: string): number {
  const n = parseInt(hex.replace('#', ''), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0]! + 0.7152 * ch[1]! + 0.0722 * ch[2]!;
}

/** Black or white, whichever reads better on `bg`. */
export function textOn(bg: string): string {
  const l = luminance(bg);
  const onWhite = 1.05 / (l + 0.05);
  const onBlack = (l + 0.05) / 0.05;
  return onWhite >= onBlack ? '#ffffff' : '#141414';
}
