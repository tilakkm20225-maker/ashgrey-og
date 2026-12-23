import { MaterialKind, WeatherMode } from './types';

class SandboxAudio {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private fireGain: GainNode | null = null;
  private fireSource: AudioBufferSourceNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private muted = false;
  private unlocked = false;
  private lastImpactTime = 0;

  public unlock() {
    if (this.unlocked && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.42;
      this.master.connect(this.ctx.destination);

      // Generate reusable 2s white noise buffer
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      this.setupAmbience();
      this.unlocked = true;
    } catch {
      // Ignore if audio unavailable
    }
  }

  private setupAmbience() {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;

    // Rain ambience
    this.rainSource = this.ctx.createBufferSource();
    this.rainSource.buffer = this.noiseBuffer;
    this.rainSource.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 2400;
    rainFilter.Q.value = 0.55;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;
    this.rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.master);
    this.rainSource.start();

    // Wind ambience
    this.windSource = this.ctx.createBufferSource();
    this.windSource.buffer = this.noiseBuffer;
    this.windSource.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 340;
    this.windFilter.Q.value = 1.6;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.015;
    this.windSource.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.master);
    this.windSource.start();

    // Soft fire bed
    this.fireSource = this.ctx.createBufferSource();
    this.fireSource.buffer = this.noiseBuffer;
    this.fireSource.loop = true;
    const fireFilter = this.ctx.createBiquadFilter();
    fireFilter.type = 'lowpass';
    fireFilter.frequency.value = 280;
    this.fireGain = this.ctx.createGain();
    this.fireGain.gain.value = 0;
    this.fireSource.connect(fireFilter);
    fireFilter.connect(this.fireGain);
    this.fireGain.connect(this.master);
    this.fireSource.start();
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(m ? 0 : 0.42, this.ctx.currentTime, 0.04);
    }
  }

  public isMuted() {
    return this.muted;
  }

  public updateAmbience(weather: WeatherMode, fireProximity: number, windMag: number) {
    if (!this.ctx || !this.unlocked || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const targetRain = weather === 'rainy' ? 0.16 : weather === 'stormy' ? 0.24 : 0;
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(targetRain, t, 0.4);
    if (this.windGain && this.windFilter) {
      const targetWind = Math.min(0.16, 0.012 + windMag * 0.00055);
      this.windGain.gain.setTargetAtTime(targetWind, t, 0.25);
      this.windFilter.frequency.setTargetAtTime(240 + windMag * 1.4, t, 0.25);
    }
    if (this.fireGain) {
      this.fireGain.gain.setTargetAtTime(Math.max(0, Math.min(0.12, fireProximity * 0.11)), t, 0.2);
    }
  }

  public playImpact(material: MaterialKind, speed: number) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    if (now - this.lastImpactTime < 0.035 && speed < 220) return;
    this.lastImpactTime = now;

    const gainVal = Math.min(0.32, Math.max(0.03, (speed / 420) * 0.28));

    if (material === 'rubber' || material === 'sphere') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const base = material === 'sphere' ? 240 : 155;
      osc.frequency.setValueAtTime(base + Math.random() * 45, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.55, now + 0.09);
      g.gain.setValueAtTime(gainVal, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (material === 'wood' || material === 'organic' || material === 'plush') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const base = material === 'plush' ? 110 : 180 + Math.random() * 55;
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 0.42, now + 0.065);
      g.gain.setValueAtTime(gainVal * 0.85, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (material === 'stone') {
      this.playNoiseBurst(0.08, 420, 0.9, gainVal * 1.1);
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(92, now);
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12);
      g.gain.setValueAtTime(gainVal * 0.9, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.14);
    } else if (material === 'metal') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      const f = 520 + Math.random() * 140;
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.88, now + 0.16);
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = f * 1.5;
      filter.Q.value = 5;
      g.gain.setValueAtTime(gainVal * 0.6, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.19);
    } else if (material === 'ceramic' || material === 'glass') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(material === 'glass' ? 1750 + Math.random() * 400 : 880 + Math.random() * 160, now);
      g.gain.setValueAtTime(gainVal * 0.55, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.13);
    } else {
      this.playNoiseBurst(0.05, 1100, 1.2, gainVal * 0.5);
    }
  }

  public playShatter(material: MaterialKind) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    if (material === 'wood') {
      this.playNoiseBurst(0.14, 900, 0.7, 0.25);
      for (let i = 0; i < 3; i++) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220 + i * 95 + Math.random() * 40, now + i * 0.02);
        osc.frequency.exponentialRampToValueAtTime(80, now + i * 0.02 + 0.08);
        g.gain.setValueAtTime(0.14, now + i * 0.02);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.02 + 0.09);
        osc.connect(g);
        g.connect(this.master);
        osc.start(now + i * 0.02);
        osc.stop(now + i * 0.02 + 0.1);
      }
      return;
    }
    this.playNoiseBurst(0.16, material === 'glass' ? 3600 : 1800, 0.8, 0.24);
    for (let i = 0; i < 5; i++) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      const f = (material === 'glass' ? 1900 : 950) + Math.random() * 1400;
      osc.frequency.setValueAtTime(f, now + i * 0.018);
      g.gain.setValueAtTime(0.09, now + i * 0.018);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.018 + 0.09);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now + i * 0.018);
      osc.stop(now + i * 0.018 + 0.1);
    }
  }

  public playSplash(intensity = 0.6) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.15, intensity));
    this.playNoiseBurst(0.22, 1300 + clamped * 600, 1.1, clamped * 0.2);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + clamped * 120, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.12);
    g.gain.setValueAtTime(clamped * 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playFootstep(surface: 'grass' | 'dirt' | 'cobble' | 'wood' | 'water' | 'sand') {
    if (!this.ctx || !this.master || this.muted) return;
    if (surface === 'water') {
      this.playNoiseBurst(0.07, 1600, 1.4, 0.055);
    } else if (surface === 'grass') {
      this.playNoiseBurst(0.045, 2200, 1.8, 0.032);
    } else if (surface === 'wood') {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140 + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.04);
      g.gain.setValueAtTime(0.06, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.connect(g);
      g.connect(this.master);
      osc.start(now);
      osc.stop(now + 0.055);
    } else {
      this.playNoiseBurst(0.035, 950, 1.2, 0.035);
    }
  }

  public playBell() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [1380, 2760].forEach((freq, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(idx === 0 ? 0.18 : 0.07, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + (idx === 0 ? 0.45 : 0.25));
      osc.connect(g);
      g.connect(this.master!);
      osc.start(now);
      osc.stop(now + 0.48);
    });
  }

  public playSpark() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(0.11, 3200, 1.4, 0.18);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  public playExplosion() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(0.45, 360, 0.6, 0.42);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.38);
    g.gain.setValueAtTime(0.4, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playSteam() {
    if (!this.ctx || !this.master || this.muted) return;
    this.playNoiseBurst(0.28, 3400, 0.85, 0.12);
  }

  public playWaterSpray() {
    if (!this.ctx || !this.master || this.muted) return;
    this.playNoiseBurst(0.06, 2600, 0.7, 0.045);
  }

  public playWobble() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.linearRampToValueAtTime(240, now + 0.08);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playCatchSuccess() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = now + i * 0.09;
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.16, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.36);
    });
  }

  public playDiscovery() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((n, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const st = now + i * 0.08;
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.13, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  public playThrow() {
    if (!this.ctx || !this.master || this.muted) return;
    this.playNoiseBurst(0.09, 1400, 1.8, 0.09);
  }

  public playThunder() {
    if (!this.ctx || !this.master || this.muted) return;
    this.playNoiseBurst(1.1, 180, 0.5, 0.3);
  }

  public playTwang() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(190, now + 0.16);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playMatchStrike() {
    if (!this.ctx || !this.master || this.muted) return;
    this.playNoiseBurst(0.12, 2900, 0.9, 0.13);
  }

  public playBattleStart() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const seq = [392, 523.25, 493.88, 659.25];
    seq.forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      const st = now + i * 0.065;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.08, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.12);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.13);
    });
  }

  public playAttackHit(superEffective = false) {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    this.playNoiseBurst(superEffective ? 0.18 : 0.09, superEffective ? 680 : 1200, 0.9, superEffective ? 0.28 : 0.18);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(superEffective ? 340 : 210, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + (superEffective ? 0.18 : 0.1));
    g.gain.setValueAtTime(superEffective ? 0.26 : 0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.21);
  }

  public playHealChime() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
    notes.forEach((n, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const st = now + i * 0.11;
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.14, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.28);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.3);
    });
  }

  public playBadgeFanfare() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 523.25, 523.25, 659.25, 783.99, 1046.5];
    const times = [0, 0.1, 0.2, 0.32, 0.44, 0.6];
    notes.forEach((n, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const st = now + times[i];
      osc.frequency.setValueAtTime(n, st);
      g.gain.setValueAtTime(0.18, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + (i === notes.length - 1 ? 0.65 : 0.2));
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + (i === notes.length - 1 ? 0.68 : 0.22));
    });
  }

  public playCoins() {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    [987.77, 1318.5].forEach((f, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      const st = now + i * 0.065;
      osc.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.14, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
      osc.connect(g);
      g.connect(this.master!);
      osc.start(st);
      osc.stop(st + 0.24);
    });
  }

  private playNoiseBurst(dur: number, freq: number, q: number, vol: number) {
    if (!this.ctx || !this.master || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = q;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(now, Math.random() * 0.8, dur + 0.02);
  }
}

export const soundFX = new SandboxAudio();
