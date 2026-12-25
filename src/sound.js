// Tous les sons sont synthétisés. La fusion est claire ; la séparation reste mate.
export function createSound(cfg) {
  let ctx, out, noise, hum, humGain, count = 0;
  const scale = [0, 2, 4, 7, 9, 7, 4, 2];

  function unlock() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC({ latencyHint: 'interactive' });
      out = ctx.createGain(); out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      hum = [1, 1.503].map(r => { const o = ctx.createOscillator(); o.ratio = r; return o; });
      humGain = ctx.createGain(); humGain.gain.value = 0; humGain.connect(out);
      hum.forEach(o => { o.connect(humGain); o.start(); });
    }
    out.gain.value = cfg.volume;
    if (ctx.state !== 'running') return ctx.resume().catch(() => {});
  }

  function burst(at, type, freq, q, gain, dur) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(gain, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    s.connect(f).connect(g).connect(out); s.start(at, Math.random() * 0.1); s.stop(at + dur);
  }
  function tone(at, freq, end, gain, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(freq, at); o.frequency.exponentialRampToValueAtTime(end, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02);
  }
  const ready = () => ctx && ctx.state === 'running' && cfg.volume > 0;

  return {
    unlock,
    contact() {
      if (!ready()) return;
      const t = ctx.currentTime;
      burst(t, 'bandpass', 2600, 2, 0.1, 0.018); tone(t, 1900, 1850, 0.018, 0.09);
    },
    // force : 0 pour une pose délicate, 1 pour une pose franche.
    lock(force = 0.5) {
      if (!ready()) return;
      const t = ctx.currentTime, n = 2 ** (scale[count++ % scale.length] / 12);
      const k = 0.25 + 1.2 * force, chant = 0.6 + 0.6 * force;
      burst(t, 'bandpass', 2300 + 1900 * force, 1.4, 0.7 * k, 0.012);
      burst(t + 0.013, 'bandpass', 1500, 2, 0.6 * k, 0.026);
      tone(t, 170, 85, 0.5 * k, 0.085);
      tone(t + 0.013, 784 * n, 783 * n, 0.09 * chant, 0.9);
      tone(t + 0.013, 784 * 2.76 * n, 784 * 2.755 * n, 0.07 * force, 0.55);
      tone(t + 0.013, 784 * 5.4 * n, 784 * 5.39 * n, 0.024 * force, 0.28);
    },
    validate() {
      if (!ready()) return;
      const t = ctx.currentTime;
      burst(t, 'bandpass', 2200, 1.6, 0.3, 0.014); tone(t, 150, 80, 0.35, 0.1);
      [523, 784, 1175].forEach((f, i) => tone(t + 0.05 + i * 0.07, f, f * 0.999, 0.07, 0.9));
    },
    dock() {
      if (!ready()) return;
      const t = ctx.currentTime;
      burst(t, 'lowpass', 240, 0.7, 0.5, 0.09); tone(t, 95, 70, 0.18, 0.08);
    },
    release() {
      if (!ready()) return;
      burst(ctx.currentTime, 'lowpass', 320, 0.7, 0.4, 0.11);
    },
    tension(v) {
      if (!ctx) return;
      const t = ctx.currentTime;
      humGain.gain.setTargetAtTime(v * v * 0.022, t, v ? 0.05 : 0.012);
      hum.forEach(o => o.frequency.setTargetAtTime((196 + 98 * v) * o.ratio, t, 0.04));
    },
  };
}
