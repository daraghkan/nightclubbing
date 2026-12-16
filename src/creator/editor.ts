// The look editor: a big live preview that plays the class move or stands holding the class prop, tabs of options, colour swatches,
// a randomise button and a button back to the class look. It keeps its own state and redraws
// only itself, so the preview keeps moving while the player taps through options.

import type { ClassId } from '../data/classes';
import { CLOTH_SWATCHES, HAIR_SWATCHES, NAMES, OUTER_CHOICES, PRINT_SWATCHES, classSpec, randomSpec, toLook } from '../looks';
import type { LookSpec } from '../looks';
import { BODIES, BOTTOMS, EYE_COLOURS, FOOTWEAR, HAIR_STYLES, HAT_STYLES, SKIN_TONES, TOPS } from '../scene/sprites';
import { CLASS_MOVES, moveFrame } from '../scene/classMoves';
import { drawPerson } from './sprite';
import { shadeRuns } from '../ui/shade';
import type { Run } from '../ui/shade';

export type EditorTab = 'body' | 'hair' | 'clothes' | 'extras';
const TABS: readonly { id: EditorTab; name: string }[] = [
  { id: 'body', name: 'Body' },
  { id: 'hair', name: 'Hair' },
  { id: 'clothes', name: 'Clothes' },
  { id: 'extras', name: 'Extras' },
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

const WIDTH = 140;
const HEIGHT = 236;
const SCALE = 6;

type CycleField = 'body' | 'hair' | 'hat' | 'top' | 'bottom' | 'outer' | 'footwear';
type ColourField = 'hairColour' | 'hatColour' | 'topColour' | 'bottomColour' | 'outerColour' | 'shoeColour';
type FlagField = 'sunglasses' | 'earrings' | 'chain' | 'harness' | 'belt';

const LISTS: { [K in CycleField]: readonly LookSpec[K][] } = {
  body: BODIES,
  hair: HAIR_STYLES,
  hat: HAT_STYLES,
  top: TOPS,
  bottom: BOTTOMS,
  outer: OUTER_CHOICES,
  footwear: FOOTWEAR,
};

const LABELS: Readonly<Record<CycleField, string>> = {
  body: 'Build',
  hair: 'Hair',
  hat: 'Hat',
  top: 'Top',
  bottom: 'Bottom',
  outer: 'Outer layer',
  footwear: 'Footwear',
};

const FLAGS: readonly { field: FlagField; name: string }[] = [
  { field: 'sunglasses', name: 'Sunglasses' },
  { field: 'earrings', name: 'Earrings' },
  { field: 'chain', name: 'Gold chain' },
  { field: 'harness', name: 'Harness' },
  { field: 'belt', name: 'Belt' },
];

const nameOf = (field: CycleField, value: string): string => (NAMES[field] as Readonly<Record<string, string>>)[value] ?? value;

const cycler = (field: CycleField, spec: LookSpec): string => {
  const value = String(spec[field]);
  const label = LABELS[field];
  return `
    <div class="ed-row">
      <span class="ed-label">${label}</span>
      <div class="ed-cycle">
        <button class="btn secondary small" data-ed="cycle" data-field="${field}" data-step="-1" aria-label="Previous ${label.toLowerCase()}">&lt;</button>
        <b aria-live="polite">${nameOf(field, value)}</b>
        <button class="btn secondary small" data-ed="cycle" data-field="${field}" data-step="1" aria-label="Next ${label.toLowerCase()}">&gt;</button>
      </div>
    </div>`;
};

const swatches = (label: string, field: string, colours: readonly string[], current: string | null, withNone = false): string => `
  <div class="ed-row ed-swatch-row">
    <span class="ed-label">${label}</span>
    <div class="ed-swatches" role="radiogroup" aria-label="${label}">
      ${withNone ? `<button class="ed-swatch none${current === null ? ' on' : ''}" role="radio" aria-checked="${current === null}" aria-label="None" data-ed="colour" data-field="${field}" data-value=""></button>` : ''}
      ${colours
        .map(
          (c, i) =>
            `<button class="ed-swatch${c === current ? ' on' : ''}" role="radio" aria-checked="${c === current}" aria-label="${label} ${i + 1}" style="--sw:${c}" data-ed="colour" data-field="${field}" data-value="${c}"></button>`,
        )
        .join('')}
    </div>
  </div>`;

const controls = (spec: LookSpec, tab: EditorTab): string => {
  switch (tab) {
    case 'body':
      return `
        ${swatches('Skin', 'skin', SKIN_TONES.map((r) => r[3]), SKIN_TONES[spec.skin]?.[3] ?? null)}
        ${cycler('body', spec)}
        ${swatches('Eyes', 'eyes', EYE_COLOURS, EYE_COLOURS[spec.eyes] ?? null)}`;
    case 'hair':
      return `
        ${cycler('hair', spec)}
        ${swatches('Colour', 'hairColour', HAIR_SWATCHES, spec.hairColour)}
        ${cycler('hat', spec)}
        ${spec.hat === 'police' || spec.hat === 'beanie' ? '<p class="hint ed-note">This hat covers the hair.</p>' : ''}
        ${spec.hat !== 'none' ? swatches('Hat colour', 'hatColour', CLOTH_SWATCHES, spec.hatColour) : ''}`;
    case 'clothes':
      return `
        ${cycler('top', spec)}
        ${swatches(spec.bottom === 'dress' ? 'Top and dress' : 'Top colour', 'topColour', CLOTH_SWATCHES, spec.topColour)}
        ${spec.top === 'tee' || spec.top === 'crop' ? swatches('Print', 'print', PRINT_SWATCHES, spec.print, true) : ''}
        ${cycler('bottom', spec)}
        ${spec.bottom === 'dress' ? '' : swatches('Bottom colour', 'bottomColour', CLOTH_SWATCHES, spec.bottomColour)}
        ${cycler('outer', spec)}
        ${spec.outer === 'none' || spec.outer === 'waistcoat' ? '' : swatches('Outer colour', 'outerColour', CLOTH_SWATCHES, spec.outerColour)}
        ${cycler('footwear', spec)}
        ${swatches('Shoe colour', 'shoeColour', CLOTH_SWATCHES, spec.shoeColour)}`;
    case 'extras':
      return `
        <div class="ed-flags">
          ${FLAGS.map(
            (f) =>
              `<button class="btn secondary ed-flag${spec[f.field] ? ' on' : ''}" aria-pressed="${spec[f.field]}" data-ed="flag" data-field="${f.field}"><span class="ed-tick" aria-hidden="true"></span>${f.name}</button>`,
          ).join('')}
        </div>`;
  }
};

export const mountEditor = (host: HTMLElement, options: Options): Editor => {
  let spec = options.spec;
  let look = toLook(spec);
  let tab: EditorTab = 'body';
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
    controlsEl.innerHTML = controls(spec, tab);
  };

  const set = (next: LookSpec): void => {
    spec = next;
    look = toLook(spec);
    renderControls();
    options.onChange(spec);
  };

  const onClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-ed]');
    if (!button) return;
    const field = button.dataset.field ?? '';
    switch (button.dataset.ed) {
      case 'tab':
        tab = (TABS.find((t) => t.id === button.dataset.tab) ?? TABS[0] ?? { id: 'body' }).id;
        renderControls();
        return;
      case 'cycle': {
        const list = LISTS[field as CycleField] as readonly string[] | undefined;
        if (!list) return;
        const step = Number(button.dataset.step);
        const at = list.indexOf(String(spec[field as CycleField]));
        const value = list[(at + step + list.length) % list.length];
        if (value === undefined) return;
        const next = { ...spec, [field]: value } as LookSpec;
        // A print shows only on a tee or crop top.
        if (field === 'top' && value !== 'tee' && value !== 'crop') next.print = null;
        set(next);
        return;
      }
      case 'colour': {
        const value = button.dataset.value ?? '';
        if (field === 'skin') set({ ...spec, skin: Math.max(0, SKIN_TONES.findIndex((r) => r[3] === value)) });
        else if (field === 'eyes') set({ ...spec, eyes: Math.max(0, EYE_COLOURS.indexOf(value)) });
        else if (field === 'print') set({ ...spec, print: value === '' ? null : value });
        else set({ ...spec, [field as ColourField]: value });
        return;
      }
      case 'flag':
        set({ ...spec, [field as FlagField]: !spec[field as FlagField] });
        return;
      case 'random':
        set(randomSpec());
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
    g.fillRect(0, HEIGHT - 22, WIDTH, 22);
    g.fillStyle = '#2e2463';
    g.fillRect(0, HEIGHT - 22, WIDTH, 2);
    shadeRuns(
      g,
      Array.from({ length: HEIGHT - 12 }, (_, y): Run => {
        const half = 22 + y * 0.18;
        return [WIDTH / 2 - half, y, half * 2];
      }),
      1,
    );
    // With Reduce Motion the preview holds the still pose with the prop.
    const pose = dancing && !reduced.matches ? moveFrame(options.classId, now) : CLASS_MOVES[options.classId].still;
    drawPerson(g, look, pose, WIDTH / 2, HEIGHT - 12, SCALE);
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
