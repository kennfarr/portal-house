import type { Facing } from '@/render/Character';

export type Dir = Facing;

/** WASD and the arrow keys. `code` is layout-independent, so WASD works on AZERTY too. */
export const KEY_DIR: Record<string, Dir> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

/** Movement intent from the keyboard and the on-screen arrow pad. */
export class Input {
  readonly keys = new Set<Dir>();
  readonly pad = new Set<Dir>();
  run = false;
  /** Most recently pressed direction: wins when walking diagonally. */
  last: Dir | null = null;

  press(set: Set<Dir>, d: Dir) {
    set.add(d);
    this.last = d;
  }

  clear() {
    this.keys.clear();
    this.pad.clear();
    this.run = false;
  }

  private held(d: Dir) {
    return this.keys.has(d) || this.pad.has(d);
  }

  /** Unit-length direction (or zero). */
  vector() {
    let x = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    let y = (this.held('down') ? 1 : 0) - (this.held('up') ? 1 : 0);
    const len = Math.hypot(x, y);
    if (len > 0) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  /** Which way the character should face for a movement vector. */
  facingFor(v: { x: number; y: number }, current: Dir): Dir {
    if (v.x === 0 && v.y === 0) return current;
    if (v.x === 0) return v.y > 0 ? 'down' : 'up';
    if (v.y === 0) return v.x > 0 ? 'right' : 'left';
    // diagonal: face the last key pressed if it is one of the two
    const h: Dir = v.x > 0 ? 'right' : 'left';
    const vv: Dir = v.y > 0 ? 'down' : 'up';
    if (this.last === h || this.last === vv) return this.last;
    return current === h || current === vv ? current : h;
  }
}
