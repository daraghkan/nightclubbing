// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// Each owner class's signature move: a still pose with its prop (for Reduce Motion and for people
// standing at the back of the class stage), an intro pose struck on arriving at the front, and a
// loop of timed frames. The class stage, the look editor and the club scene all read this table.

import type { ClassId } from '../data/classes';
import type { Pose } from './people';

export interface MoveFrame extends Pose {
  ms: number;
}

export interface ClassMove {
  still: Pose;
  intro: Pose;
  loop: readonly MoveFrame[];
}

const f = (ms: number, pose: Pose): MoveFrame => ({ ...pose, ms });

export const CLASS_MOVES: Readonly<Record<ClassId, ClassMove>> = {
  // Selfies beside the head, then a photo of the crowd over it, each with a flash.
  influencer: {
    still: { torso: 'selfie', legs: 'stand', flip: false, bob: 0, prop: 'phone', head: [1, 0] },
    intro: { torso: 'selfie', legs: 'step', flip: false, bob: 0, prop: 'phoneFlash', head: [1, 0] },
    loop: [
      f(500, { torso: 'selfie', legs: 'stand', flip: false, bob: 0, prop: 'phone', head: [1, 0] }),
      f(120, { torso: 'selfie', legs: 'stand', flip: false, bob: 0, prop: 'phoneFlash', head: [1, 0] }),
      f(400, { torso: 'selfie', legs: 'step', flip: false, bob: 0, prop: 'phone', head: [0, 0] }),
      f(120, { torso: 'selfie', legs: 'step', flip: false, bob: 0, prop: 'phoneFlash', head: [0, 0] }),
      f(500, { torso: 'photo', legs: 'stand', flip: false, bob: 0, prop: 'phoneHigh' }),
      f(120, { torso: 'photo', legs: 'stand', flip: false, bob: 0, prop: 'phoneHighFlash' }),
      f(600, { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneText', head: [0, 1] }),
    ],
  },
  // Headphones on, one cup held to the ear, nodding to the kick.
  dj: {
    still: { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'headphones' },
    intro: { torso: 'ear', legs: 'bend', flip: false, bob: 1, prop: 'headphones', head: [0, 1] },
    loop: [
      f(240, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'headphones' }),
      f(240, { torso: 'ear', legs: 'bend', flip: false, bob: 0, prop: 'headphones', head: [0, 1] }),
      f(240, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'headphones' }),
      f(240, { torso: 'ear', legs: 'bend', flip: false, bob: 0, prop: 'headphones', head: [0, 1] }),
      f(240, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'headphones', head: [-1, 0] }),
      f(240, { torso: 'ear', legs: 'bend', flip: false, bob: 0, prop: 'headphones', head: [-1, 1] }),
      f(240, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'headphones', head: [-1, 0] }),
      f(240, { torso: 'ear', legs: 'bend', flip: false, bob: 0, prop: 'headphones', head: [-1, 1] }),
    ],
  },
  // Head down texting, then a call.
  promoter: {
    still: { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneText', head: [0, 1] },
    intro: { torso: 'ear', legs: 'step', flip: false, bob: 0, prop: 'phoneEar', head: [1, 0] },
    loop: [
      f(260, { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneText', head: [0, 1] }),
      f(260, { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneSend', head: [0, 1] }),
      f(260, { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneText', head: [0, 1] }),
      f(260, { torso: 'clap', legs: 'stand', flip: false, bob: 0, prop: 'phoneSend', head: [0, 1] }),
      f(700, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'phoneEar', head: [1, 0] }),
      f(500, { torso: 'ear', legs: 'step', flip: false, bob: 0, prop: 'phoneEar', head: [0, 0] }),
      f(700, { torso: 'ear', legs: 'stand', flip: false, bob: 0, prop: 'phoneEar', head: [1, 0] }),
    ],
  },
  // The Melbourne shuffle: running-man steps and heel-toe, fast, glow stick pumping.
  raver: {
    still: { torso: 'fist', legs: 'stand', flip: false, bob: 0, prop: 'glowStick' },
    intro: { torso: 'fist', legs: 'run', flip: false, bob: 0, prop: 'glowStick' },
    loop: [
      f(120, { torso: 'fist', legs: 'run', flip: false, bob: 0, prop: 'glowStick' }),
      f(120, { torso: 'idle', legs: 'stand', flip: false, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'run', flip: true, bob: 0, prop: 'glowStick' }),
      f(120, { torso: 'idle', legs: 'stand', flip: true, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'run', flip: false, bob: 0, prop: 'glowStick' }),
      f(120, { torso: 'idle', legs: 'stand', flip: false, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'run', flip: true, bob: 0, prop: 'glowStick' }),
      f(120, { torso: 'idle', legs: 'stand', flip: true, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'heels', flip: false, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'toes', flip: true, bob: 0, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'heels', flip: false, bob: 1, prop: 'glowStick' }),
      f(120, { torso: 'fist', legs: 'toes', flip: true, bob: 0, prop: 'glowStick' }),
    ],
  },
  // Waving a gold card over their head.
  trustfund: {
    still: { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'card' },
    intro: { torso: 'point', legs: 'step', flip: false, bob: 0, prop: 'card', head: [1, 0] },
    loop: [
      f(180, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'card' }),
      f(180, { torso: 'wave', legs: 'stand', flip: false, bob: 0, prop: 'cardTilt' }),
      f(180, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'card' }),
      f(180, { torso: 'wave', legs: 'stand', flip: false, bob: 0, prop: 'cardTilt' }),
      f(180, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'card' }),
      f(180, { torso: 'wave', legs: 'stand', flip: false, bob: 0, prop: 'cardTilt' }),
      f(900, { torso: 'point', legs: 'step', flip: false, bob: 0, prop: 'card', head: [1, 0] }),
    ],
  },
  // Flair: a bottle tossed up beside the head, spun and caught.
  bartender: {
    still: { torso: 'shake', legs: 'stand', flip: false, bob: 0, prop: 'bottle' },
    intro: { torso: 'point', legs: 'step', flip: false, bob: 0, prop: 'bottleFlip' },
    loop: [
      f(400, { torso: 'shake', legs: 'stand', flip: false, bob: 0, prop: 'bottle' }),
      f(110, { torso: 'shake', legs: 'bend', flip: false, bob: 1, prop: 'bottle' }),
      f(110, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'bottleUp' }),
      f(110, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'bottleFlip' }),
      f(110, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'bottleSide' }),
      f(110, { torso: 'point', legs: 'stand', flip: false, bob: 0, prop: 'bottle' }),
      f(160, { torso: 'shake', legs: 'bend', flip: false, bob: 1, prop: 'bottle' }),
      f(500, { torso: 'shake', legs: 'step', flip: false, bob: 0, prop: 'bottle' }),
    ],
  },
  // Arms crossed, shaking the head slowly.
  bouncer: {
    still: { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece' },
    intro: { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece', head: [-1, 0] },
    loop: [
      f(900, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece' }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece', head: [-1, 0] }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece' }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece', head: [1, 0] }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece' }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece', head: [-1, 0] }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece' }),
      f(180, { torso: 'crossed', legs: 'stand', flip: false, bob: 0, prop: 'earpiece', head: [1, 0] }),
    ],
  },
};

export const loopLength = (id: ClassId): number => CLASS_MOVES[id].loop.reduce((sum, frame) => sum + frame.ms, 0);

// The frame of a class's loop after ms milliseconds, wrapping round.
export const moveFrame = (id: ClassId, ms: number): Pose => {
  const move = CLASS_MOVES[id];
  let t = ((ms % loopLength(id)) + loopLength(id)) % loopLength(id);
  for (const frame of move.loop) {
    if (t < frame.ms) return frame;
    t -= frame.ms;
  }
  return move.still;
};
