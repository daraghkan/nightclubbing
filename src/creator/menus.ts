// The title screen, save slots and character creation: pick a class on the turning stage, change
// the look, name the owner and the club, then pick the club's decor. Crew hires and "Your look" reuse the same steps.

import { CLASSES, CREW, STATS, STAT_RANGE, classById } from '../data/classes';
import type { ClassId } from '../data/classes';
import { classLook, classSpec, toLook } from '../looks';
import type { LookSpec } from '../looks';
import { crewSlots, levelFor, newRpg } from '../rpg';
import { ownerLabel } from '../rpgScreens';
import { defaultProgress, deleteSlot, freeSlot, hasSaves, listSlots, loadSlot, useSlot } from '../storage';
import type { Progress, Slot } from '../storage';
import type { SceneFigure } from '../scene/clubScene';
import { NEW_GAME_DECOR, isDecorId } from '../scene/decor';
import type { DecorId } from '../scene/decor';
import { renderDecorPicker } from './decorPicker';
import { playWhoosh } from '../soundtrack';
import { mountCarousel } from './carousel';
import { mountEditor } from './editor';
import { mountLogo } from './logo';
import { lookImage } from './sprite';
import './menus.css';

export type Purpose =
  // A new game in a save slot.
  | 'new'
  // A save from before classes: pick an owner for the club it already has.
  | 'adopt'
  | 'crew'
  | 'edit-owner';

export interface Flow {
  purpose: Purpose;
  // A new game ends on the decor step.
  step: 'class' | 'look' | 'name' | 'decor';
  // Position in CLASSES of the class at the front of the stage.
  classIndex: number;
  spec: LookSpec;
  // The class the look was last edited for, so going back and picking it again keeps the edits.
  lookClass: ClassId | null;
  ownerName: string;
  clubName: string;
  // The save slot a new game goes into.
  slot: number;
  decor: DecorId;
}

export type MenuScreen = { kind: 'title' } | { kind: 'slots'; mode: 'load' | 'new' } | { kind: 'create'; flow: Flow };

export interface Confirm {
  title: string;
  body: string;
  yes: string;
  no: string;
  action: 'delete' | 'overwrite';
  slot: number;
}

export interface MenuState {
  confirm: Confirm | null;
  credits: boolean;
}

export const menuState: MenuState = { confirm: null, credits: false };

// The Music on/off button from main.ts, shown in each menu screen's header.
let musicButton = '';
const headButtons = (back: string): string => `<div class="head-buttons">${musicButton}${back}</div>`;

// What main.ts does after a menu action.
export type MenuResult =
  | { to: 'menu'; screen: MenuScreen }
  | { to: 'stay' }
  // Leave the menus: to the start screen with this progress, or the owner screen after a hire.
  | { to: 'start'; progress: Progress; isNew: boolean }
  | { to: 'owner'; progress: Progress };

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-AU')}`;

const CLUB_NAMES = ['The Velvet Fuse', 'Low Frequency', 'Basement Nine', 'The Glass Cat', 'Neon Laundry', 'Club Halcyon', 'The Night Shift'];

const classAt = (index: number): ClassId => CLASSES[((index % CLASSES.length) + CLASSES.length) % CLASSES.length]?.id ?? 'promoter';

export const newFlow = (purpose: Purpose, progress: Progress, slot = 1): Flow => {
  const start = purpose === 'edit-owner' && progress.rpg ? Math.max(0, CLASSES.findIndex((c) => c.id === progress.rpg?.ownerClass)) : 0;
  const id = classAt(start);
  return {
    purpose,
    step: purpose === 'edit-owner' ? 'look' : 'class',
    classIndex: start,
    spec: purpose === 'edit-owner' ? (progress.ownerLook ?? classSpec(id)) : classSpec(id),
    lookClass: purpose === 'edit-owner' ? id : null,
    ownerName: progress.ownerName,
    clubName: purpose === 'new' ? (CLUB_NAMES[Math.floor(Math.random() * CLUB_NAMES.length)] ?? 'The Velvet Fuse') : progress.clubName,
    slot,
    decor: purpose === 'new' ? NEW_GAME_DECOR : progress.decor,
  };
};

// The owner being made, for the club scene behind the decor step.
export const flowFigure = (flow: Flow): SceneFigure => ({ look: toLook(flow.spec), classId: classAt(flow.classIndex) });

// The look a save shows: the player's own, or the class look for saves from before looks.
export const ownerLook = (progress: Progress) =>
  progress.rpg ? (progress.ownerLook ? toLook(progress.ownerLook) : classLook(progress.rpg.ownerClass)) : null;

// The owner and crew for the club scene: each look with its class, so they do their class move.
export const ownerFigure = (progress: Progress): SceneFigure | null => {
  const look = ownerLook(progress);
  return look && progress.rpg ? { look, classId: progress.rpg.ownerClass } : null;
};

export const crewFigures = (progress: Progress): SceneFigure[] =>
  (progress.rpg?.crew ?? []).map((classId, i) => {
    const spec = progress.crewLooks[i];
    return { look: spec ? toLook(spec) : classLook(classId), classId };
  });

// ---------- Title ----------

const renderTitle = (): string => `
  <main class="menu-screen title-screen">
    <h1 class="sr-only">Nightclubbing</h1>
    <canvas class="title-logo" aria-hidden="true"></canvas>
    <p class="title-tag">Run a club, one night at a time.</p>
    <div class="menu title-menu">
      <button class="btn menu-item" data-action="menu-new">New game</button>
      <button class="btn menu-item" data-action="menu-load-open"${hasSaves() ? '' : ' disabled aria-describedby="no-saves"'}>Load game</button>
    </div>
    ${hasSaves() ? '' : '<p class="hint title-note" id="no-saves">No saved games yet.</p>'}
    <div class="title-links">
      <button class="title-credits" data-action="account-open">Account</button>
      <button class="title-credits" data-action="menu-credits">Credits</button>
    </div>
  </main>`;

const renderCredits = (): string => `
  <div class="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="credits-title">
    <div class="window menu-card">
      <h2 class="window-title" id="credits-title">Credits</h2>
      <p>Nightclubbing: game, pixel art and music by Daragh Kan.</p>
      <p>Pixel font: Pixelify Sans, by the Pixelify Sans Project Authors, under the SIL Open Font License 1.1.</p>
      <p>Real club locations for check-ins: &copy; OpenStreetMap contributors, under the Open Database Licence.</p>
      <p>The code is open source under the AGPL-3.0. The name, logo and art are not; see TRADEMARKS.md on <a href="https://github.com/daraghkan/nightclubbing" target="_blank" rel="noopener">GitHub</a>.</p>
      <p>What the game keeps about you: <a href="/privacy.html">Privacy</a>.</p>
      <button class="btn primary" data-action="menu-credits-close">Close</button>
    </div>
  </div>`;

// ---------- Save slots ----------

const lastPlayed = (iso: string): string => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) || date.getTime() === 0
    ? 'Unknown'
    : date.toLocaleString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
};

const slotRow = (slot: Slot | null, n: number, mode: 'load' | 'new'): string => {
  if (!slot) {
    return `
      <li class="slot save-slot empty">
        <div class="save-info"><b>Slot ${n}</b><span>Empty</span></div>
        ${mode === 'new' ? `<button class="btn secondary small" data-action="menu-use-slot" data-slot="${n}">Use</button>` : ''}
      </li>`;
  }
  const p = slot.progress;
  const look = ownerLook(p);
  const who = p.rpg ? `${ownerLabel(p.rpg)}${p.ownerName ? ` · ${escapeHtml(p.ownerName)}` : ''}` : 'No owner yet';
  return `
    <li class="slot save-slot">
      ${look ? `<img class="save-face" src="${lookImage(look, 2)}" alt="" width="40" height="72" />` : '<span class="save-face"></span>'}
      <div class="save-info">
        <b>${escapeHtml(p.clubName)}</b>
        <span>${who}</span>
        <span>${p.nightsPlayed} night${p.nightsPlayed === 1 ? '' : 's'} · ${money(p.cash)}</span>
        <span class="save-date">Last played ${escapeHtml(lastPlayed(slot.lastPlayed))}</span>
      </div>
      <div class="save-actions">
        ${
          mode === 'load'
            ? `<button class="btn secondary small" data-action="menu-load" data-slot="${n}">Load</button>
               <button class="btn ghost small" data-action="menu-delete" data-slot="${n}" aria-label="Delete slot ${n}">Delete</button>`
            : `<button class="btn secondary small" data-action="menu-use-slot" data-slot="${n}">Overwrite</button>`
        }
      </div>
    </li>`;
};

const renderSlots = (mode: 'load' | 'new'): string => `
  <main class="menu-screen slots-screen">
    <div class="shop-head">
      <h2>${mode === 'load' ? 'Load game' : 'Pick a slot'}</h2>
      ${headButtons('<button class="btn ghost small done" data-action="menu-title">Back</button>')}
    </div>
    ${mode === 'new' ? '<p class="up-blurb">All three slots are full. Pick one to start over in.</p>' : ''}
    <ul class="save-list">${listSlots()
      .map((s, i) => slotRow(s, i + 1, mode))
      .join('')}</ul>
  </main>`;

const renderConfirm = (c: Confirm): string => `
  <div class="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="confirm-title">
    <div class="window alert menu-card">
      <h2 class="window-title" id="confirm-title">${escapeHtml(c.title)}</h2>
      <p>${escapeHtml(c.body)}</p>
      <div class="row">
        <button class="btn secondary" data-action="menu-confirm-no">${escapeHtml(c.no)}</button>
        <button class="btn secondary confirm-yes" data-action="menu-confirm-yes">${escapeHtml(c.yes)}</button>
      </div>
    </div>
  </div>`;

// ---------- Character creation ----------

const statBars = (id: ClassId): string => {
  const cls = classById(id);
  if (!cls) return '';
  return `<ul class="stat-bars">${STATS.map((s) => {
    const value = cls.stats[s.id];
    const pips = Array.from({ length: STAT_RANGE.max }, (_, i) => `<i class="${i < value ? 'on' : ''}"></i>`).join('');
    return `<li><span>${s.name}</span><span class="bar" role="meter" aria-label="${s.name}" aria-valuemin="${STAT_RANGE.min}" aria-valuemax="${STAT_RANGE.max}" aria-valuenow="${value}">${pips}</span><b>${value}</b></li>`;
  }).join('')}</ul>`;
};

const classInfo = (index: number): string => {
  const cls = classById(classAt(index));
  if (!cls) return '';
  return `
    <h2 class="window-title">${escapeHtml(cls.name)}</h2>
    <p class="class-blurb">${escapeHtml(cls.blurb)}</p>
    <p class="class-line up"><b>Strength</b> ${escapeHtml(cls.strength)}</p>
    <p class="class-line down"><b>Weakness</b> ${escapeHtml(cls.weakness)}</p>
    ${statBars(cls.id)}`;
};

const STEP_TITLES: Readonly<Record<Purpose, string>> = {
  new: 'Pick your class',
  adopt: 'Pick your class',
  crew: 'Hire crew',
  'edit-owner': 'Your look',
};

const stepHead = (flow: Flow, title: string): string => `
  <div class="shop-head">
    <h2>${escapeHtml(title)}</h2>
    ${headButtons(`<button class="btn ghost small done" data-action="cc-back">${flow.step === 'class' || flow.purpose === 'edit-owner' ? 'Cancel' : 'Back'}</button>`)}
  </div>`;

const renderClassStep = (flow: Flow): string => `
  <main class="menu-screen create-screen">
    ${stepHead(flow, flow.purpose === 'crew' ? 'Hire crew' : STEP_TITLES[flow.purpose])}
    <div class="carousel" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Classes. Use the arrow keys or swipe to turn the stage.">
      <button class="btn secondary small carousel-arrow left" data-turn="-1" aria-label="Previous class">&lt;</button>
      <button class="btn secondary small carousel-arrow right" data-turn="1" aria-label="Next class">&gt;</button>
    </div>
    <section class="window class-info" aria-live="polite">${classInfo(flow.classIndex)}</section>
    <button class="btn primary" data-action="cc-choose">${flow.purpose === 'crew' ? 'Choose' : 'Choose this class'}</button>
  </main>`;

const lookNext = (flow: Flow, progress: Progress): string => {
  switch (flow.purpose) {
    case 'crew':
      return `<button class="btn primary" data-action="cc-hire"${CREW.hireFee > progress.cash ? ' disabled' : ''}>Hire for ${money(CREW.hireFee)}</button>`;
    case 'edit-owner':
      return '<button class="btn primary" data-action="cc-save-look">Save look</button>';
    case 'new':
    case 'adopt':
      return '<button class="btn primary" data-action="cc-look-done">Next</button>';
  }
};

const renderLookStep = (flow: Flow, progress: Progress): string => {
  const cls = classById(classAt(flow.classIndex));
  return `
    <main class="menu-screen create-screen">
      ${stepHead(flow, flow.purpose === 'edit-owner' ? 'Your look' : `${cls?.name ?? ''} look`)}
      <div class="look-editor"></div>
      ${lookNext(flow, progress)}
    </main>`;
};

const renderNameStep = (flow: Flow): string => {
  const look = toLook(flow.spec);
  const cls = classById(classAt(flow.classIndex));
  return `
    <main class="menu-screen create-screen name-screen">
      ${stepHead(flow, 'Names')}
      <div class="window name-card">
        <img class="name-face" src="${lookImage(look, 4)}" alt="Your character" width="80" height="144" />
        <div class="name-fields">
          <label><span>Your name</span><input id="cc-owner" maxlength="20" autocomplete="off" value="${escapeHtml(flow.ownerName)}" placeholder="${escapeHtml(cls?.name ?? 'Owner')}" /></label>
          <label><span>Your club</span><input id="cc-club" maxlength="28" autocomplete="off" value="${escapeHtml(flow.clubName)}" /></label>
        </div>
      </div>
      <p class="up-blurb">You can rename the club later on the start screen.</p>
      ${flow.purpose === 'new' ? '<button class="btn primary" data-action="cc-names-done">Next</button>' : '<button class="btn primary" data-action="cc-start">Done</button>'}
    </main>`;
};

const renderDecorStep = (flow: Flow): string =>
  renderDecorPicker({
    selected: flow.decor,
    title: 'Club decor',
    head: headButtons('<button class="btn ghost small done" data-action="cc-back">Back</button>'),
    pickAction: 'cc-decor',
    doneAction: 'cc-start',
    doneLabel: 'Open the club',
    note: 'Your club opens bare, with house lights only. Decor is looks only; change it free any time from the upgrade screen.',
  });

export const renderMenu = (screen: MenuScreen, progress: Progress, music: string): string => {
  musicButton = music;
  let body: string;
  switch (screen.kind) {
    case 'title':
      body = renderTitle() + music;
      break;
    case 'slots':
      body = renderSlots(screen.mode);
      break;
    case 'create':
      body =
        screen.flow.step === 'class'
          ? renderClassStep(screen.flow)
          : screen.flow.step === 'look'
            ? renderLookStep(screen.flow, progress)
            : screen.flow.step === 'name'
              ? renderNameStep(screen.flow)
              : renderDecorStep(screen.flow);
      break;
  }
  return body + (menuState.confirm ? renderConfirm(menuState.confirm) : '') + (menuState.credits ? renderCredits() : '');
};

// Starts the moving parts of a menu screen after its markup is on the page. Returns a cleanup.
export const mountMenu = (screen: MenuScreen, root: HTMLElement): (() => void) => {
  const stops: (() => void)[] = [];
  const logo = root.querySelector<HTMLCanvasElement>('.title-logo');
  if (logo) stops.push(mountLogo(logo));
  if (screen.kind === 'create') {
    const flow = screen.flow;
    const stage = root.querySelector<HTMLElement>('.carousel');
    if (flow.step === 'class' && stage) {
      const info = root.querySelector<HTMLElement>('.class-info');
      const carousel = mountCarousel(stage, {
        classes: CLASSES.map((c) => c.id),
        start: flow.classIndex,
        onFront: (index) => {
          flow.classIndex = index;
          if (info) info.innerHTML = classInfo(index);
        },
        onSettle: () => {
          if (!info) return;
          // Restart the window's arrival animation.
          info.classList.remove('arrive');
          void info.offsetWidth;
          info.classList.add('arrive');
        },
        onSpin: playWhoosh,
      });
      stops.push(carousel.destroy);
    }
    const editorHost = root.querySelector<HTMLElement>('.look-editor');
    if (flow.step === 'look' && editorHost) {
      const editor = mountEditor(editorHost, {
        classId: classAt(flow.classIndex),
        spec: flow.spec,
        onChange: (spec) => {
          flow.spec = spec;
        },
      });
      stops.push(editor.destroy);
    }
  }
  return () => stops.forEach((stop) => stop());
};

const readInput = (root: HTMLElement, id: string): string => root.querySelector<HTMLInputElement>(`#${id}`)?.value.trim() ?? '';

const startCreate = (purpose: Purpose, progress: Progress, slot: number): MenuResult => ({
  to: 'menu',
  screen: { kind: 'create', flow: newFlow(purpose, progress, slot) },
});

// Handles the menu-* and cc-* actions. Returns null for an action it does not know.
export const handleMenu = (action: string, target: HTMLElement, screen: MenuScreen, progress: Progress, root: HTMLElement): MenuResult | null => {
  const slot = Number(target.dataset.slot);
  switch (action) {
    case 'menu-title':
      return { to: 'menu', screen: { kind: 'title' } };
    case 'menu-credits':
      menuState.credits = true;
      return { to: 'stay' };
    case 'menu-credits-close':
      menuState.credits = false;
      return { to: 'stay' };
    case 'menu-new': {
      const free = freeSlot();
      return free === null ? { to: 'menu', screen: { kind: 'slots', mode: 'new' } } : startCreate('new', defaultProgress(), free);
    }
    case 'menu-load-open':
      return { to: 'menu', screen: { kind: 'slots', mode: 'load' } };
    case 'menu-load': {
      const loaded = loadSlot(slot);
      if (!loaded) return { to: 'stay' };
      useSlot(slot);
      return { to: 'start', progress: loaded, isNew: false };
    }
    case 'menu-delete': {
      const club = loadSlot(slot)?.clubName ?? 'this club';
      menuState.confirm = { title: `Delete slot ${slot}?`, body: `${club} and everything in it will be gone for good.`, yes: 'Delete', no: 'Keep it', action: 'delete', slot };
      return { to: 'stay' };
    }
    case 'menu-use-slot': {
      const existing = loadSlot(slot);
      if (!existing) return startCreate('new', defaultProgress(), slot);
      menuState.confirm = {
        title: `Start over in slot ${slot}?`,
        body: `${existing.clubName} will be replaced when you open your new club.`,
        yes: 'Start over',
        no: 'Back',
        action: 'overwrite',
        slot,
      };
      return { to: 'stay' };
    }
    case 'menu-confirm-no':
      menuState.confirm = null;
      return { to: 'stay' };
    case 'menu-confirm-yes': {
      const c = menuState.confirm;
      menuState.confirm = null;
      if (!c) return { to: 'stay' };
      if (c.action === 'delete') {
        deleteSlot(c.slot);
        return { to: 'menu', screen: hasSaves() ? { kind: 'slots', mode: 'load' } : { kind: 'title' } };
      }
      return startCreate('new', defaultProgress(), c.slot);
    }
    default:
      break;
  }
  if (screen.kind !== 'create') return null;
  const flow = screen.flow;
  switch (action) {
    case 'cc-back':
      if (flow.step === 'decor') return { to: 'menu', screen: { kind: 'create', flow: { ...flow, step: 'name' } } };
      if (flow.step === 'name') {
        return { to: 'menu', screen: { kind: 'create', flow: { ...flow, step: 'look', ownerName: readInput(root, 'cc-owner'), clubName: readInput(root, 'cc-club') || flow.clubName } } };
      }
      if (flow.step === 'look' && flow.purpose !== 'edit-owner') return { to: 'menu', screen: { kind: 'create', flow: { ...flow, step: 'class' } } };
      if (flow.purpose === 'new') return { to: 'menu', screen: { kind: 'title' } };
      return flow.purpose === 'crew' ? { to: 'owner', progress } : { to: 'start', progress, isNew: false };
    case 'cc-choose': {
      // The editor starts from the class look, unless the player already changed the look for this class.
      const id = classAt(flow.classIndex);
      const spec = flow.lookClass === id ? flow.spec : classSpec(id);
      return { to: 'menu', screen: { kind: 'create', flow: { ...flow, step: 'look', spec, lookClass: id } } };
    }
    case 'cc-names-done':
      return {
        to: 'menu',
        screen: { kind: 'create', flow: { ...flow, step: 'decor', ownerName: readInput(root, 'cc-owner'), clubName: readInput(root, 'cc-club') || flow.clubName } },
      };
    case 'cc-decor': {
      const decor = target.dataset.decor;
      return isDecorId(decor) ? { to: 'menu', screen: { kind: 'create', flow: { ...flow, decor } } } : { to: 'stay' };
    }
    case 'cc-look-done':
      return { to: 'menu', screen: { kind: 'create', flow: { ...flow, step: 'name' } } };
    case 'cc-save-look':
      return { to: 'start', progress: { ...progress, ownerLook: flow.spec }, isNew: false };
    case 'cc-hire': {
      const rpg = progress.rpg;
      if (!rpg || rpg.crew.length >= crewSlots(levelFor(rpg.xp)) || CREW.hireFee > progress.cash) return { to: 'owner', progress };
      const id = classAt(flow.classIndex);
      return {
        to: 'owner',
        progress: {
          ...progress,
          rpg: { ...rpg, crew: [...rpg.crew, id] },
          crewLooks: [...progress.crewLooks, flow.spec],
          cash: progress.cash - CREW.hireFee,
        },
      };
    }
    case 'cc-start': {
      // A new game starts from the decor step, with the names kept from the step before.
      const owner = flow.step === 'name' ? readInput(root, 'cc-owner') : flow.ownerName;
      const club = flow.step === 'name' ? readInput(root, 'cc-club') : flow.clubName;
      const id = classAt(flow.classIndex);
      const named = {
        ownerName: owner.length > 0 ? owner : (classById(id)?.name ?? 'Owner'),
        clubName: club.length > 0 ? club : flow.clubName || 'The Velvet Fuse',
        ownerLook: flow.spec,
      };
      if (flow.purpose === 'new') {
        useSlot(flow.slot);
        return { to: 'start', progress: { ...defaultProgress(), ...named, rpg: newRpg(id), decor: flow.decor }, isNew: true };
      }
      return { to: 'start', progress: { ...progress, ...named, rpg: newRpg(id), crewLooks: [] }, isNew: false };
    }
    default:
      return null;
  }
};
