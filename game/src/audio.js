// Procedural sound with the Web Audio API: wind, surf, footsteps, chimes and a slow original tune. No audio files.

export function createAudio() {
  let ctx = null, master = null, wind = null, started = false;
  let muted = false;
  let musicTimer = 0;

  function ensure() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  function noiseBuffer(seconds) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function startAmbience() {
    if (!ctx || wind) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(3);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = ctx.createGain();
    g.gain.value = 0.08;
    src.connect(filter).connect(g).connect(master);
    src.start();
    wind = g;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g).connect(master);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  }

  const scale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];

  return {
    unlock() {
      ensure();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      if (!started) { started = true; startAmbience(); }
    },
    step(surface) {
      if (!ctx || muted) return;
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer(0.08);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = surface === 'sand' ? 900 : surface === 'road' ? 1400 : 700;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
      src.connect(f).connect(g).connect(master);
      src.start();
    },
    chime() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.18), i * 110)); },
    talk() { tone(440, 0.08, 'square', 0.05); },
    mount() { tone(180, 0.25, 'sawtooth', 0.08, 120); },
    hurt() { tone(160, 0.3, 'sawtooth', 0.12, -80); },
    toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; },
    updateMusic(dt, night) {
      if (!ctx || muted) return;
      musicTimer -= dt;
      if (musicTimer > 0) return;
      musicTimer = 1.6 + Math.random() * 1.4;
      const note = scale[Math.floor(Math.random() * scale.length)] * (night ? 0.5 : 1);
      tone(note, 2.2, 'sine', 0.06);
      if (Math.random() < 0.5) tone(note * 1.5, 2.4, 'triangle', 0.03);
    },
    setWeather(rain) { if (wind) wind.gain.value = rain ? 0.16 : 0.08; },
  };
}
