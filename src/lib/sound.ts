import { getState } from './store';

// Every sound is synthesised, so there are no audio files to load.
let ctx: AudioContext | undefined;
const ac = () => {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
};

/** A short wooden knock: filtered noise plus a low body tone. */
function knock(at: number, pitch: number, gain: number, len = 0.07) {
  const a = ac(), t = a.currentTime + at;
  const buf = a.createBuffer(1, a.sampleRate * len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 6;
  const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.value = pitch; f.Q.value = 1.4; g.gain.value = gain;
  src.connect(f).connect(g).connect(a.destination);
  src.start(t);
  tone(at, pitch / 6, gain * 0.5, len, 'sine');
}
function tone(at: number, hz: number, gain: number, len: number, type: OscillatorType = 'triangle') {
  const a = ac(), t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(a.destination);
  o.start(t); o.stop(t + len + 0.02);
}

const SOUNDS = {
  move: () => knock(0, 1500, 0.5),
  capture: () => { knock(0, 1100, 0.65); knock(0.045, 2300, 0.4); },
  check: () => { knock(0, 1500, 0.5); tone(0.03, 660, 0.06, 0.16); },
  wrong: () => { tone(0, 196, 0.09, 0.16); tone(0.09, 156, 0.09, 0.22); },
  snap: () => { knock(0, 3200, 0.8, 0.05); knock(0.05, 900, 0.7, 0.12); tone(0.05, 92, 0.2, 0.2, 'sine'); },
  win: () => [523, 659, 784, 1047].forEach((h, i) => tone(i * 0.075, h, 0.08, 0.32)),
  mate: () => { knock(0, 700, 0.9, 0.16); [392, 494, 587, 784].forEach((h, i) => tone(0.16 + i * 0.09, h, 0.08, 0.45)); },
};
export function play(name: keyof typeof SOUNDS) {
  if (!getState().settings.sound || typeof AudioContext === 'undefined') return;
  try { SOUNDS[name](); } catch { /* audio is optional */ }
}
export const moveSound = (san: string) => play(san.includes('#') ? 'mate' : san.includes('+') ? 'check' : san.includes('x') ? 'capture' : 'move');
