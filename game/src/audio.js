// audio.js — synthesized sound: engine hum, wind rush and ring chimes.
// No audio files; everything is WebAudio oscillators and filtered noise.

export function makeAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx || typeof window === 'undefined' || !window.AudioContext) return;
    try {
      ctx = new window.AudioContext();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 72;
      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 420;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0.0;
      engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();

      const noiseLength = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < noiseLength; i++) data[i] = Math.random() * 2 - 1;
      const wind = ctx.createBufferSource();
      wind.buffer = buffer;
      wind.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 900;
      windGain = ctx.createGain();
      windGain.gain.value = 0.0;
      wind.connect(windFilter).connect(windGain).connect(ctx.destination);
      wind.start();
    } catch (err) {
      ctx = null;
    }
  }

  function tone(freq, dur, type, gainValue, delay) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(gainValue, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    update(flight, flying) {
      if (!ctx) return;
      const target = muted || !flying ? 0 : 0.028 + flight.throttle * 0.05;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(
        58 + flight.throttle * 74 + flight.speed * 0.12, ctx.currentTime, 0.12);
      const windTarget = muted || !flying ? 0 : Math.min(0.05, flight.speed / 3200);
      windGain.gain.setTargetAtTime(windTarget, ctx.currentTime, 0.2);
    },
    event(name) {
      if (!ctx || muted) return;
      if (name === 'ring') { tone(880, 0.35, 'sine', 0.12); tone(1320, 0.4, 'sine', 0.08, 0.07); }
      else if (name === 'ring-centre') {
        tone(880, 0.3, 'sine', 0.12); tone(1174, 0.35, 'sine', 0.1, 0.07);
        tone(1568, 0.5, 'sine', 0.1, 0.14);
      } else if (name === 'miss') tone(220, 0.4, 'triangle', 0.1);
      else if (name === 'cargo') tone(520, 0.5, 'sine', 0.09);
      else if (name === 'bounce') tone(90, 0.35, 'square', 0.12);
      else if (name === 'land') {
        tone(659, 0.4, 'sine', 0.11); tone(880, 0.45, 'sine', 0.11, 0.12);
        tone(1046, 0.7, 'sine', 0.11, 0.24);
      } else if (name === 'crash') tone(64, 0.9, 'square', 0.16);
    },
  };
}
