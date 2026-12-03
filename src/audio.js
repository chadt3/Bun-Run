// Squishy sound effects made with Web Audio, so there are no sound files to load.
// iPhone note: the ring/silent switch mutes these (speech still plays).

let ctx = null;
let master = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

/** Call from any user tap. iOS only lets audio start after a gesture. */
export function unlockAudio() {
  const c = ensure();
  if (c && c.state !== 'running') c.resume().catch(() => {});
  if (c) {
    // A silent blip fully unlocks older iOS versions.
    const b = c.createBuffer(1, 1, 22050);
    const s = c.createBufferSource();
    s.buffer = b;
    s.connect(master);
    s.start(0);
  }
}

export function installAudioUnlock() {
  const once = () => unlockAudio();
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(ev, once, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
}

function tone({ type = 'sine', from, to, dur = 0.2, vol = 0.4, delay = 0, vibrato = 0 }) {
  const c = ensure();
  if (!c || c.state !== 'running') return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t0 + dur);
  if (vibrato) {
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 18;
    lg.gain.value = vibrato;
    lfo.connect(lg).connect(osc.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.15, vol = 0.3, freq = 900, delay = 0 }) {
  const c = ensure();
  if (!c || c.state !== 'running') return;
  const t0 = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(master);
  src.start(t0);
}

export const sfx = {
  jump: () => tone({ type: 'triangle', from: 260, to: 520, dur: 0.16, vol: 0.25 }),
  land: () => noise({ dur: 0.07, vol: 0.18, freq: 500 }),
  boing: () => tone({ type: 'sine', from: 180, to: 620, dur: 0.35, vol: 0.45, vibrato: 30 }),
  sproing: (power = 1) => tone({ type: 'sine', from: 140, to: 700 + 300 * power, dur: 0.42, vol: 0.45, vibrato: 45 }),
  splat: () => {
    noise({ dur: 0.18, vol: 0.4, freq: 700 });
    tone({ type: 'sine', from: 300, to: 90, dur: 0.2, vol: 0.25 });
  },
  pop: () => tone({ type: 'square', from: 900, to: 300, dur: 0.08, vol: 0.15 }),
  tick: () => tone({ type: 'triangle', from: 700, to: 650, dur: 0.05, vol: 0.12 }),
  giggle: () => {
    for (let i = 0; i < 4; i++) tone({ type: 'triangle', from: 600 + i * 60, to: 480 + i * 60, dur: 0.08, vol: 0.18, delay: i * 0.09 });
  },
  oops: () => {
    tone({ type: 'triangle', from: 440, to: 400, dur: 0.18, vol: 0.25 });
    tone({ type: 'triangle', from: 380, to: 330, dur: 0.25, vol: 0.25, delay: 0.18 });
  },
  cheer: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone({ type: 'triangle', from: f, to: f * 1.01, dur: 0.18, vol: 0.3, delay: i * 0.1 }));
  },
  powerUp: () => tone({ type: 'square', from: 400, to: 900, dur: 0.12, vol: 0.1 }),
  door: () => tone({ type: 'sawtooth', from: 120, to: 60, dur: 0.4, vol: 0.12 }),
};
