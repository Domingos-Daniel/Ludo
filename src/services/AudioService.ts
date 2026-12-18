import { StorageService } from './StorageService';

export type SoundEffect =
  | 'button'
  | 'diceRoll'
  | 'diceResult'
  | 'pieceMove'
  | 'pieceLand'
  | 'capture'
  | 'killScarab'
  | 'killLeviathan'
  | 'killPhoenix'
  | 'killOni'
  | 'killGolem'
  | 'killWyrm'
  | 'confettiPop'
  | 'shield'
  | 'boost'
  | 'reroll'
  | 'freeze'
  | 'timer'
  | 'finish'
  | 'victory';

export type MusicTheme = 'MENU' | 'ARENA';

// Driving 64-step (4-bar x 16th note) D-Minor / Phrygian Heroic Fantasy Soundtrack
const PROGRESSION_ROOTS = [
  73.42, // Bar 1: D2
  65.41, // Bar 2: C2
  58.27, // Bar 3: Bb1
  55.0,  // Bar 4: A1
];

const BAR_CHORDS: number[][] = [
  [146.83, 220.0, 261.63, 349.23], // Dm7
  [130.81, 196.0, 233.08, 293.66], // C7sus / Cm
  [116.54, 174.61, 220.0, 293.66], // Bbmaj7
  [110.0, 164.81, 220.0, 277.18],  // A7 (Phrygian dominant tension!)
];

// Catchy syncopated 64-step Arena Battle Lead Melody (0 = rest)
const ARENA_LEAD_64: number[] = [
  // Bar 1 (Dm)
  587.33, 0, 698.46, 0, 659.25, 587.33, 0, 880.0, 0, 783.99, 698.46, 0, 659.25, 0, 523.25, 0,
  // Bar 2 (C)
  523.25, 0, 659.25, 0, 587.33, 523.25, 0, 783.99, 0, 698.46, 659.25, 0, 587.33, 0, 440.0, 0,
  // Bar 3 (Bb)
  466.16, 0, 587.33, 0, 698.46, 0, 880.0, 0, 783.99, 0, 698.46, 659.25, 587.33, 0, 659.25, 0,
  // Bar 4 (A7 heroic turnaround)
  554.37, 0, 659.25, 0, 880.0, 0, 1046.5, 880.0, 783.99, 698.46, 659.25, 0, 554.37, 0, 440.0, 0,
];

// Adventurous rhythmic Menu Arpeggio + Hook (64-step)
const MENU_LEAD_64: number[] = [
  587.33, 0, 440.0, 523.25, 587.33, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0,
  523.25, 0, 392.0, 440.0, 523.25, 0, 659.25, 0, 587.33, 0, 523.25, 0, 440.0, 0, 392.0, 0,
  466.16, 0, 349.23, 440.0, 587.33, 0, 698.46, 0, 659.25, 0, 587.33, 0, 523.25, 440.0, 523.25, 0,
  554.37, 0, 440.0, 554.37, 659.25, 0, 880.0, 0, 783.99, 0, 659.25, 0, 554.37, 0, 440.0, 0,
];

export class AudioService {
  private static instance: AudioService;
  private ctx: AudioContext | null = null;
  private isInitialized = false;

  // Background Soundtrack State
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private currentTheme: MusicTheme = 'MENU';
  private isMusicPlaying = false;
  private musicTimer: ReturnType<typeof setInterval> | null = null;
  private musicStep = 0;

  public static getInstance(): AudioService {
    if (!AudioService.instance) {
      AudioService.instance = new AudioService();
    }
    return AudioService.instance;
  }

  public init(): void {
    if (this.isInitialized) return;
    try {
      const AudioContextClass =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioContextClass();

      this.setupMusicBus();

      if (this.ctx.state === 'suspended') {
        const resume = () => {
          this.ctx?.resume().then(() => {
            if (!this.isMusicPlaying && !this.isMusicMuted()) {
              this.startMusic(this.currentTheme);
            }
          });
          window.removeEventListener('click', resume);
          window.removeEventListener('touchstart', resume);
        };
        window.addEventListener('click', resume);
        window.addEventListener('touchstart', resume);
      }

      this.isInitialized = true;
    } catch (e) {
      console.warn('Web Audio not supported or failed to initialize', e);
    }
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;

    const length = Math.floor(this.ctx.sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
    return buffer;
  }

  private setupMusicBus(): void {
    if (!this.ctx || this.musicBus) return;

    const musicBus = this.ctx.createGain();
    const vol = StorageService.getInstance().getSettings().musicVolume;
    musicBus.gain.setValueAtTime(vol * 0.3, this.ctx.currentTime);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(4200, this.ctx.currentTime);
    filter.Q.setValueAtTime(1.1, this.ctx.currentTime);

    // Tight rhythmic stereo-like slap delay for energetic arcade depth
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.24, this.ctx.currentTime);

    const feedback = this.ctx.createGain();
    feedback.gain.setValueAtTime(0.2, this.ctx.currentTime);

    const wetGain = this.ctx.createGain();
    wetGain.gain.setValueAtTime(0.22, this.ctx.currentTime);

    filter.connect(musicBus);
    filter.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(wetGain);
    wetGain.connect(musicBus);
    musicBus.connect(this.ctx.destination);

    this.musicBus = musicBus;
    this.musicFilter = filter;
  }

  public isMusicMuted(): boolean {
    return StorageService.getInstance().getSettings().musicVolume <= 0;
  }

  public toggleMusic(): boolean {
    const storage = StorageService.getInstance();
    const currentlyMuted = this.isMusicMuted();
    const nextVol = currentlyMuted ? 0.65 : 0;
    storage.saveSettings({ musicVolume: nextVol });
    this.refreshMusicVolume();

    if (nextVol > 0) {
      this.startMusic(this.currentTheme);
    } else {
      this.stopMusic();
    }
    return nextVol > 0;
  }

  public refreshMusicVolume(): void {
    if (!this.ctx || !this.musicBus) return;
    const vol = StorageService.getInstance().getSettings().musicVolume;
    const target = Math.max(0, vol) * 0.3;
    this.musicBus.gain.cancelScheduledValues(this.ctx.currentTime);
    this.musicBus.gain.setTargetAtTime(target, this.ctx.currentTime, 0.06);
  }

  public startMusic(theme: MusicTheme = this.currentTheme): void {
    const themeChanged = this.currentTheme !== theme;
    this.currentTheme = theme;

    if (this.isMusicMuted()) {
      this.stopMusic();
      return;
    }

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    this.setupMusicBus();
    this.refreshMusicVolume();

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    if (this.isMusicPlaying && !themeChanged) {
      return;
    }

    this.stopMusic();
    this.isMusicPlaying = true;
    this.musicStep = 0;

    if (theme === 'MENU') {
      // ~114 BPM 16th-note pulse (132ms)
      this.tickMenuMusic();
      this.musicTimer = setInterval(() => this.tickMenuMusic(), 132);
    } else {
      // ~124 BPM high-energy battle groove (121ms)
      this.tickArenaMusic();
      this.musicTimer = setInterval(() => this.tickArenaMusic(), 121);
    }
  }

  public stopMusic(): void {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    this.isMusicPlaying = false;
  }

  private tickMenuMusic(): void {
    if (!this.ctx || !this.musicFilter || this.ctx.state !== 'running' || this.isMusicMuted()) return;

    const now = this.ctx.currentTime;
    const step = this.musicStep++ % 64;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS[bar];
    const chord = BAR_CHORDS[bar];

    // Rhythmic chord pulse on beat 0 and syncopated 6, 10
    if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, now, stepInBar === 0 ? 0.45 : 0.24, 0.06, 'triangle', 1600);
      });
    }

    // Punchy adventure kick on 0, 8, and syncopated 10
    if (stepInBar === 0 || stepInBar === 8 || stepInBar === 10) {
      this.playPunchyKick(now, stepInBar === 0 ? 0.34 : 0.24);
    }

    // Crisp backbeat snare/clap on 4 and 12
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(now, 0.14);
    }

    // Crisp 16th shaker / hi-hat groove
    if (step % 2 === 0 || stepInBar === 15) {
      this.playHiHat(now, stepInBar % 4 === 2 ? 0.09 : 0.04, stepInBar % 4 === 2 ? 0.07 : 0.03);
    }

    // Bouncy octave bassline
    if (stepInBar % 2 === 0) {
      const bassHz = stepInBar % 4 === 2 ? root * 2 : root;
      this.playBassNote(bassHz, now, 0.18, 0.18);
    }

    // Catchy crystalline melody hook
    const leadHz = MENU_LEAD_64[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, now, 0.22, 0.13, 'sawtooth', 3200);
      this.playSynthVoice(leadHz * 1.004, now, 0.22, 0.06, 'triangle', 4200);
    }
  }

  private tickArenaMusic(): void {
    if (!this.ctx || !this.musicFilter || this.ctx.state !== 'running' || this.isMusicMuted()) return;

    const now = this.ctx.currentTime;
    const step = this.musicStep++ % 64;
    const stepInBar = step % 16;
    const bar = Math.floor(step / 16);
    const root = PROGRESSION_ROOTS[bar];
    const chord = BAR_CHORDS[bar];

    // Four-on-the-floor driving kick + extra energetic pickup on step 14 of bar 4
    if (stepInBar % 4 === 0 || (bar === 3 && stepInBar === 14)) {
      this.playPunchyKick(now, stepInBar === 0 ? 0.42 : 0.34);
    }

    // Snappy arena snare/clap on 4 and 12 + ghost hit on 15
    if (stepInBar === 4 || stepInBar === 12) {
      this.playCrispSnare(now, 0.2);
    } else if (stepInBar === 15 && bar % 2 === 1) {
      this.playCrispSnare(now, 0.08);
    }

    // Driving 16th-note hi-hats (accented off-beats)
    const isOffbeat = stepInBar % 4 === 2;
    this.playHiHat(now, isOffbeat ? 0.1 : 0.045, isOffbeat ? 0.07 : 0.028);

    // Pumping offbeat & rolling octave synth bass (classic high-energy arcade drive)
    if (step % 2 === 0 || stepInBar === 11) {
      const octaveBoost = stepInBar % 4 === 2 || stepInBar === 11 ? 2 : 1;
      this.playBassNote(root * octaveBoost, now, 0.14, 0.24);
    }

    // Energetic rhythmic power chord stabs
    if (stepInBar === 0 || stepInBar === 3 || stepInBar === 6 || stepInBar === 10 || stepInBar === 14) {
      chord.slice(0, 3).forEach((freq) => {
        this.playSynthVoice(freq, now, 0.16, 0.07, 'sawtooth', 2400);
      });
    }

    // Fierce, addictive battle lead riff
    const leadHz = ARENA_LEAD_64[step];
    if (leadHz > 0) {
      this.playSynthVoice(leadHz, now, 0.21, 0.14, 'sawtooth', 3800);
      this.playSynthVoice(leadHz * 0.5, now, 0.18, 0.07, 'square', 2200);
    }
  }

  private playSynthVoice(
    freq: number,
    startTime: number,
    duration: number,
    peakGain: number,
    wave: OscillatorType,
    cutoffHz: number
  ): void {
    if (!this.ctx || !this.musicFilter) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(cutoffHz, startTime);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, cutoffHz * 0.35), startTime + duration);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.03);
  }

  private playBassNote(freq: number, startTime: number, duration: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(920, startTime);
    filt.frequency.exponentialRampToValueAtTime(190, startTime + duration);
    filt.Q.setValueAtTime(3.2, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filt);
    filt.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playPunchyKick(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.11);

    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.17);

    osc.connect(gain);
    gain.connect(this.musicBus);
    osc.start(startTime);
    osc.stop(startTime + 0.18);
  }

  private playCrispSnare(startTime: number, peakGain: number): void {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer();
    if (buf) {
      const noise = this.ctx.createBufferSource();
      noise.buffer = buf;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, startTime);
      filter.Q.setValueAtTime(0.8, startTime);

      const nGain = this.ctx.createGain();
      nGain.gain.setValueAtTime(peakGain, startTime);
      nGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.13);

      noise.connect(filter);
      filter.connect(nGain);
      nGain.connect(this.musicBus);
      noise.start(startTime);
      noise.stop(startTime + 0.14);
    }

    // Snare body punch
    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, startTime);
    body.frequency.exponentialRampToValueAtTime(110, startTime + 0.06);
    bGain.gain.setValueAtTime(peakGain * 0.65, startTime);
    bGain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.08);
    body.connect(bGain);
    bGain.connect(this.musicBus);
    body.start(startTime);
    body.stop(startTime + 0.09);
  }

  private playHiHat(startTime: number, peakGain: number, duration: number): void {
    if (!this.ctx || !this.musicBus) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;

    const noise = this.ctx.createBufferSource();
    noise.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(7200, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicBus);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.01);
  }

  public playSfx(effect: SoundEffect): void {
    const settings = StorageService.getInstance().getSettings();
    if (settings.sfxVolume <= 0) return;

    if (!this.ctx) {
      this.init();
    }
    if (!this.ctx) return;

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }

    try {
      const masterVol = settings.sfxVolume;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      switch (effect) {
        case 'button': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          osc.frequency.exponentialRampToValueAtTime(880, now + 0.08);
          gain.gain.setValueAtTime(0.15 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          osc.start(now);
          osc.stop(now + 0.08);
          break;
        }
        case 'diceRoll': {
          const clicks = [0, 0.04, 0.09, 0.15, 0.22, 0.3];
          clicks.forEach((timeOffset, idx) => {
            const clickOsc = this.ctx!.createOscillator();
            const clickGain = this.ctx!.createGain();
            const clickFilter = this.ctx!.createBiquadFilter();

            clickFilter.type = 'bandpass';
            clickFilter.frequency.setValueAtTime(800 + Math.random() * 600, now + timeOffset);
            clickFilter.Q.setValueAtTime(4, now + timeOffset);

            clickOsc.type = 'triangle';
            clickOsc.frequency.setValueAtTime(200 + Math.random() * 300, now + timeOffset);
            clickOsc.frequency.exponentialRampToValueAtTime(80, now + timeOffset + 0.03);

            const vol = (idx === clicks.length - 1 ? 0.35 : 0.18) * masterVol;
            clickGain.gain.setValueAtTime(vol, now + timeOffset);
            clickGain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + 0.035);

            clickOsc.connect(clickFilter);
            clickFilter.connect(clickGain);
            clickGain.connect(this.ctx!.destination);

            clickOsc.start(now + timeOffset);
            clickOsc.stop(now + timeOffset + 0.04);
          });
          break;
        }
        case 'diceResult': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(587.33, now);
          osc.frequency.setValueAtTime(880, now + 0.05);
          gain.gain.setValueAtTime(0.22 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
          osc.start(now);
          osc.stop(now + 0.25);
          break;
        }
        case 'pieceMove': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(350, now);
          osc.frequency.exponentialRampToValueAtTime(550, now + 0.06);
          gain.gain.setValueAtTime(0.18 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
          osc.start(now);
          osc.stop(now + 0.06);
          break;
        }
        case 'capture':
        case 'killScarab': {
          this.triggerBoomNoise(now, masterVol, 1800, 0.34);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(1420, now);
          osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);
          osc.frequency.setValueAtTime(980, now + 0.16);
          osc.frequency.exponentialRampToValueAtTime(75, now + 0.38);
          gain.gain.setValueAtTime(0.3 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
          osc.start(now);
          osc.stop(now + 0.4);
          break;
        }
        case 'killLeviathan': {
          this.triggerBoomNoise(now, masterVol, 360, 0.52);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(190, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.48);
          gain.gain.setValueAtTime(0.42 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
          osc.start(now);
          osc.stop(now + 0.5);
          break;
        }
        case 'killPhoenix': {
          this.triggerBoomNoise(now, masterVol, 620, 0.48);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
          osc.frequency.exponentialRampToValueAtTime(52, now + 0.44);
          gain.gain.setValueAtTime(0.35 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
          osc.start(now);
          osc.stop(now + 0.46);
          break;
        }
        case 'killOni': {
          this.triggerBoomNoise(now, masterVol, 210, 0.46);
          osc.type = 'square';
          osc.frequency.setValueAtTime(920, now);
          osc.frequency.exponentialRampToValueAtTime(48, now + 0.36);
          gain.gain.setValueAtTime(0.32 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
          osc.start(now);
          osc.stop(now + 0.42);
          break;
        }
        case 'killGolem': {
          this.triggerBoomNoise(now, masterVol, 2200, 0.38);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(110, now);
          osc.frequency.exponentialRampToValueAtTime(1620, now + 0.14);
          osc.frequency.exponentialRampToValueAtTime(65, now + 0.44);
          gain.gain.setValueAtTime(0.36 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
          osc.start(now);
          osc.stop(now + 0.45);
          break;
        }
        case 'killWyrm': {
          this.triggerBoomNoise(now, masterVol, 3200, 0.42);
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(760, now);
          osc.frequency.exponentialRampToValueAtTime(135, now + 0.36);
          gain.gain.setValueAtTime(0.28 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
          osc.start(now);
          osc.stop(now + 0.38);
          break;
        }
        case 'confettiPop': {
          this.triggerBoomNoise(now, masterVol, 1200, 0.22);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.08);
          osc.frequency.setValueAtTime(783.99, now + 0.16);
          osc.frequency.setValueAtTime(1046.5, now + 0.24);
          osc.frequency.setValueAtTime(1318.5, now + 0.34);
          gain.gain.setValueAtTime(0.34 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
          osc.start(now);
          osc.stop(now + 0.72);
          break;
        }
        case 'victory': {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now);
          osc.frequency.setValueAtTime(659.25, now + 0.12);
          osc.frequency.setValueAtTime(783.99, now + 0.24);
          osc.frequency.setValueAtTime(1046.5, now + 0.36);
          gain.gain.setValueAtTime(0.3 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
          osc.start(now);
          osc.stop(now + 0.7);
          break;
        }
        default: {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(440, now);
          gain.gain.setValueAtTime(0.1 * masterVol, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.start(now);
          osc.stop(now + 0.05);
          break;
        }
      }
    } catch {
      // Audio fallback fail-safe
    }
  }

  private triggerBoomNoise(now: number, masterVol: number, cutoffHz: number, duration: number): void {
    if (!this.ctx) return;
    const sampleCount = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.32));
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(80, cutoffHz * 0.25), now + duration);

    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.38 * masterVol, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.ctx.destination);
    noise.start(now);
    noise.stop(now + duration);
  }
}
