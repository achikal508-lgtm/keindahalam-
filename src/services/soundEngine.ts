import { geoToWorld } from '../nusantaraRealistic/indonesiaGeo';

/**
 * Procedural Web Audio API Sound Engine for Jelajahi Nusantara
 * Synthesizes natural maritime ambience, mountain wind, rainforest chorus,
 * aircraft propeller hum, and calming Indonesian gamelan/suling motifs.
 */

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isInitialized = false;
  private isMuted = false;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;

  // Sound generator nodes
  private waveNoiseNode: AudioNode | null = null;
  private underwaterFilter: BiquadFilterNode | null = null;
  private underwaterNoiseNode: AudioNode | null = null;
  private isUnderwater = false;

  // Music & wildlife ambience interval timers
  private musicIntervalId: number | null = null;
  private birdIntervalId: number | null = null;
  private spatialInitialized = false;
  private isInJungleBiome = false;
  private jungleFilterNode: BiquadFilterNode | null = null;
  private jungleAmbienceGainNode: GainNode | null = null;
  private canopyRustleGainNode: GainNode | null = null;
  private planeOscNode: OscillatorNode | null = null;
  private planeGainNode: GainNode | null = null;

  private initContext() {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioContextClass();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.7, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.ambienceGain = this.ctx.createGain();
    this.ambienceGain.gain.setValueAtTime(0.6, this.ctx.currentTime);
    this.ambienceGain.connect(this.masterGain);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.35, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.isInitialized = true;
  }

  public async startAudio() {
    this.initContext();
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.startAmbientGenerators();
    this.startMelodicGamelan();
    this.initSpatialBiomeEmitters();
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : 0.7, this.ctx.currentTime, 0.1);
    }
    return this.isMuted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setMasterVolume(val: number) {
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime, 0.05);
    }
  }

  public setUnderwaterMode(underwater: boolean) {
    this.isUnderwater = underwater;
    if (!this.ctx || !this.ambienceGain) return;

    const now = this.ctx.currentTime;
    if (this.underwaterFilter) {
      if (underwater) {
        // Deep hydrophone acoustic: low-pass at 280Hz with slight resonance
        this.underwaterFilter.frequency.setTargetAtTime(260, now, 0.6);
        this.underwaterFilter.Q.setTargetAtTime(2.5, now, 0.6);
      } else {
        // Surface open air: smooth full spectrum with gentle high cut
        this.underwaterFilter.frequency.setTargetAtTime(4500, now, 0.6);
        this.underwaterFilter.Q.setTargetAtTime(0.7, now, 0.6);
      }
    }

    if (underwater) {
      this.playUnderwaterBubbleBurst();
    }
  }

  private startAmbientGenerators() {
    if (!this.ctx || !this.ambienceGain) return;

    // 1. Create continuous ocean wave / hydrophone pink noise buffer
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;

    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.04;
      b6 = white * 0.115926;
    }

    const whiteNoise = this.ctx.createBufferSource();
    whiteNoise.buffer = noiseBuffer;
    whiteNoise.loop = true;

    // Filter node that morphs between ocean waves and deep underwater
    this.underwaterFilter = this.ctx.createBiquadFilter();
    this.underwaterFilter.type = 'lowpass';
    this.underwaterFilter.frequency.setValueAtTime(this.isUnderwater ? 260 : 4200, this.ctx.currentTime);

    // LFO for ocean wave swell rhythm
    const waveGain = this.ctx.createGain();
    waveGain.gain.setValueAtTime(0.3, this.ctx.currentTime);

    const lfo = this.ctx.createOscillator();
    lfo.frequency.setValueAtTime(0.12, this.ctx.currentTime); // ~8 second swell period
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.setValueAtTime(0.18, this.ctx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(waveGain.gain);

    whiteNoise.connect(this.underwaterFilter);
    this.underwaterFilter.connect(waveGain);
    waveGain.connect(this.ambienceGain);

    whiteNoise.start();
    lfo.start();
    this.waveNoiseNode = whiteNoise;

    // 2. Continuous subtle tropical jungle cricket/cicada chorus (boosts smoothly inside Dense Forest)
    const jungleBedNoise = this.ctx.createBufferSource();
    jungleBedNoise.buffer = noiseBuffer;
    jungleBedNoise.loop = true;

    this.jungleFilterNode = this.ctx.createBiquadFilter();
    this.jungleFilterNode.type = 'bandpass';
    this.jungleFilterNode.frequency.setValueAtTime(3400, this.ctx.currentTime);
    this.jungleFilterNode.Q.setValueAtTime(1.8, this.ctx.currentTime);

    this.jungleAmbienceGainNode = this.ctx.createGain();
    this.jungleAmbienceGainNode.gain.setValueAtTime(this.isInJungleBiome ? 0.16 : 0.02, this.ctx.currentTime);

    jungleBedNoise.connect(this.jungleFilterNode);
    this.jungleFilterNode.connect(this.jungleAmbienceGainNode);
    this.jungleAmbienceGainNode.connect(this.ambienceGain);
    jungleBedNoise.start();

    // 3. Soft rustling rainforest canopy breeze (LFO-modulated bandpass pink noise)
    const canopyNoise = this.ctx.createBufferSource();
    canopyNoise.buffer = noiseBuffer;
    canopyNoise.loop = true;

    const canopyFilter = this.ctx.createBiquadFilter();
    canopyFilter.type = 'bandpass';
    canopyFilter.frequency.setValueAtTime(1080, this.ctx.currentTime);
    canopyFilter.Q.setValueAtTime(0.95, this.ctx.currentTime);

    this.canopyRustleGainNode = this.ctx.createGain();
    this.canopyRustleGainNode.gain.setValueAtTime(this.isInJungleBiome ? 0.14 : 0.01, this.ctx.currentTime);

    const canopyLfo = this.ctx.createOscillator();
    canopyLfo.frequency.setValueAtTime(0.16, this.ctx.currentTime);
    const canopyLfoGain = this.ctx.createGain();
    canopyLfoGain.gain.setValueAtTime(420, this.ctx.currentTime);
    canopyLfo.connect(canopyLfoGain);
    canopyLfoGain.connect(canopyFilter.frequency);

    canopyNoise.connect(canopyFilter);
    canopyFilter.connect(this.canopyRustleGainNode);
    this.canopyRustleGainNode.connect(this.ambienceGain);
    canopyNoise.start();
    canopyLfo.start();

    // Start occasional birds & jungle calls on surface
    this.startBirdCalls();
  }

  public setJungleBiomeIntensity(inJungle: boolean) {
    if (this.isInJungleBiome === inJungle) return;
    this.isInJungleBiome = inJungle;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.jungleAmbienceGainNode) {
      this.jungleAmbienceGainNode.gain.setTargetAtTime(inJungle && !this.isUnderwater ? 0.18 : 0.02, now, 0.8);
    }
    if (this.canopyRustleGainNode) {
      this.canopyRustleGainNode.gain.setTargetAtTime(inJungle && !this.isUnderwater ? 0.16 : 0.01, now, 0.9);
    }
  }

  public setAircraftAudio(isFlying: boolean, speedMs: number) {
    if (!this.ctx || !this.masterGain) return;
    if (!this.planeOscNode && isFlying) {
      this.planeOscNode = this.ctx.createOscillator();
      this.planeOscNode.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;
      this.planeGainNode = this.ctx.createGain();
      this.planeGainNode.gain.value = 0;
      this.planeOscNode.connect(lp);
      lp.connect(this.planeGainNode);
      this.planeGainNode.connect(this.masterGain);
      this.planeOscNode.start();
    }
    if (this.planeOscNode && this.planeGainNode) {
      const now = this.ctx.currentTime;
      const targetFreq = 46 + Math.min(64, speedMs * 0.72);
      const targetGain = isFlying && !this.isMuted ? 0.055 : 0;
      this.planeOscNode.frequency.setTargetAtTime(targetFreq, now, 0.1);
      this.planeGainNode.gain.setTargetAtTime(targetGain, now, 0.25);
    }
  }

  private playRainforestFrogTrill() {
    if (!this.ctx || !this.ambienceGain || this.isMuted || this.isUnderwater) return;
    const now = this.ctx.currentTime;
    const chirps = 4;
    for (let i = 0; i < chirps; i++) {
      const t = now + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(920 + i * 35, t);
      osc.frequency.exponentialRampToValueAtTime(760, t + 0.06);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.032, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.08);
    }
  }

  private startBirdCalls() {
    if (this.birdIntervalId) return;

    this.birdIntervalId = window.setInterval(() => {
      if (!this.ctx || this.isUnderwater || this.isMuted) return;
      if (this.isInJungleBiome) {
        const roll = Math.random();
        if (roll < 0.3) {
          this.playBirdOfParadiseCall(0.55);
        } else if (roll < 0.56) {
          this.playHornbillCall(0.5);
        } else if (roll < 0.74) {
          this.playOrangutanCall(0.42);
        } else if (roll < 0.92) {
          this.playRainforestFrogTrill();
        }
      } else if (Math.random() < 0.42) {
        this.playSeabirdCall();
      }
    }, 4600);
  }

  private playSeabirdCall() {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    const baseFreq = 2200 + Math.random() * 600;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq + 400, now + 0.1);
    osc.frequency.exponentialRampToValueAtTime(baseFreq - 200, now + 0.35);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(this.ambienceGain);

    osc.start(now);
    osc.stop(now + 0.42);
  }

  public playUnderwaterBubbleBurst() {
    if (!this.ctx || !this.ambienceGain) return;
    const count = 5;
    for (let i = 0; i < count; i++) {
      const delay = Math.random() * 0.8;
      setTimeout(() => {
        if (!this.ctx || !this.ambienceGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        const startFreq = 300 + Math.random() * 300;
        osc.frequency.setValueAtTime(startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(startFreq + 500, now + 0.15);

        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

        osc.connect(gain);
        gain.connect(this.ambienceGain);
        osc.start(now);
        osc.stop(now + 0.18);
      }, delay * 1000);
    }
  }

  public playDiveSplashSound() {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Splash white noise burst
    const bufferSize = this.ctx.sampleRate * 0.7;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.15));
    }
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.6);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.65);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    noiseSource.start(now);
    noiseSource.stop(now + 0.7);

    // Followed by bubbles
    this.playUnderwaterBubbleBurst();
  }

  public playClickSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(440, now + 0.08);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  public playChime() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const freq = 659.25; // E5 peaceful bell
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.3);
  }

  /**
   * Generates a calming, authentic Indonesian gamelan / bamboo flute (suling)
   * pentatonic ambient progression (Pelog/Slendro scale).
   */
  private startMelodicGamelan() {
    if (this.musicIntervalId) return;

    // Pentatonic scale frequencies in Hz (Slendro & Pelog calming blend)
    // 1: D4 (293.66), 2: E4 (329.63), 3: G4 (392.00), 4: A4 (440.00), 5: B4 (493.88), 6: D5 (587.33), 7: E5 (659.25)
    const notes = [293.66, 329.63, 392.00, 440.00, 493.88, 587.33, 659.25, 783.99];

    let step = 0;
    const pattern = [0, 2, 3, 5, 4, 2, 1, 3, 5, 6, 4, 3];

    this.musicIntervalId = window.setInterval(() => {
      if (!this.ctx || !this.musicGain || this.isMuted) return;

      const noteIdx = pattern[step % pattern.length];
      const freq = notes[noteIdx];
      step++;

      const now = this.ctx.currentTime;

      // Bronze Metallophone (Gamelan Bonang/Gender) Resonant Bell
      const osc1 = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();

      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(freq, now);

      // Overtone characteristic of Indonesian bronze gong/chime
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 2.76, now);

      const noteVolume = this.isUnderwater ? 0.03 : 0.06;
      bellGain.gain.setValueAtTime(noteVolume, now);
      bellGain.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);

      // Low pass to keep soothing
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(this.isUnderwater ? 800 : 2200, now);

      osc1.connect(bellGain);
      osc2.connect(bellGain);
      bellGain.connect(filter);
      filter.connect(this.musicGain);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 3.0);
      osc2.stop(now + 3.0);
    }, 2800);
  }

  public playFootstep(surface: 'sand' | 'wood' = 'sand') {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    if (surface === 'wood') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(60, now + 0.08);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(80, now);
      osc.frequency.exponentialRampToValueAtTime(30, now + 0.12);
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    }

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playSwimStroke() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const bufferSize = this.ctx.sampleRate * 0.25;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.07));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.22);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.25);
  }

  public playCameraShutter() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Click 1
    const osc1 = this.ctx.createOscillator();
    const gain1 = this.ctx.createGain();
    osc1.type = 'square';
    osc1.frequency.setValueAtTime(1400, now);
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc1.connect(gain1);
    gain1.connect(this.masterGain);
    osc1.start(now);
    osc1.stop(now + 0.04);

    // Mechanical shutter click 2
    setTimeout(() => {
      if (!this.ctx || !this.masterGain || this.isMuted) return;
      const t = this.ctx.currentTime;
      const osc2 = this.ctx.createOscillator();
      const gain2 = this.ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(800, t);
      gain2.gain.setValueAtTime(0.1, t);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      osc2.connect(gain2);
      gain2.connect(this.masterGain);
      osc2.start(t);
      osc2.stop(t + 0.06);
    }, 60);
  }

  public playTeleportSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.18);

    gain.gain.setValueAtTime(0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playScubaInhaleExhale() {
    if (!this.ctx || !this.ambienceGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Soft regulator hiss
    const bufferSize = this.ctx.sampleRate * 0.8;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.02;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(350, now);
    filter.Q.setValueAtTime(1.5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.3);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);

    noise.start(now);
    noise.stop(now + 0.82);

    // Followed by rising bubbles
    setTimeout(() => {
      this.playUnderwaterBubbleBurst();
    }, 500);
  }

  public playStampSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    
    // Thump sound (rubber stamp impact)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(45, now + 0.08);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * 3D HRTF Spatial Audio Emitters anchored to Indonesia Biome Coordinates
   * Changes stereo azimuth & distance attenuation dynamically with VR head rotation.
   */
  private initSpatialBiomeEmitters() {
    if (!this.ctx || !this.ambienceGain || this.spatialInitialized) return;
    this.spatialInitialized = true;

    const createSpatialZone = (
      x: number,
      y: number,
      z: number,
      filterType: BiquadFilterType,
      freq: number,
      gainVal: number
    ) => {
      if (!this.ctx || !this.ambienceGain) return;
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 18;
      panner.maxDistance = 240;
      panner.rolloffFactor = 1.1;
      if (panner.positionX) {
        panner.positionX.value = x;
        panner.positionY.value = y;
        panner.positionZ.value = z;
      } else {
        panner.setPosition(x, y, z);
      }

      const bufferLen = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, bufferLen, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufferLen; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.25;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = filterType;
      filter.frequency.value = freq;
      filter.Q.value = 1.2;

      const zoneGain = this.ctx.createGain();
      zoneGain.gain.value = gainVal;

      src.connect(filter);
      filter.connect(zoneGain);
      zoneGain.connect(panner);
      panner.connect(this.ambienceGain);
      src.start();
    };

    // Real GeoJSON-aligned Spatial Biome Sound Emitters across Nusantara
    const [baliX, baliZ] = geoToWorld(115.24, -8.38);
    const [sumX, sumZ] = geoToWorld(98.82, 2.62);
    const [kalX, kalZ] = geoToWorld(111.45, 0.35);
    const [bromoX, bromoZ] = geoToWorld(112.95, -7.94);
    const [papuaX, papuaZ] = geoToWorld(134.8, -2.45);
    const [malukuX, malukuZ] = geoToWorld(129.92, -4.53);

    createSpatialZone(baliX, 5, baliZ, 'bandpass', 950, 0.14);
    createSpatialZone(sumX, 6, sumZ, 'bandpass', 2100, 0.16);
    createSpatialZone(kalX, 5, kalZ, 'bandpass', 2200, 0.14);
    createSpatialZone(bromoX, 14, bromoZ, 'lowpass', 220, 0.24);
    createSpatialZone(malukuX, 4, malukuZ, 'lowpass', 380, 0.2);
    createSpatialZone(papuaX - 50, 3, papuaZ, 'lowpass', 360, 0.24);
  }

  public updateSpatialHeadPose(
    pos: { x: number; y: number; z: number },
    forward: { x: number; y: number; z: number },
    up: { x: number; y: number; z: number } = { x: 0, y: 1, z: 0 }
  ) {
    if (!this.ctx) return;
    const listener = this.ctx.listener;
    if (listener.positionX) {
      const t = this.ctx.currentTime;
      listener.positionX.setTargetAtTime(pos.x, t, 0.03);
      listener.positionY.setTargetAtTime(pos.y, t, 0.03);
      listener.positionZ.setTargetAtTime(pos.z, t, 0.03);
      listener.forwardX.setTargetAtTime(forward.x, t, 0.03);
      listener.forwardY.setTargetAtTime(forward.y, t, 0.03);
      listener.forwardZ.setTargetAtTime(forward.z, t, 0.03);
      listener.upX.setTargetAtTime(up.x, t, 0.03);
      listener.upY.setTargetAtTime(up.y, t, 0.03);
      listener.upZ.setTargetAtTime(up.z, t, 0.03);
    } else if (listener.setPosition && listener.setOrientation) {
      listener.setPosition(pos.x, pos.y, pos.z);
      listener.setOrientation(forward.x, forward.y, forward.z, up.x, up.y, up.z);
    }
  }

  public playWaterTouchSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playLeafRustleSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.22);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      d[i] = (Math.random() * 2 - 1) * 0.14 * (1 - i / bufLen);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  public playFruitPickSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [587.33, 880].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.18, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.22);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.24);
    });
  }

  public playHorseHoofbeat(isGalloping = false) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const offsets = isGalloping ? [0, 0.085] : [0];
    offsets.forEach((off, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + off;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 115 : 92, t);
      osc.frequency.exponentialRampToValueAtTime(38, t + 0.075);
      gain.gain.setValueAtTime(isGalloping ? 0.14 : 0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  public playHorseNeigh() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(760, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.48);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.Q.setValueAtTime(2.5, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.52);
  }

  public playBirdOfParadiseCall(volumeScale = 1.0) {
    if (!this.ctx || !this.ambienceGain || this.isMuted || this.isUnderwater) return;
    const now = this.ctx.currentTime;
    const notes = [1760, 2240, 2640, 2080, 2480];
    notes.forEach((freq, idx) => {
      if (!this.ctx || !this.ambienceGain) return;
      const t = now + idx * 0.095;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, t + 0.06);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055 * volumeScale, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  public playHornbillCall(volumeScale = 1.0) {
    if (!this.ctx || !this.ambienceGain || this.isMuted || this.isUnderwater) return;
    const now = this.ctx.currentTime;
    // Resonant Rangkong / Enggang double "kok-kaak!" bark
    [0, 0.24].forEach((offset, i) => {
      if (!this.ctx || !this.ambienceGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(i === 0 ? 520 : 660, t);
      osc.frequency.exponentialRampToValueAtTime(i === 0 ? 340 : 410, t + 0.18);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(920, t);
      filter.Q.setValueAtTime(2.6, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08 * volumeScale, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playOrangutanCall(volumeScale = 1.0) {
    if (!this.ctx || !this.ambienceGain || this.isMuted || this.isUnderwater) return;
    const now = this.ctx.currentTime;
    [0, 0.38, 0.78].forEach((offset, idx) => {
      if (!this.ctx || !this.ambienceGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const base = 240 - idx * 24;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 0.72, t + 0.3);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(520, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.085 * volumeScale, t + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playTigerRoar(intensity = 1.0) {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;

    // Deep guttural low growl oscillators
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(118, now);
    osc1.frequency.exponentialRampToValueAtTime(52, now + 0.95);
    osc2.frequency.setValueAtTime(74, now);
    osc2.frequency.exponentialRampToValueAtTime(38, now + 0.95);

    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.setValueAtTime(620, now);
    lowFilter.frequency.exponentialRampToValueAtTime(220, now + 0.95);

    const oscGain = this.ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.24 * intensity, now + 0.12);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);

    osc1.connect(lowFilter);
    osc2.connect(lowFilter);
    lowFilter.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.08);
    osc2.stop(now + 1.08);

    // Filtered noise rasp for realistic feline snarl
    const bufLen = Math.floor(this.ctx.sampleRate * 0.9);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (this.ctx.sampleRate * 0.45));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(420, now);
    bp.Q.setValueAtTime(1.4, now);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, now);
    nGain.gain.linearRampToValueAtTime(0.18 * intensity, now + 0.08);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.masterGain);
    noise.start(now);
  }

  public playDeerStartle() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    this.playLeafRustleSound();
    const now = this.ctx.currentTime;
    [0.06, 0.17, 0.28].forEach((offset, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160 - idx * 14, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.055);
      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.065);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playCoinSound() {
    if (!this.ctx || !this.masterGain || this.isMuted) return;
    const now = this.ctx.currentTime;
    [987.77, 1318.51].forEach((freq, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.065;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  public playElephantTrumpet(volumeScale = 0.85) {
    if (!this.ctx || !this.ambienceGain || this.isMuted || this.isUnderwater) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(490, now + 0.22);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.72);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(780, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11 * volumeScale, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.78);
  }

  public cleanup() {
    if (this.musicIntervalId) clearInterval(this.musicIntervalId);
    if (this.birdIntervalId) clearInterval(this.birdIntervalId);
    if (this.ctx && this.ctx.state !== 'closed') {
      this.ctx.close();
    }
  }
}

export const soundEngine = new SoundEngine();
