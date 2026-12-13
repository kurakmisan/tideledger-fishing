// audio.js — original synthesized WebAudio: cast whoosh, splash, bite plip,
// reel clicks, catch chime, coin clink, line snap. No audio files.
let ctx = null, muted = false;
export function setMuted(v){ muted = v; }
function ac(){
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0){
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, gain = 0.1, freq = 900, delay = 0){
  if (muted) return; const c = ac(); if (!c) return;
  const t = c.currentTime + delay;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start(t);
}
export const sfx = {
  cast(){ noise(0.35, 0.08, 1400); },
  splash(){ noise(0.25, 0.14, 700); tone(320, 0.18, 'sine', 0.06, 140); },
  nibble(){ tone(880, 0.07, 'sine', 0.05); },
  bite(){ tone(1320, 0.12, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.09); },
  reel(){ tone(2100, 0.03, 'square', 0.02); },
  surge(){ noise(0.3, 0.06, 500); },
  snap(){ tone(2400, 0.08, 'sawtooth', 0.1, 300); noise(0.15, 0.1, 2400); },
  escape(){ tone(520, 0.3, 'sine', 0.08, 220); noise(0.3, 0.08, 600); },
  catchFish(rarity = 0){
    [523, 659, 784, 1047].slice(0, 3 + Math.min(1, rarity))
      .forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, null, i * 0.09));
    noise(0.4, 0.1, 800);
  },
  coin(){ tone(1568, 0.09, 'square', 0.05); tone(2093, 0.14, 'square', 0.05, null, 0.07); },
  buy(){ tone(784, 0.1, 'triangle', 0.09); tone(1175, 0.16, 'triangle', 0.09, null, 0.08); },
  denied(){ tone(196, 0.18, 'square', 0.06); },
  fanfare(){ [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.12)); },
};
