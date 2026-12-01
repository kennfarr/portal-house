import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import { Input, KEY_DIR, type Dir } from '@/game/input';
import { ITEM_BY_ID } from '@/game/items';
import { move, nearestItem, PROP_BY_ITEM } from '@/game/physics';
import { ROOM_BY_ID, roomAt, SPAWN, WORLD, type RoomId } from '@/game/world';
import { Character, type Facing } from '@/render/Character';
import { House } from '@/render/House';
import { ArrowIcon, PinIcon } from './icons';
import { ItemPanel } from './ItemPanel';
import { Minimap } from './Minimap';

export type CameraMode = 'close' | 'wide' | 'full';

const CAMERAS: { id: CameraMode; label: string; key: string }[] = [
  { id: 'close', label: 'Close camera', key: '1' },
  { id: 'wide', label: 'Wide camera', key: '2' },
  { id: 'full', label: 'Full map', key: '3' },
];

const WALK_SPEED = 135; // world units per second
const RUN_SPEED = 215;
const STEP_TIME = 0.13; // seconds per walk frame

/** Pixels per world unit for a camera mode, given the viewport size. */
function cameraScale(mode: CameraMode, w: number, h: number) {
  const portrait = h > w * 1.15;
  if (mode === 'close') return portrait ? Math.min(w / 250, h / 420) : Math.min(w / 430, h / 290);
  if (mode === 'wide') return portrait ? Math.min(w / 420, h / 640) : Math.min(w / 640, h / 440);
  return Math.min(w / (WORLD.w + 30), h / (WORLD.h + 30));
}

/** Keeps the view inside the house; centres it when the house is smaller than the view. */
function clampAxis(c: number, view: number, world: number, margin: number) {
  if (view >= world + margin * 2) return world / 2;
  return Math.min(Math.max(c, view / 2 - margin), world - view / 2 + margin);
}

/** Writes an SVG attribute only when it changes, so an idle scene doesn't repaint every frame. */
function setAttr(el: Element | null, name: string, value: string) {
  if (el && el.getAttribute(name) !== value) el.setAttribute(name, value);
}

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));

interface Pose {
  facing: Facing;
  step: number;
  moving: boolean;
}

export function GameView() {
  const [mode, setMode] = useState<CameraMode>('close');
  const [room, setRoom] = useState<RoomId>(() => roomAt(SPAWN.x, SPAWN.y) ?? 'lounge');
  const [near, setNear] = useState<string | null>(null);
  const [openItem, setOpenItem] = useState<string | null>(null);
  const [pose, setPose] = useState<Pose>({ facing: 'down', step: 0, moving: false });
  const [minimapOn, setMinimapOn] = useState(true);
  const [toast, setToast] = useState<{ room: RoomId; n: number } | null>(null);
  const [nudge, setNudge] = useState<{ text: string; n: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const charRef = useRef<SVGGElement>(null);
  const miniDotRef = useRef<SVGCircleElement>(null);
  const miniViewRef = useRef<SVGRectElement>(null);

  const input = useRef(new Input()).current;
  const modeRef = useRef(mode);
  const pausedRef = useRef(false);
  const nearRef = useRef<string | null>(null);
  modeRef.current = mode;
  pausedRef.current = openItem !== null;

  const openPanel = useCallback(
    (id: string) => {
      input.clear();
      setOpenItem(id);
    },
    [input],
  );

  const closePanel = useCallback(() => {
    setOpenItem(null);
    viewportRef.current?.focus({ preventScroll: true });
  }, []);

  const interact = useCallback(() => {
    const id = nearRef.current;
    if (id) openPanel(id);
    else setNudge((n) => ({ text: 'Walk up to an object to use it', n: (n?.n ?? 0) + 1 }));
  }, [openPanel]);

  /* ---------------------------------------------------------- game loop */
  useEffect(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const s = {
      x: SPAWN.x as number,
      y: SPAWN.y as number,
      facing: 'down' as Facing,
      walkT: 0,
      pose: { facing: 'down' as Facing, step: 0, moving: false },
      room: roomAt(SPAWN.x, SPAWN.y),
      cam: { x: 0, y: 0, scale: 0, ready: false },
      size: { w: 1, h: 1 },
    };

    const viewport = viewportRef.current!;
    const box = viewport.getBoundingClientRect();
    s.size = { w: box.width || 1, h: box.height || 1 };
    const ro = new ResizeObserver(([entry]) => {
      if (!entry) return;
      s.size = { w: entry.contentRect.width || 1, h: entry.contentRect.height || 1 };
      s.cam.ready = false; // re-frame instantly after a resize instead of drifting
    });
    ro.observe(viewport);

    let raf = 0;
    let last = performance.now();
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      // Capped so a stalled tab doesn't teleport you; move() sub-steps so walls still hold.
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;

      // movement
      const v = pausedRef.current ? { x: 0, y: 0 } : input.vector();
      let moving = false;
      if (v.x || v.y) {
        const speed = input.run ? RUN_SPEED : WALK_SPEED;
        const next = move(s.x, s.y, v.x * speed * dt, v.y * speed * dt);
        moving = Math.hypot(next.x - s.x, next.y - s.y) > 0.01;
        s.x = next.x;
        s.y = next.y;
        s.facing = input.facingFor(v, s.facing);
        s.walkT += dt * (input.run ? 1.5 : 1);
      } else {
        s.walkT = 0;
      }
      const step = moving ? Math.floor(s.walkT / STEP_TIME) % 4 : 0;
      if (step !== s.pose.step || moving !== s.pose.moving || s.facing !== s.pose.facing) {
        s.pose = { facing: s.facing, step, moving };
        setPose(s.pose);
      }
      setAttr(charRef.current, 'transform', `translate(${s.x.toFixed(1)} ${s.y.toFixed(1)})`);

      // room + nearby object
      const r = roomAt(s.x, s.y - 3);
      if (r && r !== s.room) {
        s.room = r;
        setRoom(r);
        setToast((t) => ({ room: r, n: (t?.n ?? 0) + 1 }));
      }
      const n = nearestItem(s.x, s.y);
      if (n !== nearRef.current) {
        nearRef.current = n;
        setNear(n);
      }

      // camera
      const { w, h } = s.size;
      const m = modeRef.current;
      const targetScale = cameraScale(m, w, h);
      const follow = m !== 'full';
      const tx = follow ? s.x : WORLD.w / 2;
      const ty = follow ? s.y - 24 : WORLD.h / 2;
      const snap = !s.cam.ready || reduceMotion;
      const kZoom = snap ? 1 : 1 - Math.exp(-dt * 6);
      const kPan = snap ? 1 : 1 - Math.exp(-dt * 7);
      s.cam.scale += (targetScale - s.cam.scale) * kZoom;
      const vw = w / s.cam.scale;
      const vh = h / s.cam.scale;
      const margin = follow ? 24 : 15;
      s.cam.x += (clampAxis(tx, vw, WORLD.w, margin) - s.cam.x) * kPan;
      s.cam.y += (clampAxis(ty, vh, WORLD.h, margin) - s.cam.y) * kPan;
      s.cam.ready = true;
      setAttr(
        svgRef.current,
        'viewBox',
        `${(s.cam.x - vw / 2).toFixed(1)} ${(s.cam.y - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`,
      );

      // minimap
      setAttr(miniDotRef.current, 'cx', s.x.toFixed(0));
      setAttr(miniDotRef.current, 'cy', (s.y - 8).toFixed(0));
      const mv = miniViewRef.current;
      setAttr(mv, 'x', Math.max(-8, s.cam.x - vw / 2).toFixed(0));
      setAttr(mv, 'y', Math.max(-8, s.cam.y - vh / 2).toFixed(0));
      setAttr(mv, 'width', Math.min(WORLD.w + 16, vw).toFixed(0));
      setAttr(mv, 'height', Math.min(WORLD.h + 16, vh).toFixed(0));
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, [input]);

  /* ----------------------------------------------------------- keyboard */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (pausedRef.current) {
        if (e.key === 'Escape') closePanel();
        return;
      }
      const dir = KEY_DIR[e.code];
      if (dir) {
        e.preventDefault();
        input.press(input.keys, dir);
        return;
      }
      if (e.key === 'Shift') input.run = true;
      const onButton = e.target instanceof HTMLButtonElement;
      if (e.code === 'KeyE' || (!onButton && (e.key === 'Enter' || e.key === ' '))) {
        e.preventDefault();
        if (!e.repeat) interact();
      } else if (e.code === 'Digit1') setMode('close');
      else if (e.code === 'Digit2') setMode('wide');
      else if (e.code === 'Digit3') setMode('full');
      else if (e.code === 'KeyC') setMode((m) => (m === 'close' ? 'wide' : m === 'wide' ? 'full' : 'close'));
      else if (e.code === 'KeyM') setMinimapOn((v) => !v);
    };
    const up = (e: KeyboardEvent) => {
      const dir = KEY_DIR[e.code];
      if (dir) input.keys.delete(dir);
      if (e.key === 'Shift') input.run = false;
    };
    const blur = () => input.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', blur);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', blur);
    };
  }, [input, interact, closePanel]);

  /* ------------------------------------------------------ on-screen pad */
  const padHandlers = (dir: Dir) => ({
    onPointerDown: (e: ReactPointerEvent<HTMLButtonElement>) => {
      if (pausedRef.current) return;
      e.preventDefault();
      try {
        e.currentTarget.setPointerCapture(e.pointerId); // keep moving even if the finger slides off
      } catch {
        /* pointer already released */
      }
      input.press(input.pad, dir);
    },
    onPointerUp: () => input.pad.delete(dir),
    onPointerCancel: () => input.pad.delete(dir),
    onLostPointerCapture: () => input.pad.delete(dir),
  });

  const onSceneClick = (e: ReactMouseEvent<SVGSVGElement>) => {
    const el = (e.target as Element).closest('[data-item]');
    const id = el?.getAttribute('data-item');
    if (id) openPanel(id);
  };

  const nearItem = near ? ITEM_BY_ID[near] : undefined;
  const nearRect = near ? PROP_BY_ITEM[near] : undefined;
  const currentRoom = ROOM_BY_ID[room];
  const toastRoom = toast ? ROOM_BY_ID[toast.room] : undefined;
  const panelItem = openItem ? ITEM_BY_ID[openItem] : undefined;

  return (
    <main className="game">
      <header className="game-head">
        <h1 className="room-name" aria-live="polite">
          <PinIcon />
          <span>{currentRoom.name}</span>
        </h1>
        <span className="muted">Camera preview</span>
      </header>

      <nav className="tabs" role="tablist" aria-label="Camera">
        {CAMERAS.map((c) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={mode === c.id}
            className="tab"
            onClick={() => setMode(c.id)}
            title={`${c.label} (${c.key})`}
          >
            {c.label}
          </button>
        ))}
      </nav>

      <div
        ref={viewportRef}
        className="viewport"
        tabIndex={0}
        aria-label="The house. Move with W A S D or the arrow keys, press E to use an object."
      >
        <svg ref={svgRef} className="scene" preserveAspectRatio="xMidYMid meet" onClick={onSceneClick} role="presentation">
          <House idPrefix="game" variant="detail" labelStyle={mode === 'full' ? 'pill' : 'text'} />
          {nearRect && (
            <rect
              className="near-ring"
              x={nearRect.x - 5}
              y={nearRect.y - 5}
              width={nearRect.w + 10}
              height={nearRect.h + 10}
              rx={7}
            />
          )}
          <g ref={charRef} transform={`translate(${SPAWN.x} ${SPAWN.y})`} pointerEvents="none">
            <Character facing={pose.facing} step={pose.step} moving={pose.moving} />
          </g>
        </svg>

        {minimapOn && mode !== 'full' && (
          <Minimap dotRef={miniDotRef} viewRef={miniViewRef} onOpenMap={() => setMode('full')} />
        )}

        {toastRoom && (
          <div key={toast!.n} className="room-toast" aria-hidden="true">
            <strong>{toastRoom.name}</strong>
            <span>{toastRoom.tagline}</span>
          </div>
        )}

        {nearItem && !panelItem ? (
          <button type="button" className="use-hint" onClick={() => openPanel(nearItem.id)}>
            <kbd>E</kbd>
            <span>
              <strong>{nearItem.object}</strong> · {nearItem.feature}
            </span>
          </button>
        ) : (
          nudge && (
            <div key={nudge.n} className="use-hint use-hint-nudge" role="status">
              {nudge.text}
            </div>
          )
        )}

        {panelItem && <ItemPanel item={panelItem} onClose={closePanel} />}
      </div>

      <footer className="controls">
        <div className="dpad" aria-label="Move">
          <button type="button" className="pad-btn pad-up" aria-label="Move up" {...padHandlers('up')}>
            <ArrowIcon dir="up" />
          </button>
          <button type="button" className="pad-btn pad-left" aria-label="Move left" {...padHandlers('left')}>
            <ArrowIcon dir="left" />
          </button>
          <button type="button" className="pad-btn pad-down" aria-label="Move down" {...padHandlers('down')}>
            <ArrowIcon dir="down" />
          </button>
          <button type="button" className="pad-btn pad-right" aria-label="Move right" {...padHandlers('right')}>
            <ArrowIcon dir="right" />
          </button>
        </div>

        <button
          type="button"
          className={`action-btn${near ? ' is-ready' : ''}`}
          onClick={interact}
          aria-label={nearItem ? `Use ${nearItem.object}` : 'Use object'}
          title="Use object (E)"
        >
          <ArrowIcon dir="down" />
        </button>

        <ul className="keys" aria-label="Keyboard controls">
          <li>
            <kbd>W</kbd>
            <kbd>A</kbd>
            <kbd>S</kbd>
            <kbd>D</kbd> / arrows move
          </li>
          <li>
            <kbd>Shift</kbd> run · <kbd>E</kbd> use
          </li>
          <li>
            <kbd>1</kbd>
            <kbd>2</kbd>
            <kbd>3</kbd> camera · <kbd>M</kbd> minimap
          </li>
        </ul>
      </footer>
    </main>
  );
}
