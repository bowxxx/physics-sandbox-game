// TUMBLEWORKS — synthesized sound effects.
// One clear job: every sound the game makes, built with WebAudio oscillators
// and filtered noise. No audio files, no network: the game is silent until the
// player first clicks (browsers require a gesture), then it stays in memory.

export function createSoundEngine() {
  return {
    ctx: null,
    enabled: true,
    master: null,
    lastThud: 0,
  };
}

/** Create the AudioContext on the first user gesture; safe to call twice. */
export function unlockAudio(engine) {
  if (engine.ctx) {
    if (engine.ctx.state === 'suspended') engine.ctx.resume().catch(() => {});
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    engine.ctx = new Ctx();
    engine.master = engine.ctx.createGain();
    engine.master.gain.value = 0.35;
    engine.master.connect(engine.ctx.destination);
  } catch (err) {
    engine.ctx = null; // headless or blocked: the game plays on silently
  }
}

function noiseBuffer(ctx, seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function playNoise(engine, { duration, filterFreq, volume, sweepTo }) {
  if (!engine.ctx || !engine.enabled) return;
  const ctx = engine.ctx;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, duration);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, ctx.currentTime);
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, ctx.currentTime + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(engine.master);
  src.start();
  src.stop(ctx.currentTime + duration);
}

function playTone(engine, { freq, freqEnd, duration, type, volume }) {
  if (!engine.ctx || !engine.enabled) return;
  const ctx = engine.ctx;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, ctx.currentTime + duration);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(engine.master);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

/** A dull wooden thud, scaled by impact strength; throttled so chaos stays quiet. */
export function playThud(engine, strength) {
  const now = performance.now();
  if (now - engine.lastThud < 70) return;
  engine.lastThud = now;
  playNoise(engine, {
    duration: 0.12, filterFreq: 320 + strength * 40, volume: Math.min(0.5, 0.12 + strength * 0.03),
  });
  playTone(engine, { freq: 120, freqEnd: 55, duration: 0.1, type: 'sine', volume: 0.25 });
}

/** A short pop when a part is placed or a ball is spawned. */
export function playPop(engine) {
  playTone(engine, { freq: 520, freqEnd: 880, duration: 0.09, type: 'triangle', volume: 0.22 });
}

/** A deep boom for bombs, with a low rumble underneath. */
export function playBoom(engine) {
  playNoise(engine, { duration: 0.7, filterFreq: 900, sweepTo: 90, volume: 0.8 });
  playTone(engine, { freq: 90, freqEnd: 30, duration: 0.6, type: 'sine', volume: 0.6 });
}

/** A bright two-note chime when a star is collected. */
export function playChime(engine) {
  playTone(engine, { freq: 880, duration: 0.16, type: 'sine', volume: 0.3 });
  setTimeout(() => playTone(engine, { freq: 1318, duration: 0.24, type: 'sine', volume: 0.28 }), 90);
}

/** A rising arpeggio when a level is completed. */
export function playWinFanfare(engine) {
  [523, 659, 784, 1046].forEach((freq, i) => {
    setTimeout(() => playTone(engine, { freq, duration: 0.22, type: 'triangle', volume: 0.3 }), i * 110);
  });
}

/** A soft click for toolbar buttons. */
export function playClick(engine) {
  playTone(engine, { freq: 700, duration: 0.05, type: 'square', volume: 0.12 });
}

/** A breathy whoosh while a rocket fires. */
export function playWhoosh(engine) {
  playNoise(engine, { duration: 0.35, filterFreq: 2400, sweepTo: 500, volume: 0.16 });
}
