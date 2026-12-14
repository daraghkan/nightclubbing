// Pixel art: Copyright (c) 2026 Daragh Kan. All rights reserved.
// This file is artwork drawn in code. It is not covered by the AGPL-3.0 licence of the rest of
// the code; see TRADEMARKS.md.

// The class pick: the seven classes stand in a circle on a turning stage, with the locked classes
// as dark silhouettes in a ring behind them. Swipe, drag, tap the arrows or use the arrow keys to
// turn it. With Reduce Motion the stage snaps one place at a time instead of spinning.

import { CLASS_LOOKS } from '../scene/people';
import type { Look } from '../scene/sprites';
import type { ClassId } from '../data/classes';
import { DANCE, STILL, drawPerson } from './sprite';
import type { Pose } from './sprite';

export interface Carousel {
  turn: (steps: number) => void;
  destroy: () => void;
}

interface Options {
  classes: readonly ClassId[];
  lockedCount: number;
  start: number;
  // Called whenever a different class comes to the front.
  onFront: (index: number) => void;
}

// Canvas size in pixels; shown at one canvas pixel per CSS pixel, so the art stays sharp.
const WIDTH = 360;
const HEIGHT = 232;
const CX = WIDTH / 2;
const RING = { rx: 132, ry: 30, feetY: 196 };
const BACK = { rx: 172, ry: 12, feetY: 112 };
const FRONT_SCALE = 3;
// Pixels of drag that turn the stage by one place.
const DRAG_STEP = 70;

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
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Canvas 2D is not available');
  g.imageSmoothingEnabled = false;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let angle = options.start;
  let target = options.start;
  let front = mod(Math.round(angle), count);
  let raf: number | null = null;
  let last = performance.now();
  let drag: { id: number; x: number; angle: number; moved: number; time: number } | null = null;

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

  const drawStage = (turn: number): void => {
    // Back wall, dark, with a soft band of light.
    px(0, 0, WIDTH, HEIGHT, '#0a0614');
    for (let y = 40; y < 150; y += 2) px(0, y, WIDTH, 1, y % 4 === 0 ? '#150b26' : '#120a1c');
    // The far ring's platform.
    ellipse(CX, BACK.feetY + 2, BACK.rx + 14, BACK.ry + 4, '#150b26');
    // The turning stage: rim, top and lights round the edge that move with it.
    ellipse(CX, RING.feetY + 6, RING.rx + 30, RING.ry + 12, '#120a1c');
    ellipse(CX, RING.feetY + 2, RING.rx + 26, RING.ry + 10, '#3f2668');
    ellipse(CX, RING.feetY, RING.rx + 24, RING.ry + 8, '#21123a');
    ellipse(CX, RING.feetY - 1, RING.rx - 10, RING.ry - 4, '#2e1a4f');
    const lights = 24;
    for (let i = 0; i < lights; i += 1) {
      const a = ((i - turn * (lights / count)) * Math.PI * 2) / lights;
      const x = CX + (RING.rx + 22) * Math.sin(a);
      const y = RING.feetY + 2 + (RING.ry + 8) * Math.cos(a);
      if (Math.cos(a) > -0.2) px(x - 1, y - 1, 2, 2, i % 3 === 0 ? '#ffd23f' : i % 3 === 1 ? '#ff3d9a' : '#2ee6ff');
    }
    // Spotlight on whoever is at the front.
    g.globalAlpha = 0.13;
    for (let y = 0; y < RING.feetY + RING.ry; y += 1) {
      const half = 14 + (y / (RING.feetY + RING.ry)) * 40;
      px(CX - half, y, half * 2, 1, '#fff2d6');
    }
    g.globalAlpha = 0.2;
    ellipse(CX, RING.feetY + RING.ry, 40, 7, '#fff2d6');
    g.globalAlpha = 1;
  };

  const lock = (x: number, y: number): void => {
    // A small padlock over a silhouette.
    px(x - 2, y - 4, 4, 1, '#a8a2c0');
    px(x - 3, y - 3, 1, 3, '#a8a2c0');
    px(x + 2, y - 3, 1, 3, '#a8a2c0');
    px(x - 4, y, 8, 6, '#ffd23f');
    px(x - 4, y + 5, 8, 1, '#a8601a');
    px(x - 1, y + 2, 2, 2, '#120a1c');
  };

  const draw = (now: number): void => {
    const beat = Math.floor(now / 380);
    drawStage(angle);
    // Locked classes: a ring of silhouettes behind, turning the other way, slower.
    const backs: { depth: number; paint: () => void }[] = [];
    for (let i = 0; i < options.lockedCount; i += 1) {
      const a = ((i + angle * 0.5) * Math.PI * 2) / options.lockedCount + Math.PI;
      const depth = (Math.cos(a) + 1) / 2;
      const x = CX + BACK.rx * Math.sin(a);
      const y = BACK.feetY + BACK.ry * Math.cos(a);
      const scale = 1 + depth * 0.5;
      const look = looks[i % count] ?? CLASS_LOOKS.promoter;
      backs.push({
        depth,
        paint: () => {
          drawPerson(g, look, STILL, x, y, scale, { kind: 'silhouette' });
          if (depth > 0.25) lock(x, y - 36 * scale - 6);
        },
      });
    }
    backs.sort((p, q) => p.depth - q.depth).forEach((b) => b.paint());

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
        const isFront = p.i === front && Math.abs(angle - target) < 0.05;
        const pose: Pose = isFront && !reduced.matches ? (DANCE[beat % DANCE.length] ?? STILL) : STILL;
        // Shadow at the feet.
        g.globalAlpha = 0.35;
        ellipse(p.x, p.y, Math.round(7 * scale), Math.max(1, Math.round(1.5 * scale)), '#07040d');
        g.globalAlpha = 1;
        // Whole-pixel scale at rest at the front, so the chosen class is crisp.
        const s = isFront ? FRONT_SCALE : scale;
        drawPerson(g, p.look, pose, p.x, p.y, s, { kind: 'dim', level: Math.round((1 - p.depth) * 5) });
      });
  };

  const tick = (now: number): void => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!drag) {
      if (reduced.matches) angle = target;
      else {
        const diff = target - angle;
        angle = Math.abs(diff) < 0.002 ? target : angle + diff * (1 - Math.exp(-dt * 7));
      }
    }
    const nowFront = mod(Math.round(angle), count);
    if (nowFront !== front) {
      front = nowFront;
      options.onFront(front);
    }
    draw(now);
    raf = window.requestAnimationFrame(tick);
  };

  const turn = (steps: number): void => {
    target = Math.round(target) + steps;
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
    target = quick && Math.abs(moved - start) < 0.5 ? Math.round(start) + (dx < 0 ? 1 : -1) : Math.round(moved);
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
      host.removeEventListener('keydown', onKey);
      host.removeEventListener('click', onClick);
    },
  };
};
