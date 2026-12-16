// The pre-night screen: pick tonight's music style (and the second room's, with that add-on),
// then the door policy, then book a DJ. Markup reuses the upgrade screen's classes so a restyle reaches it too.
// The music is sound only: tapping a style plays a short preview, and no style changes the numbers.

import { CLUB_NIGHT, TIER_NAMES, bookNight, djAt, feeAfterCut, lateChanceAt, lockReason, regularsFor, rollArrival } from './booking';
import type { Arrival, BookedNight, LockReason } from './booking';
import { DOOR_POLICIES, doorPolicyById } from './data/doorPolicies';
import type { DoorPolicy, DoorPolicyId } from './data/doorPolicies';
import { GUESTS, PLAYLIST, RESIDENTS, bookableById } from './data/djs';
import type { Dj } from './data/djs';
import { STYLES, styleById } from './data/styles';
import { icon } from './ui/icons';
import type { MusicStyle, StyleId } from './data/styles';
import { clubNumbers, levelOf } from './data/upgrades';
import type { ClubNumbers } from './data/upgrades';
import { OWN_SET_ID, canPlayOwnSet, feeShareFor, ownSetDj, partyStats } from './rpg';
import type { Progress } from './storage';

export type PreNightStep = 'style' | 'second' | 'door' | 'dj';

export interface PreNight {
  step: PreNightStep;
  style: StyleId;
  secondStyle: StyleId | null;
  // The style highlighted on the music steps, playing as a preview. Null is the closed second room.
  focus: StyleId | null;
  door: DoorPolicyId;
}

export interface Tonight {
  style: MusicStyle;
  secondStyle: MusicStyle | null;
  dj: Dj;
  door: DoorPolicy;
  arrival: Arrival;
  booked: BookedNight;
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-AU')}`;
const signed = (value: number): string => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);
const cents = (dollars: number): string => {
  const size = Math.abs(dollars);
  const amount = size >= 1 ? `$${size.toFixed(2)}` : `${Math.round(size * 100)}¢`;
  return `${dollars > 0 ? '+' : '−'}${amount}`;
};
const percent = (chance: number): string => `${Math.round(chance * 100)}%`;

export const hasSecondRoom = (progress: Progress): boolean => levelOf(progress.upgrades, 'second-room') > 0;
export const hasClubNight = (progress: Progress): boolean => levelOf(progress.upgrades, 'clubnight') > 0;

export const startPreNight = (progress: Progress): PreNight => ({
  step: 'style',
  style: progress.lastStyle,
  focus: progress.lastStyle,
  secondStyle: hasSecondRoom(progress) ? progress.lastSecondStyle : null,
  door: progress.lastDoor,
});

const styleName = (id: StyleId): string => styleById(id)?.name ?? id;

const chip = (text: string, tone: 'up' | 'down' | '' = ''): string =>
  `<span class="chip${tone ? ` ${tone}` : ''}">${escapeHtml(text)}</span>`;

const head = (title: string, back: string): string => `
  <div class="shop-head">
    <h2>${title}</h2>
    <button class="btn ghost small done" data-action="${back}">Back</button>
  </div>`;

// One row a style, like the GBA menus: tap to hear it, then the button under the list picks it.
// The card game (src/cards/ui.ts) uses the same rows with its own action.
export const genreRow = (id: StyleId | null, name: string, focus: StyleId | null, action = 'hear-style'): string => {
  const on = id === focus;
  return `
    <button class="btn menu-item${on ? ' on' : ''}" role="radio" aria-checked="${on}" data-action="${action}" data-id="${id ?? 'none'}">
      <span>${escapeHtml(name)}</span>${on && id !== null ? icon('music', 2, 'Playing') : ''}
    </button>`;
};

export const genrePicker = (rows: readonly string[], pickAction: string, pickLabel: string): string => `
  <div class="genre-menu" role="radiogroup" aria-label="Music">${rows.join('')}</div>
  <button class="btn primary genre-pick" data-action="${pickAction}">${escapeHtml(pickLabel)}</button>`;

const renderStyleStep = (state: PreNight): string => {
  const focus = state.focus ?? state.style;
  return `
  ${head('Pick the music', 'prenight-home')}
  <p class="up-blurb">Tap a style to hear it. Sound only: the night plays the same.</p>
  ${genrePicker(
    STYLES.map((s) => genreRow(s.id, s.name, focus)),
    'pick-style',
    `Play ${styleName(focus)}`,
  )}`;
};

const renderSecondStep = (state: PreNight): string => `
  ${head('Second room', 'prenight-style')}
  <p class="up-blurb">Main room: <b>${escapeHtml(styleName(state.style))}</b>. Tap to hear the second room.</p>
  ${genrePicker(
    [genreRow(null, 'Keep it closed', state.focus), ...STYLES.filter((s) => s.id !== state.style).map((s) => genreRow(s.id, s.name, state.focus))],
    'pick-second',
    state.focus === null ? 'Keep it closed' : `Play ${styleName(state.focus)}`,
  )}`;

const doorChips = (policy: DoorPolicy): string => {
  const chips: string[] = [];
  if (policy.startCrowd) chips.push(chip(`${signed(policy.startCrowd)} at opening`, policy.startCrowd > 0 ? 'up' : 'down'));
  if (policy.crowdDriftPerMoment)
    chips.push(chip(`${signed(policy.crowdDriftPerMoment)} guests a moment`, policy.crowdDriftPerMoment > 0 ? 'up' : 'down'));
  if (policy.barSpendPerHead) chips.push(chip(`${cents(policy.barSpendPerHead)} a head`, policy.barSpendPerHead > 0 ? 'up' : 'down'));
  if (policy.startRisk) chips.push(chip(`${signed(policy.startRisk)} risk at opening`, policy.startRisk > 0 ? 'down' : 'up'));
  if (policy.riskCreepPerMoment)
    chips.push(chip(`${signed(policy.riskCreepPerMoment)} risk a moment`, policy.riskCreepPerMoment > 0 ? 'down' : 'up'));
  if (policy.credibilityPerNight)
    chips.push(chip(`${signed(policy.credibilityPerNight)} credibility`, policy.credibilityPerNight > 0 ? 'up' : 'down'));
  return chips.length > 0 ? chips.join('') : chip('No change');
};

const renderDoorStep = (state: PreNight, progress: Progress): string => `
  ${head('Door policy', hasSecondRoom(progress) ? 'prenight-second' : 'prenight-style')}
  <p class="up-blurb">Who gets in tonight? A tight door keeps trouble out. An open door fills the room.</p>
  <ul class="upgrade-list">${DOOR_POLICIES.map(
    (p) => `
    <li class="upgrade${p.id === state.door ? ' selected' : ''}">
      <div class="up-head">
        <div class="up-title"><b>${escapeHtml(p.name)}</b></div>
        <button class="btn buy" data-action="pick-door" data-id="${p.id}">Pick</button>
      </div>
      <p class="up-blurb">${escapeHtml(p.blurb)}</p>
      <p class="up-next"><span>${p.id === state.door ? 'Last night' : 'Effect'}</span>${doorChips(p)}</p>
    </li>`,
  ).join('')}</ul>`;

const lockText = (reason: LockReason, credibility: number): string => {
  const parts: string[] = [];
  if (reason.credibility !== null) parts.push(`${reason.credibility} credibility (you have ${credibility})`);
  if (reason.tier !== null) parts.push(`a ${TIER_NAMES[reason.tier] ?? 'bigger club'} (Club tier add-on)`);
  return `Locked: needs ${parts.join(' and ')}`;
};

const djCard = (dj: Dj, progress: Progress): string => {
  const gigs = dj.id === OWN_SET_ID ? 0 : (progress.residentGigs[dj.id] ?? 0);
  const numbers = djAt(dj, gigs);
  const feeShare = feeShareFor(progress.rpg);
  const fee = feeAfterCut(numbers.fee, feeShare);
  const reason = lockReason(dj, progress.credibility, progress.upgrades);
  const affordable = fee === 0 || fee <= progress.cash;
  const late = lateChanceAt(dj, progress.upgrades);
  const action =
    reason !== null
      ? `<span class="locked">${escapeHtml(lockText(reason, progress.credibility))}</span>`
      : !affordable
        ? `<span class="locked">Costs ${money(fee)}. You have ${money(progress.cash)}.</span>`
        : `<button class="btn buy" data-action="book-dj" data-id="${dj.id}">${fee > 0 ? `Book ${money(fee)}` : 'Free'}</button>`;
  const ownSet = dj.id === OWN_SET_ID;
  const kind = dj.id === PLAYLIST.id ? 'No DJ' : ownSet ? 'You, the owner' : dj.kind === 'resident' ? 'Local resident' : 'International guest';
  const plays = dj.id === PLAYLIST.id || ownSet ? 'Plays anything' : `Plays ${dj.styles.map((s) => styleName(s)).join(', ')}`;
  const chips: string[] = [];
  if (numbers.fee > 0 && fee < numbers.fee) chips.push(chip(`Mates rates: ${percent(1 - feeShare)} off ${money(numbers.fee)}`, 'up'));
  if (numbers.openingDraw) chips.push(chip(`+${numbers.openingDraw} at opening`, 'up'));
  if (numbers.draw) chips.push(chip(`+${Math.round(numbers.draw * 10) / 10} guests a moment`, 'up'));
  if (numbers.spendPerHead) chips.push(chip(`${cents(numbers.spendPerHead)} a head`, 'up'));
  if (numbers.credibility)
    chips.push(chip(`${signed(Math.round(numbers.credibility * 10) / 10)} credibility`, numbers.credibility > 0 ? 'up' : 'down'));
  if (dj.id !== PLAYLIST.id && !ownSet) chips.push(chip(`Late ${percent(late)} · cancels ${percent(dj.cancelChance)}`));
  if (dj.kind === 'resident' && gigs > 0 && dj.id !== PLAYLIST.id) chips.push(chip(`Played here ${gigs} times`));
  return `
    <li class="upgrade${reason !== null ? ' is-locked' : ''}">
      <div class="up-head">
        <div class="up-title"><b>${escapeHtml(dj.name)}</b><small class="up-kind">${kind} · ${escapeHtml(plays)}</small></div>
        ${action}
      </div>
      <p class="up-blurb">${escapeHtml(dj.bio)}</p>
      <p class="up-next"><span>Effect</span>${chips.join('')}</p>
    </li>`;
};

const clubNightPanel = (progress: Progress): string =>
  hasClubNight(progress)
    ? `<p class="up-blurb">Club night: ${regularsFor(progress.clubNight?.held ?? 0)} regulars come at opening, and +${CLUB_NIGHT.credibilityPerNight} credibility at closing.</p>`
    : '';

// DJs who play tonight's style come first.
const byFit = (djs: readonly Dj[], style: StyleId): Dj[] =>
  [...djs].sort((a, b) => Number(b.styles.includes(style)) - Number(a.styles.includes(style)));

const renderDjStep = (state: PreNight, progress: Progress): string => {
  const rooms = state.secondStyle
    ? `Main room: <b>${escapeHtml(styleName(state.style))}</b>. Second room: <b>${escapeHtml(styleName(state.secondStyle))}</b>.`
    : `Music: <b>${escapeHtml(styleName(state.style))}</b>.`;
  return `
    ${head('Book a DJ', 'prenight-door')}
    <p class="up-blurb">${rooms} Residents are cheap and reliable. Guests cost more, pull a bigger crowd and can turn up late or cancel.</p>
    ${clubNightPanel(progress)}
    <h3>Residents</h3>
    <ul class="upgrade-list">${[PLAYLIST, ...(canPlayOwnSet(progress.rpg) ? [ownSetDj(partyStats(progress.rpg))] : []), ...byFit(RESIDENTS, state.style)]
      .map((dj) => djCard(dj, progress))
      .join('')}</ul>
    <h3>Guests</h3>
    <ul class="upgrade-list">${byFit(GUESTS, state.style).map((dj) => djCard(dj, progress)).join('')}</ul>`;
};

export const renderPreNight = (state: PreNight, progress: Progress): string => {
  const body =
    state.step === 'style'
      ? renderStyleStep(state)
      : state.step === 'second'
        ? renderSecondStep(state)
        : state.step === 'door'
          ? renderDoorStep(state, progress)
          : renderDjStep(state, progress);
  return `<main class="panel upgrades prenight">${body}</main>`;
};

// Rolls whether the DJ turns up and works out tonight's numbers. Returns null if the DJ cannot be booked.
export const bookTonight = (state: PreNight, djId: string, progress: Progress, random: () => number): Tonight | null => {
  const style = styleById(state.style);
  const ownSet = djId === OWN_SET_ID && canPlayOwnSet(progress.rpg);
  const dj = ownSet ? ownSetDj(partyStats(progress.rpg)) : bookableById(djId);
  if (!style || !dj) return null;
  const gigs = ownSet ? 0 : (progress.residentGigs[dj.id] ?? 0);
  if (lockReason(dj, progress.credibility, progress.upgrades) !== null) return null;
  const feeShare = feeShareFor(progress.rpg);
  const fee = feeAfterCut(djAt(dj, gigs).fee, feeShare);
  if (fee > 0 && fee > progress.cash) return null;
  const secondStyle = state.secondStyle && hasSecondRoom(progress) ? (styleById(state.secondStyle) ?? null) : null;
  const club: ClubNumbers = clubNumbers(progress.upgrades);
  const door = doorPolicyById(state.door);
  const arrival = rollArrival(dj, progress.upgrades, random);
  const booked = bookNight({
    club,
    levels: progress.upgrades,
    style,
    dj,
    gigsPlayed: gigs,
    arrival,
    secondStyle,
    clubNight: hasClubNight(progress) ? progress.clubNight : null,
    feeShare,
    door,
  });
  return { style, secondStyle: booked.secondStyle, dj, door, arrival, booked };
};

// One line naming tonight's music and DJ, for the night screens.
export const tonightLine = (tonight: Tonight): string => {
  const who =
    tonight.arrival === 'cancelled' || tonight.dj.id === PLAYLIST.id ? 'the playlist' : tonight.dj.id === OWN_SET_ID ? 'you on the decks' : tonight.dj.name;
  const second = tonight.secondStyle ? ` · Second room: ${tonight.secondStyle.name}` : '';
  const clubNight = tonight.booked.isClubNight ? ' · Club night' : '';
  const door = tonight.door.id === 'normal' ? '' : ` · ${tonight.door.name}`;
  return `<p class="tonight">${escapeHtml(`${tonight.style.name} with ${who}${second}${clubNight}${door}`)}</p>`;
};

// What happened to the booking, shown before the first moment.
export const arrivalNote = (tonight: Tonight): string => {
  const { dj, arrival, booked } = tonight;
  if (dj.id === PLAYLIST.id) return '';
  if (dj.id === OWN_SET_ID) return `<div class="booking-note on-time">${escapeHtml('You are in the booth tonight.')}</div>`;
  const fullFee = booked.fullFee;
  const text =
    arrival === 'cancelled'
      ? dj.kind === 'guest'
        ? `${dj.name} cancelled this morning. You got ${money(fullFee - booked.fee)} back, lost ${money(booked.fee)} on flights, and lost ${-booked.credibilityNow} credibility. The house playlist covers.`
        : `${dj.name} called in sick. Full refund, but you lost ${-booked.credibilityNow} credibility. The house playlist covers.`
      : arrival === 'late'
        ? `${dj.name} is running late. No crowd at opening from them, and half the credibility. Someone has to fill in.`
        : `${dj.name} is in the booth, on time.`;
  return `<div class="booking-note ${arrival}">${escapeHtml(text)}</div>`;
};
