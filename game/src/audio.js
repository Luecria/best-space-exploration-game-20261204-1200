export function createAudio() {
  let ctx, muted = false, engine, gain;
  const seen = new WeakSet();
  function unlock() {
    if (!ctx) { const AudioContext = window.AudioContext || window.webkitAudioContext; if (!AudioContext) return; ctx = new AudioContext(); engine = ctx.createOscillator(); gain = ctx.createGain(); engine.type = 'sawtooth'; engine.frequency.value = 43; gain.gain.value = 0; engine.connect(gain).connect(ctx.destination); engine.start(); }
    ctx.resume();
  }
  function tone(freq, duration = 0.15, delay = 0, type = 'sine', volume = 0.06) {
    if (!ctx || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(freq, t); g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(0.001, t + duration); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + duration);
  }
  return { unlock, get muted() { return muted; }, toggle() { muted = !muted; if (gain) gain.gain.value = 0; return muted; }, update(w) {
    if (gain) { gain.gain.setTargetAtTime(!muted && w.status === 'playing' && w.thrusting ? (w.boosting ? 0.035 : 0.018) : 0, ctx.currentTime, 0.08); engine.frequency.setTargetAtTime(w.boosting ? 73 : 43, ctx.currentTime, 0.08); }
    for (const event of w.events) {
      if (seen.has(event)) continue; seen.add(event);
      if (event.type === 'discovery') { const bright = event.id.startsWith('anomaly'); [bright ? 660 : 440, bright ? 880 : 554, bright ? 1320 : 660].forEach((f, i) => tone(f, 0.35, i * 0.11)); }
      if (event.type === 'hullHit') tone(65, 0.24, 0, 'triangle', 0.2);
      if (event.type === 'lowFuel' || event.type === 'lowHull') { tone(196); tone(147, 0.2, 0.2); }
      if (event.type === 'scanTick') tone(900, 0.035, 0, 'sine', 0.025);
      if (event.type === 'complete') [440, 554, 660, 880, 1108].forEach((f, i) => tone(f, 0.6, i * 0.14));
    }
  } };
}
