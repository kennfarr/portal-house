/**
 * Tiny procedural sound kit (Web Audio). No audio files, nothing to license.
 * Silent until the visitor turns sound on: the AudioContext is created inside
 * that click handler, so it is autoplay-safe.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = false;

function ensure(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return ctx;
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  const c = on ? ensure() : ctx;
  if (!c || !master) return;
  if (on && c.state === 'suspended') void c.resume();
  master.gain.cancelScheduledValues(c.currentTime);
  master.gain.setTargetAtTime(on ? 0.55 : 0, c.currentTime, 0.08);
}

function out(): { c: AudioContext; dest: GainNode } | null {
  if (!enabled || !ctx || !master) return null;
  return { c: ctx, dest: master };
}

/** A soft marimba-like pluck. */
function pluck(freq: number, when = 0, gain = 0.35, decay = 0.5) {
  const o = out();
  if (!o) return;
  const t = o.c.currentTime + when;
  const osc = o.c.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const over = o.c.createOscillator();
  over.type = 'sine';
  over.frequency.value = freq * 4;
  const g = o.c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  const g2 = o.c.createGain();
  g2.gain.setValueAtTime(gain * 0.25, t);
  g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
  osc.connect(g).connect(o.dest);
  over.connect(g2).connect(o.dest);
  osc.start(t);
  over.start(t);
  osc.stop(t + decay + 0.05);
  over.stop(t + 0.12);
}

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];

export const sfx = {
  hover(index: number) {
    pluck(SCALE[index % SCALE.length]!, 0, 0.22, 0.45);
  },
  select(index: number) {
    const base = SCALE[index % SCALE.length]!;
    pluck(base, 0, 0.3, 0.5);
    pluck(base * 1.5, 0.09, 0.25, 0.6);
  },
  step(side: 0 | 1) {
    const o = out();
    if (!o) return;
    const t = o.c.currentTime;
    const osc = o.c.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(side ? 130 : 118, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.07);
    const g = o.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    osc.connect(g).connect(o.dest);
    osc.start(t);
    osc.stop(t + 0.1);
  },
  door() {
    const o = out();
    if (!o) return;
    const t = o.c.currentTime;
    // a little "click-whoosh"
    pluck(1568, 0, 0.12, 0.08);
    const len = 0.5;
    const buf = o.c.createBuffer(1, Math.floor(o.c.sampleRate * len), o.c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = o.c.createBufferSource();
    src.buffer = buf;
    const f = o.c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(400, t);
    f.frequency.exponentialRampToValueAtTime(1800, t + len);
    const g = o.c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f).connect(g).connect(o.dest);
    src.start(t);
  },
  sparkle() {
    [1046.5, 1318.5, 1568, 2093].forEach((f, i) => pluck(f, i * 0.07, 0.14, 0.5));
  },
};
