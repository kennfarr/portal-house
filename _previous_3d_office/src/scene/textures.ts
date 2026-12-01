/**
 * Procedural canvas textures (wood, rugs, screens, signs, art). Drawn once at
 * start-up, so there is nothing to download and nothing to license.
 */
import { CanvasTexture, LinearMipMapLinearFilter, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { PALETTE, mix, shade, themeState } from './materials';
import { textOn } from '@/theme/theme';

export const HEADING_FONT = '"Inter", "Segoe UI Variable Text", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif';
export const BODY_FONT = '"Inter", "Segoe UI Variable Text", "Segoe UI", "Helvetica Neue", Arial, system-ui, sans-serif';

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const cache = new Map<string, CanvasTexture>();

/** Drop every drawn texture (they bake palette colours in); used on a theme switch. */
export function clearTextureCache() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

/** Deterministic pseudo-random numbers so textures look the same on every load. */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

function desaturate(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.299 * d[i]! + 0.587 * d[i + 1]! + 0.114 * d[i + 2]!;
    d[i] = d[i + 1] = d[i + 2] = l;
  }
  ctx.putImageData(img, 0, 0);
}

function make(key: string, w: number, h: number, draw: Draw, opts: { repeat?: boolean; redrawOnFonts?: boolean } = {}) {
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  // Monochrome theme: desktop screens, whiteboards and wall art are drawn in
  // greys (the trading charts keep their red/green, which carries meaning).
  const mono = /^(screen\||art\||whiteboard)/.test(key);
  const paint = () => {
    draw(ctx, w, h);
    if (mono) desaturate(ctx, w, h);
  };
  paint();
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = LinearMipMapLinearFilter;
  if (opts.repeat) tex.wrapS = tex.wrapT = RepeatWrapping;
  if (opts.redrawOnFonts && typeof document !== 'undefined' && document.fonts) {
    void Promise.all([
      document.fonts.load(`600 64px ${HEADING_FONT}`),
      document.fonts.load(`700 32px ${BODY_FONT}`),
    ]).then(() => {
      ctx.clearRect(0, 0, w, h);
      paint();
      tex.needsUpdate = true;
    });
  }
  cache.set(key, tex);
  return tex;
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/* ─────────────────────────────── floors & rugs ─────────────────────────────── */

/** Natural oak planks with a satin finish. One tile covers 4 × 4 world units. */
export function woodFloor(): Texture {
  return make(
    'wood-floor',
    1024,
    1024,
    (ctx, w, h) => {
      const r = rng(7);
      const rows = 14;
      const rowH = h / rows;
      for (let i = 0; i < rows; i++) {
        let x = -r() * 300;
        while (x < w) {
          const len = 300 + r() * 380;
          const base = mix(PALETTE.floor, r() > 0.45 ? PALETTE.floorLight : PALETTE.floorDark, 0.15 + r() * 0.55);
          const g = ctx.createLinearGradient(0, i * rowH, 0, (i + 1) * rowH);
          g.addColorStop(0, shade(base, 0.03));
          g.addColorStop(1, shade(base, -0.03));
          ctx.fillStyle = g;
          ctx.fillRect(x, i * rowH, len, rowH);
          // grain
          ctx.strokeStyle = shade(base, -0.08);
          ctx.globalAlpha = 0.22;
          ctx.lineWidth = 1.5;
          for (let k = 0; k < 5; k++) {
            const y = i * rowH + 8 + r() * (rowH - 16);
            ctx.beginPath();
            ctx.moveTo(x + 6, y);
            ctx.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 10, x + len * 0.7, y + (r() - 0.5) * 10, x + len - 6, y);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
          // seam
          ctx.fillStyle = shade(PALETTE.floorDark, -0.14);
          ctx.globalAlpha = 0.6;
          ctx.fillRect(x, i * rowH, 3, rowH);
          ctx.globalAlpha = 1;
          x += len;
        }
        ctx.fillStyle = shade(PALETTE.floorDark, -0.18);
        ctx.globalAlpha = 0.55;
        ctx.fillRect(0, i * rowH, w, 3);
        ctx.globalAlpha = 1;
      }
    },
    { repeat: true },
  );
}

export type RugPattern = 'rings' | 'stripes' | 'dots' | 'diamonds' | 'arches' | 'border';

export function rugTexture(pattern: RugPattern, colors: readonly string[], round = false): Texture {
  const key = `rug|${pattern}|${colors.join(',')}|${round}`;
  return make(key, 512, 512, (ctx, w, h) => {
    const [a = '#fff', b = '#eee', c = '#ddd', d = c] = colors;
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    if (pattern === 'rings') {
      const rings = [b, a, c, a, d, a, b];
      rings.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, (w / 2) * (1 - i * 0.13) - 6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (pattern === 'stripes') {
      ctx.fillStyle = b;
      ctx.fillRect(18, 18, w - 36, h - 36);
      ctx.fillStyle = a;
      ctx.fillRect(34, 34, w - 68, h - 68);
      for (let i = 0; i < 7; i++) {
        ctx.fillStyle = i % 2 ? c : d;
        ctx.fillRect(34, 70 + i * 56, w - 68, 22);
      }
    } else if (pattern === 'dots') {
      ctx.fillStyle = b;
      ctx.fillRect(16, 16, w - 32, h - 32);
      ctx.fillStyle = a;
      ctx.fillRect(30, 30, w - 60, h - 60);
      for (let y = 0; y < 7; y++)
        for (let x = 0; x < 7; x++) {
          ctx.fillStyle = (x + y) % 2 ? c : d;
          ctx.beginPath();
          ctx.arc(72 + x * 61, 72 + y * 61, 13, 0, Math.PI * 2);
          ctx.fill();
        }
    } else if (pattern === 'diamonds') {
      ctx.fillStyle = b;
      ctx.fillRect(14, 14, w - 28, h - 28);
      ctx.fillStyle = a;
      ctx.fillRect(28, 28, w - 56, h - 56);
      const s = 64;
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          ctx.fillStyle = (x + y) % 2 ? c : d;
          const cx = 28 + s / 2 + x * ((w - 56 - s) / 7);
          const cy = 28 + s / 2 + y * ((h - 56 - s) / 7);
          ctx.beginPath();
          ctx.moveTo(cx, cy - 22);
          ctx.lineTo(cx + 22, cy);
          ctx.lineTo(cx, cy + 22);
          ctx.lineTo(cx - 22, cy);
          ctx.fill();
        }
    } else if (pattern === 'border') {
      // plain woven field with a wide dark border and a thin inner line (colors: field, border, line)
      ctx.fillStyle = b;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = a;
      ctx.strokeStyle = c;
      ctx.lineWidth = 4;
      if (round) {
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w / 2 - 30, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, w / 2 - 46, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillRect(34, 34, w - 68, h - 68);
        ctx.globalAlpha = 0.55;
        ctx.strokeRect(50, 50, w - 100, h - 100);
      }
      ctx.globalAlpha = 1;
    } else if (pattern === 'arches') {
      ctx.fillStyle = b;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = a;
      ctx.fillRect(22, 22, w - 44, h - 44);
      const cols = [c, d, b];
      for (let i = 0; i < 4; i++) {
        const cx = 90 + i * 110;
        cols.forEach((col, k) => {
          ctx.fillStyle = col;
          const rr = 44 - k * 14;
          ctx.beginPath();
          ctx.arc(cx, 300, rr, Math.PI, 0);
          ctx.lineTo(cx + rr, 380);
          ctx.lineTo(cx - rr, 380);
          ctx.fill();
        });
      }
      ctx.fillStyle = c;
      ctx.fillRect(22, 150, w - 44, 14);
    }
    // soft fibre noise
    const r = rng(3);
    ctx.globalAlpha = 0.06;
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = r() > 0.5 ? '#000' : '#fff';
      ctx.fillRect(r() * w, r() * h, 2, 2);
    }
    ctx.globalAlpha = 1;
  });
}

/* ─────────────────────────────── screens ─────────────────────────────── */

export type ScreenKind = 'design' | 'bars' | 'line' | 'donut' | 'kanban' | 'code';

export function screenTexture(kind: ScreenKind, accent: string): Texture {
  return make(`screen|${kind}|${accent}`, 512, 320, (ctx, w, h) => {
    const bg = kind === 'design' || kind === 'kanban' ? '#fdf8f1' : '#22324a';
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    const fg = kind === 'design' || kind === 'kanban' ? '#e9dfd0' : '#33496a';
    // top bar
    ctx.fillStyle = fg;
    ctx.fillRect(0, 0, w, 30);
    ['#f2786b', '#f7c95f', '#8fd18c'].forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(20 + i * 20, 15, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    const r = rng(kind.length * 31 + accent.length);
    if (kind === 'design') {
      ctx.fillStyle = '#efe5d6';
      ctx.fillRect(0, 30, 70, h);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = [accent, '#f7c95f', '#8fcdea', '#a6c48f', '#b9a3e3', '#f3a3a6'][i]!;
        roundRect(ctx, 16, 50 + i * 42, 38, 28, 8);
        ctx.fill();
      }
      ctx.fillStyle = '#ffffff';
      roundRect(ctx, 100, 54, 380, 240, 14);
      ctx.fill();
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(210, 170, 70, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f7c95f';
      roundRect(ctx, 270, 100, 160, 110, 24);
      ctx.fill();
      ctx.fillStyle = '#4fa39a';
      ctx.beginPath();
      ctx.moveTo(300, 270);
      ctx.lineTo(360, 180);
      ctx.lineTo(420, 270);
      ctx.fill();
    } else if (kind === 'bars') {
      const n = 8;
      for (let i = 0; i < n; i++) {
        const v = 0.25 + r() * 0.7;
        ctx.fillStyle = i % 3 === 0 ? '#f7c95f' : accent;
        roundRect(ctx, 40 + i * 56, h - 30 - v * 220, 36, v * 220, 8);
        ctx.fill();
      }
      ctx.fillStyle = '#5a7398';
      ctx.fillRect(30, h - 28, w - 60, 3);
    } else if (kind === 'line') {
      ctx.strokeStyle = '#3d5579';
      ctx.lineWidth = 2;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        ctx.moveTo(30, 70 + i * 50);
        ctx.lineTo(w - 30, 70 + i * 50);
        ctx.stroke();
      }
      const pts: [number, number][] = [];
      let y = 220;
      for (let i = 0; i <= 12; i++) {
        y = Math.max(70, Math.min(270, y - 18 + (r() - 0.35) * 60));
        pts.push([30 + i * ((w - 60) / 12), y]);
      }
      const grad = ctx.createLinearGradient(0, 70, 0, 290);
      grad.addColorStop(0, accent);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(30, 290);
      pts.forEach(([x, yy]) => ctx.lineTo(x, yy));
      ctx.lineTo(w - 30, 290);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      pts.forEach(([x, yy], i) => (i ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy)));
      ctx.stroke();
      ctx.fillStyle = '#f7c95f';
      const last = pts[pts.length - 1]!;
      ctx.beginPath();
      ctx.arc(last[0], last[1], 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'donut') {
      const vals = [0.4, 0.25, 0.2, 0.15];
      const cols = [accent, '#f7c95f', '#a6c48f', '#f3a3a6'];
      let a0 = -Math.PI / 2;
      vals.forEach((v, i) => {
        ctx.strokeStyle = cols[i]!;
        ctx.lineWidth = 40;
        ctx.beginPath();
        ctx.arc(150, 175, 90, a0, a0 + v * Math.PI * 2 - 0.05);
        ctx.stroke();
        a0 += v * Math.PI * 2;
      });
      vals.forEach((v, i) => {
        ctx.fillStyle = cols[i]!;
        roundRect(ctx, 290, 90 + i * 50, 22, 22, 6);
        ctx.fill();
        ctx.fillStyle = '#5a7398';
        roundRect(ctx, 326, 96 + i * 50, 60 + v * 220, 10, 5);
        ctx.fill();
      });
    } else if (kind === 'kanban') {
      for (let c = 0; c < 3; c++) {
        ctx.fillStyle = '#efe5d6';
        roundRect(ctx, 24 + c * 162, 48, 146, 252, 12);
        ctx.fill();
        for (let k = 0; k < 3 - (c === 2 ? 1 : 0); k++) {
          ctx.fillStyle = ['#ffffff', '#fff3cf', '#e9f4ff'][k]!;
          roundRect(ctx, 36 + c * 162, 64 + k * 74, 122, 60, 8);
          ctx.fill();
          ctx.fillStyle = [accent, '#f7c95f', '#8fcdea'][(k + c) % 3]!;
          roundRect(ctx, 46 + c * 162, 76 + k * 74, 50, 8, 4);
          ctx.fill();
        }
      }
    } else {
      for (let i = 0; i < 9; i++) {
        let x = 24 + (i % 3 === 0 ? 0 : 28) * ((i % 4) / 2);
        const y = 52 + i * 28;
        const n = 2 + Math.floor(r() * 4);
        for (let k = 0; k < n; k++) {
          const ww = 30 + r() * 90;
          ctx.fillStyle = [accent, '#f7c95f', '#8fd18c', '#b6c8e3'][Math.floor(r() * 4)]!;
          roundRect(ctx, x, y, ww, 12, 6);
          ctx.fill();
          x += ww + 12;
        }
      }
    }
  });
}

/* ─────────────────────────────── signs & boards ─────────────────────────────── */

export type IconKind = 'creative' | 'analytics' | 'collab';

function drawIcon(ctx: CanvasRenderingContext2D, kind: IconKind, cx: number, cy: number, s: number, color: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 100, s / 100);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (kind === 'creative') {
    // a pencil
    ctx.rotate(-Math.PI / 4);
    roundRect(ctx, -14, -46, 28, 70, 6);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, 26);
    ctx.lineTo(14, 26);
    ctx.lineTo(0, 50);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fillRect(-14, -30, 28, 6);
  } else if (kind === 'analytics') {
    [
      [-38, 10, 22],
      [-8, -16, 22],
      [22, -40, 22],
    ].forEach(([x, y, w]) => {
      roundRect(ctx, x!, y!, w!, 46 - y!, 6);
      ctx.fill();
    });
  } else {
    // two speech bubbles
    roundRect(ctx, -46, -40, 62, 44, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-34, 0);
    ctx.lineTo(-40, 16);
    ctx.lineTo(-20, 2);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    roundRect(ctx, -10, -8, 58, 42, 16);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(34, 30);
    ctx.lineTo(42, 46);
    ctx.lineTo(18, 32);
    ctx.fill();
  }
  ctx.restore();
}

export function iconForRoomType(t: string): IconKind {
  return t === 'analytics-studio' || t === 'trading-room' ? 'analytics' : t === 'collaboration-room' ? 'collab' : 'creative';
}

/** Door sign: rounded board with room number, icon and name. Redraws when web fonts are ready. */
export function signTexture(label: string, name: string, accent: string, icon: IconKind): Texture {
  return make(
    `sign|${label}|${name}|${accent}|${icon}`,
    1024,
    300,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = PALETTE.cream;
      roundRect(ctx, 6, 6, w - 12, h - 12, 70);
      ctx.fill();
      ctx.lineWidth = 12;
      ctx.strokeStyle = accent;
      roundRect(ctx, 16, 16, w - 32, h - 32, 62);
      ctx.stroke();
      // icon badge
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(150, h / 2, 96, 0, Math.PI * 2);
      ctx.fill();
      drawIcon(ctx, icon, 150, h / 2 + 4, 120, textOn(accent));
      ctx.fillStyle = shade(accent, -0.28);
      ctx.font = `800 44px ${BODY_FONT}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(label.toUpperCase(), 280, 120);
      ctx.fillStyle = PALETTE.ink;
      let size = 92;
      ctx.font = `600 ${size}px ${HEADING_FONT}`;
      while (ctx.measureText(name).width > w - 330 && size > 40) {
        size -= 4;
        ctx.font = `600 ${size}px ${HEADING_FONT}`;
      }
      ctx.fillText(name, 278, 120 + 20 + size * 0.85);
    },
    { redrawOnFonts: true },
  );
}

export function whiteboardTexture(accent: string): Texture {
  return make(
    `whiteboard|${accent}`,
    768,
    480,
    (ctx, w, h) => {
      ctx.fillStyle = '#fdfcf9';
      ctx.fillRect(0, 0, w, h);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 7;
      ctx.strokeStyle = shade(accent, -0.2);
      ctx.font = `600 64px ${HEADING_FONT}`;
      ctx.fillStyle = shade(accent, -0.25);
      ctx.fillText('Big ideas!', 48, 92);
      ctx.beginPath();
      ctx.moveTo(48, 112);
      ctx.bezierCurveTo(140, 126, 260, 100, 352, 116);
      ctx.stroke();
      // mind map
      ctx.strokeStyle = '#4fa39a';
      ctx.beginPath();
      ctx.ellipse(250, 290, 90, 52, 0, 0, Math.PI * 2);
      ctx.stroke();
      [
        [90, 200],
        [100, 400],
        [440, 220],
        [420, 400],
      ].forEach(([x, y]) => {
        ctx.beginPath();
        ctx.moveTo(250 + (x! - 250) * 0.42, 290 + (y! - 290) * 0.42);
        ctx.lineTo(x!, y!);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x!, y!, 22, 0, Math.PI * 2);
        ctx.stroke();
      });
      // sticky notes
      const notes = ['#f7c95f', '#f3a3a6', '#a6c48f', '#8fcdea', '#f7c95f', accent];
      notes.forEach((c, i) => {
        ctx.save();
        ctx.translate(530 + (i % 2) * 108, 70 + Math.floor(i / 2) * 120);
        ctx.rotate((i % 3 - 1) * 0.06);
        ctx.fillStyle = c;
        ctx.fillRect(0, 0, 92, 92);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(12, 26, 60, 6);
        ctx.fillRect(12, 44, 46, 6);
        ctx.restore();
      });
      // a smiley
      ctx.strokeStyle = '#f28b54';
      ctx.beginPath();
      ctx.arc(250, 290, 26, 0.2, Math.PI - 0.2);
      ctx.stroke();
    },
    { redrawOnFonts: true },
  );
}

/** Abstract framed art in the house palette. */
export function artTexture(seed: number, colors: readonly string[]): Texture {
  return make(`art|${seed}|${colors.join(',')}`, 384, 480, (ctx, w, h) => {
    const r = rng(seed * 97 + 11);
    ctx.fillStyle = PALETTE.cream;
    ctx.fillRect(0, 0, w, h);
    const pick = () => colors[Math.floor(r() * colors.length)]!;
    if (seed % 3 === 0) {
      // sun over hills
      ctx.fillStyle = pick();
      ctx.beginPath();
      ctx.arc(w * 0.62, h * 0.38, 70, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = colors[(i + 1) % colors.length]!;
        ctx.beginPath();
        ctx.ellipse(w * (0.2 + i * 0.35), h * (0.78 + i * 0.04), 170, 110, 0, Math.PI, 0);
        ctx.lineTo(w * (0.2 + i * 0.35) + 170, h);
        ctx.lineTo(w * (0.2 + i * 0.35) - 170, h);
        ctx.fill();
      }
    } else if (seed % 3 === 1) {
      // stacked arches
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = colors[i % colors.length]!;
        const rr = 150 - i * 34;
        ctx.beginPath();
        ctx.arc(w / 2, h * 0.62, rr, Math.PI, 0);
        ctx.lineTo(w / 2 + rr, h * 0.86);
        ctx.lineTo(w / 2 - rr, h * 0.86);
        ctx.fill();
      }
    } else {
      // confetti shapes
      for (let i = 0; i < 9; i++) {
        ctx.fillStyle = pick();
        const x = 50 + r() * (w - 100);
        const y = 60 + r() * (h - 120);
        if (i % 3 === 0) {
          ctx.beginPath();
          ctx.arc(x, y, 30 + r() * 30, 0, Math.PI * 2);
          ctx.fill();
        } else if (i % 3 === 1) {
          roundRect(ctx, x - 40, y - 25, 80, 50, 25);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(x, y - 40);
          ctx.lineTo(x + 40, y + 30);
          ctx.lineTo(x - 40, y + 30);
          ctx.fill();
        }
      }
    }
  });
}

/** Soft radial blob used for contact shadows and floor highlights. */
export function radialTexture(inner = 'rgba(0,0,0,1)', outer = 'rgba(0,0,0,0)'): Texture {
  return make(`radial|${inner}|${outer}`, 128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

/** Vertical soft gradient for light shafts. */
/** Window panes: hazy daylight in light mode, a deep blue night with a moon glow in dark mode. */
export function daylightTexture(): Texture {
  const night = themeState.current === 'dark';
  return make(night ? 'night-sky' : 'daylight', 128, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (night) {
      g.addColorStop(0, '#0d1426');
      g.addColorStop(0.6, '#18233b');
      g.addColorStop(1, '#2a3150');
    } else {
      g.addColorStop(0, '#dcecf2');
      g.addColorStop(0.55, '#f1f5f1');
      g.addColorStop(1, '#fbf3e4');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const r = ctx.createRadialGradient(w * 0.75, h * 0.2, 0, w * 0.75, h * 0.2, h * (night ? 0.35 : 0.6));
    r.addColorStop(0, night ? 'rgba(200,215,255,0.45)' : 'rgba(255,255,255,0.75)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, w, h);
    if (night) {
      const s = rng(9);
      for (let i = 0; i < 40; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + s() * 0.5})`;
        ctx.fillRect(s() * w, s() * h * 0.7, 1.5, 1.5);
      }
    }
  });
}

export function shaftTexture(): Texture {
  return make('shaft', 64, 256, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,244,214,0.0)');
    g.addColorStop(0.25, 'rgba(255,244,214,0.55)');
    g.addColorStop(1, 'rgba(255,244,214,0.0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    const s = ctx.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, 'rgba(0,0,0,1)');
    s.addColorStop(0.5, 'rgba(0,0,0,0)');
    s.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, w, h);
  });
}

/* ─────────────────────────────── trading screens ─────────────────────────────── */

export type TradingKind = 'candles' | 'watchlist' | 'depth' | 'heatmap' | 'line';

/** Made-up instruments, so no real company's data is implied. */
const TICKERS = ['BRTS', 'NOVA', 'ORBX', 'KITE', 'MAPL', 'TERA', 'LUMN', 'QBIT', 'HELX', 'PINE', 'VOLT', 'CRSC', 'ZEPH', 'ARCA'] as const;
const UP = '#3ecf8e';
const DOWN = '#ef5d6c';
const TERMINAL_BG = '#151d2b';
const TERMINAL_GRID = '#24324a';

function terminalHeader(ctx: CanvasRenderingContext2D, w: number, title: string, change: number) {
  ctx.fillStyle = '#1c2738';
  ctx.fillRect(0, 0, w, 34);
  ctx.font = `700 18px ${BODY_FONT}`;
  ctx.fillStyle = '#dce6f5';
  ctx.textAlign = 'left';
  ctx.fillText(title, 14, 23);
  ctx.textAlign = 'right';
  ctx.fillStyle = change >= 0 ? UP : DOWN;
  ctx.fillText(`${change >= 0 ? '▲' : '▼'} ${Math.abs(change).toFixed(2)}%`, w - 14, 23);
  ctx.textAlign = 'left';
}

/** Market screens for the trading room. Each `seed` draws a different (made-up) instrument. */
export function tradingTexture(kind: TradingKind, seed = 1): Texture {
  return make(`trade|${kind}|${seed}`, 512, 320, (ctx, w, h) => {
    const r = rng(seed * 97 + kind.length * 13);
    ctx.fillStyle = TERMINAL_BG;
    ctx.fillRect(0, 0, w, h);
    const sym = TICKERS[seed % TICKERS.length]!;
    const top = 44;
    const bottom = h - 14;

    if (kind === 'candles' || kind === 'line') {
      const change = (r() - 0.4) * 6;
      terminalHeader(ctx, w, `${sym} · 15m`, change);
      ctx.strokeStyle = TERMINAL_GRID;
      ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const y = top + 10 + i * 40;
        ctx.beginPath();
        ctx.moveTo(10, y);
        ctx.lineTo(w - 60, y);
        ctx.stroke();
      }
      // a random walk that leans with the day's change
      const n = kind === 'candles' ? 30 : 60;
      const trend = change / 100;
      let p = 0.5;
      const bars: { o: number; c: number; hi: number; lo: number; v: number }[] = [];
      for (let i = 0; i < n; i++) {
        const o = p;
        const c = Math.min(0.95, Math.max(0.05, o + (r() - 0.5) * 0.12 + trend * 0.6));
        bars.push({ o, c, hi: Math.max(o, c) + r() * 0.04, lo: Math.min(o, c) - r() * 0.04, v: 0.2 + r() * 0.8 });
        p = c;
      }
      const chartTop = top + 8;
      const chartH = h - chartTop - 70;
      const Y = (v: number) => chartTop + (1 - v) * chartH;
      const step = (w - 80) / n;
      // volume
      bars.forEach((b, i) => {
        ctx.fillStyle = b.c >= b.o ? 'rgba(62,207,142,0.35)' : 'rgba(239,93,108,0.35)';
        ctx.fillRect(14 + i * step, bottom - b.v * 44, Math.max(2, step * 0.62), b.v * 44);
      });
      if (kind === 'candles') {
        bars.forEach((b, i) => {
          const x = 14 + i * step;
          const col = b.c >= b.o ? UP : DOWN;
          ctx.strokeStyle = col;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + step * 0.31, Y(b.hi));
          ctx.lineTo(x + step * 0.31, Y(b.lo));
          ctx.stroke();
          ctx.fillStyle = col;
          const y0 = Y(Math.max(b.o, b.c));
          ctx.fillRect(x, y0, step * 0.62, Math.max(2, Y(Math.min(b.o, b.c)) - y0));
        });
        // moving average
        ctx.strokeStyle = '#f7c95f';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        bars.forEach((_, i) => {
          const win = bars.slice(Math.max(0, i - 5), i + 1);
          const avg = win.reduce((a, b) => a + b.c, 0) / win.length;
          const x = 14 + i * step + step * 0.31;
          if (i === 0) ctx.moveTo(x, Y(avg));
          else ctx.lineTo(x, Y(avg));
        });
        ctx.stroke();
      } else {
        const col = change >= 0 ? UP : DOWN;
        const grad = ctx.createLinearGradient(0, chartTop, 0, chartTop + chartH);
        grad.addColorStop(0, change >= 0 ? 'rgba(62,207,142,0.45)' : 'rgba(239,93,108,0.45)');
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.beginPath();
        ctx.moveTo(14, chartTop + chartH);
        bars.forEach((b, i) => ctx.lineTo(14 + i * step, Y(b.c)));
        ctx.lineTo(14 + (n - 1) * step, chartTop + chartH);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.beginPath();
        bars.forEach((b, i) => (i ? ctx.lineTo(14 + i * step, Y(b.c)) : ctx.moveTo(14, Y(b.c))));
        ctx.stroke();
      }
      // last price tag on the right axis
      const last = bars[bars.length - 1]!;
      ctx.fillStyle = last.c >= last.o ? UP : DOWN;
      roundRect(ctx, w - 58, Y(last.c) - 11, 50, 22, 5);
      ctx.fill();
      ctx.fillStyle = '#0d1420';
      ctx.font = `700 13px ${BODY_FONT}`;
      ctx.fillText((80 + last.c * 60).toFixed(1), w - 52, Y(last.c) + 5);
    } else if (kind === 'watchlist') {
      terminalHeader(ctx, w, 'Watchlist', (r() - 0.3) * 2);
      ctx.font = `700 17px ${BODY_FONT}`;
      for (let i = 0; i < 7; i++) {
        const y = top + 16 + i * 37;
        const s = TICKERS[(seed + i * 3) % TICKERS.length]!;
        const chg = (r() - 0.45) * 5;
        if (i % 2 === 0) {
          ctx.fillStyle = '#1a2436';
          ctx.fillRect(8, y - 6, w - 16, 34);
        }
        ctx.fillStyle = '#dce6f5';
        ctx.fillText(s, 20, y + 17);
        ctx.fillStyle = '#9fb0c8';
        ctx.fillText((20 + r() * 300).toFixed(2), 130, y + 17);
        ctx.fillStyle = chg >= 0 ? UP : DOWN;
        ctx.fillText(`${chg >= 0 ? '+' : ''}${chg.toFixed(2)}%`, 250, y + 17);
        ctx.strokeStyle = chg >= 0 ? UP : DOWN;
        ctx.lineWidth = 2;
        ctx.beginPath();
        let v = 0.5;
        for (let k = 0; k < 14; k++) {
          v = Math.min(1, Math.max(0, v + (r() - 0.5 + chg / 30) * 0.3));
          const x = 360 + k * 9.5;
          const yy = y + 24 - v * 22;
          if (k) ctx.lineTo(x, yy);
          else ctx.moveTo(x, yy);
        }
        ctx.stroke();
      }
    } else if (kind === 'depth') {
      terminalHeader(ctx, w, `${sym} · Order book`, (r() - 0.5) * 2);
      const mid = w / 2;
      const base = h - 24;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(mid, base);
        let acc = 0;
        for (let i = 0; i <= 20; i++) {
          acc += r() * 12;
          ctx.lineTo(mid + side * (8 + i * 11.5), base - acc);
        }
        ctx.lineTo(mid + side * 238, base);
        ctx.closePath();
        ctx.fillStyle = side < 0 ? 'rgba(62,207,142,0.35)' : 'rgba(239,93,108,0.35)';
        ctx.fill();
        ctx.strokeStyle = side < 0 ? UP : DOWN;
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
      ctx.strokeStyle = '#5a6b86';
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(mid, top + 10);
      ctx.lineTo(mid, base);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (kind === 'heatmap') {
      terminalHeader(ctx, w, 'Market map', (r() - 0.4) * 2);
      const rows = [3, 4, 3, 5];
      let y = top + 6;
      const rowH = (h - top - 12) / rows.length;
      let t = 0;
      rows.forEach((nc) => {
        let x = 8;
        const widths = Array.from({ length: nc }, () => 0.5 + r());
        const sum = widths.reduce((a, b) => a + b, 0);
        widths.forEach((wf) => {
          const cw = ((w - 16) * wf) / sum;
          const chg = (r() - 0.45) * 6;
          const k = Math.min(1, Math.abs(chg) / 3);
          ctx.fillStyle = chg >= 0 ? `rgba(46,170,112,${0.35 + k * 0.6})` : `rgba(214,72,88,${0.35 + k * 0.6})`;
          ctx.fillRect(x + 2, y + 2, cw - 4, rowH - 4);
          if (cw > 70) {
            ctx.fillStyle = '#f4f7fb';
            ctx.font = `700 16px ${BODY_FONT}`;
            ctx.fillText(TICKERS[(seed + t++) % TICKERS.length]!, x + 10, y + 24);
            ctx.font = `600 13px ${BODY_FONT}`;
            ctx.fillText(`${chg >= 0 ? '+' : ''}${chg.toFixed(1)}%`, x + 10, y + 42);
          }
          x += cw;
        });
        y += rowH;
      });
    }
  });
}

/** A long ticker tape that repeats horizontally; scroll its offset to animate it. */
export function tickerTapeTexture(): Texture {
  return make(
    'ticker-tape',
    2048,
    64,
    (ctx, w, h) => {
      ctx.fillStyle = '#121a27';
      ctx.fillRect(0, 0, w, h);
      const r = rng(5);
      ctx.font = `700 30px ${BODY_FONT}`;
      ctx.textBaseline = 'middle';
      let x = 20;
      let i = 0;
      while (x < w - 40) {
        const s = TICKERS[i % TICKERS.length]!;
        const chg = (r() - 0.45) * 4;
        ctx.fillStyle = '#e8eef8';
        ctx.fillText(s, x, h / 2);
        x += ctx.measureText(s).width + 12;
        const t = `${(20 + r() * 300).toFixed(2)} ${chg >= 0 ? '▲' : '▼'}${Math.abs(chg).toFixed(2)}%`;
        ctx.fillStyle = chg >= 0 ? UP : DOWN;
        ctx.fillText(t, x, h / 2);
        x += ctx.measureText(t).width + 46;
        i++;
      }
    },
    { repeat: true },
  );
}
