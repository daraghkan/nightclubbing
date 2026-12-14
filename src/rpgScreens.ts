// The owner and crew screens: pick a class, see stats and level, pick a perk on level-up, hire crew
// and change class between nights. Markup reuses the upgrade screen's classes, like src/preNight.ts.

import { CLASSES, CREW, LEVELS, LOCKED_CLASSES, STATS, classById, isClassId } from './data/classes';
import type { Bonus, OwnerClass } from './data/classes';
import {
  classChangeFee,
  crewSlots,
  levelFor,
  newRpg,
  ownedPerks,
  partyStats,
  perkChoices,
  perksOwed,
  scaleClub,
  xpForLevel,
} from './rpg';
import type { RpgState } from './rpg';
import { classSpec } from './looks';
import type { Progress } from './storage';
import './rpg.css';

export type RpgView =
  // then: where to go once a class is picked. 'open' carries on to the pre-night screen.
  | { view: 'pick-class'; then: 'open' | 'start' }
  | { view: 'owner' }
  | { view: 'perk' }
  | { view: 'crew' }
  | { view: 'change-class' };

export interface RpgResult {
  progress: Progress;
  // The next RPG screen, or null to leave the RPG screens.
  next: RpgView | null;
  // Set when leaving: where to go.
  leaveTo?: 'open' | 'start';
}

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-AU')}`;
const signed = (value: number): string => (value > 0 ? `+${value}` : `−${Math.abs(value)}`);

const chip = (text: string, tone: 'up' | 'down' | '' = ''): string =>
  `<span class="chip${tone ? ` ${tone}` : ''}">${escapeHtml(text)}</span>`;

const head = (title: string, back: string, label = 'Back'): string => `
  <div class="shop-head">
    <h2>${escapeHtml(title)}</h2>
    <button class="btn ghost small done" data-action="${back}">${label}</button>
  </div>`;

// Plain lines for what a bonus does, at a share of its full size (crew bring CREW.share).
export const bonusChips = (bonus: Bonus, share = 1): string => {
  const club = scaleClub(bonus.club, share);
  const chips: string[] = [];
  const add = (value: number | undefined, text: (n: number) => string, goodWhenUp = true): void => {
    const n = value ?? 0;
    if (n !== 0) chips.push(chip(text(n), n > 0 === goodWhenUp ? 'up' : 'down'));
  };
  add(club.startCrowd, (n) => `${signed(n)} guests at opening`);
  add(club.crowdDriftPerMoment, (n) => `${signed(n)} guests a moment`);
  add(club.barSpendPerHead, (n) => `${n > 0 ? '+' : '−'}${Math.round(Math.abs(n) * 100)}¢ a head`);
  add(club.cashPerMoment, (n) => `${n > 0 ? '+' : '−'}$${Math.abs(n)} cash a moment`);
  add(club.credibilityPerNight, (n) => `${signed(n)} credibility a night`);
  add(club.riskCreepPerMoment, (n) => `${signed(n)} risk a moment`, false);
  add(club.lateRiskCreep, (n) => `${signed(n)} risk a moment late`, false);
  add(club.startRisk, (n) => `${signed(n)} starting risk`, false);
  if (bonus.djFeeCut) chips.push(chip(`DJ fees ${Math.round(bonus.djFeeCut * share * 100)}% off`, 'up'));
  if (bonus.ownSet && share === 1) chips.push(chip('Can play their own set', 'up'));
  Object.entries(bonus.stats ?? {}).forEach(([id, value]) => {
    const stat = STATS.find((s) => s.id === id);
    if (stat && value) chips.push(chip(`${signed(value)} ${stat.name}`, value > 0 ? 'up' : 'down'));
  });
  return chips.join('');
};

const statLine = (cls: OwnerClass): string =>
  STATS.map((s) => chip(`${s.name} ${cls.stats[s.id]}`, cls.stats[s.id] >= 7 ? 'up' : cls.stats[s.id] <= 3 ? 'down' : '')).join('');

const classCard = (cls: OwnerClass, action: string, button: string, disabled = false, selected = false): string => `
  <li class="upgrade${selected ? ' selected' : ''}">
    <div class="up-head">
      <div class="up-title"><b>${escapeHtml(cls.name)}</b></div>
      <button class="btn buy" data-action="${action}" data-id="${cls.id}"${disabled ? ' disabled' : ''}>${escapeHtml(button)}</button>
    </div>
    <p class="up-blurb">${escapeHtml(cls.blurb)}</p>
    <p class="up-next"><span>Stats</span>${statLine(cls)}</p>
    <p class="up-next"><span>Strength</span>${chip(cls.strength, 'up')}</p>
    <p class="up-next"><span>Weakness</span>${chip(cls.weakness, 'down')}</p>
  </li>`;

const lockedList = (): string => `
  <h3>More owners, coming later</h3>
  <ul class="upgrade-list">${LOCKED_CLASSES.map(
    (c) => `
    <li class="upgrade is-locked">
      <div class="up-head">
        <div class="up-title"><b>${escapeHtml(c.name)}</b></div>
        <span class="locked">${escapeHtml(c.unlock)}</span>
      </div>
      <p class="up-blurb">${escapeHtml(c.blurb)}</p>
    </li>`,
  ).join('')}</ul>`;

const renderPickClass = (view: { then: 'open' | 'start' }, progress: Progress): string => {
  const intro =
    progress.nightsPlayed > 0
      ? `${escapeHtml(progress.clubName)} needs an owner. Who are you? Your class sets your stats, and your stats change the odds on choices. You can change class later between nights.`
      : 'Who runs the club? Your class sets your stats, and your stats change the odds on choices. You can change class later between nights.';
  return `
    ${head('Pick your owner', view.then === 'open' ? 'rpg-cancel-open' : 'rpg-cancel-start')}
    <p class="up-blurb">${intro}</p>
    <ul class="upgrade-list">${CLASSES.map((c) => classCard(c, 'rpg-pick-class', 'Pick')).join('')}</ul>
    ${lockedList()}`;
};

const xpLine = (rpg: RpgState): string => {
  const level = levelFor(rpg.xp);
  if (level >= LEVELS.max) return `${rpg.xp.toLocaleString('en-AU')} XP · top level`;
  return `${rpg.xp.toLocaleString('en-AU')} / ${xpForLevel(level + 1).toLocaleString('en-AU')} XP to level ${level + 1}`;
};

// One line for the start and summary screens: "Level 3 Promoter".
export const ownerLabel = (rpg: RpgState | null): string => {
  const cls = rpg ? classById(rpg.ownerClass) : undefined;
  return rpg && cls ? `Level ${levelFor(rpg.xp)} ${cls.name}` : 'No owner yet';
};

export const ownerXpLine = (rpg: RpgState | null): string => (rpg ? xpLine(rpg) : '');

// Short label and value for a ledger tile: "XP to level 3" and "120 / 300".
export const ownerXpTile = (rpg: RpgState): { label: string; value: string } => {
  const level = levelFor(rpg.xp);
  return level >= LEVELS.max
    ? { label: 'XP', value: rpg.xp.toLocaleString('en-AU') }
    : { label: `XP to level ${level + 1}`, value: `${rpg.xp.toLocaleString('en-AU')} / ${xpForLevel(level + 1).toLocaleString('en-AU')}` };
};

const crewCard = (rpg: RpgState, slot: number, progress: Progress): string => {
  const open = slot < crewSlots(levelFor(rpg.xp));
  const member = rpg.crew[slot];
  const cls = member ? classById(member) : undefined;
  if (!open) {
    return `
      <li class="upgrade is-locked">
        <div class="up-head">
          <div class="up-title"><b>Crew slot ${slot + 1}</b></div>
          <span class="locked">Opens at level ${CREW.slotLevels[slot] ?? LEVELS.max}</span>
        </div>
      </li>`;
  }
  if (!cls) {
    return `
      <li class="upgrade">
        <div class="up-head">
          <div class="up-title"><b>Crew slot ${slot + 1}</b><small class="up-kind">Empty</small></div>
          <button class="btn buy" data-action="rpg-crew-open"${CREW.hireFee > progress.cash ? ' disabled' : ''}>Hire ${money(CREW.hireFee)}</button>
        </div>
      </li>`;
  }
  return `
    <li class="upgrade">
      <div class="up-head">
        <div class="up-title"><b>${escapeHtml(cls.name)}</b><small class="up-kind">Crew slot ${slot + 1}</small></div>
        <button class="btn buy" data-action="rpg-crew-release" data-slot="${slot}">Let go</button>
      </div>
      <p class="up-next"><span>Brings</span>${chip(`+${CREW.statBoost} ${STATS.find((s) => s.id === cls.mainStat)?.name ?? ''}`, 'up')}${bonusChips(cls.bonus, CREW.share)}</p>
    </li>`;
};

const renderOwner = (progress: Progress): string => {
  const rpg = progress.rpg;
  const cls = rpg ? classById(rpg.ownerClass) : undefined;
  if (!rpg || !cls) return renderPickClass({ then: 'start' }, progress);
  const level = levelFor(rpg.xp);
  const stats = partyStats(rpg);
  const owed = perksOwed(rpg);
  const perks = ownedPerks(rpg);
  const fee = classChangeFee(level);
  return `
    ${head('Owner and crew', 'rpg-done', 'Done')}
    <ul class="upgrade-list">
      <li class="upgrade selected">
        <div class="up-head">
          <div class="up-title"><b>${escapeHtml(`Level ${level} ${cls.name}`)}</b><small class="up-kind">${escapeHtml(xpLine(rpg))}</small></div>
          ${owed > 0 ? `<button class="btn buy" data-action="rpg-perk-open">Pick a perk${owed > 1 ? ` (${owed})` : ''}</button>` : ''}
        </div>
        <p class="up-blurb">${escapeHtml(cls.blurb)} Earn XP every night, more for good nights.</p>
        <p class="up-next"><span>Stats</span>${STATS.map((s) => chip(`${s.name} ${stats[s.id]}`)).join('')}</p>
        <p class="up-next"><span>Strength</span>${chip(cls.strength, 'up')}</p>
        <p class="up-next"><span>Weakness</span>${chip(cls.weakness, 'down')}</p>
        ${perks.length > 0 ? `<p class="up-next"><span>Perks</span>${perks.map((p) => chip(p.name)).join('')}</p>` : ''}
      </li>
    </ul>
    <p class="up-blurb">Stats with crew included. Each stat shifts the odds on choices tagged with it, and some choices need a stat of 7 or more.</p>
    <h3>Crew</h3>
    <p class="up-blurb">Each crew member brings a smaller share of their class's bonus and +${CREW.statBoost} to its main stat. More slots open as you level up.</p>
    <ul class="upgrade-list">${CREW.slotLevels.map((_, i) => crewCard(rpg, i, progress)).join('')}</ul>
    <h3>Change class</h3>
    <p class="up-blurb">Level and XP stay. Your perks reset, and you pick them again from the new class.</p>
    <button class="btn secondary" data-action="rpg-change-open"${fee > progress.cash ? ' disabled' : ''}>Change class for ${money(fee)}</button>`;
};

const renderPerk = (progress: Progress): string => {
  const rpg = progress.rpg;
  if (!rpg) return renderPickClass({ then: 'start' }, progress);
  const level = levelFor(rpg.xp);
  return `
    ${head('Level up', 'rpg-owner')}
    <p class="up-blurb">${escapeHtml(`${ownerLabel(rpg)}. Pick one perk. It lasts as long as you keep this class.`)}</p>
    <ul class="upgrade-list">${perkChoices(rpg)
      .map(
        (perk) => `
      <li class="upgrade">
        <div class="up-head">
          <div class="up-title"><b>${escapeHtml(perk.name)}</b></div>
          <button class="btn buy" data-action="rpg-take-perk" data-id="${perk.id}">Take</button>
        </div>
        <p class="up-blurb">${escapeHtml(perk.blurb)}</p>
        <p class="up-next"><span>Effect</span>${bonusChips(perk.bonus)}</p>
      </li>`,
      )
      .join('')}</ul>
    <p class="up-blurb">${level >= LEVELS.max ? 'Top level.' : `Next level at ${xpForLevel(level + 1).toLocaleString('en-AU')} XP.`}</p>`;
};

const renderCrew = (progress: Progress): string => `
  ${head('Hire crew', 'rpg-owner')}
  <p class="up-blurb">Pick a class for your new crew member. Hiring costs ${money(CREW.hireFee)}. They bring ${Math.round(CREW.share * 100)}% of the class bonus and +${CREW.statBoost} to its main stat. Crew cannot play a DJ set.</p>
  <ul class="upgrade-list">${CLASSES.map(
    (cls) => `
    <li class="upgrade">
      <div class="up-head">
        <div class="up-title"><b>${escapeHtml(cls.name)}</b></div>
        <button class="btn buy" data-action="rpg-hire" data-id="${cls.id}"${CREW.hireFee > progress.cash ? ' disabled' : ''}>Hire ${money(CREW.hireFee)}</button>
      </div>
      <p class="up-next"><span>Brings</span>${chip(`+${CREW.statBoost} ${STATS.find((s) => s.id === cls.mainStat)?.name ?? ''}`, 'up')}${bonusChips(cls.bonus, CREW.share)}</p>
    </li>`,
  ).join('')}</ul>`;

const renderChangeClass = (progress: Progress): string => {
  const rpg = progress.rpg;
  if (!rpg) return renderPickClass({ then: 'start' }, progress);
  const fee = classChangeFee(levelFor(rpg.xp));
  return `
    ${head('Change class', 'rpg-owner')}
    <p class="up-blurb">Switching costs ${money(fee)}. You keep your level and XP. Your perks reset and you pick them again from the new class.</p>
    <ul class="upgrade-list">${CLASSES.map((c) =>
      c.id === rpg.ownerClass
        ? classCard(c, 'rpg-noop', 'Current', true, true)
        : classCard(c, 'rpg-change-class', `Switch ${money(fee)}`, fee > progress.cash),
    ).join('')}</ul>`;
};

export const renderRpg = (view: RpgView, progress: Progress): string => {
  const body =
    view.view === 'pick-class'
      ? renderPickClass(view, progress)
      : view.view === 'owner'
        ? renderOwner(progress)
        : view.view === 'perk'
          ? renderPerk(progress)
          : view.view === 'crew'
            ? renderCrew(progress)
            : renderChangeClass(progress);
  return `<main class="panel upgrades rpg">${body}</main>`;
};

const withRpg = (progress: Progress, rpg: RpgState): Progress => ({ ...progress, rpg });

// Handles the rpg-* actions. Returns null for an action this module does not know.
export const handleRpg = (action: string, target: HTMLElement, view: RpgView, progress: Progress): RpgResult | null => {
  const rpg = progress.rpg;
  const id = target.dataset.id;
  switch (action) {
    case 'rpg-cancel-open':
    case 'rpg-cancel-start':
    case 'rpg-done':
      return { progress, next: null, leaveTo: 'start' };
    case 'rpg-owner':
      return { progress, next: { view: 'owner' } };
    case 'rpg-pick-class': {
      if (!isClassId(id)) return { progress, next: view };
      const picked = withRpg(progress, newRpg(id));
      return view.view === 'pick-class' && view.then === 'open'
        ? { progress: picked, next: null, leaveTo: 'open' }
        : { progress: picked, next: { view: 'owner' } };
    }
    case 'rpg-perk-open':
      return { progress, next: { view: 'perk' } };
    case 'rpg-take-perk': {
      if (!rpg || perksOwed(rpg) === 0 || id === undefined) return { progress, next: { view: 'owner' } };
      if (!perkChoices(rpg).some((p) => p.id === id)) return { progress, next: view };
      const after: RpgState = { ...rpg, perks: [...rpg.perks, id] };
      return { progress: withRpg(progress, after), next: perksOwed(after) > 0 ? { view: 'perk' } : { view: 'owner' } };
    }
    case 'rpg-crew-open':
      return { progress, next: { view: 'crew' } };
    case 'rpg-hire': {
      if (!rpg || !isClassId(id)) return { progress, next: { view: 'owner' } };
      if (rpg.crew.length >= crewSlots(levelFor(rpg.xp)) || CREW.hireFee > progress.cash) return { progress, next: { view: 'owner' } };
      return {
        progress: {
          ...withRpg(progress, { ...rpg, crew: [...rpg.crew, id] }),
          crewLooks: [...progress.crewLooks, classSpec(id)],
          cash: progress.cash - CREW.hireFee,
        },
        next: { view: 'owner' },
      };
    }
    case 'rpg-crew-release': {
      const slot = Number(target.dataset.slot);
      if (!rpg || !Number.isInteger(slot)) return { progress, next: view };
      return {
        progress: {
          ...withRpg(progress, { ...rpg, crew: rpg.crew.filter((_, i) => i !== slot) }),
          crewLooks: progress.crewLooks.filter((_, i) => i !== slot),
        },
        next: { view: 'owner' },
      };
    }
    case 'rpg-change-open':
      return { progress, next: { view: 'change-class' } };
    case 'rpg-change-class': {
      if (!rpg || !isClassId(id) || id === rpg.ownerClass) return { progress, next: view };
      const fee = classChangeFee(levelFor(rpg.xp));
      if (fee > progress.cash) return { progress, next: view };
      return {
        progress: { ...withRpg(progress, { ...rpg, ownerClass: id, perks: [] }), cash: progress.cash - fee },
        next: { view: 'owner' },
      };
    }
    case 'rpg-noop':
      return { progress, next: view };
    default:
      return null;
  }
};
