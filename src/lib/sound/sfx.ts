/*
 * Interface sounds, made in code (no audio files).
 *
 * How it works: the browser's Web Audio API runs a tiny synthesizer. Each sound is one or two
 * short tones: an oscillator (a pure wave at a given pitch) whose pitch may slide from one note
 * to another, shaped by a volume envelope (a near-instant rise, then a fade to silence) so it
 * never clicks. Everything goes through one quiet master volume.
 *
 * - tick:    a very short, soft click for ordinary links and buttons
 * - open:    a rising "pop" when a menu opens; close is the same sliding down
 * - monitor: a clean heart-monitor beep (the retina project)
 * - chirp:   two quick rising bird chirps (Beyond the Streak, HCGCC)
 * - balance: two soft notes, low then high, like scales settling (Mizan)
 *
 * Browsers only allow sound after the visitor has touched or clicked the page, so the
 * synthesizer is created on the first tap or click. Sound can be switched off with the speaker
 * button in the header; the choice is saved in localStorage ('sound').
 */

export type SoundName = 'tick' | 'open' | 'close' | 'monitor' | 'chirp' | 'balance';

const MASTER_VOLUME = 0.16;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let lastPlayed = 0;

export const soundOn = (): boolean => {
  try {
    return localStorage.getItem('sound') !== 'off';
  } catch {
    return true;
  }
};

export const setSoundOn = (on: boolean): void => {
  try {
    localStorage.setItem('sound', on ? 'on' : 'off');
  } catch {
    /* private browsing: the choice lasts for this page only */
  }
};

/** Creates (or wakes) the synthesizer. Call it from a tap or click. */
export const unlockSound = (): AudioContext | null => {
  if (!ctx) {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = MASTER_VOLUME;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

/** One tone: pitch slides from f0 to f1 over `dur` seconds, starting `at` seconds from now. */
const tone = (
  c: AudioContext,
  out: GainNode,
  f0: number,
  f1: number,
  at: number,
  dur: number,
  type: OscillatorType,
  peak: number,
  hold = 0,
): void => {
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const env = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  if (hold > 0) env.gain.setValueAtTime(peak, t + hold);
  env.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, hold + 0.02));
  osc.connect(env);
  env.connect(out);
  osc.start(t);
  osc.stop(t + Math.max(dur, hold + 0.02) + 0.02);
};

/** Plays a sound if sound is on and the page has been touched. Returns false if nothing played. */
export const play = (name: SoundName): boolean => {
  if (!soundOn() || !ctx || !master) return false;
  if (ctx.state === 'suspended') void ctx.resume(); // tones play the moment it wakes
  const now = performance.now();
  if (now - lastPlayed < 70) return false; // never stack two sounds from one action
  lastPlayed = now;
  const c = ctx;
  const m = master;
  switch (name) {
    case 'tick':
      tone(c, m, 2400, 1700, 0, 0.03, 'triangle', 0.35);
      break;
    case 'open':
      tone(c, m, 420, 840, 0, 0.09, 'sine', 0.6);
      break;
    case 'close':
      tone(c, m, 760, 380, 0, 0.09, 'sine', 0.45);
      break;
    case 'monitor':
      tone(c, m, 988, 988, 0, 0.13, 'sine', 0.5, 0.1);
      break;
    case 'chirp':
      tone(c, m, 2000, 3400, 0, 0.05, 'sine', 0.45);
      tone(c, m, 2300, 3900, 0.065, 0.055, 'sine', 0.45);
      break;
    case 'balance':
      tone(c, m, 523.25, 523.25, 0, 0.14, 'triangle', 0.5);
      tone(c, m, 783.99, 783.99, 0.07, 0.18, 'triangle', 0.45);
      break;
  }
  return true;
};

/** Which sound a link gets: each project has its own, everything else ticks. */
export const soundForLink = (a: HTMLAnchorElement): SoundName => {
  try {
    const url = new URL(a.href, location.href);
    if (url.origin === location.origin) {
      const m = /^\/(?:ar\/)?(retina|hcgcc|mizan)\/?$/.exec(url.pathname);
      if (m?.[1] === 'retina') return 'monitor';
      if (m?.[1] === 'hcgcc') return 'chirp';
      if (m?.[1] === 'mizan') return 'balance';
    }
  } catch {
    /* not a normal link */
  }
  return 'tick';
};
