/**
 * The choreographer. GSAP timelines tween the shared `runtime` object; the
 * character, doors and camera read it every frame.
 *
 *  intro → explore → travel (turn, walk, open door, walk in) → transition → navigate
 */
import gsap from 'gsap';
import { useStore } from '@/state/store';
import { getRoom, navigateToRoom, type ResolvedDestination } from '@/services/navigation';
import { sfx } from '@/services/audio';
import { motion } from '@/state/actions';
import { getLayout } from './layout';
import { resetRuntime, runtime } from './runtime';

// QA: ?lag=off keeps GSAP on wall-clock time even when frames are throttled (hidden tabs, test runners).
if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('lag') === 'off') gsap.ticker.lagSmoothing(0);

let introTl: gsap.core.Timeline | null = null;
let travelTl: gsap.core.Timeline | null = null;
let navTimer: number | null = null;

/** Walking speed in units per second (a brisk cartoon stroll). */
const WALK_SPEED = 1.75;
/** How long the colour wipe plays before the browser navigates. */
export const TRANSITION_MS = 1150;

function wrapAngle(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

export function startIntro() {
  const store = useStore.getState();
  if (store.phase !== 'loading') return;
  if (motion.reduced) {
    finishIntro();
    return;
  }
  store.setPhase('intro');
  runtime.cam.mode = 'intro';
  runtime.cam.intro = 0;
  introTl?.kill();
  introTl = gsap
    .timeline({ onComplete: finishIntro })
    .to(runtime.cam, { intro: 1, duration: 2.8, ease: 'power2.inOut' })
    .add(() => {
      runtime.char.action = 'wave';
    }, 1.5);
}

function finishIntro() {
  introTl?.kill();
  introTl = null;
  runtime.cam.intro = 1;
  runtime.cam.mode = 'overview';
  useStore.getState().setPhase('explore');
}

export function skipIntro() {
  if (useStore.getState().phase !== 'intro') return;
  finishIntro();
}

// QA: ?nav=off plays everything but stays on the page (resets instead of navigating).
const NAV_OFF = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('nav') === 'off';

function scheduleNavigation(room: ResolvedDestination, delay: number) {
  if (navTimer) window.clearTimeout(navTimer);
  navTimer = window.setTimeout(() => {
    navTimer = null;
    if (NAV_OFF) {
      console.info(`[navigation] ?nav=off: would open ${room.href}`);
      window.setTimeout(resetExperience, 1500);
      return;
    }
    const ok = navigateToRoom(room);
    if (!ok) {
      useStore.getState().showToast(`Sorry, “${room.name}” can't be opened right now.`);
      resetExperience();
    } else if (room.internal) {
      resetExperience();
    }
  }, delay);
}

export function selectRoom(id: string) {
  // A click during the intro shouldn't be lost: finish the reveal and go.
  if (useStore.getState().phase === 'intro') finishIntro();
  const store = useStore.getState();
  if (store.phase !== 'explore') return;
  const room = getRoom(id);
  const layout = getLayout(id);
  if (!room || !layout) return;
  if (!room.href) {
    store.showToast(`“${room.name}” isn't available right now.`);
    return;
  }

  store.setMenuOpen(false);
  store.setSelected(id);
  store.setHovered(id);
  store.setCommitted(false);
  store.setPhase('travel');
  sfx.select(room.index);

  if (motion.reduced) {
    store.setCommitted(true);
    store.setPhase('transition');
    scheduleNavigation(room, 600);
    return;
  }

  const { curve, length, preDoorDist, doorDist } = layout.route;
  const c = runtime.char;
  const tangent = curve.getTangentAt(0);
  const targetYaw = Math.atan2(tangent.x, tangent.z);
  const turn = Math.abs(wrapAngle(targetYaw - c.yaw));

  runtime.travel.layout = layout;
  runtime.travel.dist = 0;
  c.lookAt = layout.door.center.clone().setY(1.7);

  const toDoor = preDoorDist / WALK_SPEED + 0.45;
  const inside = (length - preDoorDist) / (WALK_SPEED * 0.9) + 0.55;
  const crossAt = ((doorDist - preDoorDist) / (length - preDoorDist)) * inside * 0.8;

  travelTl?.kill();
  travelTl = gsap
    .timeline()
    // 1. turn toward the route, shuffling the feet
    .add(() => {
      c.followPath = false;
      c.stepping = 1;
      c.yawTarget = targetYaw;
    })
    .to({}, { duration: 0.2 + (turn / Math.PI) * 0.5 })
    // 2. walk to the door, camera following
    .add(() => {
      c.stepping = 0;
      c.followPath = true;
      runtime.cam.mode = 'follow';
    })
    .to(runtime.travel, { dist: preDoorDist, duration: toDoor, ease: 'power1.inOut' })
    // 3. reach for the handle, door swings open on its hinge
    .add(() => {
      useStore.getState().setCommitted(true);
      c.action = 'interact';
    })
    .to(runtime.doors[id]!, { open: 1, duration: 0.8, ease: 'back.out(1.5)', onStart: () => sfx.door() }, '+=0.3')
    .add('through', '-=0.35')
    // 4. walk through, ease to a stop inside; the camera rises to frame the room
    .add(() => {
      runtime.cam.mode = 'enter';
      c.lookAt = null;
    }, 'through')
    .to(runtime.travel, { dist: length, duration: inside, ease: 'power1.inOut' }, 'through')
    .add(() => {
      runtime.rooms[id]!.sparkle = 1;
      sfx.sparkle();
    }, `through+=${crossAt.toFixed(2)}`)
    .to(runtime.rooms[id]!, { light: 1, duration: 1.0, ease: 'power2.out' }, `through+=${crossAt.toFixed(2)}`)
    // 5. a gentle push-in while the colour wash starts
    .to(runtime.cam, { push: 1, duration: 1.5, ease: 'power2.in' }, `through+=${Math.max(0, inside - 0.7).toFixed(2)}`)
    .add(() => {
      useStore.getState().setPhase('transition');
      scheduleNavigation(room, TRANSITION_MS);
    }, `through+=${(inside + 0.15).toFixed(2)}`);
}

/** Abort the walk and return to the lobby. Only possible before the door opens. */
export function cancelTravel() {
  const store = useStore.getState();
  if (store.phase !== 'travel' || store.committed) return;
  travelTl?.kill();
  const c = runtime.char;
  runtime.cam.mode = 'overview';
  c.lookAt = null;
  const back = runtime.travel.dist / WALK_SPEED + 0.35;
  travelTl = gsap
    .timeline({
      onComplete: () => {
        c.followPath = false;
        runtime.travel.layout = null;
        store.setSelected(null);
        store.setPhase('explore');
      },
    })
    .to(runtime.travel, { dist: 0, duration: back, ease: 'power1.inOut' })
    .add(() => {
      c.followPath = false;
      c.stepping = 1;
      c.yawTarget = 0;
    })
    .to({}, { duration: 0.45 })
    .add(() => {
      c.stepping = 0;
    });
}

/** Jump straight to the transition (the "Skip" button). */
export function skipTravel() {
  const store = useStore.getState();
  if (store.phase !== 'travel') return;
  const room = getRoom(store.selectedId);
  if (!room) return;
  travelTl?.kill();
  store.setCommitted(true);
  store.setPhase('transition');
  scheduleNavigation(room, Math.round(TRANSITION_MS * 0.8));
}

/** Back to a clean, explorable lobby (used after Back/Forward cache restores, or a failed navigation). */
export function resetExperience() {
  introTl?.kill();
  travelTl?.kill();
  introTl = travelTl = null;
  if (navTimer) window.clearTimeout(navTimer);
  navTimer = null;
  resetRuntime();
  const s = useStore.getState();
  s.setSelected(null);
  s.setHovered(null);
  s.setCommitted(false);
  s.setMenuOpen(false);
  if (s.phase !== 'loading') s.setPhase('explore');
}
