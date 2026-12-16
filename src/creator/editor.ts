// The look editor: a live preview at 3x that plays the class's select act, two tabs of colour
// swatches, a randomise button and a button back to the class look. It keeps its own state and
// redraws only itself, so the preview keeps moving while the player taps through colours.

import type { ClassId } from '../data/classes';
import { PRESETS, classSpec, ownColour, presetColour, randomSpec, slotsOf, withChoice } from '../looks';
import type { LookSpec, Slot, SlotValue } from '../looks';
import { drawCast } from '../scene/cast/draw';
import { frameAt } from '../scene/owners';
import { shadeRuns } from '../ui/shade';
import type { Run } from '../ui/shade';

// A class's figure is fixed: only its colours change (art bible section 4). Each slot offers the
// class's own colour, then a short list of preset ramps.
export type EditorTab = 'colours' | 'skin';
const TABS: readonly { id: EditorTab; name: string; slots: readonly Slot[] }[] = [
  { id: 'colours', name: 'Colours', slots: ['hair', 'top', 'bottoms'] },
  { id: 'skin', name: 'Skin', slots: ['skin'] },
];

export interface Editor {
  spec: () => LookSpec;
  destroy: () => void;
}

interface Options {
  classId: ClassId;
  spec: LookSpec;
  onChange: (spec: LookSpec) => void;
}

// The preview canvas is in art pixels (shown at 2 CSS pixels each); the person stands at 3x.
const WIDTH = 88;
const HEIGHT = 100;
const ZOOM = 3;

const LABELS: Readonly<Record<Slot, string>> = { hair: 'Hair', top: 'Top', bottoms: 'Bottoms', skin: 'Skin' };
const OWN = 'own';

const swatches = (classId: ClassId, spec: LookSpec, slot: Slot): string => {
  const label = LABELS[slot];
  const current = spec.choices[slot];
  const list: { value: string; colour: string; name: string }[] = [
    { value: OWN, colour: ownColour(classId, slot), name: `${label}: class colour` },
    ...(PRESETS[slot] as readonly SlotValue[]).map((v, i) => ({ value: String(v), colour: presetColour(slot, v), name: `${label} ${i + 1}` })),
  ];
  const on = current === undefined ? OWN : String(current);
  return `
  <div class="ed-row ed-swatch-row">
    <span class="ed-label">${label}</span>
    <div class="ed-swatches" role="radiogroup" aria-label="${label}">
      ${list
        .map(
          (s) =>
            `<button class="ed-swatch${s.value === on ? ' on' : ''}" role="radio" aria-checked="${s.value === on}" aria-label="${s.name}" style="--sw:${s.colour}" data-ed="colour" data-slot="${slot}" data-value="${s.value}"></button>`,
        )
        .join('')}
    </div>
  </div>`;
};

const controls = (classId: ClassId, spec: LookSpec, tab: EditorTab): string => {
  const allowed = slotsOf(classId);
  const slots = (TABS.find((t) => t.id === tab)?.slots ?? []).filter((s) => allowed.includes(s));
  return slots.map((slot) => swatches(classId, spec, slot)).join('');
};

export const mountEditor = (host: HTMLElement, options: Options): Editor => {
  let spec = options.spec;
  let tab: EditorTab = 'colours';
  let dancing = true;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  host.innerHTML = `
    <div class="ed-preview window">
      <canvas class="ed-canvas" width="${WIDTH}" height="${HEIGHT}" role="img" aria-label="Your character"></canvas>
      <div class="ed-tools">
        <button class="btn secondary small" data-ed="dance" aria-pressed="true">Stand still</button>
        <button class="btn secondary small" data-ed="random">Randomise</button>
        <button class="btn ghost small" data-ed="reset">Class look</button>
      </div>
    </div>
    <div class="ed-tabs" role="tablist"></div>
    <div class="ed-controls window" role="tabpanel"></div>`;
  const canvas = host.querySelector<HTMLCanvasElement>('.ed-canvas');
  const tabsEl = host.querySelector<HTMLElement>('.ed-tabs');
  const controlsEl = host.querySelector<HTMLElement>('.ed-controls');
  const danceButton = host.querySelector<HTMLElement>('[data-ed="dance"]');
  const g = canvas?.getContext('2d', { willReadFrequently: true });
  if (!canvas || !tabsEl || !controlsEl || !g) throw new Error('Look editor markup is missing');
  g.imageSmoothingEnabled = false;

  const renderControls = (): void => {
    tabsEl.innerHTML = TABS.map(
      (t) =>
        `<button class="btn ${t.id === tab ? 'primary' : 'secondary'} small" role="tab" aria-selected="${t.id === tab}" data-ed="tab" data-tab="${t.id}">${t.name}</button>`,
    ).join('');
    controlsEl.innerHTML = controls(options.classId, spec, tab);
  };

  const set = (next: LookSpec): void => {
    spec = next;
    renderControls();
    options.onChange(spec);
  };

  const onClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-ed]');
    if (!button) return;
    switch (button.dataset.ed) {
      case 'tab':
        tab = (TABS.find((t) => t.id === button.dataset.tab) ?? TABS[0] ?? { id: 'colours' }).id;
        renderControls();
        return;
      case 'colour': {
        const slot = button.dataset.slot as Slot | undefined;
        const raw = button.dataset.value ?? OWN;
        if (!slot) return;
        const value: SlotValue | undefined = raw === OWN ? undefined : slot === 'skin' ? Number(raw) : raw;
        set(withChoice(options.classId, spec, slot, value));
        return;
      }
      case 'random':
        set(randomSpec(options.classId));
        return;
      case 'reset':
        set(classSpec(options.classId));
        return;
      case 'dance':
        dancing = !dancing;
        button.textContent = dancing ? 'Stand still' : 'Class move';
        button.setAttribute('aria-pressed', String(dancing));
        return;
    }
  };

  let raf: number | null = null;
  const draw = (now: number): void => {
    g.fillStyle = '#090d20';
    g.fillRect(0, 0, WIDTH, HEIGHT);
    // A small lit floor under the feet.
    g.fillStyle = '#211c3e';
    g.fillRect(0, HEIGHT - 11, WIDTH, 11);
    g.fillStyle = '#2e2463';
    g.fillRect(0, HEIGHT - 11, WIDTH, 1);
    shadeRuns(
      g,
      Array.from({ length: HEIGHT - 6 }, (_, y): Run => {
        const half = 11 + Math.floor(y * 0.18);
        return [WIDTH / 2 - half, y, half * 2];
      }),
      1,
    );
    // The class's select act. With Reduce Motion the preview holds the first idle frame.
    const moving = dancing && !reduced.matches;
    drawCast(g, spec, moving ? 'select' : 'idle', moving ? frameAt('select', now) : 0, 'SE', WIDTH / 2, HEIGHT - 6, ZOOM);
    raf = window.requestAnimationFrame(draw);
  };

  host.addEventListener('click', onClick);
  renderControls();
  if (danceButton) danceButton.textContent = 'Stand still';
  raf = window.requestAnimationFrame(draw);

  return {
    spec: () => spec,
    destroy: () => {
      if (raf !== null) window.cancelAnimationFrame(raf);
      raf = null;
      host.removeEventListener('click', onClick);
    },
  };
};
