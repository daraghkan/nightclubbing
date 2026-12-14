import { createMixer, scheduleStep, stepSeconds, tuneEcho } from './engine';
import { STYLES } from './patterns/index';
import type { StyleId } from './patterns/index';

export interface RenderOptions {
  readonly seconds: number;
  readonly sampleRate: number;
  /** Intensity at a time in seconds. Defaults to a climb from 0.15 to 1 over the first 70%. */
  readonly intensityAt?: (seconds: number, total: number) => number;
}

const climb = (t: number, total: number): number => 0.15 + 0.85 * Math.min(1, t / (total * 0.7));

/** Renders a style offline (mono) with the same scheduling the live player uses. */
export const renderStyle = async (id: StyleId, options: RenderOptions): Promise<AudioBuffer> => {
  const style = STYLES[id];
  const intensityAt = options.intensityAt ?? climb;
  const ctx = new OfflineAudioContext(1, Math.ceil(options.seconds * options.sampleRate), options.sampleRate);
  const mix = createMixer(ctx);
  const fade = ctx.createGain();
  mix.output.connect(fade).connect(ctx.destination);
  const fadeStart = Math.max(0, options.seconds - 1.5);
  fade.gain.setValueAtTime(1, fadeStart);
  fade.gain.linearRampToValueAtTime(0, options.seconds);
  tuneEcho(mix, style, 0);

  const stepDur = stepSeconds(style);
  for (let step = 0, time = 0.02; time < options.seconds; step += 1, time += stepDur) {
    scheduleStep(mix, style, step, time, intensityAt(time, options.seconds));
  }
  return ctx.startRendering();
};

/** 16-bit PCM WAV of the first channel. */
export const encodeWav = (buffer: AudioBuffer): ArrayBuffer => {
  const samples = buffer.getChannelData(0);
  const bytes = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(bytes);
  const text = (offset: number, value: string): void => {
    [...value].forEach((ch, i) => view.setUint8(offset + i, ch.charCodeAt(0)));
  };
  text(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, 'WAVE');
  text(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((sample, i) => {
    const clipped = Math.max(-1, Math.min(1, sample));
    view.setInt16(44 + i * 2, clipped < 0 ? clipped * 0x8000 : clipped * 0x7fff, true);
  });
  return bytes;
};

export interface LevelReport {
  readonly peak: number;
  readonly hasNaN: boolean;
  /** RMS level of each whole second. */
  readonly rmsPerSecond: readonly number[];
}

export const measureLevels = (buffer: AudioBuffer): LevelReport => {
  const data = buffer.getChannelData(0);
  const rate = buffer.sampleRate;
  let peak = 0;
  let hasNaN = false;
  const rmsPerSecond: number[] = [];
  for (let start = 0; start + rate <= data.length; start += rate) {
    let sum = 0;
    for (let i = start; i < start + rate; i += 1) {
      const v = data[i] ?? 0;
      if (Number.isNaN(v)) hasNaN = true;
      peak = Math.max(peak, Math.abs(v));
      sum += v * v;
    }
    rmsPerSecond.push(Math.sqrt(sum / rate));
  }
  return { peak, hasNaN, rmsPerSecond };
};
