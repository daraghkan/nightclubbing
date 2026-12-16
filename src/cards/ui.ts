// The card game's screens: its own menu, class pick (the class stage), location pick, music pick,
// the night, the close-up report, the shop and the end of a run. A test mode beside the main game:
// it keeps its own save under its own key and never reads or writes the main game's save.

import { CLASSES, classById, isClassId } from '../data/classes';
import type { ClassId } from '../data/classes';
import { STYLES, isStyleId, styleById } from '../data/styles';
import type { StyleId } from '../data/styles';
import { mountCarousel } from '../creator/carousel';
import { classSpec } from '../looks';
import { genrePicker, genreRow } from '../preNight';
import type { MusicCue } from '../soundtrack';
import { playWhoosh } from '../soundtrack';
import type { Reaction, SceneFigure, SceneState } from '../scene/clubScene';
import { portraitUrl } from '../scene/portraits';
import type { UpgradeLevels } from '../data/upgrades';
import { icon } from '../ui/icons';
import { smallIcon } from '../ui/smallIcons';
import type { SmallIconKey } from '../ui/smallIcons';
import { BUILDING_NAMES, BUILDING_TRAITS, CREW_CARDS, LOCATIONS, RULES, cardById, locationById } from './data';
import type { Answer, Card, CardType, Effect, Location } from './data';
import {
  answerDoor,
  answerEnergy,
  buyCard,
  cannotAnswer,
  cannotPlay,
  clearSlot,
  closeNight,
  doorCard,
  endRound,
  newRun,
  passersFor,
  playCard,
  removeCard,
  rentFor,
  roundName,
  seeded,
  startNight,
  wagesFor,
} from './engine';
import type { NightState, Random, Run } from './engine';
import './cards.css';

// ---------- Save (its own key; the main game's slots are never touched) ----------

const SAVE_KEY = 'nightclubbing:cards:v1';

const isRun = (value: unknown): value is Run => {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Partial<Run>;
  return (
    r.v === 1 &&
    isClassId(r.classId) &&
    typeof r.locationId === 'string' &&
    locationById(r.locationId) !== undefined &&
    isStyleId(r.style) &&
    Array.isArray(r.deck) &&
    r.deck.every((id) => typeof id === 'string' && cardById(id) !== undefined) &&
    Array.isArray(r.table) &&
    r.table.every((id) => typeof id === 'string' && cardById(id) !== undefined) &&
    Array.isArray(r.offers) &&
    typeof r.cash === 'number' &&
    typeof r.credibility === 'number' &&
    typeof r.nightsPlayed === 'number'
  );
};

const loadRun = (): Run | null => {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    if (isRun(parsed)) return { ...parsed, cleanNights: typeof parsed.cleanNights === 'number' ? parsed.cleanNights : 0 };
    console.warn('The card game save did not match this version; starting fresh.');
    return null;
  } catch (error: unknown) {
    console.warn('Could not read the card game save.', error);
    return null;
  }
};

const saveRun = (value: Run | null): void => {
  try {
    if (value === null) window.localStorage.removeItem(SAVE_KEY);
    else window.localStorage.setItem(SAVE_KEY, JSON.stringify(value));
  } catch (error: unknown) {
    console.warn('Could not save the card game; it lasts until this page reloads.', error);
  }
};

// ---------- State ----------

type View =
  | { step: 'menu' }
  | { step: 'class'; classIndex: number }
  | { step: 'location'; classId: ClassId; index: number }
  | { step: 'music'; focus: StyleId; then: 'new' | 'shop'; classId: ClassId; locationId: string }
  | { step: 'night'; night: NightState; run: Run; selected: number | null; info: Card | null }
  | { step: 'report' }
  | { step: 'shop'; selected: number | null; deck: boolean; deckSelected: number | null; info: Card | null }
  | { step: 'over' };

let view: View = { step: 'menu' };
let run: Run | null = null;
let random: Random = Math.random;

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-AU')}`;
const signed = (value: number): string => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0');

const classAt = (index: number): ClassId => CLASSES[((index % CLASSES.length) + CLASSES.length) % CLASSES.length]?.id ?? 'promoter';

const TYPE_NAMES: Readonly<Record<CardType, string>> = {
  crew: 'Crew card',
  staff: 'Staff card',
  action: 'Action card',
  dj: 'DJ card',
  venue: 'Venue card',
};

// ---------- Card faces ----------

const fxBits = (effect: Effect): string[] => {
  const bits: string[] = [];
  const bit = (key: SmallIconKey, text: string, after = ''): void => {
    bits.push(`<span class="fx">${smallIcon(key)}<span>${text}</span>${after}</span>`);
  };
  if (effect.crowd) bit('crowd', signed(effect.crowd));
  if (effect.vibe) bit('note', signed(effect.vibe));
  if (effect.trouble) bit('flame', signed(effect.trouble));
  if (effect.cashPerHead) bit('coin', `$${effect.cashPerHead}`, smallIcon('crowd'));
  if (effect.cash) bit('coin', signed(effect.cash));
  if (effect.credibility) bit('star', signed(effect.credibility));
  if (effect.capacity) bit('rope', signed(effect.capacity));
  if (effect.energy) bit('bolt', signed(effect.energy));
  return bits;
};

const faceEffect = (card: Card): Effect => (card.type === 'staff' || card.type === 'venue' ? { ...card.play, ...card.each } : card.play);

// A card as it sits in the hand or the shop: cost, icon, a short name and its main effect.
// With no action it is a picture only.
const cardFace = (card: Card, action: string | null, index: number, dim: boolean): string => {
  const tag = action === null ? 'span' : 'button';
  const attrs = action === null ? 'aria-hidden="true"' : `data-action="${action}" data-index="${index}" aria-label="${escapeHtml(`${card.name}, ${card.cost} energy. ${card.text}`)}"`;
  return `
  <${tag} class="card t-${card.type}${dim ? ' dim' : ''}" ${attrs}>
    <span class="card-top"><span class="card-cost">${card.cost}</span>${icon(card.icon, 2)}</span>
    <span class="card-name">${escapeHtml(card.short)}</span>
    <span class="card-fx">${fxBits(faceEffect(card)).slice(0, 2).join('')}</span>
  </${tag}>`;
};

// The enlarged card, in a window over the screen, with what can be done with it.
const cardDetail = (card: Card, note: string, actions: string): string => `
  <div class="menu-overlay cards-overlay" role="dialog" aria-modal="true" aria-labelledby="card-title">
    <div class="card-big t-${card.type}">
      <div class="card-big-top"><span class="card-cost big">${card.cost}</span>${icon(card.icon, 4)}<span class="card-type">${TYPE_NAMES[card.type]}</span></div>
      <h2 class="card-big-name" id="card-title">${escapeHtml(card.name)}</h2>
      <p class="card-big-text">${escapeHtml(card.text)}</p>
      <div class="card-big-fx">${fxBits(faceEffect(card)).join('')}</div>
      ${card.wages ? `<p class="card-big-note">Wages ${money(card.wages)} a night while in your deck.</p>` : ''}
      ${note ? `<p class="card-big-note">${note}</p>` : ''}
      <div class="row card-big-actions">${actions}</div>
    </div>
  </div>`;

// ---------- Scene ----------

const figureFor = (classId: ClassId): SceneFigure => ({ look: classSpec(classId), classId });

const upgradesFor = (table: readonly string[]): UpgradeLevels => {
  const levels: Record<string, number> = {};
  for (const id of table) {
    const upgrade = cardById(id)?.upgrade;
    if (upgrade) levels[upgrade] = 1;
  }
  return levels;
};

const restScene = (location: Location, classId: ClassId | null, table: readonly string[], phase: 'home' | 'closed'): SceneState => ({
  upgrades: upgradesFor(table),
  decor: location.decor,
  clubName: location.name,
  player: classId ? figureFor(classId) : null,
  crew: [],
  crowd: 0,
  capacity: location.capacity,
  credibility: 0,
  risk: 0,
  shutDown: false,
  reaction: null,
  phase,
  motion: 'live',
});

// What the club scene shows for the card game's current screen.
export const cardsScene = (): SceneState => {
  const first = LOCATIONS[0];
  if (!first) throw new Error('No card game locations');
  switch (view.step) {
    case 'location':
      return restScene(LOCATIONS[view.index] ?? first, view.classId, [], 'home');
    case 'music':
      return restScene(locationById(view.locationId) ?? first, view.classId, run?.table ?? [], 'home');
    case 'night': {
      const { night } = view;
      const location = locationById(view.run.locationId) ?? first;
      const card = doorCard(night);
      const reaction: Reaction | null = card?.reaction ?? (night.crowd >= night.capacity ? 'packed' : null);
      return {
        ...restScene(location, view.run.classId, view.run.table, 'home'),
        crowd: night.crowd,
        capacity: night.capacity,
        credibility: view.run.credibility,
        risk: night.trouble * 10,
        shutDown: night.raided,
        reaction,
        phase: night.over ? 'closed' : 'open',
      };
    }
    case 'report':
    case 'over':
      return run ? restScene(locationById(run.locationId) ?? first, run.classId, run.table, 'closed') : restScene(first, null, [], 'closed');
    case 'menu':
    case 'shop':
    case 'class':
      return run ? restScene(locationById(run.locationId) ?? first, run.classId, run.table, 'home') : restScene(first, null, [], 'home');
  }
};

// The music: the picked style during the night, a preview on the music step, quiet elsewhere.
export const cardsMusic = (): MusicCue => {
  switch (view.step) {
    case 'music':
      return { style: view.focus, intensity: 0.85, preview: true };
    case 'night':
      return {
        style: view.night.raided ? null : view.run.style,
        intensity: 0.2 + 0.6 * Math.min(1, view.night.crowd / Math.max(1, view.night.capacity)) + 0.04 * view.night.vibe,
      };
    case 'class':
      return { style: 'house', intensity: 0.3 };
    case 'menu':
    case 'location':
    case 'report':
    case 'shop':
    case 'over':
      return { style: null, intensity: 0 };
  }
};

const sceneSlot = (overlay: string, music: string, fit: 'cover' | 'contain' = 'cover'): string =>
  `<div class="scene-slot" data-fit="${fit}">${overlay}${music}</div>`;

const head = (title: string, back: string, music = ''): string => `
  <div class="shop-head">
    <h2>${escapeHtml(title)}</h2>
    <div class="head-buttons">${music}<button class="btn ghost small done" data-action="${back}">Back</button></div>
  </div>`;

// ---------- Menu ----------

const renderMenu = (music: string): string => {
  const r = run;
  const location = r ? locationById(r.locationId) : undefined;
  const runWindow =
    r && location && r.over === null
      ? `<section class="window cards-run">
          <h2 class="window-title">Your run</h2>
          <p><b>${escapeHtml(classById(r.classId)?.name ?? '')}</b> at <b>${escapeHtml(location.name)}</b></p>
          <p>${r.nightsPlayed} night${r.nightsPlayed === 1 ? '' : 's'} · <span class="c-cash">${money(r.cash)}</span> · <span class="c-cred">Cred ${r.credibility}</span></p>
        </section>`
      : '';
  return `
    ${sceneSlot('', music, 'contain')}
    <main class="panel cards-panel cards-menu">
      <div class="shop-head"><h2>Card game (test)</h2><button class="btn ghost small done" data-action="cards-title">Title</button></div>
      <p class="up-blurb">A test of Nightclubbing as a deckbuilder. Separate from your clubs: its own save, nothing shared.</p>
      ${runWindow}
      <div class="menu">
        ${runWindow ? '<button class="btn menu-item" data-action="cards-continue"><span>Continue</span></button>' : ''}
        <button class="btn menu-item" data-action="cards-new"><span>${runWindow ? 'New run (ends this one)' : 'New run'}</span></button>
      </div>
      <section class="window list cards-how">
        <h2 class="window-title">How it plays</h2>
        <p>Each night is 4 rounds. Draw 5 cards, spend ${smallIcon('bolt')} energy to play them, answer who is at the door.</p>
        <p>Pack the room, keep the ${smallIcon('note')} vibe up and the ${smallIcon('flame')} trouble down. Pay rent and wages, then shop.</p>
      </section>
    </main>`;
};

// ---------- Class pick (the class stage from character creation) ----------

const classInfo = (index: number): string => {
  const cls = classById(classAt(index));
  const own = CREW_CARDS.find((c) => c.classId === cls?.id);
  if (!cls) return '';
  return `
    <h2 class="window-title">${escapeHtml(cls.name)}</h2>
    <p class="class-blurb">${escapeHtml(cls.blurb)}</p>
    ${
      own
        ? `<div class="class-cards">${cardFace(own, null, 0, false)}<p class="class-line up"><b>2 of these.</b> ${escapeHtml(own.name)}: ${escapeHtml(own.text)}</p></div>`
        : ''
    }
    <p class="class-line">Plus the starting deck: open the doors, pour a round, calm it down and a resident DJ.</p>`;
};

const renderClass = (classIndex: number, music: string): string => `
  <main class="menu-screen create-screen cards-class">
    ${head('Card game: class', 'cards-back', music)}
    <div class="carousel" tabindex="0" role="group" aria-roledescription="carousel" aria-label="Classes. Use the arrow keys or swipe to turn the stage.">
      <button class="btn secondary small carousel-arrow left" data-turn="-1" aria-label="Previous class">&lt;</button>
      <button class="btn secondary small carousel-arrow right" data-turn="1" aria-label="Next class">&gt;</button>
    </div>
    <section class="window class-info" aria-live="polite">${classInfo(classIndex)}</section>
    <button class="btn primary" data-action="cards-class-pick">Choose this class</button>
  </main>`;

// ---------- Location pick ----------

const pips = (value: number, max: number, tone: string, label: string): string =>
  `<span class="pips" data-tone="${tone}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}">${Array.from(
    { length: max },
    (_, i) => `<i class="${i < value ? 'on' : ''}"></i>`,
  ).join('')}</span>`;

const locationRows = (location: Location): string => {
  const trait = BUILDING_TRAITS[location.building];
  const rows: [string, string][] = [
    ['Building', BUILDING_NAMES[location.building]],
    ['Room', `${location.capacity} guests`],
    ['Table', `${location.slots} venue slots`],
    ['Rent', `<span class="c-cash">${money(location.rent)}</span> a night`],
    ['Footfall', pips(location.traffic, 5, 'cyan', `Foot traffic ${location.traffic} of 5`)],
    ['Safety', pips(4 - location.trouble, 3, 'lime', `Safety ${4 - location.trouble} of 3`)],
    ['Neighbours', location.neighbours === 0 ? 'None' : `${location.neighbours} complaint${location.neighbours === 1 ? '' : 's'}`],
    ['Licence', location.lateLicence ? 'Late, 5 rounds' : '4 rounds'],
    ['Transport', location.transport ? 'Late trams' : 'Last tram early'],
    ['Scene', escapeHtml(location.sceneName)],
    ['Rivals', location.rivals === 0 ? 'None' : `${location.rivals} nearby`],
  ];
  return `
    <dl class="loc-rows">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    <p class="loc-note">${escapeHtml(trait.text)}</p>
    <p class="loc-note muted">Over time: ${escapeHtml(location.trend.note)}</p>`;
};

const renderLocation = (index: number, music: string): string => {
  const location = LOCATIONS[index];
  if (!location) return '';
  return `
    ${sceneSlot('', music, 'contain')}
    <main class="panel cards-panel cards-location">
      <div class="shop-head"><h2>Pick a location <span class="muted">${index + 1}/${LOCATIONS.length}</span></h2><button class="btn ghost small done" data-action="cards-back">Back</button></div>
      <section class="window loc-window">
        <h2 class="window-title">${escapeHtml(location.name)}</h2>
        <p class="loc-area">${escapeHtml(location.blurb)}</p>
        ${locationRows(location)}
      </section>
      <div class="row loc-pick">
        <button class="btn secondary small loc-arrow" data-action="cards-loc-prev" aria-label="Previous location">&lt;</button>
        <button class="btn primary" data-action="cards-loc-pick">Open here</button>
        <button class="btn secondary small loc-arrow" data-action="cards-loc-next" aria-label="Next location">&gt;</button>
      </div>
    </main>`;
};

// ---------- Music (sound only) ----------

const renderMusic = (focus: StyleId, then: 'new' | 'shop', music: string): string => `
  ${sceneSlot('', music, 'contain')}
  <main class="panel upgrades prenight cards-panel cards-music">
    <div class="shop-head"><h2>Pick the music</h2><button class="btn ghost small done" data-action="cards-back">Back</button></div>
    <p class="up-blurb">Tap a style to hear it. Sound only: the cards play the same.</p>
    ${genrePicker(
      STYLES.map((s) => genreRow(s.id, s.name, focus, 'cards-hear')),
      'cards-music-pick',
      then === 'new' ? `Open with ${styleById(focus)?.name ?? ''}` : `Play ${styleById(focus)?.name ?? ''}`,
    )}
  </main>`;

// ---------- The night ----------

const gauge = (value: number, max: number, tone: string, label: string): string =>
  `<span class="seg-gauge" data-tone="${tone}" role="meter" aria-label="${label}" aria-valuemin="0" aria-valuemax="${max}" aria-valuenow="${value}">${Array.from(
    { length: max },
    (_, i) => `<i class="${i < value ? 'on' : ''}"></i>`,
  ).join('')}</span>`;

const nightHud = (night: NightState, r: Run): string => `
  <header class="hud window cards-hud" aria-label="Round ${night.round + 1} of ${night.rounds.length}">
    <span class="hud-item c-round">${smallIcon('clock')}<b>${roundName(night)} ${Math.min(night.round + 1, night.rounds.length)}/${night.rounds.length}</b></span>
    <span class="hud-item c-energy" aria-label="Energy ${night.energy}">${smallIcon('bolt')}<b>${night.energy}</b></span>
    <span class="hud-item c-cash" aria-label="Takings tonight ${money(night.takings)}">${smallIcon('coin')}<b>${money(night.takings)}</b></span>
    <span class="hud-item c-crowd" aria-label="Crowd ${night.crowd} of ${night.capacity}">${smallIcon('crowd')}<b>${night.crowd}<small>/${night.capacity}</small></b></span>
    <span class="hud-item c-vibe">${smallIcon('note')}${gauge(night.vibe, RULES.vibeMax, 'pink', `Vibe ${night.vibe} of ${RULES.vibeMax}`)}</span>
    <span class="hud-item c-trouble">${smallIcon('flame')}${gauge(night.trouble, RULES.troubleMax, 'red', `Trouble ${night.trouble} of ${RULES.troubleMax}: at ${RULES.troubleMax} the police shut the night`)}</span>
    <span class="sr-only">Credibility ${r.credibility}</span>
  </header>`;

// The table under the scene: venue slots (for good), staff on shift (tonight), licence strikes.
const tableStrip = (r: Run, onShift: readonly string[], action: string): string => {
  const slots = Array.from({ length: locationById(r.locationId)?.slots ?? 0 }, (_, i) => {
    const card = cardById(r.table[i] ?? '');
    return card
      ? `<button class="slot table-tile t-${card.type}" data-action="${action}" data-id="${card.id}" aria-label="${escapeHtml(card.name)}">${icon(card.icon, 2)}</button>`
      : '<span class="slot table-tile empty" aria-label="Empty venue slot"></span>';
  });
  const staff = [...new Set(onShift)].map((id) => {
    const card = cardById(id);
    return card
      ? `<button class="slot table-tile t-staff" data-action="${action}" data-id="${card.id}" aria-label="${escapeHtml(card.name)} on shift">${icon(card.icon, 2)}</button>`
      : '';
  });
  return `
    <div class="cards-table">
      <span class="table-label">Table</span>${slots.join('')}
      ${staff.length > 0 ? `<span class="table-label">Shift</span>${staff.join('')}` : ''}
      <span class="table-label strikes-label">Strikes</span><span class="strikes" aria-label="Licence strikes ${r.strikes} of ${RULES.strikesToClose}">${Array.from(
        { length: RULES.strikesToClose },
        (_, i) => `<i class="${i < r.strikes ? 'on' : ''}"></i>`,
      ).join('')}</span>
    </div>`;
};

const answerRow = (night: NightState, answer: Answer, choice: number): string => {
  const why = cannotAnswer(night, answer);
  const energy = answerEnergy(night, answer);
  const free = answer.freeWith !== undefined && energy === 0 && (answer.energy ?? 0) > 0;
  const bits = fxBits(answer.effect);
  if (answer.strikeAt !== undefined) bits.push(`<span class="fx warn">Strike if ${smallIcon('flame')}${answer.strikeAt}+</span>`);
  const pill = free ? `<span class="hint">Free: ${escapeHtml(cardById(answer.freeWith ?? '')?.name ?? '')}</span>` : energy > 0 ? `<span class="hint">${smallIcon('bolt')}${energy}</span>` : '';
  return `
    <button class="btn choice menu-item" data-action="cards-answer" data-choice="${choice}"${why === null ? '' : ' disabled'}>
      <span class="choice-label">${escapeHtml(answer.label)}<span class="answer-fx">${bits.length > 0 ? bits.join('') : '<span class="fx">No change</span>'}</span></span>${pill}
    </button>`;
};

const doorPanel = (night: NightState): string => {
  const card = doorCard(night);
  if (!card) {
    const lines = night.log.length > 0 ? night.log : ['The doors are open.'];
    return `
      <section class="door-block">
        <h2 class="tab story bold">Your turn</h2>
        <div class="window list door-log">
          <p class="door-hint">Tap a card to look at it and play it. End the round when you are done.</p>
          ${lines.map((l, i) => `<p class="${i === 0 ? 'log-new' : 'log-old'}">${escapeHtml(l)}</p>`).join('')}
        </div>
      </section>`;
  }
  const waiting = night.door.length > 1 ? ` (${night.door.length - 1} more)` : '';
  return `
    <section class="door-block">
      <h2 class="tab story bold">${card.kind === 'punter' ? 'At the door' : 'Trouble'}${waiting}</h2>
      <div class="window story-window door-story">
        <img class="portrait" src="${portraitUrl(card.portrait)}" alt="" width="72" height="84" />
        <p class="story-bubble"><b>${escapeHtml(card.name)}.</b> ${escapeHtml(card.text)}</p>
      </div>
      <div class="window choices-window door-answers"><div class="menu">${card.answers.map((a, i) => answerRow(night, a, i)).join('')}</div></div>
    </section>`;
};

const renderNight = (v: Extract<View, { step: 'night' }>, music: string): string => {
  const { night } = v;
  const pending = night.door.length > 0;
  const last = night.round >= night.rounds.length - 1;
  const hand = night.hand.map((id, i) => {
    const card = cardById(id);
    return card ? cardFace(card, 'cards-card', i, cannotPlay(night, v.run, i) !== null) : '';
  });
  const empty = Array.from({ length: Math.max(0, RULES.handSize - hand.length) }, () => '<span class="card empty" aria-hidden="true"></span>');
  const selected = v.selected === null ? null : cardById(night.hand[v.selected] ?? '');
  const why = v.selected === null ? null : cannotPlay(night, v.run, v.selected);
  const detail = selected
    ? cardDetail(
        selected,
        selected.type === 'venue' ? 'Goes on the table for good and leaves your deck.' : selected.type === 'staff' ? 'Works every round until closing.' : '',
        `<button class="btn secondary" data-action="cards-card-close">Back</button>
         <button class="btn primary" data-action="cards-play"${why === null ? '' : ' disabled'}>${why === null ? `Play${selected.cost > 0 ? ` for ${selected.cost}` : ''}` : escapeHtml(why)}</button>`,
      )
    : v.info
      ? cardDetail(v.info, '', '<button class="btn secondary" data-action="cards-card-close">Back</button>')
      : '';
  return `
    ${nightHud(night, v.run)}
    ${sceneSlot('', music)}
    <main class="cards-night">
      ${tableStrip(v.run, night.onShift, 'cards-tile')}
      ${doorPanel(night)}
      <div class="hand" aria-label="Your hand">${hand.join('')}${empty.join('')}</div>
      <button class="btn primary end-round" data-action="cards-end-round"${pending ? ' disabled' : ''}>${pending ? 'Answer the door first' : last ? 'Close up' : 'End the round'}</button>
    </main>
    ${detail}`;
};

// ---------- Close-up report ----------

const renderReport = (music: string): string => {
  const r = run;
  const rep = r?.last;
  if (!r || !rep) return renderMenu(music);
  const profit = rep.takings - rep.wages - rep.rent;
  const ended = r.over !== null;
  return `
    ${sceneSlot('', music, 'contain')}
    <main class="panel cards-panel cards-report">
      <section class="window${rep.raided ? ' alert' : ''} report-window">
        <h2 class="window-title">Night ${rep.night}</h2>
        ${rep.raided ? '<p class="report-alert">Trouble boiled over and the police shut the night. Half the takings, a strike, and credibility lost.</p>' : ''}
        <dl class="loc-rows report-rows">
          <dt>Takings</dt><dd class="c-cash">${money(rep.takings)}</dd>
          <dt>Wages</dt><dd>${money(-rep.wages)}</dd>
          <dt>Rent</dt><dd>${money(-rep.rent)}</dd>
          <dt>Profit</dt><dd class="${profit >= 0 ? 'c-cash' : 'c-red'}">${money(profit)}</dd>
          <dt>Cash</dt><dd class="c-cash">${money(r.cash)}</dd>
          <dt>Credibility</dt><dd class="c-cred">${r.credibility} (${signed(rep.credibility)})</dd>
          <dt>Best crowd</dt><dd>${rep.peakCrowd}</dd>
          <dt>Strikes</dt><dd${r.strikes > 0 ? ' class="c-red"' : ''}>${r.strikes} of ${RULES.strikesToClose}</dd>
        </dl>
        ${r.strikes > 0 && !ended ? `<p class="loc-note muted">A strike wears off after ${RULES.cleanNights} nights with no new one.</p>` : ''}
      </section>
      ${rep.trend ? `<section class="window gold trend-window"><p>${escapeHtml(rep.trend)}</p></section>` : ''}
      <button class="btn primary" data-action="cards-after-report">${ended ? 'How it ended' : 'To the shop'}</button>
    </main>`;
};

// ---------- Shop ----------

const renderShop = (v: Extract<View, { step: 'shop' }>, music: string): string => {
  const r = run;
  if (!r) return renderMenu(music);
  const location = locationById(r.locationId);
  const offers = Array.from({ length: RULES.offers }, (_, i) => {
    const card = cardById(r.offers[i] ?? '');
    return card
      ? `<div class="offer">${cardFace(card, 'cards-offer', i, card.price > r.cash)}<span class="price${card.price > r.cash ? ' short' : ''}">${money(card.price)}</span></div>`
      : '<div class="offer"><span class="card empty sold">Sold</span><span class="price"></span></div>';
  });
  const wages = wagesFor(r.deck);
  let overlay = '';
  if (v.deck) {
    const picked = v.deckSelected === null ? null : cardById(r.deck[v.deckSelected] ?? '');
    overlay = picked
      ? cardDetail(
          picked,
          `Removing a card costs ${money(r.removeCost)}, then ${money(RULES.removeCostStep)} more each time.`,
          `<button class="btn secondary" data-action="cards-deck-back">Back</button>
           <button class="btn primary" data-action="cards-remove"${r.removeCost > r.cash || r.deck.length <= 5 ? ' disabled' : ''}>${r.deck.length <= 5 ? 'Keep 5 at least' : `Remove ${money(r.removeCost)}`}</button>`,
        )
      : `
      <div class="menu-overlay cards-overlay" role="dialog" aria-modal="true" aria-labelledby="deck-title">
        <div class="window menu-card deck-window">
          <h2 class="window-title" id="deck-title">Your deck: ${r.deck.length} cards</h2>
          <p>Tap a card to remove it for ${money(r.removeCost)}.</p>
          <div class="deck-grid">${r.deck.map((id, i) => {
            const card = cardById(id);
            return card ? cardFace(card, 'cards-deck-card', i, false) : '';
          }).join('')}</div>
          <button class="btn primary" data-action="cards-deck-close">Done</button>
        </div>
      </div>`;
  } else if (v.selected !== null) {
    const card = cardById(r.offers[v.selected] ?? '');
    if (card) {
      const note = card.type === 'venue' && r.table.length >= (location?.slots ?? 0) ? 'Your table is full: take a venue card off it first, or it waits in your deck.' : '';
      overlay = cardDetail(
        card,
        note,
        `<button class="btn secondary" data-action="cards-card-close">Back</button>
         <button class="btn primary" data-action="cards-buy"${card.price > r.cash ? ' disabled' : ''}>Buy ${money(card.price)}</button>`,
      );
    }
  } else if (v.info) {
    overlay = cardDetail(
      v.info,
      'On your table for good. Take it off to free the slot; it goes back in your deck.',
      `<button class="btn secondary" data-action="cards-card-close">Back</button>
       <button class="btn secondary" data-action="cards-clear-slot" data-id="${v.info.id}">Take it off</button>`,
    );
  }
  return `
    ${sceneSlot(`<div class="shop-cash">${icon('cash', 2, 'Cash')}<b>${money(r.cash)}</b></div>`, music, 'contain')}
    <main class="panel cards-panel cards-shop">
      <div class="shop-head"><h2>Between nights</h2><span class="c-cred shop-cred">${smallIcon('star')} Cred ${r.credibility}</span></div>
      <p class="up-blurb">Next night: rent <b class="c-cash">${money(rentFor(r))}</b>, wages <b class="c-cash">${money(wages)}</b>. ${passersFor(r)} passers-by a round.</p>
      <div class="hand shop-offers">${offers.join('')}</div>
      ${tableStrip(r, [], 'cards-slot')}
      <div class="menu shop-menu">
        <button class="btn menu-item" data-action="cards-deck"><span>Deck: ${r.deck.length} cards</span><span class="menu-note">Remove ${money(r.removeCost)}</span></button>
        <button class="btn menu-item" data-action="cards-music"><span>Music</span><span class="menu-note">${escapeHtml(styleById(r.style)?.name ?? '')}</span></button>
        <button class="btn menu-item" data-action="cards-title"><span>Save and quit</span></button>
      </div>
      <button class="btn primary" data-action="cards-next-night">Open for night ${r.nightsPlayed + 1}</button>
    </main>
    ${overlay}`;
};

// ---------- End of a run ----------

const renderOver = (music: string): string => {
  const r = run;
  if (!r) return renderMenu(music);
  const title = r.over === 'shut-down' ? 'Shut down' : 'Bankrupt';
  const why =
    r.over === 'shut-down'
      ? `Three strikes: the police took your licence after ${r.nightsPlayed} night${r.nightsPlayed === 1 ? '' : 's'}.`
      : `The rent and wages came to more than you had, after ${r.nightsPlayed} night${r.nightsPlayed === 1 ? '' : 's'}.`;
  return `
    ${sceneSlot('', music, 'contain')}
    <main class="panel cards-panel cards-over">
      <section class="window alert report-window">
        <h2 class="window-title">${title}</h2>
        <p>${escapeHtml(why)}</p>
        <dl class="loc-rows report-rows">
          <dt>Nights</dt><dd>${r.nightsPlayed}</dd>
          <dt>Best night</dt><dd class="c-cash">${money(r.bestTakings)}</dd>
          <dt>Credibility</dt><dd class="c-cred">${r.credibility}</dd>
        </dl>
      </section>
      <div class="menu">
        <button class="btn menu-item" data-action="cards-restart"><span>New run</span></button>
        <button class="btn menu-item" data-action="cards-title"><span>Back to the title</span></button>
      </div>
    </main>`;
};

// ---------- Rendering and mounting ----------

export const renderCards = (music: string): string => {
  let body: string;
  switch (view.step) {
    case 'menu':
      body = renderMenu(music);
      break;
    case 'class':
      body = renderClass(view.classIndex, music);
      break;
    case 'location':
      body = renderLocation(view.index, music);
      break;
    case 'music':
      body = renderMusic(view.focus, view.then, music);
      break;
    case 'night':
      body = renderNight(view, music);
      break;
    case 'report':
      body = renderReport(music);
      break;
    case 'shop':
      body = renderShop(view, music);
      break;
    case 'over':
      body = renderOver(music);
      break;
  }
  return `<div class="cards-screen" data-step="${view.step}">${body}</div>`;
};

// The step, for the page's class name (layout differs by step).
export const cardsStep = (): string => view.step;

// Starts the class stage on the class step. Returns a cleanup.
export const mountCards = (root: HTMLElement): (() => void) => {
  if (view.step !== 'class') return () => undefined;
  const stage = root.querySelector<HTMLElement>('.carousel');
  if (!stage) return () => undefined;
  const info = root.querySelector<HTMLElement>('.class-info');
  const current = view;
  const carousel = mountCarousel(stage, {
    classes: CLASSES.map((c) => c.id),
    start: current.classIndex,
    onFront: (index) => {
      current.classIndex = index;
      if (info) info.innerHTML = classInfo(index);
    },
    onSettle: () => {
      if (!info) return;
      info.classList.remove('arrive');
      void info.offsetWidth;
      info.classList.add('arrive');
    },
    onSpin: playWhoosh,
  });
  return carousel.destroy;
};

// ---------- Actions ----------

const startNightView = (): void => {
  if (!run) return;
  const nightRun = structuredClone(run);
  random = seeded((run.seed ^ 0x9e3779b9) >>> 0);
  view = { step: 'night', night: startNight(nightRun, random), run: nightRun, selected: null, info: null };
};

const toShop = (): void => {
  view = { step: 'shop', selected: null, deck: false, deckSelected: null, info: null };
};

// Handles a cards-* action. 'title' asks main.ts to go back to the title screen.
export const handleCards = (action: string, target: HTMLElement): 'stay' | 'title' => {
  const index = Number(target.dataset.index);
  switch (action) {
    case 'cards-open':
      run = loadRun();
      view = run && run.over === null ? { step: 'menu' } : run ? { step: 'over' } : { step: 'class', classIndex: 0 };
      return 'stay';
    case 'cards-title':
      view = { step: 'menu' };
      return 'title';
    case 'cards-new':
    case 'cards-restart':
      view = { step: 'class', classIndex: run ? Math.max(0, CLASSES.findIndex((c) => c.id === run?.classId)) : 0 };
      return 'stay';
    case 'cards-continue':
      if (run) toShop();
      return 'stay';
    case 'cards-back':
      if (view.step === 'class') {
        if (run && run.over === null) view = { step: 'menu' };
        else return 'title';
      } else if (view.step === 'location') view = { step: 'class', classIndex: Math.max(0, CLASSES.findIndex((c) => c.id === (view.step === 'location' ? view.classId : ''))) };
      else if (view.step === 'music') {
        if (view.then === 'shop') toShop();
        else view = { step: 'location', classId: view.classId, index: Math.max(0, LOCATIONS.findIndex((l) => l.id === (view.step === 'music' ? view.locationId : ''))) };
      }
      return 'stay';
    case 'cards-class-pick':
      if (view.step === 'class') view = { step: 'location', classId: classAt(view.classIndex), index: 0 };
      return 'stay';
    case 'cards-loc-prev':
    case 'cards-loc-next':
      if (view.step === 'location') {
        const step = action === 'cards-loc-next' ? 1 : -1;
        view = { ...view, index: (view.index + step + LOCATIONS.length) % LOCATIONS.length };
      }
      return 'stay';
    case 'cards-loc-pick': {
      if (view.step !== 'location') return 'stay';
      const location = LOCATIONS[view.index];
      if (location) view = { step: 'music', focus: 'house', then: 'new', classId: view.classId, locationId: location.id };
      return 'stay';
    }
    case 'cards-hear': {
      const id = target.dataset.id;
      if (view.step === 'music' && isStyleId(id)) view = { ...view, focus: id };
      return 'stay';
    }
    case 'cards-music-pick':
      if (view.step !== 'music') return 'stay';
      if (view.then === 'new') {
        run = newRun(view.classId, view.locationId, view.focus, Math.floor(Math.random() * 2 ** 31));
        saveRun(run);
        startNightView();
      } else if (run) {
        run = { ...run, style: view.focus };
        saveRun(run);
        toShop();
      }
      return 'stay';
    case 'cards-music':
      if (run) view = { step: 'music', focus: run.style, then: 'shop', classId: run.classId, locationId: run.locationId };
      return 'stay';
    case 'cards-card':
      if (view.step === 'night' && Number.isInteger(index)) view = { ...view, selected: index, info: null };
      return 'stay';
    case 'cards-tile': {
      const card = cardById(target.dataset.id ?? '');
      if (view.step === 'night' && card) view = { ...view, info: card, selected: null };
      return 'stay';
    }
    case 'cards-card-close':
      if (view.step === 'night') view = { ...view, selected: null, info: null };
      if (view.step === 'shop') view = { ...view, selected: null, info: null };
      return 'stay';
    case 'cards-play':
      if (view.step === 'night' && view.selected !== null) {
        playCard(view.night, view.run, view.selected, random);
        view = { ...view, selected: null };
      }
      return 'stay';
    case 'cards-answer': {
      const choice = target.dataset.choice === '1' ? 1 : 0;
      if (view.step === 'night') answerDoor(view.night, choice);
      return 'stay';
    }
    case 'cards-end-round':
      if (view.step !== 'night') return 'stay';
      endRound(view.night, view.run, random);
      if (view.night.over) {
        run = closeNight(view.run, view.night);
        saveRun(run);
        view = { step: 'report' };
      }
      return 'stay';
    case 'cards-after-report':
      if (run?.over) view = { step: 'over' };
      else toShop();
      return 'stay';
    case 'cards-offer':
      if (view.step === 'shop' && Number.isInteger(index)) view = { ...view, selected: index };
      return 'stay';
    case 'cards-buy':
      if (view.step === 'shop' && view.selected !== null && run) {
        const next = buyCard(run, view.selected);
        if (next) {
          run = next;
          saveRun(run);
        }
        view = { ...view, selected: null };
      }
      return 'stay';
    case 'cards-slot': {
      const card = cardById(target.dataset.id ?? '');
      if (view.step === 'shop' && card) view = { ...view, info: card };
      return 'stay';
    }
    case 'cards-clear-slot':
      if (view.step === 'shop' && run) {
        run = clearSlot(run, run.table.indexOf(target.dataset.id ?? ''));
        saveRun(run);
        view = { ...view, info: null };
      }
      return 'stay';
    case 'cards-deck':
      if (view.step === 'shop') view = { ...view, deck: true, deckSelected: null };
      return 'stay';
    case 'cards-deck-card':
      if (view.step === 'shop' && Number.isInteger(index)) view = { ...view, deckSelected: index };
      return 'stay';
    case 'cards-deck-back':
      if (view.step === 'shop') view = { ...view, deckSelected: null };
      return 'stay';
    case 'cards-deck-close':
      if (view.step === 'shop') view = { ...view, deck: false, deckSelected: null };
      return 'stay';
    case 'cards-remove':
      if (view.step === 'shop' && view.deckSelected !== null && run) {
        const next = removeCard(run, view.deckSelected);
        if (next) {
          run = next;
          saveRun(run);
        }
        view = { ...view, deckSelected: null };
      }
      return 'stay';
    case 'cards-next-night':
      startNightView();
      return 'stay';
    default:
      return 'stay';
  }
};

// Development only: ?cards=class|location|music|night|event|report|shop|over opens that screen with a
// made-up run (never saved), for screenshots.
export const openCardsTest = (screen: string): boolean => {
  const steps = ['class', 'location', 'music', 'night', 'event', 'report', 'shop', 'over'];
  if (!steps.includes(screen)) return false;
  run = newRun('promoter', 'bluestone-lane', 'house', 20261217);
  if (screen === 'class') view = { step: 'class', classIndex: 0 };
  if (screen === 'location') view = { step: 'location', classId: 'promoter', index: 0 };
  if (screen === 'music') view = { step: 'music', focus: 'house', then: 'new', classId: 'promoter', locationId: 'bluestone-lane' };
  if (screen === 'night' || screen === 'event') {
    run = { ...run, table: ['mirror-ball'], deck: [...run.deck, 'bouncer', 'five-tet', 'neon-sign'] };
    startNightView();
    if (view.step === 'night') {
      const night = view.night;
      if (screen === 'night') {
        night.door = [];
        night.log = ['Hens’ party: let them in.', 'Doors open. The first few wander in.'];
        night.crowd = 18;
        night.vibe = 4;
        night.trouble = 2;
        night.takings = 64;
      } else {
        night.door = ['fight', 'suits'];
        night.crowd = 34;
        night.vibe = 5;
        night.trouble = 5;
        night.takings = 212;
        night.round = 1;
      }
    }
  }
  if (screen === 'report' || screen === 'shop' || screen === 'over') {
    run = {
      ...run,
      nightsPlayed: 2,
      cash: 860,
      credibility: 5,
      strikes: screen === 'over' ? 3 : 1,
      table: ['mirror-ball'],
      over: screen === 'over' ? 'shut-down' : null,
      bestTakings: 1120,
      last: { night: 2, takings: 1120, wages: 40, rent: 420, credibility: 3, raided: false, peakCrowd: 64, trend: null },
    };
    view = screen === 'report' ? { step: 'report' } : screen === 'over' ? { step: 'over' } : { step: 'shop', selected: null, deck: false, deckSelected: null, info: null };
  }
  return true;
};
