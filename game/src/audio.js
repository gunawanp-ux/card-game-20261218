// audio.js — every sound is synthesized with WebAudio oscillators.
// No audio files, no network: a plucked string for cards, a low thump
// for damage, a small harp figure for victory.

let ctx = null;
let muted = false;

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, { type = "sine", dur = 0.18, gain = 0.16, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const SUIT_NOTES = { ember: 392, tide: 330, grove: 294, storm: 494 };

export const sfx = {
  deal()    { tone(660, { type: "triangle", dur: 0.09, gain: 0.07, slide: -240 }); },
  play(suit, resonance) {
    const base = SUIT_NOTES[suit] ?? 392;
    tone(base, { type: "triangle", dur: 0.22, gain: 0.18 });
    tone(base * 1.5, { type: "sine", dur: 0.26, gain: 0.1, delay: 0.05 });
    if (resonance) tone(base * 2, { type: "sine", dur: 0.34, gain: 0.14, delay: 0.1 });
  },
  damage(big) {
    tone(big ? 90 : 130, { type: "sawtooth", dur: 0.24, gain: 0.2, slide: -60 });
    tone(220, { type: "square", dur: 0.1, gain: 0.06, slide: -140 });
  },
  shield()  { tone(520, { type: "sine", dur: 0.2, gain: 0.12, slide: 160 }); },
  heal()    { [523, 659, 784].forEach((f, i) => tone(f, { type: "sine", dur: 0.24, gain: 0.1, delay: i * 0.07 })); },
  draw()    { tone(880, { type: "triangle", dur: 0.1, gain: 0.08, slide: 220 }); },
  flow()    { [440, 554, 659, 880].forEach((f, i) => tone(f, { type: "triangle", dur: 0.18, gain: 0.1, delay: i * 0.05 })); },
  turn()    { tone(440, { type: "triangle", dur: 0.14, gain: 0.1 }); tone(587, { type: "triangle", dur: 0.18, gain: 0.1, delay: 0.09 }); },
  denied()  { tone(160, { type: "square", dur: 0.14, gain: 0.08, slide: -40 }); },
  win()     { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, { type: "triangle", dur: 0.42, gain: 0.16, delay: i * 0.13 })); },
  lose()    { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: "triangle", dur: 0.45, gain: 0.15, delay: i * 0.17 })); },
};
