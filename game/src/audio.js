// All sound is synthesised with WebAudio. No audio files, nothing fetched.
export class AudioSys {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  // Create the context on first user gesture (browsers require it).
  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  // A tone with a frequency slide and a gain envelope.
  tone({ type = 'square', from = 440, to = 440, dur = 0.08, vol = 0.2, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(1, from), t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // A short burst of filtered noise (impacts, explosions).
  noise({ dur = 0.15, vol = 0.25, freq = 1200, delay = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() { this.tone({ type: 'square', from: 920, to: 420, dur: 0.06, vol: 0.10 }); }
  enemyDie() {
    this.tone({ type: 'sawtooth', from: 320, to: 55, dur: 0.16, vol: 0.18 });
    this.noise({ dur: 0.12, vol: 0.14, freq: 1600 });
  }
  splitterPop() { this.tone({ type: 'triangle', from: 520, to: 180, dur: 0.12, vol: 0.16 }); }
  playerHit() {
    this.tone({ type: 'sine', from: 130, to: 38, dur: 0.32, vol: 0.4 });
    this.noise({ dur: 0.25, vol: 0.25, freq: 900 });
  }
  dash() { this.noise({ dur: 0.1, vol: 0.12, freq: 3200 }); }
  powerup() {
    this.tone({ type: 'sine', from: 660, to: 660, dur: 0.09, vol: 0.2 });
    this.tone({ type: 'sine', from: 880, to: 880, dur: 0.09, vol: 0.2, delay: 0.08 });
    this.tone({ type: 'sine', from: 1320, to: 1320, dur: 0.14, vol: 0.2, delay: 0.16 });
  }
  waveClear() {
    this.tone({ type: 'sine', from: 523, to: 523, dur: 0.12, vol: 0.2 });
    this.tone({ type: 'sine', from: 784, to: 784, dur: 0.18, vol: 0.2, delay: 0.11 });
  }
  bossHit() { this.tone({ type: 'sawtooth', from: 200, to: 90, dur: 0.1, vol: 0.14 }); }
  gameOver() {
    [392, 311, 233, 175].forEach((f, i) =>
      this.tone({ type: 'triangle', from: f, to: f * 0.94, dur: 0.22, vol: 0.22, delay: i * 0.18 }));
  }
}
