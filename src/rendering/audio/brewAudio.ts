/**
 * Lightweight procedural Web Audio synthesizer for pour-over soundscape:
 * - Soft filtered noise for gooseneck water pouring (pitch & gain respond to flowRateGs)
 * - Gentle resonant water drip blips when coffee drains into the glass server
 */
export class BrewAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseGain: GainNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private enabled = false;
  private dripCooldown = 0;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (on && !this.ctx) {
      this.init();
    }
    if (this.ctx && on && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!on && this.noiseGain && this.ctx) {
      this.noiseGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private init(): void {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      this.noiseFilter = this.ctx.createBiquadFilter();
      this.noiseFilter.type = 'bandpass';
      this.noiseFilter.frequency.value = 950;
      this.noiseFilter.Q.value = 1.6;

      this.noiseGain = this.ctx.createGain();
      this.noiseGain.gain.value = 0;

      noise.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.ctx.destination);
      noise.start();
    } catch {
      this.ctx = null;
    }
  }

  public update(isPouring: boolean, flowRateGs: number, drawdownRateGs: number, dt: number): void {
    if (!this.enabled || !this.ctx || !this.noiseGain || !this.noiseFilter) return;

    const now = this.ctx.currentTime;
    const targetGain = isPouring ? Math.min(0.14, 0.025 + flowRateGs * 0.011) : 0;
    const targetFreq = 750 + flowRateGs * 95;
    this.noiseGain.gain.setTargetAtTime(targetGain, now, 0.06);
    this.noiseFilter.frequency.setTargetAtTime(targetFreq, now, 0.08);

    // Subtle drip sounds during drawdown
    this.dripCooldown -= dt;
    if (drawdownRateGs > 0.25 && this.dripCooldown <= 0) {
      this.dripCooldown = Math.max(0.18, 0.75 / Math.max(0.5, drawdownRateGs));
      this.playDrip();
    }
  }

  private playDrip(): void {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    const baseFreq = 680 + Math.random() * 320;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.65, now + 0.045);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }
}
