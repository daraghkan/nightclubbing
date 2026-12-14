// The staff and rent screen between nights: roster bar staff and guards by the head, put hired staff
// on or off shift, and see the rent and anything owed. Also the money lines for the start and summary
// screens. Rules and numbers live in src/staff.ts; markup reuses the upgrade screen's classes.

import { clubNumbers, levelOf, upgradeById } from './data/upgrades';
import type { Night } from './game';
import {
  HIRED_ROLES,
  RENT,
  STAFF,
  hiredLabel,
  hiredWage,
  isOnShift,
  nightsUntilRent,
  payOwed,
  rentFor,
  rentLines,
  wageLines,
  wagesFor,
} from './staff';
import type { Roster, Settlement } from './staff';
import type { Progress } from './storage';
import { icon } from './ui/icons';
import type { IconKey } from './ui/icons';
import './staff.css';

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(Math.round(value)).toLocaleString('en-AU')}`;

const crewCount = (progress: Progress): number => progress.rpg?.crew.length ?? 0;

export const wagesTonight = (progress: Progress): number => wagesFor(progress.upgrades, progress.roster, crewCount(progress));

export const rentDue = (progress: Progress): { amount: number; nights: number } => ({
  amount: rentFor(progress.upgrades),
  nights: nightsUntilRent(progress.nightsPlayed, progress.rentDueNight),
});

const whenText = (nights: number): string => (nights <= 1 ? 'when tonight closes' : `in ${nights} nights`);

// A ledger tile for the start screen.
export const rentTile = (progress: Progress): string => {
  const { amount, nights } = rentDue(progress);
  return `<div>${icon('calendar')}<span>Rent ${nights <= 1 ? 'tonight' : `in ${nights} nights`}</span><b>${money(amount)}</b></div>`;
};

// A warning on the start screen when rent is close and cash is short, or money is owed.
export const moneyWarning = (progress: Progress): string => {
  const { amount, nights } = rentDue(progress);
  if (progress.owed > 0) {
    const next =
      progress.missedRents > 0
        ? ` Still owing on rent day costs ${RENT.missedCredibility} credibility.`
        : '';
    return `<div class="money-note window alert">${icon('risk')}<span>${escapeHtml(`You owe ${money(progress.owed)} in rent and wages. It comes out of the next takings first.${next}`)}</span></div>`;
  }
  const bill = amount + wagesTonight(progress) * Math.min(nights, 2);
  if (nights <= 2 && progress.cash < bill) {
    return `<div class="money-note window alert">${icon('calendar')}<span>${escapeHtml(`Rent of ${money(amount)} is due ${whenText(nights)}, and you have ${money(progress.cash)}.`)}</span></div>`;
  }
  return '';
};

const head = (title: string): string => `
  <div class="shop-head">
    <h2>${escapeHtml(title)}</h2>
    <button class="btn ghost small done" data-action="staff-done">Done</button>
  </div>`;

const stepper = (role: 'bar' | 'security', count: number, min: number, max: number, label: string): string => `
  <div class="stepper" role="group" aria-label="${escapeHtml(label)}">
    <button class="btn secondary small" data-action="staff-step" data-role="${role}" data-step="-1" aria-label="One fewer"${count <= min ? ' disabled' : ''}>−</button>
    <b aria-live="polite">${count}</b>
    <button class="btn secondary small" data-action="staff-step" data-role="${role}" data-step="1" aria-label="One more"${count >= max ? ' disabled' : ''}>+</button>
  </div>`;

const countCard = (
  role: 'bar' | 'security',
  iconKey: IconKey,
  title: string,
  count: number,
  wage: number,
  blurb: string,
  advice: string,
): string => `
  <li class="upgrade">
    <div class="up-head">
      <span class="up-icon">${icon(iconKey)}</span>
      <div class="up-title"><b>${escapeHtml(title)}</b><small class="up-kind">${money(wage)} a night each · ${money(wage * count)} tonight</small></div>
      ${stepper(role, count, role === 'bar' ? STAFF.bar.min : STAFF.security.min, role === 'bar' ? STAFF.bar.max : STAFF.security.max, title)}
    </div>
    <p class="up-blurb">${escapeHtml(blurb)}</p>
    <p class="up-next"><span>Advice</span><span class="chip">${escapeHtml(advice)}</span></p>
  </li>`;

const hiredCard = (id: string, progress: Progress): string => {
  const level = levelOf(progress.upgrades, id);
  const { icon: iconKey, label } = hiredLabel(id);
  const on = isOnShift(progress.roster, id);
  const upgrade = upgradeById(id);
  const levelName = upgrade?.levels[level - 1]?.name;
  return `
    <li class="upgrade${on ? '' : ' is-off'}">
      <div class="up-head">
        <span class="up-icon">${icon(iconKey)}</span>
        <div class="up-title"><b>${escapeHtml(label)}</b><small class="up-kind">${money(hiredWage(id, level))} a night${levelName && levelName !== label ? ` · ${escapeHtml(levelName)}` : ''}</small></div>
        <button class="btn ${on ? 'buy' : 'secondary'} shift" data-action="staff-shift" data-id="${id}" aria-pressed="${on}">${on ? 'On shift' : 'Day off'}</button>
      </div>
      <p class="up-blurb">${escapeHtml(on ? (upgrade?.blurb ?? '') : 'Off tonight: no wage, and the club works as if they were never hired.')}</p>
    </li>`;
};

const peakNote = (progress: Progress, per: number, noun: string): string => {
  const capacity = clubNumbers(progress.upgrades).capacity;
  const forRoom = Math.ceil(capacity / per);
  return progress.lastCrowdPeak > 0
    ? `Last night peaked at ${progress.lastCrowdPeak} guests: ${Math.ceil(progress.lastCrowdPeak / per)} ${noun} would cover it. A full room needs ${forRoom}.`
    : `A full room of ${capacity} needs ${forRoom} ${noun}.`;
};

export const renderStaff = (progress: Progress): string => {
  const roster = progress.roster;
  const hired = HIRED_ROLES.filter((id) => levelOf(progress.upgrades, id) > 0);
  const { amount, nights } = rentDue(progress);
  const lines = wageLines(progress.upgrades, roster, crewCount(progress));
  const owed =
    progress.owed > 0
      ? `<div class="money-note window alert">${icon('risk')}<span>${escapeHtml(`You owe ${money(progress.owed)}. It comes out of the next takings first.`)}</span>${
          progress.cash > 0 ? `<button class="btn secondary small" data-action="staff-pay">Pay ${money(Math.min(progress.cash, progress.owed))} now</button>` : ''
        }</div>`
      : '';
  return `
    <main class="panel upgrades staff">
      ${head('Staff and rent')}
      ${owed}
      <div class="bill window">
        <div class="bill-row"><span>${icon('cash')}Wages tonight</span><b>${money(lines.reduce((s, l) => s + l.amount, 0))}</b></div>
        <div class="bill-row"><span>${icon('calendar')}Rent ${whenText(nights)}</span><b>${money(amount)}</b></div>
        <p class="up-blurb">Wages are paid when each night closes. Rent is paid every ${RENT.cycle} nights, and grows with the club.</p>
      </div>
      <h3>On the roster tonight</h3>
      <ul class="upgrade-list">
        ${countCard(
          'bar',
          'bar',
          'Bar staff',
          roster.bar,
          STAFF.bar.wage,
          `Each serves ${STAFF.bar.serves} guests a moment. Guests left waiting spend much less.`,
          peakNote(progress, STAFF.bar.serves, 'bar staff'),
        )}
        ${countCard(
          'security',
          'shield',
          'Security guards',
          roster.security,
          STAFF.security.wage,
          `Each watches ${STAFF.security.covers} guests. Too few and trouble goes worse, and risk climbs every moment.`,
          peakNote(progress, STAFF.security.covers, 'guards'),
        )}
      </ul>
      <h3>Hired staff</h3>
      ${
        hired.length > 0
          ? `<ul class="upgrade-list">${hired.map((id) => hiredCard(id, progress)).join('')}</ul>`
          : '<p class="up-blurb">Door staff, promoters, a mixologist and more are hired on the Upgrades screen, under Staff.</p>'
      }
      ${crewCount(progress) > 0 ? `<p class="up-blurb">Your crew draw ${money(STAFF.crewWage)} a night each.</p>` : ''}
      <h3>Rent</h3>
      <ul class="bill-lines">${rentLines(progress.upgrades)
        .map((l) => `<li><span>${icon(l.icon)}${escapeHtml(l.label)}</span><b>${money(l.amount)}</b></li>`)
        .join('')}<li class="total"><span>Every ${RENT.cycle} nights</span><b>${money(amount)}</b></li></ul>
    </main>`;
};

const step = (roster: Roster, role: 'bar' | 'security', by: number): Roster => {
  const limits = role === 'bar' ? STAFF.bar : STAFF.security;
  return { ...roster, [role]: Math.min(limits.max, Math.max(limits.min, roster[role] + by)) };
};

// Returns the changed progress, or null when the action is not for this screen.
export const handleStaff = (action: string, target: HTMLElement, progress: Progress): Progress | null => {
  switch (action) {
    case 'staff-step': {
      const role = target.dataset.role;
      if (role !== 'bar' && role !== 'security') return null;
      return { ...progress, roster: step(progress.roster, role, Number(target.dataset.step ?? 0)) };
    }
    case 'staff-shift': {
      const id = target.dataset.id;
      if (id === undefined || !HIRED_ROLES.includes(id)) return null;
      const off = isOnShift(progress.roster, id) ? [...progress.roster.off, id] : progress.roster.off.filter((o) => o !== id);
      return { ...progress, roster: { ...progress.roster, off } };
    }
    case 'staff-pay':
      return { ...progress, ...payOwed(progress) };
    default:
      return null;
  }
};

// ---------- The night summary ----------

const row = (iconKey: IconKey, label: string, amount: number, tone: 'up' | 'down' | '' = amount >= 0 ? '' : 'down'): string =>
  `<li><span>${icon(iconKey)}${escapeHtml(label)}</span><b class="${tone}">${amount > 0 ? '+' : ''}${money(amount)}</b></li>`;

// Takings, then every cost, then the profit. Rows with nothing in them are left out.
const momentsCash = (night: Night, fee: number): number => night.stats.cash - night.startCash + fee - night.takings;

// The night's profit after the DJ, wages, rent and any late fee, as the receipt totals it.
export const nightProfit = (night: Night, fee: number, settled: Settlement): number =>
  night.takings + momentsCash(night, fee) - fee - settled.wages - settled.rent - settled.lateFee;

export const accounts = (night: Night, fee: number, settled: Settlement): string => {
  const moments = momentsCash(night, fee);
  const profit = nightProfit(night, fee, settled);
  const rows = [
    row('bar', 'Bar takings', night.takings, ''),
    moments !== 0 ? row('gamble', 'Moments', moments) : '',
    fee > 0 ? row('music', 'DJ fee', -fee) : '',
    settled.wages > 0 ? row('shield', 'Wages', -settled.wages) : '',
    settled.rent > 0 ? row('calendar', 'Rent', -settled.rent) : '',
    settled.lateFee > 0 ? row('risk', 'Late fee', -settled.lateFee) : '',
  ].join('');
  return `<ul class="bill-lines accounts">${rows}<li class="total"><span>Profit</span><b class="${profit >= 0 ? 'up' : 'down'}">${profit > 0 ? '+' : ''}${money(profit)}</b></li></ul>`;
};

// What the staff and the rent meant tonight, in a line or two.
export const staffNotes = (night: Night, settled: Settlement): string => {
  const notes: string[] = [];
  if (night.lostTakings >= 20) notes.push(`The bar could not keep up: about ${money(night.lostTakings)} in drinks went unsold.`);
  if (night.shortGuardMoments > 0)
    notes.push(`Security was stretched for ${night.shortGuardMoments} ${night.shortGuardMoments === 1 ? 'moment' : 'moments'}, so trouble went worse.`);
  if (settled.repaid > 0) notes.push(`Paid back ${money(settled.repaid)} you owed.`);
  if (settled.unpaid > 0) {
    notes.push(
      settled.rent > 0
        ? `Rent day, and the club came up ${money(settled.unpaid)} short. The landlord added a ${money(settled.lateFee)} late fee.`
        : `The club came up ${money(settled.unpaid)} short on wages.`,
    );
  }
  if (settled.credibilityHit > 0) notes.push(`Word is out that you are behind on rent. Credibility −${settled.credibilityHit}.`);
  if (settled.rent > 0 && settled.owed === 0) notes.push(`Rent paid. Next rent in ${RENT.cycle} nights.`);
  if (settled.owed > 0) notes.push(`You owe ${money(settled.owed)}. It comes out of the next takings first.`);
  return notes.map((n) => `<div class="totals">${escapeHtml(n)}</div>`).join('');
};
