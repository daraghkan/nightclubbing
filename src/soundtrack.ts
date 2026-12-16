import { music } from './audio/index';
import type { StyleId } from './audio/index';

// Glue between the game screens and the music player. Phones allow sound only after a tap, so
// the wanted music is stored and starts on the first tap. Mute is remembered in this browser.

export interface MusicCue {
  // The style to play, or null for silence.
  style: StyleId | null;
  // 0 to 1: how full the club feels. More layers come in as it rises.
  intensity: number;
  // A short loop that switches at once, for hearing a style before picking it.
  preview?: boolean;
}

// Bars in a preview loop: about 5 to 11 seconds, from drum and bass to hip hop.
const PREVIEW_BARS = 4;

const MUTE_KEY = 'nightclubbing:music-muted';

const loadMuted = (): boolean => {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1';
  } catch (error: unknown) {
    console.warn('Could not read the music setting; music is on.', error);
    return false;
  }
};

let muted = loadMuted();
let cue: MusicCue = { style: null, intensity: 0 };
let unlocked = false;

const apply = (): void => {
  if (!unlocked) return;
  music.setIntensity(cue.intensity);
  if (cue.style !== null && !muted) {
    const options = cue.preview ? { immediate: true, loopBars: PREVIEW_BARS } : {};
    void music.start(cue.style, options).catch((error: unknown) => console.warn('Music could not start.', error));
  } else if (music.status().playing) {
    music.stop();
  }
};

export const musicMuted = (): boolean => muted;

// Call from a tap handler. The first call lets the music start.
export const unlockMusic = (): void => {
  if (unlocked) return;
  unlocked = true;
  apply();
};

export const cueMusic = (next: MusicCue): void => {
  cue = { style: next.style, intensity: Math.min(1, Math.max(0, next.intensity)), preview: next.preview === true };
  apply();
};

export const toggleMusicMute = (): void => {
  muted = !muted;
  try {
    if (muted) window.localStorage.setItem(MUTE_KEY, '1');
    else window.localStorage.removeItem(MUTE_KEY);
  } catch (error: unknown) {
    console.warn('Could not save the music setting; it lasts until this page reloads.', error);
  }
  apply();
};

// A short whoosh over the music, for the class stage turning. Silent when the music is off.
export const playWhoosh = (): void => {
  if (muted || !unlocked) return;
  music.whoosh();
};
