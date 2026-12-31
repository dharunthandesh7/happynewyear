/**
 * Soft procedural Web Audio engine + optional MP3 music loader.
 * Unlocks cleanly on first user interaction and never throws on blocked autoplay.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private pianoTimer: number | null = null;
  private muted = false;
  private started = false;
  private usingExternalMusic = false;
  private stepCooldown = 0;

  // Romantic major-7th / add9 progression in D major (warm & dreamy)
  private chords: number[][] = [
    [293.66, 369.99, 440.0, 554.37], // Dmaj7
    [246.94, 293.66, 369.99, 440.0], // Bm7
    [196.0, 246.94, 293.66, 369.99], // Gmaj7
    [220.0, 277.18, 329.63, 440.0],  // A
    [293.66, 329.63, 369.99, 440.0], // Dadd9
    [185.0, 220.0, 277.18, 369.99],  // F#m7
    [196.0, 246.94, 329.63, 369.99], // Gmaj9
    [220.0, 293.66, 329.63, 369.99], // A7sus4
  ];

  private melodyNotes: (number | null)[][] = [
    [587.33, null, 739.99, null, 659.25, null, 554.37, null],
    [587.33, null, 493.88, null, 440.0, null, 554.37, null],
    [493.88, null, 587.33, null, 739.99, null, 659.25, null],
    [554.37, null, 659.25, null, 587.33, null, null, null],
  ];

  private chordIdx = 0;
  private stepIdx = 0;

  public async start(musicUrl?: string) {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.38;
      this.musicGain.connect(this.masterGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = 0.14;
      this.ambienceGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.45;
      this.sfxGain.connect(this.masterGain);

      this.started = true;
      this.startAmbience();

      // Try external MP3 first if provided and reachable
      if (musicUrl) {
        const available = await this.tryLoadExternalMusic(musicUrl);
        if (available) {
          this.usingExternalMusic = true;
          return;
        }
      }

      this.startProceduralPiano();
    } catch {
      // Silently ignore if browser blocks audio
    }
  }

  private async tryLoadExternalMusic(url: string): Promise<boolean> {
    try {
      const res = await fetch(url, { method: 'HEAD' });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('audio')) return false;
      const el = new Audio(url);
      el.loop = true;
      el.volume = this.muted ? 0 : 0.36;
      await el.play();
      this.audioEl = el;
      return true;
    } catch {
      return false;
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, this.ctx.currentTime, 0.12);
    }
    if (this.audioEl) {
      this.audioEl.volume = muted ? 0 : 0.36;
    }
  }

  private startAmbience() {
    if (!this.ctx || !this.ambienceGain) return;
    // Soft night breeze + gentle distant water murmur using filtered noise
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (last + 0.025 * white) / 1.025;
      last = data[i];
      data[i] *= 2.4;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 380;

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.08;
    lfoGain.gain.value = 120;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    noise.start();

    // Soft water shimmer band
    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 920;
    waterFilter.Q.value = 1.6;
    const waterGain = this.ctx.createGain();
    waterGain.gain.value = 0.16;
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = buffer;
    waterSrc.loop = true;
    waterSrc.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(this.ambienceGain);
    waterSrc.start();
  }

  private playPianoNote(freq: number, dur = 2.6, vol = 0.12) {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const env = this.ctx.createGain();
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = 'lowpass';
    lpf.frequency.setValueAtTime(1900, now);
    lpf.frequency.exponentialRampToValueAtTime(520, now + dur);

    g1.gain.value = 0.78;
    g2.gain.value = 0.16;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(vol, now + 0.035);
    env.gain.exponentialRampToValueAtTime(vol * 0.42, now + 0.55);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(g1);
    osc2.connect(g2);
    g1.connect(lpf);
    g2.connect(lpf);
    lpf.connect(env);
    env.connect(this.musicGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.05);
    osc2.stop(now + dur + 0.05);
  }

  private startProceduralPiano() {
    if (this.pianoTimer !== null || this.usingExternalMusic) return;
    const tick = () => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const chord = this.chords[this.chordIdx % this.chords.length];
      const melody = this.melodyNotes[this.chordIdx % this.melodyNotes.length];

      // Warm bass + soft arpeggiated notes
      if (this.stepIdx === 0) {
        this.playPianoNote(chord[0] * 0.5, 4.4, 0.11);
      }
      if (this.stepIdx % 2 === 0) {
        const arp = chord[(this.stepIdx / 2) % chord.length];
        this.playPianoNote(arp, 2.8, 0.075);
      }
      const m = melody[this.stepIdx % melody.length];
      if (m) {
        this.playPianoNote(m, 2.5, 0.088);
      }

      this.stepIdx++;
      if (this.stepIdx >= 8) {
        this.stepIdx = 0;
        this.chordIdx++;
      }
    };
    tick();
    this.pianoTimer = window.setInterval(tick, 680);
  }

  public playChime(pitch = 1) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523.25 * pitch, 659.25 * pitch, 783.99 * pitch, 1046.5 * pitch];
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.06);
      gain.gain.setValueAtTime(0.0001, now + i * 0.06);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.06 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.06 + 1.1);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 1.15);
    });
  }

  public playFootstep(running = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const nowMs = performance.now();
    const minInterval = running ? 280 : 410;
    if (nowMs - this.stepCooldown < minInterval) return;
    this.stepCooldown = nowMs;

    const now = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.06);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 320 + Math.random() * 180;
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.value = running ? 0.14 : 0.08;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }

  public playCountdownTick(final = false) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(final ? 880 : 440, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(final ? 0.22 : 0.15, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (final ? 1.4 : 0.65));
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + (final ? 1.45 : 0.7));
  }

  public playSadDrop() {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 349.23, 311.13, 261.63]; // gentle descending minor sigh
    notes.forEach((n, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n, now + i * 0.24);
      gain.gain.setValueAtTime(0.0001, now + i * 0.24);
      gain.gain.linearRampToValueAtTime(0.11, now + i * 0.24 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.24 + 0.9);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now + i * 0.24);
      osc.stop(now + i * 0.24 + 0.95);
    });
  }

  public playFireworkBurst(intensity = 1) {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;

    // Soft distant thump
    const osc = this.ctx.createOscillator();
    const thumpGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);
    thumpGain.gain.setValueAtTime(0.22 * intensity, now);
    thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
    osc.connect(thumpGain);
    thumpGain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.36);

    // Sparkling crackle noise
    const len = Math.floor(this.ctx.sampleRate * 0.75);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.exp(-i / (len * 0.26));
      d[i] = (Math.random() * 2 - 1) * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800 + Math.random() * 1400;
    filter.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.value = 0.16 * intensity;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(now);
  }
}

export const soundEngine = new SoundEngine();
