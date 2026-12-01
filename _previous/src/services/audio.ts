/**
 * Procedural sound design with the Web Audio API — no audio files, no licences.
 * Everything is silent until the user explicitly enables sound (autoplay-safe:
 * the AudioContext is only created inside the toggle's click handler).
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambience: { stop: () => void } | null = null;
let enabled = false;

function ensureContext(): AudioContext | null {
  if (ctx) return ctx;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  ctx = new Ctor();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return ctx;
}

function noiseBuffer(c: AudioContext, seconds: number): AudioBuffer {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startAmbience(c: AudioContext, out: AudioNode) {
  const bus = c.createGain();
  bus.gain.value = 0.22;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 0.7;
  bus.connect(filter).connect(out);

  const oscs: OscillatorNode[] = [];
  // A low, slowly-beating drone (A1 + fifth + octave), slightly detuned.
  for (const [freq, detune, gain] of [
    [55, -6, 0.5],
    [55, 7, 0.5],
    [82.4, 3, 0.22],
    [110, -4, 0.12],
  ] as const) {
    const o = c.createOscillator();
    o.type = 'sine';
    o.frequency.value = freq;
    o.detune.value = detune;
    const g = c.createGain();
    g.gain.value = gain;
    o.connect(g).connect(bus);
    o.start();
    oscs.push(o);
  }
  // Airy texture: filtered noise with a slow LFO on the filter.
  const noise = c.createBufferSource();
  noise.buffer = noiseBuffer(c, 4);
  noise.loop = true;
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 900;
  nf.Q.value = 0.6;
  const ng = c.createGain();
  ng.gain.value = 0.05;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.07;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 400;
  lfo.connect(lfoGain).connect(nf.frequency);
  noise.connect(nf).connect(ng).connect(out);
  noise.start();
  lfo.start();

  return {
    stop: () => {
      for (const o of oscs) o.stop();
      noise.stop();
      lfo.stop();
    },
  };
}

export async function setSoundEnabled(on: boolean): Promise<void> {
  enabled = on;
  const c = ensureContext();
  if (!c || !master) return;
  if (on) {
    if (c.state === 'suspended') await c.resume();
    if (!ambience) ambience = startAmbience(c, master);
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setTargetAtTime(0.9, c.currentTime, 0.4);
  } else {
    master.gain.cancelScheduledValues(c.currentTime);
    master.gain.setTargetAtTime(0, c.currentTime, 0.15);
  }
}

function envTone(freq: number, dur: number, gain: number, type: OscillatorType = 'sine', glideTo?: number) {
  if (!enabled || !ctx || !master) return;
  const t = ctx.currentTime;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.05);
}

/** Pitch per portal index so each destination has its own voice. */
const HOVER_NOTES = [659.25, 783.99, 587.33, 880, 523.25];

export function playHover(index: number) {
  const f = HOVER_NOTES[index % HOVER_NOTES.length] ?? 660;
  envTone(f, 0.35, 0.05, 'sine');
  envTone(f * 2, 0.2, 0.015, 'triangle');
}

export function playSelect() {
  envTone(220, 0.9, 0.08, 'sine', 330);
  envTone(440, 0.6, 0.03, 'triangle', 660);
}

/** Rising filtered-noise whoosh for the portal entry. */
export function playActivate(duration = 1.8) {
  if (!enabled || !ctx || !master) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, duration + 0.2);
  const f = ctx.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = 2.5;
  f.frequency.setValueAtTime(180, t);
  f.frequency.exponentialRampToValueAtTime(3200, t + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.28, t + duration * 0.85);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration + 0.15);
  src.connect(f).connect(g).connect(master);
  src.start(t);
  envTone(110, duration, 0.08, 'sine', 440);
}

/** Soft mechanical "footstep" tick. */
export function playStep() {
  envTone(140, 0.08, 0.025, 'triangle', 90);
}
