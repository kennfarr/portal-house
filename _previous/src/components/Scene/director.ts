import gsap from 'gsap';
import { getPortal, navigateToPortal, RESOLVED_PORTALS } from '@/services/navigation';
import { playActivate, playHover, playSelect } from '@/services/audio';
import { useExperienceStore, type InputSource } from '@/state/useExperienceStore';
import { HOME_HEADING, resetRuntime, runtime } from './runtime';
import type { ResolvedPortal } from '@/types/portal';

/**
 * The scene director owns every cinematic timeline. UI and 3D components call
 * these functions; GSAP tweens the mutable `runtime`, and the render loop reads it.
 * Only one sequence can run at a time — selections are locked by `phase`.
 */

/** Cruising walk speed (units/s). Matched by the character's stride to avoid foot sliding. */
export const WALK_SPEED = 2.4;
/** How far in front of the portal threshold the character pauses before stepping in. */
const STAND_OFF = 1.7;
const INTRO_SEEN_KEY = 'meridian:intro-seen';

let sequence: gsap.core.Timeline | null = null;
let intro: gsap.core.Timeline | null = null;
let reducedMotion = false;

const store = () => useExperienceStore.getState();

export function setDirectorReducedMotion(value: boolean) {
  reducedMotion = value;
}

function killAll() {
  sequence?.kill();
  sequence = null;
  intro?.kill();
  intro = null;
}

/** Shortest signed angle from a to b. */
function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Adds a natural walk from the character's current position to (tx, tz):
 * accelerate → cruise → decelerate, with speeds matched so velocity is continuous.
 * Returns the duration added.
 */
function addWalk(
  tl: gsap.core.Timeline,
  at: number,
  from: { x: number; z: number },
  tx: number,
  tz: number,
  speed = WALK_SPEED,
  stop = true,
) {
  const c = runtime.character;
  const dx = tx - from.x;
  const dz = tz - from.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.01) return 0;
  const ux = dx / dist;
  const uz = dz / dist;
  const accel = Math.min(0.9, dist * 0.25);
  const decel = stop ? Math.min(1.0, dist * 0.3) : 0;
  const cruise = Math.max(0, dist - accel - decel);
  const walker = { s: 0 };
  const apply = () => {
    c.x = from.x + ux * walker.s;
    c.z = from.z + uz * walker.s;
  };
  // Quadratic ease-in over distance d reaches speed v when duration = 2d/v.
  const tAccel = (2 * accel) / speed;
  const tCruise = cruise / speed;
  const tDecel = (2 * decel) / speed;
  tl.to(walker, { s: accel, duration: tAccel, ease: 'power1.in', onUpdate: apply }, at);
  tl.to(walker, { s: accel + cruise, duration: tCruise, ease: 'none', onUpdate: apply }, at + tAccel);
  if (decel > 0) tl.to(walker, { s: dist, duration: tDecel, ease: 'power1.out', onUpdate: apply }, at + tAccel + tCruise);
  return tAccel + tCruise + tDecel;
}

/* ───────────────────────────── Intro ───────────────────────────── */

export function playIntro() {
  killAll();
  let seen = false;
  try {
    seen = sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* storage unavailable — play the full intro */
  }

  if (reducedMotion) {
    resetRuntime(true);
    store().setPhase('ready');
    return;
  }

  const speed = seen ? 2.6 : 1; // returning visitors get a brisk version
  store().setPhase('intro');
  intro = gsap.timeline({
    onComplete: () => {
      intro = null;
      if (store().phase === 'intro') store().setPhase('ready');
    },
  });
  intro.timeScale(speed);
  intro.to(runtime.world, { reveal: 1, duration: 2.6, ease: 'power2.inOut' }, 0.15);
  intro.to(runtime.camera, { intro: 0, duration: 3.6, ease: 'power3.inOut' }, 0);
  intro.fromTo(runtime.world, { pulse: 0 }, { pulse: 1, duration: 1.6, ease: 'power2.out' }, 1.2);
  runtime.portals.forEach((p, i) => {
    intro!.to(p, { reveal: 1, duration: 1.6, ease: 'power2.out' }, 1.0 + i * 0.32);
  });
}

/** Jump straight to the interactive state. Safe to call at any time during the intro. */
export function skipIntro() {
  if (intro) intro.progress(1);
}

/* ───────────────────────────── Hover ───────────────────────────── */

export function hoverPortal(id: string | null, source: InputSource = 'pointer') {
  const s = store();
  if (s.phase !== 'ready' && s.phase !== 'intro') return;
  if (s.hoveredId === id) return;
  s.setHovered(id, source);
  const p = getPortal(id);
  if (p) playHover(p.index);
}

export function cycleHover(direction: 1 | -1) {
  const s = store();
  const list = RESOLVED_PORTALS;
  if (!list.length) return;
  const current = list.findIndex((p) => p.id === s.hoveredId);
  const next = current < 0 ? (direction > 0 ? 0 : list.length - 1) : (current + direction + list.length) % list.length;
  hoverPortal(list[next]!.id, 'keyboard');
}

/* ─────────────────────────── Selection ─────────────────────────── */

export function selectPortal(id: string, source: InputSource = 'pointer'): boolean {
  if (store().phase === 'intro') skipIntro();
  const s = store();
  if (s.phase !== 'ready') return false; // locked: a sequence is already running

  const portal = getPortal(id);
  if (!portal) return false;
  if (!portal.href) {
    s.setNavigationError(`${portal.name} is unavailable: its destination is not configured correctly.`);
    return false;
  }

  s.setNavigationError(null);
  s.setMenuOpen(false);
  s.setHovered(id, source);
  s.setSelected(id);
  s.setPhase('transition');
  playSelect();

  sequence?.kill();
  sequence = reducedMotion ? buildReducedSequence(portal) : buildCinematicSequence(portal);
  return true;
}

function finishNavigation(portal: ResolvedPortal) {
  store().setPhase('navigating');
  const ok = navigateToPortal(portal);
  if (!ok) {
    store().setNavigationError(`Couldn't open ${portal.name}. Please try again or use the destination list.`);
    recoverToIdle();
  } else if (portal.destination.type === 'internal') {
    // Internal routes unmount the scene; nothing else to do.
  }
}

function buildReducedSequence(portal: ResolvedPortal) {
  const i = portal.index;
  const tl = gsap.timeline();
  runtime.portals.forEach((p, j) => {
    if (j !== i) tl.to(p, { dim: 1, duration: 0.3 }, 0);
  });
  tl.to(runtime.portals[i]!, { activate: 1, duration: 0.35, ease: 'power1.out' }, 0);
  tl.call(() => store().setPhase('committed'), [], 0.05);
  tl.call(() => store().setOverlayActive(true), [], 0.25);
  tl.call(() => finishNavigation(portal), [], 0.8);
  return tl;
}

function buildCinematicSequence(portal: ResolvedPortal) {
  const i = portal.index;
  const pr = runtime.portals[i]!;
  const c = runtime.character;
  const cam = runtime.camera;
  const [px, , pz] = portal.position;
  const [nx, nz] = portal.normal;

  // Stand point in front of the threshold, then a point just past the surface.
  const sx = px + nx * STAND_OFF * portal.scale;
  const sz = pz + nz * STAND_OFF * portal.scale;
  const ex = px - nx * 0.6;
  const ez = pz - nz * 0.6;

  const dx = sx - c.x;
  const dz = sz - c.z;
  const len = Math.hypot(dx, dz) || 1;
  cam.dirX = dx / len;
  cam.dirZ = dz / len;
  cam.portalIndex = i;

  const targetHeading = Math.atan2(dx, dz);
  const turn = angleDelta(c.heading, targetHeading);
  const turnDuration = 0.35 + Math.abs(turn) * 0.22;

  const tl = gsap.timeline();

  // 1 · Acknowledge: dim the others, wake the chosen portal, pulse the floor.
  runtime.portals.forEach((p, j) => {
    if (j !== i) tl.to(p, { dim: 1, duration: 0.9, ease: 'power2.out' }, 0);
  });
  tl.to(pr, { activate: 0.3, duration: 0.8, ease: 'power2.out' }, 0);
  tl.fromTo(runtime.world, { pulse: 0 }, { pulse: 1, duration: 1.2, ease: 'power2.out' }, 0);

  // 2 · Turn toward the destination; the walk starts while the turn finishes.
  tl.to(c, { heading: c.heading + turn, duration: turnDuration, ease: 'power2.inOut' }, 0);

  // 3 · Camera eases into a third-person follow.
  tl.to(cam, { follow: 1, duration: 1.8, ease: 'power2.inOut' }, 0.1);

  // 4 · Walk to the stand point.
  const walkStart = turnDuration * 0.55;
  const walkDuration = addWalk(tl, walkStart, { x: c.x, z: c.z }, sx, sz);
  const arrive = walkStart + walkDuration;
  tl.to(pr, { activate: 0.55, duration: walkDuration, ease: 'power1.in' }, walkStart);
  tl.to(runtime.world, { energy: 0.5, duration: walkDuration, ease: 'power1.in' }, walkStart);

  // Point of no return, shortly before arrival.
  tl.call(() => store().setPhase('committed'), [], Math.max(walkStart, arrive - 0.4));

  // 5 · Activation: surge, particles converge, the character steps into the light.
  tl.call(() => playActivate(2.0), [], arrive - 0.3);
  tl.to(pr, { activate: 1, duration: 1.2, ease: 'power2.in' }, arrive - 0.3);
  tl.to(pr, { converge: 1, duration: 1.4, ease: 'power2.inOut' }, arrive - 0.4);
  tl.to(runtime.world, { energy: 1, duration: 1.2, ease: 'power2.in' }, arrive - 0.2);

  const entryStart = arrive + 0.15;
  // Continue the motion through the threshold at a gentle pace (no stop).
  const entryDur = addWalk(tl, entryStart, { x: sx, z: sz }, ex, ez, 1.6, false);
  tl.to(c, { charge: 1, duration: entryDur * 0.8, ease: 'power2.in' }, entryStart);
  tl.to(c, { presence: 0, duration: entryDur * 0.6, ease: 'power2.in' }, entryStart + entryDur * 0.4);

  // 6 · Camera pushes toward and through the portal with a gentle FOV warp.
  tl.to(cam, { push: 1, duration: 2.1, ease: 'power2.inOut' }, arrive - 0.1);
  tl.to(cam, { fovKick: 16, duration: 1.4, ease: 'power3.in' }, arrive + 0.6);

  // 7 · Radial overlay in the portal's colour, then the real redirect.
  const overlayAt = arrive + 1.45;
  tl.call(() => store().setOverlayActive(true), [], overlayAt);
  tl.call(() => finishNavigation(portal), [], overlayAt + 0.65);

  return tl;
}

/* ──────────────────────── Cancel / recover ──────────────────────── */

/** Walk back to the centre. Only allowed before the point of no return. */
export function cancelTransition(): boolean {
  if (store().phase !== 'transition') return false;
  sequence?.kill();
  store().setPhase('returning');
  sequence = buildReturnSequence();
  return true;
}

function buildReturnSequence() {
  const c = runtime.character;
  const tl = gsap.timeline({
    onComplete: () => {
      sequence = null;
      runtime.camera.portalIndex = -1;
      store().setSelected(null);
      store().setHovered(null);
      store().setPhase('ready');
    },
  });

  runtime.portals.forEach((p) => tl.to(p, { dim: 0, activate: 0, converge: 0, duration: 0.8, ease: 'power2.out' }, 0));
  tl.to(runtime.world, { energy: 0, duration: 0.8 }, 0);
  tl.to(runtime.camera, { follow: 0, push: 0, fovKick: 0, duration: 1.6, ease: 'power2.inOut' }, 0.2);

  const dist = Math.hypot(c.x, c.z);
  let t = 0;
  if (dist > 0.05) {
    const back = Math.atan2(-c.x, -c.z);
    const turn = angleDelta(c.heading, back);
    const turnDur = 0.3 + Math.abs(turn) * 0.2;
    tl.to(c, { heading: c.heading + turn, duration: turnDur, ease: 'power2.inOut' }, 0);
    // Direction for the camera follow while walking home.
    runtime.camera.dirX = -c.x / dist;
    runtime.camera.dirZ = -c.z / dist;
    t = turnDur * 0.6;
    t += addWalk(tl, t, { x: c.x, z: c.z }, 0, 0, WALK_SPEED * 0.9);
  }
  // Face Room 01 again from wherever the heading ended up.
  const headingAtEnd = dist > 0.05 ? c.heading + angleDelta(c.heading, Math.atan2(-c.x, -c.z)) : c.heading;
  const finalTurn = angleDelta(headingAtEnd, HOME_HEADING);
  tl.to(c, { heading: `+=${finalTurn}`, duration: 0.4 + Math.abs(finalTurn) * 0.2, ease: 'power2.inOut' }, t);
  tl.to(c, { presence: 1, charge: 0, duration: 0.3 }, 0);
  return tl;
}

/** Fade the overlay and return to idle after a failed navigation. */
function recoverToIdle() {
  killAll();
  window.setTimeout(() => {
    resetRuntime(true);
    const s = store();
    s.setOverlayActive(false);
    s.setSelected(null);
    s.setHovered(null);
    s.setPhase('ready');
  }, 400);
}

/**
 * Hard reset — used when the page is restored from the back/forward cache
 * after a redirect, so the visitor never returns to a frozen, fully-covered scene.
 */
export function resetExperience() {
  killAll();
  resetRuntime(true);
  const s = store();
  s.setOverlayActive(false);
  s.setSelected(null);
  s.setHovered(null);
  s.setMenuOpen(false);
  s.setPhase('ready');
}

/** Called when the scene unmounts (e.g. internal route change). */
export function disposeDirector() {
  killAll();
  resetRuntime(false);
  const s = store();
  s.setOverlayActive(false);
  s.setSelected(null);
  s.setHovered(null);
  s.setPhase('loading');
}
