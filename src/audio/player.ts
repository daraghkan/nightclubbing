import { createMixer, scheduleStep, stepSeconds, tuneEcho, variationAt } from './engine';
import type { Mixer } from './engine';
import { STEPS_PER_BAR } from './patterns/notation';
import { STYLES } from './patterns/index';
import type { StyleId } from './patterns/index';

/** How far ahead notes are booked, and how often the timer wakes to book more. */
const LOOKAHEAD_SECONDS = 0.15;
const TICK_MS = 30;
const FADE_SECONDS = 0.25;

export interface MusicStatus {
  readonly playing: boolean;
  readonly style: StyleId | null;
  readonly bar: number;
  readonly variation: string | null;
  readonly intensity: number;
  readonly volume: number;
  readonly muted: boolean;
  /** 'running', 'suspended', 'closed', or 'none' before the first start. */
  readonly context: AudioContextState | 'none';
}

export interface StartOptions {
  /** Switch on the next step instead of waiting for the end of the bar. For previews. */
  readonly immediate?: boolean;
  /** Repeat only the first this many bars, for a short preview loop. Left out, the night plays through. */
  readonly loopBars?: number;
}

export interface MusicPlayer {
  /**
   * Starts a style, or switches to it at the next bar if another is playing.
   * Call it from a tap or click handler the first time: phones only allow sound after a user gesture.
   */
  start(style: StyleId, options?: StartOptions): Promise<void>;
  /** Fades out and stops. The audio context is suspended to save battery. */
  stop(): void;
  /** 0 to 1. Layers fade in as the crowd grows: drums and bass always, then hats, chords and lead. */
  setIntensity(value: number): void;
  /** 0 to 1. */
  setVolume(value: number): void;
  mute(muted: boolean): void;
  /** A short filtered-noise whoosh over the music. Does nothing unless music is playing. */
  whoosh(): void;
  status(): MusicStatus;
}

/** 22.05 kHz halves the synth's CPU use and suits the 16-bit sound. Some browsers refuse a set rate. */
const createContext = (): AudioContext => {
  try {
    return new AudioContext({ latencyHint: 'playback', sampleRate: 22050 });
  } catch (error: unknown) {
    if (!(error instanceof DOMException) && !(error instanceof RangeError) && !(error instanceof TypeError)) throw error;
    return new AudioContext({ latencyHint: 'playback' });
  }
};

const clamp01 =(value: number): number => Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));

export const createMusicPlayer = (): MusicPlayer => {
  let ctx: AudioContext | null = null;
  let mix: Mixer | null = null;
  let volumeGain: GainNode | null = null;
  let muteGain: GainNode | null = null;
  let style: StyleId | null = null;
  let pending: StyleId | null = null;
  let switchNow = false;
  let loopSteps: number | null = null;
  let playing = false;
  let pausedByHiddenTab = false;
  let step = 0;
  let nextTime = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let suspendTimer: ReturnType<typeof setTimeout> | null = null;
  let intensity = 0.3;
  let volume = 0.8;
  let muted = false;

  const ensureContext = (): { ctx: AudioContext; mix: Mixer } => {
    if (ctx && mix) return { ctx, mix };
    const created = createContext();
    const createdMix = createMixer(created);
    volumeGain = created.createGain();
    muteGain = created.createGain();
    volumeGain.gain.value = 0;
    muteGain.gain.value = muted ? 0 : 1;
    createdMix.output.connect(volumeGain).connect(muteGain).connect(created.destination);
    ctx = created;
    mix = createdMix;
    document.addEventListener('visibilitychange', onVisibilityChange);
    return { ctx: created, mix: createdMix };
  };

  const clearTimer = (): void => {
    if (timer !== null) clearTimeout(timer);
    timer = null;
  };

  const tick = (): void => {
    timer = null;
    if (!ctx || !mix || !playing || style === null) return;
    const horizon = ctx.currentTime + LOOKAHEAD_SECONDS;
    // After a long stall (a slow phone, a debugger), skip ahead rather than play a burst of late notes.
    if (nextTime < ctx.currentTime - 0.2) nextTime = ctx.currentTime + 0.05;
    while (nextTime < horizon) {
      if (pending !== null && (switchNow || step % STEPS_PER_BAR === 0)) {
        style = pending;
        pending = null;
        switchNow = false;
        step = 0;
        tuneEcho(mix, STYLES[style], nextTime);
      }
      if (loopSteps !== null && step >= loopSteps) step = 0;
      const current = STYLES[style];
      scheduleStep(mix, current, step, nextTime, intensity);
      nextTime += stepSeconds(current);
      step += 1;
    }
    timer = setTimeout(tick, TICK_MS);
  };

  const fadeTo = (target: number, seconds: number): void => {
    if (!ctx || !volumeGain) return;
    const now = ctx.currentTime;
    volumeGain.gain.cancelScheduledValues(now);
    volumeGain.gain.setValueAtTime(volumeGain.gain.value, now);
    volumeGain.gain.linearRampToValueAtTime(target, now + seconds);
  };

  const begin = (): void => {
    if (!ctx || !mix || style === null) return;
    if (suspendTimer !== null) clearTimeout(suspendTimer);
    suspendTimer = null;
    playing = true;
    nextTime = ctx.currentTime + 0.06;
    tuneEcho(mix, STYLES[style], nextTime);
    fadeTo(volume, 0.05);
    clearTimer();
    tick();
  };

  const resumeOnNextTap = (): void => {
    const handler = (): void => {
      document.removeEventListener('pointerdown', handler, true);
      if (!ctx || !pausedByHiddenTab) return;
      pausedByHiddenTab = false;
      void ctx.resume().then(begin);
    };
    document.addEventListener('pointerdown', handler, true);
  };

  function onVisibilityChange(): void {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') {
      if (!playing) return;
      playing = false;
      pausedByHiddenTab = true;
      clearTimer();
      void ctx.suspend();
      return;
    }
    if (!pausedByHiddenTab) return;
    // Restart at the top of the next bar so the groove is not cut mid-phrase.
    step = Math.ceil(step / STEPS_PER_BAR) * STEPS_PER_BAR;
    void ctx.resume().then(() => {
      if (ctx?.state === 'running' && pausedByHiddenTab) {
        pausedByHiddenTab = false;
        begin();
      }
    });
    // iOS may refuse to resume without a gesture; try again on the next tap.
    resumeOnNextTap();
  }

  return {
    async start(next, options = {}) {
      const audio = ensureContext();
      loopSteps = options.loopBars === undefined ? null : Math.max(1, Math.round(options.loopBars)) * STEPS_PER_BAR;
      if (suspendTimer !== null) clearTimeout(suspendTimer);
      suspendTimer = null;
      // Call resume before any await so it counts as part of the user's tap.
      const resumed = audio.ctx.resume();
      pausedByHiddenTab = false;
      if (playing && style !== null) {
        pending = next === style ? null : next;
        switchNow = pending !== null && options.immediate === true;
        return resumed;
      }
      style = next;
      pending = null;
      step = 0;
      await resumed;
      begin();
    },
    stop() {
      if (!ctx) return;
      playing = false;
      pending = null;
      switchNow = false;
      pausedByHiddenTab = false;
      clearTimer();
      fadeTo(0, FADE_SECONDS);
      const stopped = ctx;
      if (suspendTimer !== null) clearTimeout(suspendTimer);
      suspendTimer = setTimeout(() => {
        suspendTimer = null;
        if (!playing) void stopped.suspend();
      }, FADE_SECONDS * 1000 + 600);
    },
    setIntensity(value) {
      intensity = clamp01(value);
    },
    setVolume(value) {
      volume = clamp01(value);
      if (playing) fadeTo(volume, 0.05);
    },
    mute(value) {
      muted = value;
      if (!ctx || !muteGain) return;
      muteGain.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
    },
    whoosh() {
      if (!ctx || !volumeGain || !playing || muted || ctx.state !== 'running') return;
      const seconds = 0.24;
      const now = ctx.currentTime;
      const length = Math.floor(ctx.sampleRate * seconds);
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.4;
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(3200, now + seconds * 0.7);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.35, now + 0.06);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      source.connect(filter).connect(gain).connect(volumeGain);
      source.start(now);
      source.stop(now + seconds);
    },
    status() {
      const bar = Math.floor(step / STEPS_PER_BAR);
      return {
        playing,
        style,
        bar,
        variation: style === null ? null : (variationAt(STYLES[style], bar)?.name ?? null),
        intensity,
        volume,
        muted,
        context: ctx?.state ?? 'none',
      };
    },
  };
};

/** One shared player for the game. */
export const music: MusicPlayer = createMusicPlayer();
