// Procedural Web Audio API soundscape & SFX engine (zero external files)

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private musicTimer: number | null = null;
  private muted = false;
  private musicVolume = 0.25;
  private sfxVolume = 0.6;
  private isRaining = false;
  private noteStep = 0;

  // Indonesian slendro/pentatonic-inspired warm chord tones (Hz)
  private readonly melody = [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66, 523.25, 440.0, 392.0, 329.63];
  private readonly bass = [130.81, 130.81, 110.0, 110.0, 146.83, 146.83, 98.0, 130.81];

  public unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.musicVolume;
      this.musicGain.connect(this.masterGain);

      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0;
      this.rainGain.connect(this.masterGain);

      this.startAmbientLoop();
      this.setupRainNoise();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setMuted(m: boolean) {
    this.muted = m;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.08);
    }
  }

  public isMuted() {
    return this.muted;
  }

  public setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx.currentTime, 0.1);
    }
  }

  public setSfxVolume(v: number) {
    this.sfxVolume = Math.max(0, Math.min(1, v));
  }

  public setWeatherRain(raining: boolean) {
    this.isRaining = raining;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(raining ? 0.16 * this.sfxVolume : 0, this.ctx.currentTime, 0.8);
    }
  }

  private setupRainNoise() {
    if (!this.ctx || !this.rainGain) return;
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.2;
    }
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1100;
    filter.Q.value = 0.7;

    source.connect(filter);
    filter.connect(this.rainGain);
    source.start();
    this.rainSource = source;
    if (this.isRaining) {
      this.rainGain.gain.value = 0.16 * this.sfxVolume;
    }
  }

  private startAmbientLoop() {
    if (this.musicTimer !== null) return;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.muted || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;

      // Soft plucked kalimba / saron-like pentatonic note
      const freq = this.melody[this.noteStep % this.melody.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.18, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + 1.4);

      // Warm bass tone every 2 steps
      if (this.noteStep % 2 === 0) {
        const bFreq = this.bass[Math.floor(this.noteStep / 2) % this.bass.length];
        const bOsc = this.ctx.createOscillator();
        const bGain = this.ctx.createGain();
        bOsc.type = 'sine';
        bOsc.frequency.setValueAtTime(bFreq, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.exponentialRampToValueAtTime(0.14, now + 0.12);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
        bOsc.connect(bGain);
        bGain.connect(this.musicGain);
        bOsc.start(now);
        bOsc.stop(now + 2.15);
      }

      this.noteStep++;
    }, 1050);
  }

  public playClick() {
    this.playTone(620, 480, 0.06, 'sine', 0.12);
  }

  public playCash() {
    this.playTone(880, 1175, 0.1, 'triangle', 0.22, 0);
    this.playTone(1175, 1568, 0.24, 'triangle', 0.24, 0.07);
  }

  public playDoor() {
    this.playTone(190, 110, 0.18, 'triangle', 0.22);
    this.playTone(300, 220, 0.12, 'sine', 0.14, 0.08);
  }

  public playEat() {
    this.playTone(420, 520, 0.08, 'sine', 0.18, 0);
    this.playTone(480, 620, 0.09, 'sine', 0.18, 0.12);
  }

  public playShower() {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 0.45;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.14 * this.sfxVolume, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.44);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.45);
  }

  public playLevelUp() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.01, 0.25, 'triangle', 0.22, idx * 0.085);
    });
  }

  public playError() {
    this.playTone(220, 165, 0.18, 'sawtooth', 0.12);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ) {
    if (!this.ctx || !this.masterGain || this.muted || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume * this.sfxVolume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public dispose() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    try {
      this.rainSource?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const gameAudio = new GameAudioEngine();
