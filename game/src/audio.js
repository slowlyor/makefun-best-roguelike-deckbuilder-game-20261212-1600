// Tiny WebAudio sound effects: oscillators only, no audio files.
// Everything is created lazily on the first user gesture.

let context = null;
let muted = false;

function ensureContext() {
  if (!context) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    context = new AC();
  }
  if (context.state === "suspended") context.resume();
  return context;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type || "sine";
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain || 0.08, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export const sfx = {
  cardPlay() { tone(520, 0.12, "triangle", 0.06, 760); },
  hit() { tone(160, 0.16, "sawtooth", 0.09, 70); },
  block() { tone(300, 0.14, "square", 0.045, 220); },
  hurt() { tone(220, 0.2, "sawtooth", 0.08, 110); },
  poison() { tone(700, 0.18, "sine", 0.05, 380); },
  draw() { tone(880, 0.07, "sine", 0.035, 990); },
  coin() { tone(1180, 0.09, "square", 0.04); setTimeout(() => tone(1560, 0.14, "square", 0.04), 70); },
  reward() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, "triangle", 0.06), i * 90)); },
  death() { tone(320, 0.5, "sawtooth", 0.07, 60); },
  turn() { tone(440, 0.1, "triangle", 0.05, 440); },
  click() { tone(660, 0.05, "sine", 0.03); },
};
