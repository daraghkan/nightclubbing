// The look editor: a live preview at 3x that plays the class's select act or stands holding the class prop, tabs of options, colour swatches,
// a randomise button and a button back to the class look. It keeps its own state and redraws
// only itself, so the preview keeps moving while the player taps through options.

import type { ClassId } from '../data/classes';
import { CLOTH_CHOICES, HAIR_COLOUR_CHOICES, NAMES, SHOE_CHOICES, classSpec, randomSpec } from '../looks';
import type { LookSpec } from '../looks';
import { BASE_IDS } from '../scene/cast/body';
import { drawCast } from '../scene/cast/draw';
import { BOTTOM_IDS, HAIR_IDS, HAT_IDS, TOP_IDS } from '../scene/cast/parts';
import { CLOTH, HAIR, SHOES, SKINS } from '../scene/cast/ramps';
import { frameAt } from '../scene/owners';
import { shadeRuns } from '../ui/shade';
import type { Run } from '../ui/shade';

export type EditorTab = 'hair' | 'hat' | 'top' | 'bottoms' | 'colours' | 'skin';
const TABS: readonly { id: EditorTab; name: string }[] = [
  { id: 'hair', name: 'Hair' },
  { id: 'hat', name: 'Hat' },
  { id: 'top', name: 'Top' },
  { id: 'bottoms', name: 'Bottoms' },
  { id: 'colours', name: 'Colours' },
  { id: 'skin', name: 'Skin' },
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

type CycleField = 'base' | 'hair' | 'hat' | 'top' | 'bottom';
type ColourField = 'hairColour' | 'hatColour' | 'topColour' | 'topColour2' | 'bottomColour' | 'shoes';

const LISTS: { [K in CycleField]: readonly LookSpec[K][] } = {
  base: BASE_IDS,
  hair: HAIR_IDS,
  hat: HAT_IDS,
  top: TOP_IDS,
  bottom: BOTTOM_IDS,
};

const LABELS: Readonly<Record<CycleField, string>> = {
  base: 'Build',
  hair: 'Hair',
  hat: 'Hat',
  top: 'Top',
  bottom: 'Bottoms',
};

// The swatch shows each ramp's base step.
const CLOTH_SWATCHES = CLOTH_CHOICES.map((id) => ({ id, colour: CLOTH[id][1] }));
const HAIR_SWATCHES = HAIR_COLOUR_CHOICES.map((id) => ({ id, colour: HAIR[id][1] }));
const SHOE_SWATCHES = SHOE_CHOICES.map((id) => ({ id, colour: SHOES[id][1] }));
const SKIN_SWATCHES = SKINS.map((ramp, i) => ({ id: String(i), colour: ramp[1] }));

// Tops that show a second colour: the tee's print, the stripes, the shirt under a jacket or waistcoat.
const TWO_COLOUR: readonly LookSpec['top'][] = ['tee', 'stripes', 'jacket', 'waistcoat'];
const SECOND_LABEL: Readonly<Partial<Record<LookSpec['top'], string>>> = { tee: 'Print', stripes: 'Stripe', jacket: 'Under', waistcoat: 'Shirt' };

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

const swatches = (label: string, field: ColourField | 'skin', list: readonly { id: string; colour: string }[], current: string): string => `
  <div class="ed-row ed-swatch-row">
    <span class="ed-label">${label}</span>
    <div class="ed-swatches" role="radiogroup" aria-label="${label}">
      ${list
        .map(
          (s, i) =>
            `<button class="ed-swatch${s.id === current ? ' on' : ''}" role="radio" aria-checked="${s.id === current}" aria-label="${label} ${i + 1}" style="--sw:${s.colour}" data-ed="colour" data-field="${field}" data-value="${s.id}"></button>`,
        )
        .join('')}
    </div>
  </div>`;

const controls = (spec: LookSpec, tab: EditorTab): string => {
  switch (tab) {
    case 'hair':
      return `
        ${cycler('hair', spec)}
        ${swatches('Colour', 'hairColour', HAIR_SWATCHES, spec.hairColour)}`;
    case 'hat':
      return `
        ${cycler('hat', spec)}
        ${spec.hat !== 'none' ? swatches('Hat colour', 'hatColour', CLOTH_SWATCHES, spec.hatColour) : ''}`;
    case 'top':
      return cycler('top', spec);
    case 'bottoms':
      return cycler('bottom', spec);
    case 'colours':
      return `
        ${swatches('Top', 'topColour', CLOTH_SWATCHES, spec.topColour)}
        ${TWO_COLOUR.includes(spec.top) ? swatches(SECOND_LABEL[spec.top] ?? 'Second', 'topColour2', CLOTH_SWATCHES, spec.topColour2) : ''}
        ${swatches('Bottoms', 'bottomColour', CLOTH_SWATCHES, spec.bottomColour)}
        ${swatches('Shoes', 'shoes', SHOE_SWATCHES, spec.shoes)}`;
    case 'skin':
      return `
        ${swatches('Skin', 'skin', SKIN_SWATCHES, String(spec.skin))}
        ${cycler('base', spec)}`;
  }
};

export const mountEditor = (host: HTMLElement, options: Options): Editor => {
  let spec = options.spec;
  let tab: EditorTab = 'hair';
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
    renderControls();
    options.onChange(spec);
  };

  const onClick = (event: MouseEvent): void => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-ed]');
    if (!button) return;
    const field = button.dataset.field ?? '';
    switch (button.dataset.ed) {
      case 'tab':
        tab = (TABS.find((t) => t.id === button.dataset.tab) ?? TABS[0] ?? { id: 'hair' }).id;
        renderControls();
        return;
      case 'cycle': {
        const list = LISTS[field as CycleField] as readonly string[] | undefined;
        if (!list) return;
        const step = Number(button.dataset.step);
        const at = list.indexOf(String(spec[field as CycleField]));
        const value = list[(at + step + list.length) % list.length];
        if (value === undefined) return;
        set({ ...spec, [field]: value } as LookSpec);
        return;
      }
      case 'colour': {
        const value = button.dataset.value ?? '';
        if (field === 'skin') set({ ...spec, skin: Math.max(0, Math.min(SKINS.length - 1, Number(value))) });
        else set({ ...spec, [field as ColourField]: value } as LookSpec);
        return;
      }
      case 'random':
        set(randomSpec(spec.prop));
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
    // The class's select act: the base select animation with the class prop. With Reduce Motion
    // the preview holds the first idle frame with the prop.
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
