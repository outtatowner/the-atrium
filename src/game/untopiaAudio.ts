// Adapted Web Audio synthesizer from UnTopia (drone, chirp, glitch, 432Hz peer chime, calamity horn)

class UntopiaSoundEngine {
  private ctx: AudioContext | null = null;
  private droneGain: GainNode | null = null;
  private droneOsc1: OscillatorNode | null = null;
  private droneOsc2: OscillatorNode | null = null;
  private isDronePlaying = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public isDroneActive(): boolean {
    return this.isDronePlaying;
  }

  public toggleDrone(): boolean {
    if (this.isDronePlaying) {
      this.stopDrone();
      return false;
    }
    return this.startDrone();
  }

  public startDrone(): boolean {
    const ctx = this.getContext();
    if (!ctx || this.isDronePlaying) return this.isDronePlaying;
    try {
      const master = ctx.createGain();
      master.gain.setValueAtTime(0.001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.055, ctx.currentTime + 2.4);
      master.connect(ctx.destination);
      this.droneGain = master;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(118, ctx.currentTime);
      filter.connect(master);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(55, ctx.currentTime);
      osc1.connect(filter);
      osc1.start();
      this.droneOsc1 = osc1;

      const osc2 = ctx.createOscillator();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(58.27, ctx.currentTime);
      osc2.connect(filter);
      osc2.start();
      this.droneOsc2 = osc2;

      this.isDronePlaying = true;
      return true;
    } catch {
      return false;
    }
  }

  public stopDrone(): void {
    if (!this.ctx || !this.isDronePlaying) return;
    try {
      if (this.droneGain) {
        this.droneGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
      const osc1 = this.droneOsc1;
      const osc2 = this.droneOsc2;
      this.droneOsc1 = null;
      this.droneOsc2 = null;
      this.isDronePlaying = false;
      window.setTimeout(() => {
        try {
          osc1?.stop();
          osc1?.disconnect();
          osc2?.stop();
          osc2?.disconnect();
        } catch {
          // Ignore teardown errors
        }
      }, 450);
    } catch {
      this.isDronePlaying = false;
    }
  }

  public playClick(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1180 + Math.random() * 180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(420, ctx.currentTime + 0.03);
      gain.gain.setValueAtTime(0.035, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.032);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.036);
    } catch {
      // Ignore audio errors
    }
  }

  public playGlitch(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const len = Math.floor(ctx.sampleRate * 0.075);
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (i % 2 === 0 ? 1 : 0.4);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 3;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.065, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.075);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noise.start();
    } catch {
      // Ignore audio errors
    }
  }

  public playSingularityChime(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      [432, 648, 864].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const start = ctx.currentTime + idx * 0.08;
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0008, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.05);
        gain.gain.exponentialRampToValueAtTime(0.0005, start + 1.5);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 1.55);
      });
    } catch {
      // Ignore audio errors
    }
  }

  public playCalamityAlarm(): void {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, ctx.currentTime);
      osc.frequency.setValueAtTime(105, ctx.currentTime + 0.15);
      osc.frequency.setValueAtTime(80, ctx.currentTime + 0.35);
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.095, ctx.currentTime + 0.2);
      gain.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.7);
    } catch {
      // Ignore audio errors
    }
  }
}

export const untopiaSound = new UntopiaSoundEngine();
