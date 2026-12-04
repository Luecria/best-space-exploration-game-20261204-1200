export function createAudio() {
  let context, muted = false, hum, gain;
  function unlock() {
    try {
      const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!context && Audio) context = new Audio();
      if (context?.state === 'suspended') context.resume().catch(() => {});
    } catch { context = null; }
  }
  function tone(frequency, duration = 0.14, delay = 0, volume = 0.07) {
    if (!context || muted || context.state !== 'running') return;
    const oscillator = context.createOscillator(), envelope = context.createGain(), start = context.currentTime + delay;
    oscillator.frequency.setValueAtTime(frequency, start);
    envelope.gain.setValueAtTime(0, start); envelope.gain.linearRampToValueAtTime(volume, start + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + duration);
    oscillator.connect(envelope).connect(context.destination); oscillator.start(start); oscillator.stop(start + duration + 0.02);
  }
  return {
    unlock, get muted() { return muted; },
    toggle() { muted = !muted; if (gain) gain.gain.value = 0; },
    update(world) {
      if (context && !hum) {
        hum = context.createOscillator(); gain = context.createGain();
        hum.type = 'triangle'; hum.frequency.value = 48; gain.gain.value = 0;
        hum.connect(gain).connect(context.destination); hum.start();
      }
      if (gain) gain.gain.setTargetAtTime(!muted && world.status === 'playing' && world.thrusting ? 0.035 : 0, context.currentTime, 0.08);
      for (const event of world.events) {
        if (event === 'discovery') { tone(540); tone(810, 0.25, 0.1); tone(1080, 0.3, 0.2); }
        if (event === 'lowFuel') { tone(220); tone(180, 0.2, 0.2); }
        if (event === 'complete') [540, 675, 810, 1080].forEach((f, i) => tone(f, 0.5, i * 0.15));
      }
      if (world.scan.progress > 0 && world.tick % 24 === 0) tone(1200, 0.06, 0, 0.025);
    },
  };
}
