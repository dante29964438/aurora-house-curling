// Generated arena sound: stone rumble, granite clack, brush whoosh, crowd swell.
// No audio files — everything is synthesized, so the game stays fully offline.
export class ArenaAudio {
  constructor() { this.ctx = null; this.enabled = true; this.rumbleGain = null; this.brushGain = null; }
  ensure() {
    if (this.ctx || !this.enabled) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    const noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const data = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) { const white = Math.random() * 2 - 1; last = (last + 0.04 * white) / 1.04; data[i] = last * 3.2; }
    this.noiseBuffer = noise;
    const makeLoop = (freq, type) => {
      const src = this.ctx.createBufferSource(); src.buffer = noise; src.loop = true;
      const filter = this.ctx.createBiquadFilter(); filter.type = type; filter.frequency.value = freq;
      const gain = this.ctx.createGain(); gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.ctx.destination); src.start();
      return gain;
    };
    this.rumbleGain = makeLoop(180, 'lowpass');
    this.brushGain = makeLoop(2600, 'bandpass');
  }
  setStoneMotion(speed, sweeping) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.rumbleGain.gain.setTargetAtTime(Math.min(0.16, speed / 2600), t, 0.08);
    this.brushGain.gain.setTargetAtTime(sweeping * 0.11, t, 0.05);
  }
  clack(strength = 0.5) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator(); osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900 + strength * 900, t);
    osc.frequency.exponentialRampToValueAtTime(620, t + 0.09);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.05 + strength * 0.22, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(gain).connect(this.ctx.destination); osc.start(t); osc.stop(t + 0.18);
  }
  cheer(big = false) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuffer; src.loop = true;
    const filter = this.ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 900;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(big ? 0.20 : 0.09, t + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 2.4 : 1.2));
    src.connect(filter).connect(gain).connect(this.ctx.destination); src.start(t); src.stop(t + 2.6);
  }
  toggle() { this.enabled = !this.enabled; if (!this.enabled) this.setStoneMotion(0, 0); return this.enabled; }
}
