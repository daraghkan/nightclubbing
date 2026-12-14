import { validateStyle } from './engine';
import { STYLES, STYLE_IDS } from './patterns/index';
import type { StyleId } from './patterns/index';
import { createMusicPlayer } from './player';
import { encodeWav, measureLevels, renderStyle } from './render';
import type { LevelReport } from './render';

// Dev-only listening page for the music (audio-demo.html). Not part of the game build.

interface RenderResult {
  readonly base64: string;
  readonly renderMs: number;
  readonly seconds: number;
  readonly levels: LevelReport;
}

declare global {
  interface Window {
    nightclubAudio?: {
      render(style: StyleId, seconds: number, sampleRate: number): Promise<RenderResult>;
    };
  }
}

STYLE_IDS.forEach((id) => validateStyle(STYLES[id]));

const player = createMusicPlayer();

const byId = <T extends HTMLElement>(id: string, type: new () => T): T => {
  const el = document.getElementById(id);
  if (!(el instanceof type)) throw new Error(`Missing #${id}`);
  return el;
};

const buttons = byId('styles', HTMLDivElement);
const stopButton = byId('stop', HTMLButtonElement);
const intensity = byId('intensity', HTMLInputElement);
const intensityValue = byId('intensity-value', HTMLOutputElement);
const volume = byId('volume', HTMLInputElement);
const mute = byId('mute', HTMLInputElement);
const status = byId('status', HTMLParagraphElement);
const download = byId('download', HTMLButtonElement);

let selected: StyleId = 'house';

STYLE_IDS.forEach((id) => {
  const style = STYLES[id];
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = `${style.name} · ${style.bpm}`;
  button.addEventListener('click', () => {
    selected = id;
    void player.start(id);
  });
  buttons.append(button);
});

stopButton.addEventListener('click', () => player.stop());
intensity.addEventListener('input', () => {
  player.setIntensity(Number(intensity.value));
  intensityValue.value = Number(intensity.value).toFixed(2);
});
volume.addEventListener('input', () => player.setVolume(Number(volume.value)));
mute.addEventListener('change', () => player.mute(mute.checked));
player.setIntensity(Number(intensity.value));
player.setVolume(Number(volume.value));

setInterval(() => {
  const s = player.status();
  status.textContent = s.playing
    ? `${STYLES[s.style ?? 'house'].name} · bar ${s.bar + 1} · ${s.variation ?? ''} · audio ${s.context}`
    : `Stopped · audio ${s.context}`;
}, 250);

const toBase64 = (bytes: ArrayBuffer): string => {
  const view = new Uint8Array(bytes);
  let binary = '';
  for (let i = 0; i < view.length; i += 0x8000) binary += String.fromCharCode(...view.subarray(i, i + 0x8000));
  return btoa(binary);
};

const render = async (style: StyleId, seconds: number, sampleRate: number): Promise<RenderResult> => {
  const started = performance.now();
  const buffer = await renderStyle(style, { seconds, sampleRate });
  const renderMs = performance.now() - started;
  return { base64: toBase64(encodeWav(buffer)), renderMs, seconds, levels: measureLevels(buffer) };
};

window.nightclubAudio = { render };

download.addEventListener('click', () => {
  download.disabled = true;
  void renderStyle(selected, { seconds: 28, sampleRate: 22050 })
    .then((buffer) => {
      const url = URL.createObjectURL(new Blob([encodeWav(buffer)], { type: 'audio/wav' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${selected}.wav`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    })
    .finally(() => {
      download.disabled = false;
    });
});
