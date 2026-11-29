// Silat Street — synthesized WebAudio sound effects. No audio files.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.crowdStarted = false;
  }

  ensure() {
    if (this.muted) return null;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      g.gain.setValueAtTime(vol || 0.2, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* audio is decoration, never fatal */ }
  }

  noise(dur, filterFreq, vol) {
    const ctx = this.ensure();
    if (!ctx) return;
    try {
      const t = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = filterFreq || 800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(vol || 0.25, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(ctx.destination);
      src.start(t);
    } catch { /* ignore */ }
  }

  punch() { this.tone(140, 0.1, 'triangle', 0.35, 55); this.noise(0.08, 500, 0.2); }
  kick() { this.noise(0.16, 1200, 0.3); this.tone(100, 0.14, 'sine', 0.3, 45); }
  block() { this.tone(620, 0.09, 'square', 0.12, 520); this.tone(930, 0.07, 'square', 0.08, 880); }
  special() { this.noise(0.35, 2400, 0.35); this.tone(220, 0.3, 'sawtooth', 0.16, 880); }
  ko() { this.tone(70, 0.7, 'sine', 0.5, 28); this.noise(0.5, 300, 0.4); }
  click() { this.tone(880, 0.05, 'square', 0.08); }
  round() { this.tone(523, 0.12, 'square', 0.14); this.tone(784, 0.2, 'square', 0.14); }
  jump() { this.tone(300, 0.08, 'sine', 0.08, 520); }

  // Quiet crowd murmur loop (filtered noise, very low gain).
  startCrowd() {
    const ctx = this.ensure();
    if (!ctx || this.crowdStarted) return;
    try {
      this.crowdStarted = true;
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.05;
      src.connect(f).connect(g).connect(ctx.destination);
      src.start();
    } catch { /* ignore */ }
  }
}
