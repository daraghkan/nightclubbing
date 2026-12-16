// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// The class pick: the seven classes stand in a circle on a turning stage. Swipe, drag, tap the
// arrows or use the arrow keys to turn it. With Reduce Motion the stage snaps one place at a time instead of spinning.
// When a class settles at the front, a spotlight sweeps onto them, they step forward with a
// sparkle and strike their intro pose, then loop their class move and say their lines in a
// speech bubble. Everyone else holds their prop. With Reduce Motion the front class fades in and
// holds a still pose, and the bubble still shows.

import { CLASS_LOOKS } from '../scene/people';
import { PERSON_HEIGHT } from '../scene/sprites';
import type { Look } from '../scene/sprites';
import type { ClassId } from '../data/classes';
import { lineFor } from '../data/classLines';
import { CLASS_MOVES, moveFrame } from '../scene/classMoves';
import { drawPerson } from './sprite';
import type { Pose } from './sprite';
import { ellipseRuns, shadeRuns } from '../ui/shade';
import type { Run } from '../ui/shade';

export interface Carousel {
  turn: (steps: number) => void;
  destroy: () => void;
}

interface Options {
  classes: readonly ClassId[];
  start: number;
  // Called whenever a different class comes to the front, including in passing during a spin.
  onFront: (index: number) => void;
  // Called once the stage stops with a different class at the front.
  onSettle: (index: number) => void;
  // Called when a turn starts, for the whoosh.
  onSpin: () => void;
}

// Canvas size in pixels; shown at one canvas pixel per CSS pixel, so the art stays sharp.
const WIDTH = 360;
const HEIGHT = 200;
const CX = WIDTH / 2;
const RING = { rx: 132, ry: 30, feetY: 164 };
const FRONT_SCALE = 3;
// Pixels of drag that turn the stage by one place.
const DRAG_STEP = 70;
// The arrival: spotlight sweep, step forward and sparkle, all inside this many milliseconds.
const INTRO_MS = 420;
const FADE_MS = 160;
const STEP_OUT = 4;
// Speech bubble: first shown this long after arriving, then on for SAY_MS in every SAY_CYCLE_MS.
const SAY_DELAY_MS = 600;
const SAY_MS = 2800;
const SAY_CYCLE_MS = 5200;
// Top of the front person's head, as a share of the canvas height, for the bubble.
const HEAD_TOP = (RING.feetY + STEP_OUT - PERSON_HEIGHT * FRONT_SCALE + 14) / HEIGHT;

const mod = (n: number, m: number): number => ((n % m) + m) % m;

export const mountCarousel = (host: HTMLElement, options: Options): Carousel => {
  const count = options.classes.length;
  const looks: Look[] = options.classes.map((id) => CLASS_LOOKS[id]);
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  canvas.className = 'carousel-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const g = canvas.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('Canvas 2D is not available');
  g.imageSmoothingEnabled = false;

  const bubble = document.createElement('p');
  bubble.className = 'speech';
  bubble.setAttribute('aria-hidden', 'true');
  bubble.hidden = true;
  bubble.style.top = `${(HEAD_TOP * 100).toFixed(1)}%`;
  host.append(bubble);

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let angle = options.start;
  let target = options.start;
  let front = mod(Math.round(angle), count);
  let raf: number | null = null;
  let last = performance.now();
  let drag: { id: number; x: number; angle: number; moved: number; time: number } | null = null;
  // The class that last settled at the front, when it arrived, and which way the stage turned.
  let settled = -1;
  let arrivedAt = performance.now();
  let turnDir = 1;
  let stepOut = reduced.matches ? 0 : STEP_OUT;
  let said = '';
  let first = true;

  const px = (x: number, y: number, w: number, h: number, colour: string): void => {
    g.fillStyle = colour;
    g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // A filled ellipse drawn as pixel rows, so the stage edge stays hard.
  const ellipse = (cx: number, cy: number, rx: number, ry: number, colour: string): void => {
    for (let dy = -ry; dy <= ry; dy += 1) {
      const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry))));
      px(cx - half, cy + dy, half * 2, 1, colour);
    }
  };

  const drawStage = (turn: number, sweep: number, glow: number): void => {
    // Back wall, dark, with a soft band of light.
    px(0, 0, WIDTH, HEIGHT, '#090d20');
    for (let y = 20; y < 130; y += 2) px(0, y, WIDTH, 1, y % 4 === 0 ? '#090d20' : '#090d20');
    // The turning stage: rim, top and lights round the edge that move with it.
    ellipse(CX, RING.feetY + 6, RING.rx + 30, RING.ry + 12, '#090d20');
    ellipse(CX, RING.feetY + 2, RING.rx + 26, RING.ry + 10, '#2e2463');
    ellipse(CX, RING.feetY, RING.rx + 24, RING.ry + 8, '#211c3e');
    ellipse(CX, RING.feetY - 1, RING.rx - 10, RING.ry - 4, '#34264f');
    const lights = 24;
    for (let i = 0; i < lights; i += 1) {
      const a = ((i - turn * (lights / count)) * Math.PI * 2) / lights;
      const x = CX + (RING.rx + 22) * Math.sin(a);
      const y = RING.feetY + 2 + (RING.ry + 8) * Math.cos(a);
      if (Math.cos(a) > -0.2) px(x - 1, y - 1, 2, 2, i % 3 === 0 ? '#edb42e' : i % 3 === 1 ? '#fa4eaa' : '#70f1e3');
    }
    // Spotlight on whoever is at the front. It sweeps in from the side on arrival, swinging from
    // a lamp above the stage, and glows brighter for a moment as it lands.
    // It lifts what it falls on one step up the night ramp, two as it flares.
    const floor = RING.feetY + RING.ry;
    const beam = Array.from({ length: floor }, (_, y): Run => {
      const half = 14 + (y / floor) * 40;
      return [CX + sweep * (y / floor) - half, y, half * 2];
    });
    shadeRuns(g, [...beam, ...ellipseRuns(Math.round(CX + sweep), floor, 40, 7)], glow > 0.5 ? 2 : 1);
  };

  // Pixel stars bursting out round the new arrival.
  const sparkle = (x: number, feetY: number, p: number): void => {
    const colours = ['#edb42e', '#f6ebef', '#70f1e3', '#fa4eaa'];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r = 26 + p * 34;
      const sx = Math.round(x + Math.cos(a) * r * 1.1);
      const sy = Math.round(feetY - 56 + Math.sin(a) * r * 1.3);
      const c = colours[i % colours.length] ?? '#f6ebef';
      const size = p < 0.6 ? 3 : 2;
      px(sx - size, sy, size * 3, size, c);
      px(sx, sy - size, size, size * 3, c);
      if (p < 0.4) px(sx, sy, size, size, '#f6ebef');
    }
  };

  const draw = (now: number): void => {
    const still = reduced.matches;
    const atRest = Math.abs(angle - target) < 0.05 && !drag;
    const since = now - arrivedAt;
    const intro = atRest && !still && since < INTRO_MS ? since / INTRO_MS : 1;
    // Spotlight: swings in over the first half of the arrival, flares as it lands.
    const sweepP = Math.min(1, intro * 2);
    const sweep = still || !atRest ? 0 : -turnDir * 90 * (1 - sweepP) ** 2;
    const glow = still || !atRest ? 0 : intro < 1 ? Math.max(0, 1 - Math.abs(intro - 0.5) * 2.5) : 0;
    drawStage(angle, sweep, glow);
    // The seven classes, back to front.
    const people = looks.map((look, i) => {
      const a = ((i - angle) * Math.PI * 2) / count;
      const depth = (Math.cos(a) + 1) / 2;
      return { look, i, depth, x: CX + RING.rx * Math.sin(a), y: RING.feetY + RING.ry * Math.cos(a) };
    });
    people
      .sort((p, q) => p.depth - q.depth)
      .forEach((p) => {
        const scale = 1.2 + (FRONT_SCALE - 1.2) * p.depth ** 2;
        const id = options.classes[p.i];
        const isFront = p.i === front && atRest;
        const move = id ? CLASS_MOVES[id] : null;
        let pose: Pose = move?.still ?? { torso: 'idle', legs: 'stand', flip: false, bob: 0 };
        if (isFront && id && move && !still) pose = intro < 1 ? move.intro : moveFrame(id, since - INTRO_MS);
        const y = p.i === front ? p.y + Math.round(stepOut) : p.y;
        // Shadow at the feet.
        shadeRuns(g, ellipseRuns(Math.round(p.x), y, Math.round(7 * scale), Math.max(1, Math.round(1.5 * scale))), -1);
        // With Reduce Motion the new front class fades in quickly instead.
        g.globalAlpha = isFront && still ? Math.min(1, since / FADE_MS) : 1;
        // Whole-pixel scale at rest at the front, so the chosen class is crisp.
        const s = isFront ? FRONT_SCALE : scale;
        drawPerson(g, p.look, pose, p.x, y, s, { kind: 'dim', level: Math.round((1 - p.depth) * 5) });
        g.globalAlpha = 1;
        if (isFront && !still && intro > 0.35 && intro < 1) sparkle(p.x, y, (intro - 0.35) / 0.65);
      });
    speak(now, atRest);
  };

  // The front class says one of its lines every few seconds once it has settled.
  const speak = (now: number, atRest: boolean): void => {
    const id = options.classes[front];
    const t = now - arrivedAt - SAY_DELAY_MS;
    const on = atRest && id !== undefined && settled === front && t >= 0 && t % SAY_CYCLE_MS < SAY_MS;
    const text = on && id ? lineFor(id, Math.floor(t / SAY_CYCLE_MS)) : '';
    if (text === said) return;
    said = text;
    bubble.hidden = text === '';
    bubble.textContent = text;
  };

  const tick = (now: number): void => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!drag) {
      if (reduced.matches) angle = target;
      else {
        const diff = target - angle;
        // Quick, so a new class arrives in about a third of a second.
        angle = Math.abs(diff) < 0.02 ? target : angle + diff * (1 - Math.exp(-dt * 14));
      }
    }
    const nowFront = mod(Math.round(angle), count);
    if (nowFront !== front) {
      front = nowFront;
      options.onFront(front);
    }
    const atRest = !drag && angle === target;
    if (atRest && mod(target, count) !== settled) {
      settled = mod(target, count);
      arrivedAt = now;
      // The first class on the stage is already there: no arrival.
      if (first) arrivedAt = now - INTRO_MS;
      options.onSettle(settled);
    }
    // The front class steps forward once the stage stops, and back into the circle as it turns.
    const goal = atRest && !reduced.matches ? STEP_OUT : 0;
    stepOut += (goal - stepOut) * (1 - Math.exp(-dt * 18));
    first = false;
    draw(now);
    raf = window.requestAnimationFrame(tick);
  };

  const turn = (steps: number): void => {
    target = Math.round(target) + steps;
    if (steps !== 0) {
      turnDir = steps > 0 ? 1 : -1;
      options.onSpin();
    }
    if (reduced.matches) angle = target;
  };

  const onDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, angle, moved: 0, time: performance.now() };
    canvas.setPointerCapture(event.pointerId);
  };
  const onMove = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    drag.moved = Math.max(drag.moved, Math.abs(dx));
    // With Reduce Motion the stage does not follow the finger; it snaps when the swipe ends.
    if (!reduced.matches) angle = drag.angle - dx / DRAG_STEP;
  };
  const onUp = (event: PointerEvent): void => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const quick = performance.now() - drag.time < 300;
    const start = drag.angle;
    drag = null;
    if (Math.abs(dx) < 8) {
      // A tap on someone at the side brings them to the front.
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * WIDTH;
      if (x < CX - 60) turn(-1);
      else if (x > CX + 60) turn(1);
      else target = Math.round(target);
      return;
    }
    if (reduced.matches) {
      if (Math.abs(dx) >= 30) turn(dx < 0 ? 1 : -1);
      return;
    }
    // A quick flick goes at least one place.
    const moved = start - dx / DRAG_STEP;
    const before = Math.round(start);
    target = quick && Math.abs(moved - start) < 0.5 ? before + (dx < 0 ? 1 : -1) : Math.round(moved);
    if (target !== before) {
      turnDir = target > before ? 1 : -1;
      options.onSpin();
    }
  };
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'ArrowLeft') turn(-1);
    else if (event.key === 'ArrowRight') turn(1);
    else return;
    event.preventDefault();
  };
  const onClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-turn]');
    if (!button) return;
    turn(Number(button.dataset.turn));
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  host.addEventListener('keydown', onKey);
  host.addEventListener('click', onClick);
  raf = window.requestAnimationFrame(tick);

  return {
    turn,
    destroy: () => {
      if (raf !== null) window.cancelAnimationFrame(raf);
      raf = null;
      bubble.remove();
      host.removeEventListener('keydown', onKey);
      host.removeEventListener('click', onClick);
    },
  };
};
