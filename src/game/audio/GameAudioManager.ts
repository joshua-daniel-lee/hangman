"use client";

const MUSIC_MUTED_KEY = "hangman:musicMuted";
const SFX_MUTED_KEY = "hangman:sfxMuted";

// Cheerful C-major pentatonic marimba loop (gentle, non-fatiguing zoo-adventure feel)
const MELODY_NOTES_HZ = [
  523.25, // C5
  659.25, // E5
  783.99, // G5
  880.0, // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
  392.0, // G4
  523.25, // C5
  659.25, // E5
  783.99, // G5
  1046.5, // C6
  880.0, // A5
  783.99, // G5
  659.25, // E5
  587.33, // D5
];

type AudioSubscriber = (state: {
  musicMuted: boolean;
  sfxMuted: boolean;
}) => void;

class GameAudioEngine {
  private ctx: AudioContext | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private musicStarted = false;
  private loopTimer: ReturnType<typeof setInterval> | null = null;
  private customBgmAudio: HTMLAudioElement | null = null;
  private customBgmChecked = false;
  private noteIndex = 0;
  private subscribers = new Set<AudioSubscriber>();
  private hydrated = false;

  private hydratePrefs(): void {
    if (this.hydrated || typeof window === "undefined") return;
    this.hydrated = true;
    try {
      this.musicMuted = window.localStorage.getItem(MUSIC_MUTED_KEY) === "true";
      this.sfxMuted = window.localStorage.getItem(SFX_MUTED_KEY) === "true";
    } catch {
      // Ignore storage errors
    }
  }

  getState(): { musicMuted: boolean; sfxMuted: boolean } {
    this.hydratePrefs();
    return { musicMuted: this.musicMuted, sfxMuted: this.sfxMuted };
  }

  subscribe(fn: AudioSubscriber): () => void {
    this.hydratePrefs();
    this.subscribers.add(fn);
    return () => {
      this.subscribers.delete(fn);
    };
  }

  private notify(): void {
    const snapshot = this.getState();
    for (const fn of this.subscribers) {
      fn(snapshot);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    this.hydratePrefs();
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  unlockAndStartMusic(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (!this.customBgmChecked) {
      this.customBgmChecked = true;
      void fetch("/assets/audio/bgm.mp3", { method: "HEAD" })
        .then((res) => {
          if (res.ok && typeof Audio !== "undefined") {
            const audio = new Audio("/assets/audio/bgm.mp3");
            audio.loop = true;
            audio.volume = 0.25;
            this.customBgmAudio = audio;
            if (!this.musicMuted) {
              this.stopSynthLoop();
              void audio.play().catch(() => undefined);
            }
          }
        })
        .catch(() => undefined);
    }

    if (!this.musicStarted) {
      this.musicStarted = true;
      this.syncMusicPlayback();
    }
  }

  private stopSynthLoop(): void {
    if (this.loopTimer) {
      clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private syncMusicPlayback(): void {
    if (this.musicMuted || !this.musicStarted) {
      this.stopSynthLoop();
      this.customBgmAudio?.pause();
      return;
    }

    if (this.customBgmAudio) {
      this.stopSynthLoop();
      void this.customBgmAudio.play().catch(() => undefined);
      return;
    }

    if (this.loopTimer) return;
    this.loopTimer = setInterval(() => {
      if (this.musicMuted) return;
      const ctx = this.ensureContext();
      if (!ctx || ctx.state !== "running") return;

      const freq = MELODY_NOTES_HZ[this.noteIndex % MELODY_NOTES_HZ.length];
      this.noteIndex += 1;
      this.playTone(ctx, {
        freq,
        duration: 0.22,
        gain: 0.035,
        type: "triangle",
      });
    }, 340);
  }

  setMusicMuted(muted: boolean): void {
    this.hydratePrefs();
    this.musicMuted = muted;
    try {
      window.localStorage.setItem(MUSIC_MUTED_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
    if (!muted) {
      this.unlockAndStartMusic();
    }
    this.syncMusicPlayback();
    this.notify();
  }

  setSfxMuted(muted: boolean): void {
    this.hydratePrefs();
    this.sfxMuted = muted;
    try {
      window.localStorage.setItem(SFX_MUTED_KEY, String(muted));
    } catch {
      // Ignore storage errors
    }
    this.notify();
  }

  private playTone(
    ctx: AudioContext,
    opts: {
      freq: number;
      endFreq?: number;
      startOffset?: number;
      duration: number;
      gain: number;
      type: OscillatorType;
    }
  ): void {
    const start = ctx.currentTime + (opts.startOffset ?? 0);
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(opts.freq, start);
    if (opts.endFreq) {
      osc.frequency.exponentialRampToValueAtTime(
        opts.endFreq,
        start + opts.duration
      );
    }

    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(opts.gain, start + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + opts.duration);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + opts.duration + 0.02);
  }

  playButtonPop(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, {
      freq: 520,
      endFreq: 680,
      duration: 0.08,
      gain: 0.08,
      type: "sine",
    });
  }

  playLetterHit(streakIndex = 0): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const base = 523.25 * Math.pow(1.06, Math.min(streakIndex, 8));
    this.playTone(ctx, {
      freq: base,
      duration: 0.14,
      gain: 0.1,
      type: "triangle",
    });
    this.playTone(ctx, {
      freq: base * 1.25,
      startOffset: 0.07,
      duration: 0.18,
      gain: 0.1,
      type: "triangle",
    });
  }

  playLetterMiss(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, {
      freq: 240,
      endFreq: 155,
      duration: 0.22,
      gain: 0.09,
      type: "sine",
    });
  }

  playAutoHint(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      this.playTone(ctx, {
        freq,
        startOffset: i * 0.065,
        duration: 0.2,
        gain: 0.09,
        type: "triangle",
      });
    });
  }

  playTurnHandoff(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.playTone(ctx, {
      freq: 440,
      duration: 0.12,
      gain: 0.08,
      type: "triangle",
    });
    this.playTone(ctx, {
      freq: 659.25,
      startOffset: 0.1,
      duration: 0.22,
      gain: 0.09,
      type: "triangle",
    });
  }

  playRoundWin(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const fanfare = [523.25, 659.25, 783.99, 1046.5];
    fanfare.forEach((freq, idx) => {
      this.playTone(ctx, {
        freq,
        startOffset: idx * 0.09,
        duration: idx === 3 ? 0.38 : 0.16,
        gain: 0.11,
        type: "triangle",
      });
    });
  }

  playRoundLoss(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [392.0, 349.23, 329.63, 261.63];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, {
        freq,
        startOffset: idx * 0.12,
        duration: 0.22,
        gain: 0.08,
        type: "sine",
      });
    });
  }

  playMatchWinner(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      this.playTone(ctx, {
        freq,
        startOffset: idx * 0.1,
        duration: idx === 5 ? 0.5 : 0.16,
        gain: 0.12,
        type: "triangle",
      });
    });
  }

  playBadgeUnlock(): void {
    this.unlockAndStartMusic();
    if (this.sfxMuted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    // Bright ascending sparkle/chime arpeggio distinct from playRoundWin
    const sparkle = [659.25, 783.99, 987.77, 1318.51, 1567.98];
    sparkle.forEach((freq, idx) => {
      this.playTone(ctx, {
        freq,
        startOffset: idx * 0.065,
        duration: idx === sparkle.length - 1 ? 0.42 : 0.16,
        gain: 0.095,
        type: "sine",
      });
    });
  }
}

export const gameAudio = new GameAudioEngine();
