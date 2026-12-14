import { STEPS_PER_BAR, noteToMidi } from './patterns/notation';
import type { DrumVoice, Layer, Style, ToneVoice, Variation, Wave } from './patterns/types';

/**
 * The synth: a small mixer built once per audio context, and `scheduleStep`, which plays one
 * 16th note of a style at an exact time. Every sound is a short-lived oscillator or noise buffer
 * with its own gain envelope. Filters are shared buses, so a drum hit is only two nodes.
 */
export interface Mixer {
  readonly ctx: BaseAudioContext;
  /** Everything ends here; connect it to a volume control or the destination. */
  readonly output: GainNode;
  readonly dry: GainNode;
  readonly echoSend: GainNode;
  readonly echoDelay: DelayNode;
  readonly hatBus: BiquadFilterNode;
  readonly snareBus: BiquadFilterNode;
  readonly clapBus: BiquadFilterNode;
  readonly noise: AudioBuffer;
  readonly metalNoise: AudioBuffer;
  readonly waves: ReadonlyMap<Wave, PeriodicWave>;
}

interface NoteEvent {
  readonly midis: readonly number[];
  /** Length in steps. */
  readonly length: number;
  readonly velocity: number;
}

type CompiledBar = readonly (NoteEvent | undefined)[];

const HARMONICS = 32;

const pulseWave = (ctx: BaseAudioContext, duty: number): PeriodicWave => {
  const real = new Float32Array(HARMONICS);
  const imag = new Float32Array(HARMONICS);
  for (let n = 1; n < HARMONICS; n += 1) {
    real[n] = Math.sin(2 * Math.PI * n * duty) / (Math.PI * n);
    imag[n] = (1 - Math.cos(2 * Math.PI * n * duty)) / (Math.PI * n);
  }
  return ctx.createPeriodicWave(real, imag);
};

const sawWave = (ctx: BaseAudioContext): PeriodicWave => {
  const real = new Float32Array(HARMONICS);
  const imag = new Float32Array(HARMONICS);
  for (let n = 1; n < HARMONICS; n += 1) imag[n] = ((n % 2 === 0 ? -1 : 1) * 2) / (Math.PI * n);
  return ctx.createPeriodicWave(real, imag);
};

/** Console-style noise from a 15-bit shift register. Short mode loops every 93 steps and sounds metallic. */
const lfsrNoise = (ctx: BaseAudioContext, seconds: number, short: boolean): AudioBuffer => {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const hold = Math.max(1, Math.round(ctx.sampleRate / (short ? 18000 : 30000)));
  const tap = short ? 6 : 1;
  let register = 1;
  let value = 1;
  for (let i = 0; i < length; i += 1) {
    if (i % hold === 0) {
      const feedback = (register & 1) ^ ((register >> tap) & 1);
      register = (register >> 1) | (feedback << 14);
      value = register & 1 ? 0.9 : -0.9;
    }
    data[i] = value;
  }
  return buffer;
};

const softClipCurve = (): Float32Array<ArrayBuffer> => {
  const size = 1024;
  const curve = new Float32Array(size);
  for (let i = 0; i < size; i += 1) {
    const x = (i / (size - 1)) * 2 - 1;
    curve[i] = Math.tanh(1.4 * x) / Math.tanh(1.4);
  }
  return curve;
};

const filter = (ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode => {
  const node = ctx.createBiquadFilter();
  node.type = type;
  node.frequency.value = Math.min(frequency, ctx.sampleRate / 2 - 200);
  node.Q.value = q;
  return node;
};

export const createMixer = (ctx: BaseAudioContext): Mixer => {
  const dry = ctx.createGain();
  dry.gain.value = 0.5;
  const tone = filter(ctx, 'lowpass', 9500, 0.5);
  const shaper = ctx.createWaveShaper();
  shaper.curve = softClipCurve();
  shaper.oversample = 'none';
  const output = ctx.createGain();
  output.gain.value = 0.95;
  dry.connect(tone).connect(shaper).connect(output);

  const echoSend = ctx.createGain();
  echoSend.gain.value = 0.32;
  const echoDelay = ctx.createDelay(2);
  const echoTone = filter(ctx, 'lowpass', 2800, 0.5);
  const feedback = ctx.createGain();
  feedback.gain.value = 0.36;
  echoSend.connect(echoDelay).connect(echoTone).connect(feedback).connect(echoDelay);
  echoTone.connect(dry);

  const hatBus = filter(ctx, 'highpass', 6500, 0.7);
  const snareBus = filter(ctx, 'bandpass', 1900, 0.6);
  const clapBus = filter(ctx, 'bandpass', 1300, 1.4);
  hatBus.connect(dry);
  snareBus.connect(dry);
  clapBus.connect(dry);

  const waves = new Map<Wave, PeriodicWave>([
    ['pulse12', pulseWave(ctx, 0.125)],
    ['pulse25', pulseWave(ctx, 0.25)],
    ['square', pulseWave(ctx, 0.5)],
    ['saw', sawWave(ctx)],
  ]);

  return {
    ctx,
    output,
    dry,
    echoSend,
    echoDelay,
    hatBus,
    snareBus,
    clapBus,
    noise: lfsrNoise(ctx, 1, false),
    metalNoise: lfsrNoise(ctx, 0.25, true),
    waves,
  };
};

export const stepSeconds = (style: Style): number => 60 / style.bpm / 4;

/** Sets the echo to a dotted eighth at the style's tempo. */
export const tuneEcho = (mix: Mixer, style: Style, time: number): void => {
  mix.echoDelay.delayTime.setValueAtTime(stepSeconds(style) * 3, time);
};

const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

const compileBar = (layer: Layer, bar: string, index: number): CompiledBar => {
  const events: (NoteEvent | undefined)[] = Array.from({ length: STEPS_PER_BAR }, () => undefined);
  const where = `${layer.name} bar ${index + 1}`;
  if (layer.voice.kind === 'drum') {
    if (bar.length !== STEPS_PER_BAR) throw new Error(`${where}: drum bars need ${STEPS_PER_BAR} characters`);
    [...bar].forEach((ch, step) => {
      const velocity = ch === 'X' ? 1 : ch === 'x' ? 0.8 : ch === 'o' ? 0.4 : 0;
      if (velocity > 0) events[step] = { midis: [], length: 1, velocity };
    });
    return events;
  }
  const tokens = bar.trim().split(/\s+/);
  if (tokens.length !== STEPS_PER_BAR) throw new Error(`${where}: tone bars need ${STEPS_PER_BAR} tokens`);
  tokens.forEach((token, step) => {
    if (token === '.' || token === '-') return;
    let length = 1;
    while (tokens[step + length] === '-') length += 1;
    events[step] = { midis: token.split('+').map(noteToMidi), length, velocity: 1 };
  });
  return events;
};

const compiled = new WeakMap<Layer, readonly CompiledBar[]>();

const compileLayer = (layer: Layer): readonly CompiledBar[] => {
  const cached = compiled.get(layer);
  if (cached) return cached;
  const bars = layer.bars.map((bar, i) => compileBar(layer, bar, i));
  compiled.set(layer, bars);
  return bars;
};

/** Checks every bar of a style parses. Throws with the layer and bar on the first bad one. */
export const validateStyle = (style: Style): void => {
  style.variations.forEach((variation) => variation.layers.forEach(compileLayer));
};

/** How loud a layer is at this intensity: fades in over 0.1 around its threshold. */
export const layerLevel = (intensity: number, from: number): number =>
  from <= 0 ? 1 : Math.min(1, Math.max(0, (intensity - from + 0.05) / 0.1));

export const variationAt = (style: Style, bar: number): Variation | undefined => {
  const loop = Math.floor(bar / style.bars);
  const index = style.order[loop % style.order.length] ?? 0;
  return style.variations[index];
};

const playTone = (mix: Mixer, voice: ToneVoice, event: NoteEvent, time: number, duration: number, level: number): void => {
  const { ctx } = mix;
  const peak = voice.gain * event.velocity * level;
  const noteOff = time + Math.max(duration * 0.92, voice.attack + 0.01);
  const end = noteOff + voice.release + 0.05;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(peak, time + voice.attack);
  env.gain.setTargetAtTime(peak * voice.sustain, time + voice.attack, voice.decay / 3);
  env.gain.setTargetAtTime(0, noteOff, voice.release / 4);
  env.connect(mix.dry);
  if (voice.echo) env.connect(mix.echoSend);

  const makeOsc = (midi: number): OscillatorNode => {
    const osc = ctx.createOscillator();
    const wave = mix.waves.get(voice.wave);
    if (wave) osc.setPeriodicWave(wave);
    else osc.type = voice.wave === 'triangle' ? 'triangle' : 'sine';
    const hz = midiToHz(midi);
    osc.frequency.setValueAtTime(hz, time);
    if (voice.fm) {
      const mod = ctx.createOscillator();
      const depth = ctx.createGain();
      mod.frequency.setValueAtTime(hz * voice.fm.ratio, time);
      depth.gain.setValueAtTime(hz * voice.fm.depth, time);
      depth.gain.setTargetAtTime(hz * voice.fm.depth * 0.08, time, voice.fm.decay / 3);
      mod.connect(depth).connect(osc.frequency);
      mod.start(time);
      mod.stop(end);
    }
    osc.connect(env);
    osc.start(time);
    osc.stop(end);
    return osc;
  };

  const first = event.midis[0];
  if (first === undefined) return;
  if (voice.arp !== undefined && event.midis.length > 1) {
    const osc = makeOsc(first);
    const count = Math.ceil((noteOff - time) / voice.arp);
    for (let k = 1; k < count; k += 1) {
      const midi = event.midis[k % event.midis.length] ?? first;
      osc.frequency.setValueAtTime(midiToHz(midi), time + k * voice.arp);
    }
    return;
  }
  event.midis.forEach(makeOsc);
};

const noiseHit = (
  mix: Mixer,
  buffer: AudioBuffer,
  bus: AudioNode,
  time: number,
  peak: number,
  decay: number,
  rate = 1,
): void => {
  const src = mix.ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.playbackRate.value = rate;
  const env = mix.ctx.createGain();
  env.gain.setValueAtTime(peak, time);
  env.gain.exponentialRampToValueAtTime(0.0005, time + decay);
  src.connect(env).connect(bus);
  src.start(time, Math.random() * (buffer.duration - 0.01));
  src.stop(time + decay + 0.02);
};

const sweptTone = (
  mix: Mixer,
  type: OscillatorType,
  time: number,
  peak: number,
  fromHz: number,
  toHz: number,
  sweep: number,
  decay: number,
): void => {
  const osc = mix.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(fromHz, time);
  osc.frequency.exponentialRampToValueAtTime(toHz, time + sweep);
  const env = mix.ctx.createGain();
  env.gain.setValueAtTime(peak, time);
  env.gain.exponentialRampToValueAtTime(0.0005, time + decay);
  osc.connect(env).connect(mix.dry);
  osc.start(time);
  osc.stop(time + decay + 0.02);
};

const playDrum = (mix: Mixer, voice: DrumVoice, time: number, velocity: number): void => {
  const peak = voice.gain * velocity;
  switch (voice.sound) {
    case 'kick':
      sweptTone(mix, 'sine', time, peak, 165, 44, 0.1, 0.34);
      sweptTone(mix, 'triangle', time, peak * 0.35, 900, 120, 0.015, 0.03);
      return;
    case 'snare':
      noiseHit(mix, mix.noise, mix.snareBus, time, peak * 1.6, 0.17);
      sweptTone(mix, 'triangle', time, peak * 0.6, 220, 150, 0.06, 0.09);
      return;
    case 'clap':
      [0, 0.011, 0.022].forEach((offset) => noiseHit(mix, mix.noise, mix.clapBus, time + offset, peak * 1.8, offset < 0.02 ? 0.02 : 0.16));
      return;
    case 'hat':
      noiseHit(mix, mix.metalNoise, mix.hatBus, time, peak, 0.045);
      return;
    case 'openHat':
      noiseHit(mix, mix.metalNoise, mix.hatBus, time, peak, 0.22);
      return;
    case 'shaker':
      noiseHit(mix, mix.noise, mix.hatBus, time, peak, 0.05);
      return;
    case 'rim':
      sweptTone(mix, 'triangle', time, peak, 1250, 1100, 0.02, 0.04);
      return;
    case 'tom':
      sweptTone(mix, 'triangle', time, peak, 190, 95, 0.16, 0.22);
      return;
    case 'crash':
      noiseHit(mix, mix.noise, mix.hatBus, time, peak, 1.4, 0.8);
      return;
  }
};

const CRASH_VOICE: DrumVoice = { kind: 'drum', sound: 'crash', gain: 0.1 };

/**
 * Plays one 16th note of a style. `step` counts from the start of the piece (bar = step / 16);
 * `time` is when that step falls on an unswung grid. Swing is added here.
 */
export const scheduleStep = (mix: Mixer, style: Style, step: number, time: number, intensity: number): void => {
  const bar = Math.floor(step / STEPS_PER_BAR);
  const inBar = step % STEPS_PER_BAR;
  const loopBar = bar % style.bars;
  const variation = variationAt(style, bar);
  if (!variation) return;
  const stepDur = stepSeconds(style);
  const at = time + (inBar % 2 === 1 ? style.swing * stepDur : 0);

  if (inBar === 0 && loopBar === 0 && bar > 0 && intensity >= 0.6) playDrum(mix, CRASH_VOICE, at, 1);

  for (const layer of variation.layers) {
    const level = layerLevel(intensity, layer.from);
    if (level <= 0) continue;
    const bars = compileLayer(layer);
    const event = bars[loopBar % bars.length]?.[inBar];
    if (!event) continue;
    if (layer.voice.kind === 'drum') playDrum(mix, layer.voice, at, event.velocity * level);
    else playTone(mix, layer.voice, event, at, event.length * stepDur, level);
  }
};
