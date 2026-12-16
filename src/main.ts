import './style.css';
import './moment.css';
import { MOMENTS, TUNING } from './data/moments';
import type { Choice, Effect, Moment } from './data/moments';
import { DJ_LATE_MOMENT } from './booking';
import { openCheckIn } from './checkin/ui';
import { LEVELS, isClassId } from './data/classes';
import type { StatId } from './data/classes';
import { isDoorPolicyId } from './data/doorPolicies';
import { isStyleId } from './data/styles';
import { CATEGORIES, UPGRADES, clubNumbers, effectLines, levelOf, missingPrerequisites, nextLevel, upgradeById } from './data/upgrades';
import type { Upgrade, UpgradeLevels } from './data/upgrades';
import { advance, choose, clockLabel, highlights, isOver, nightProgress, startNight } from './game';
import type { LogEntry, Night, Resolution, Stats } from './game';
import { createClubScene, reactionFor } from './scene/clubScene';
import type { SceneState } from './scene/clubScene';
import { arrivalNote, bookTonight, hasSecondRoom, renderPreNight, startPreNight, tonightLine } from './preNight';
import type { PreNight, Tonight } from './preNight';
import { cueMusic, musicMuted, toggleMusicMute, unlockMusic } from './soundtrack';
import type { MusicCue } from './soundtrack';
import { OWN_SET_ID, applyBonus, chanceFor, levelFor, meetsCheck, partyBonus, partyStats, perksOwed, statName, xpForLevel, xpForNight } from './rpg';
import { handleRpg, ownerLabel, ownerXpLine, ownerXpTile, renderRpg } from './rpgScreens';
import type { RpgView } from './rpgScreens';
import { HIRED_WAGES, RENT, hasStaffFor, settleNight, staffNeedLabel, withStaff, workingLevels } from './staff';
import type { Settlement } from './staff';
import { accounts, handleStaff, moneyWarning, nightProfit, renderStaff, rentDue, staffNotes, wagesTonight } from './staffScreen';
import { loadProgress, resetProgress, saveProgress } from './storage';
import type { Progress } from './storage';
import { crewFigures, flowFigure, handleMenu, menuState, mountMenu, newFlow, ownerFigure, renderMenu } from './creator/menus';
import { renderDecorPicker } from './creator/decorPicker';
import { decorById, isDecorId } from './scene/decor';
import type { DecorId } from './scene/decor';
import type { MenuScreen } from './creator/menus';
import { mountPass, renderPass, sharePass } from './share/pass';
import { board, playerHeat, playerRank, renderBoard } from './hottest';
import { finishSignIn, handleAccount, renderAccountPanel, takeSignInToken } from './online/accountPanel';
import { refreshBoard } from './online/board';
import { captureInvite, checkRewards, claimReward, nextReward, renderReward, REWARDS, startInvites } from './online/invites';
import { checkGifts, claimGifts, handleStreet, renderGifts, renderStreet, renderVisitPanel, waitingGifts } from './online/street';
import type { VisitedClub } from './online/street';
import { onRewards, startSync } from './online/sync';
import { icon, iconUrl } from './ui/icons';
import { smallIcon } from './ui/smallIcons';
import type { SmallIconKey } from './ui/smallIcons';
import { portraitUrl } from './scene/portraits';
import { commandPanel, countBadge, isMenuSub, xpBar } from './commandMenu';
import type { CommandMenuProps, MenuSub } from './commandMenu';
import { keepTextOnPixels } from './ui/pixelSnap';
import { installGba } from './ui/gba';
import { mountStage } from './ui/stage';
import { cardsMusic, cardsScene, cardsStep, handleCards, mountCards, openCardsTest, renderCards } from './cards/ui';
import type { IconKey } from './ui/icons';

type Screen =
  | { kind: 'start' }
  | { kind: 'prenight'; plan: PreNight }
  | { kind: 'moment'; night: Night }
  | { kind: 'result'; night: Night; resolution: Resolution }
  | {
      kind: 'summary';
      night: Night;
      earned: number;
      credibilityGained: number;
      xpGained: number;
      levelsGained: number;
      fee: number;
      settled: Settlement;
    }
  | { kind: 'upgrades'; from: 'start' | 'summary' }
  | { kind: 'staff'; from: 'start' | 'summary' }
  // Changing the decor from the upgrade screen.
  | { kind: 'decor'; choice: DecorId; from: 'start' | 'summary' }
  | { kind: 'rpg'; view: RpgView }
  // Visiting another player's club from the street (src/online/street.ts).
  | { kind: 'visit'; club: VisitedClub }
  // The card game, a test mode with its own save (src/cards/).
  | { kind: 'cards' }
  // Title, save slots and character creation (src/creator/menus.ts).
  | MenuScreen;

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Missing #app root element');
const app: HTMLDivElement = root;
installGba();
mountStage(app);

let progress: Progress = loadProgress();
// The game opens on the title screen. The dev test links further down skip it.
let screen: Screen = { kind: 'title' };
// The command menu's open sub-menu, and whether the summary shows the night in full.
let menuSub: MenuSub = null;
let summaryDetails = false;
// The how-to-play card on show, or null when the overlay is closed. It opens once a game starts.
let howTo: number | null = null;
// The free entry pass overlay: null when closed, otherwise the status line under its Share button.
let passStatus: string | null = null;
// The hottest clubs board: null when closed.
let boardOpen = false;
// Stops the title logo, class carousel or look editor when their screen goes.
let unmountMenu: () => void = () => undefined;
let lastSummary: Screen | null = null;
// Tonight's booking while a night is on, from the pre-night screen.
let tonight: Tonight | null = null;

// Tester tools: turned on with ?tester=1 and off with ?tester=0, remembered in this browser.
// They work in production builds too, for play-testing upgrades. Remove once there are accounts.
const TESTER_KEY = 'nightclubbing:tester';
const readTester = (): boolean => {
  const flag = new URLSearchParams(window.location.search).get('tester');
  try {
    if (flag === '1') window.localStorage.setItem(TESTER_KEY, '1');
    if (flag === '0') window.localStorage.removeItem(TESTER_KEY);
    return window.localStorage.getItem(TESTER_KEY) === '1';
  } catch (error: unknown) {
    console.warn('Could not remember tester mode; it lasts until this page reloads.', error);
    return flag === '1';
  }
};
let testerOn = readTester();
let testerOpen = false;
const scene = createClubScene();
// The menu pointer is drawn in code with the other icons; CSS reads it from this variable.
document.documentElement.style.setProperty('--pointer', iconUrl('pointer'));

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const money = (value: number): string => `${value < 0 ? '−' : ''}$${Math.abs(value).toLocaleString('en-AU')}`;
// Short cash for tight spots: $12.3k, $245k or $1.23m. The night HUD uses it from $10,000.
const shortMoney = (value: number): string => {
  const size = Math.abs(value);
  const sign = value < 0 ? '−' : '';
  if (size < 10_000) return money(value);
  if (size < 1_000_000) return `${sign}$${(size / 1000).toFixed(size < 100_000 ? 1 : 0)}k`;
  return `${sign}$${(size / 1_000_000).toFixed(2)}m`;
};
const signed = (value: number): string => (value > 0 ? `+${value}` : value < 0 ? `−${Math.abs(value)}` : '0');

const deltaChips = (effect: Effect): string => {
  const chips: string[] = [];
  if (effect.cash) chips.push(`<span class="chip ${effect.cash > 0 ? 'up' : 'down'}">${icon('cash', 2, 'Cash')}${signed(effect.cash)}</span>`);
  if (effect.credibility)
    chips.push(`<span class="chip ${effect.credibility > 0 ? 'up' : 'down'}">${icon('credibility', 2, 'Credibility')}${signed(effect.credibility)}</span>`);
  if (effect.crowd) chips.push(`<span class="chip ${effect.crowd > 0 ? 'up' : 'down'}">${icon('crowd', 2, 'Crowd')}${signed(effect.crowd)}</span>`);
  if (effect.risk) chips.push(`<span class="chip ${effect.risk > 0 ? 'down' : 'up'}">${icon('risk', 2, 'Risk')}${signed(effect.risk)}</span>`);
  return chips.join('');
};

const staffChips = (staff: LogEntry['staff']): string =>
  [
    staff?.bar ? `<span class="chip ${staff.bar > 0 ? 'up' : 'down'}">${icon('bar', 2, 'Bar staff')}${signed(staff.bar)} bar staff</span>` : '',
    staff?.security ? `<span class="chip ${staff.security > 0 ? 'up' : 'down'}">${icon('shield', 2, 'Guards')}${signed(staff.security)} guards</span>` : '',
  ].join('');

const changeChips = (entry: LogEntry): string =>
  `${deltaChips(entry.effect)}${staffChips(entry.staff)}` || '<span class="chip">No change</span>';

// The night HUD: a window over the top of the scene with the time, cash, credibility, the crowd and
// a risk gauge (art bible, the VIP screen).
const hudClock = (label: string): string => (label.includes(':00 ') ? label.replace(':00 ', ' ') : label.replace(' ', ''));

const hud = (night: Night): string => {
  const { cash, credibility, crowd, risk } = night.stats;
  const moments = night.club.momentsPerNight;
  const moment = Math.min(night.index + 1, moments);
  return `
    <header class="hud window" aria-label="Moment ${moment} of ${moments}">
      <span class="hud-item hud-time">${smallIcon('clock')}<b>${hudClock(clockLabel(night.index, night.club))}</b></span>
      <span class="hud-item hud-cash" aria-label="Cash ${money(cash)}">${smallIcon('coin')}<b>${shortMoney(cash)}</b></span>
      <span class="hud-item hud-cred" aria-label="Credibility ${credibility}">${smallIcon('star')}<b>Cred ${credibility}</b></span>
      <span class="hud-item hud-crowd" aria-label="Crowd ${crowd} of ${night.club.capacity}">${smallIcon('crowd')}<b>${crowd}<small>/${night.club.capacity}</small></b></span>
      <span class="hud-item hud-risk" aria-label="Risk ${risk} of 100">${smallIcon('flame')}<b>Risk</b><span class="gauge"><span style="width:round(down, ${Math.min(100, Math.max(0, risk))}%, 2px)"></span></span></span>
    </header>`;
};

// The moment's text in the speech bubble, with its last sentence in the darker pink.
const bubbleText = (text: string): string => {
  const sentences = text.match(/[^.!?]+[.!?]+["”]?\s*|[^.!?]+$/g) ?? [text];
  if (sentences.length < 2) return escapeHtml(text);
  const last = sentences.pop() ?? '';
  return `${escapeHtml(sentences.join('').trim())} <em>${escapeHtml(last.trim())}</em>`;
};

// The story window: a gold tab, the portrait and the speech bubble.
const storyWindow = (title: string, momentId: string, text: string): string => `
      <section class="story-block">
        <h2 class="tab story bold">${escapeHtml(title)}</h2>
        <div class="window story-window">
          <img class="portrait" src="${portraitUrl(momentId)}" alt="" width="72" height="84" />
          <p class="story-bubble">${bubbleText(text)}</p>
        </div>
      </section>`;

const soundButton = (): string =>
  `<button class="btn ghost small sound-toggle" data-action="music-mute" aria-pressed="${musicMuted()}" aria-label="${musicMuted() ? 'Music off: turn on' : 'Music on: turn off'}">${icon(musicMuted() ? 'mute' : 'music')}</button>`;

const stage = (overlay: string, fit: 'cover' | 'contain' = 'cover'): string =>
  `<div class="scene-slot" data-fit="${fit}">${overlay}${soundButton()}</div>`;

// A locked choice says what it needs; a gamble or a passed check shows a pill on the right.
// A stat is always shown in its own colour (data-stat).
const statTag = (stat: StatId, text: string): string => `<span class="stat-text" data-stat="${stat}">${escapeHtml(text)}</span>`;

const choiceLock = (choice: Choice, night: Night): string | null => {
  if (choice.needs && !hasStaffFor(choice, night.club.staff)) return `Needs ${escapeHtml(staffNeedLabel(choice.needs.role, choice.needs.min))}`;
  if (choice.check && !meetsCheck(choice, night.skills)) return `Needs ${statTag(choice.check.stat, `${statName(choice.check.stat)} ${choice.check.min}`)}`;
  return null;
};

const choiceHint = (choice: Choice, night: Night): string => {
  if (choiceLock(choice, night) !== null) return '';
  if (choice.check) {
    const label = `${statName(choice.check.stat)} ${choice.check.min}`;
    return `<span class="hint" data-stat="${choice.check.stat}" aria-label="Stat check passed: ${label}">${label}</span>`;
  }
  if (!('gamble' in choice)) return '';
  const chance = Math.round(chanceFor(choice.gamble, night.skills) * 100);
  const stat = choice.gamble.stat ? `${statName(choice.gamble.stat)} ` : '';
  return `<span class="hint"${choice.gamble.stat ? ` data-stat="${choice.gamble.stat}"` : ''} aria-label="${stat}${chance}% chance">${stat}${chance}%</span>`;
};

// The icon in a choice's tile: the choice's own, a lock, dice for a gamble, or the stat it moves most.
const choiceIcon = (choice: Choice, locked: boolean): SmallIconKey => {
  if (locked) return 'lock';
  if (choice.icon) return choice.icon;
  if ('gamble' in choice) return 'dice';
  const effect = choice.outcome.effect;
  const scores: [SmallIconKey, number][] = [
    ['coin', (effect.cash ?? 0) / 40],
    ['star', effect.credibility ?? 0],
    ['crowd', (effect.crowd ?? 0) / 2],
    ['shield', -(effect.risk ?? 0)],
  ];
  const best = scores.reduce((a, b) => (b[1] > a[1] ? b : a));
  return best[1] > 0 ? best[0] : 'hand';
};

const affordable = (): number =>
  UPGRADES.filter((u) => {
    const next = nextLevel(u, progress.upgrades);
    return next !== null && next.cost <= progress.cash && missingPrerequisites(u, progress.upgrades).length === 0;
  }).length;

const pips = (upgrade: Upgrade, levels: UpgradeLevels): string => {
  const level = levelOf(levels, upgrade.id);
  return `<span class="pips" aria-label="Level ${level} of ${upgrade.levels.length}">${upgrade.levels
    .map((_, i) => `<i class="${i < level ? 'on' : ''}"></i>`)
    .join('')}</span>`;
};

// What a level adds to wages and rent, for the upgrade card.
const runningCosts = (id: string, level: number): { icon: IconKey; text: string }[] => {
  const wage = HIRED_WAGES[id]?.[level - 1] ?? 0;
  const rents = RENT.byUpgrade[id];
  const rent = (rents?.[level - 1] ?? 0) - (rents?.[level - 2] ?? 0);
  return [
    ...(wage > 0 ? [{ icon: 'shield' as IconKey, text: `Wages ${money(wage)} a night` }] : []),
    ...(rent > 0 ? [{ icon: 'calendar' as IconKey, text: `Rent +${money(rent)} a week` }] : []),
  ];
};

const upgradeCard = (upgrade: Upgrade): string => {
  const levels = progress.upgrades;
  const level = levelOf(levels, upgrade.id);
  const current = upgrade.levels[level - 1];
  const next = nextLevel(upgrade, levels);
  const missing = missingPrerequisites(upgrade, levels);
  const needs = missing
    .map((p) => `${upgradeById(p.id)?.title ?? p.id} level ${p.level}`)
    .join(', ');
  const action =
    next === null
      ? `<span class="maxed">${icon('maxed')}Maxed out</span>`
      : missing.length > 0
        ? `<span class="locked">Needs ${escapeHtml(needs)}</span>`
        : `<button class="btn buy" data-action="buy" data-id="${upgrade.id}" ${next.cost > progress.cash ? 'disabled' : ''}>${money(next.cost)}</button>`;
  return `
    <li class="upgrade">
      <div class="up-head">
        <span class="up-icon">${icon(upgrade.icon)}</span>
        <div class="up-title"><b>${escapeHtml(upgrade.title)}</b>${pips(upgrade, levels)}</div>
        ${action}
      </div>
      <p class="up-blurb">${current ? `Now: ${escapeHtml(current.name)}. ` : ''}${escapeHtml(upgrade.blurb)}</p>
      ${
        next
          ? `<p class="up-next"><span>Next: ${escapeHtml(next.name)}</span>${(upgrade.cosmetic
              ? [{ icon: 'looks' as IconKey, text: 'Looks only' }]
              : [...effectLines(next.effect), ...(next.notes ?? []).map((text) => ({ icon: null, text })), ...runningCosts(upgrade.id, level + 1)]
            )
              .map((line) => `<span class="chip">${line.icon ? icon(line.icon) : ''}${escapeHtml(line.text)}</span>`)
              .join('')}</p>`
          : ''
      }
    </li>`;
};

const renderUpgrades = (): string => `
  ${stage(`<div class="shop-cash">${icon('cash', 2, 'Cash')}<b>${money(progress.cash)}</b></div>${badges()}`, 'contain')}
  <main class="panel upgrades">
    <div class="shop-head">
      <h2>Upgrade the club</h2>
      <button class="btn ghost small done" data-action="done">Done</button>
    </div>
    ${testerButton()}
    <div class="slot decor-row">
      <span>Decor</span><b>${escapeHtml(decorById(progress.decor).name)}</b>
      <button class="btn secondary small" data-action="decor-open">Change</button>
    </div>
    ${CATEGORIES.map((c) => {
      const items = UPGRADES.filter((u) => u.category === c.id);
      return items.length > 0 ? `<h3>${c.title}</h3><ul class="upgrade-list">${items.map(upgradeCard).join('')}</ul>` : '';
    }).join('')}
  </main>`;

// Card bodies are HTML, so they can show the icons inline.
const HOW_TO: readonly { icon: IconKey; title: string; body: string }[] = [
  {
    icon: 'night',
    title: 'One night, ten moments',
    body: `Your club opens at 10 pm and closes at 3 am. Each moment brings a choice: tap one and see what happens. Choices marked ${icon('gamble')} are a gamble, and the number is your chance.`,
  },
  {
    icon: 'credibility',
    title: 'Watch the numbers',
    body: `${icon('cash')} Cash pays for everything. ${icon('credibility')} Credibility brings bigger crowds. ${icon('crowd')} A full room fills the bar, but going over capacity raises risk. ${icon('risk')} If risk reaches 100, the police close you down.`,
  },
  {
    icon: 'build',
    title: 'Build your club',
    body: `Cash and credibility carry over to the next night. Staff wages come out when each night closes, and rent every ${RENT.cycle} nights. Spend what is left on upgrades: each one changes the numbers and shows up in your club.`,
  },
];

const renderHowTo = (index: number): string => {
  const card = HOW_TO[index];
  if (!card) return '';
  const last = index === HOW_TO.length - 1;
  return `
    <div class="howto" role="dialog" aria-modal="true" aria-labelledby="howto-title">
      <div class="howto-card">
        <button class="howto-skip" data-action="howto-close">Skip</button>
        <div class="howto-icon">${icon(card.icon, 4)}</div>
        <h2 id="howto-title">${card.title}</h2>
        <p>${card.body}</p>
        <div class="howto-dots" aria-hidden="true">${HOW_TO.map((_, i) => `<i class="${i === index ? 'on' : ''}"></i>`).join('')}</div>
        <button class="btn primary" data-action="${last ? 'howto-close' : 'howto-next'}">${last ? "Let's go" : 'Next'}</button>
      </div>
    </div>`;
};

const hourLabel = (hour: number): string => {
  const h = hour % 24;
  return `${h % 12 === 0 ? 12 : h % 12} ${h >= 12 ? 'pm' : 'am'}`;
};

// Add-ons with no art of their own show as a row of badges over the scene.
const badges = (): string => {
  const owned = UPGRADES.filter((u) => u.scene === 'icon' && levelOf(progress.upgrades, u.id) > 0);
  return owned.length > 0
    ? `<div class="badges" aria-label="Also in your club: ${owned.map((u) => escapeHtml(u.title)).join(', ')}">${owned
        .map((u) => `<span title="${escapeHtml(u.title)}">${icon(u.icon)}</span>`)
        .join('')}</div>`
    : '';
};

const testerButton = (): string =>
  testerOn ? '<button class="btn tester-btn" data-action="tester-open">Tester tools</button>' : '';

const renderTester = (): string => `
  <div class="howto tester" role="dialog" aria-modal="true" aria-labelledby="tester-title">
    <div class="howto-card tester-card">
      <button class="howto-skip" data-action="tester-close">Close</button>
      <h2 id="tester-title">Tester tools</h2>
      <p class="tester-note">For play-testing only. Changes save straight away.</p>
      <label class="tester-field"><span>Cash</span><input id="tester-cash" type="number" inputmode="numeric" step="1" value="${progress.cash}" /></label>
      <div class="tester-quick">
        <button class="btn secondary" data-action="tester-add" data-amount="1000">+1,000</button>
        <button class="btn secondary" data-action="tester-add" data-amount="10000">+10,000</button>
        <button class="btn secondary" data-action="tester-add" data-amount="100000">+100,000</button>
      </div>
      <label class="tester-field"><span>Credibility (0–100)</span><input id="tester-cred" type="number" inputmode="numeric" min="0" max="100" step="1" value="${progress.credibility}" /></label>
      <button class="btn primary" data-action="tester-save">Save</button>
      <div class="tester-quick">
        <button class="btn secondary" data-action="tester-rent-day">Rent due tonight</button>
        <button class="btn secondary" data-action="tester-clear-owed"${progress.owed > 0 ? '' : ' disabled'}>Clear owed${progress.owed > 0 ? ` ${money(progress.owed)}` : ''}</button>
      </div>
      <div class="tester-quick">
        <button class="btn ghost small" data-action="tester-reset">Reset progress</button>
        <button class="btn ghost small" data-action="tester-off">Tester mode off</button>
      </div>
    </div>
  </div>`;

const readNumber = (id: string, fallback: number): number => {
  const input = app.querySelector<HTMLInputElement>(`#${id}`);
  const value = input ? Number.parseInt(input.value, 10) : Number.NaN;
  return Number.isFinite(value) ? value : fallback;
};

// The club's heat before tonight, from the last summary, so the board can show places gained.
const previousHeat = (): number | null =>
  lastSummary?.kind === 'summary'
    ? playerHeat({ ...progress, credibility: lastSummary.night.startCredibility, nightsPlayed: Math.max(0, progress.nightsPlayed - 1) })
    : null;

// Your place on the hottest clubs board, and the places gained or lost tonight.
const boardPlace = (): { rank: number; moved: number; of: number } | null => {
  const rows = board(progress, previousHeat());
  const you = playerRank(rows);
  return you ? { rank: you.rank, moved: you.moved, of: rows.length } : null;
};

// How far the owner is through this level, for the XP bar.
const xpShare = (): number => {
  const rpg = progress.rpg;
  if (!rpg) return 0;
  const level = levelFor(rpg.xp);
  if (level >= LEVELS.max) return 1;
  const from = xpForLevel(level);
  return (rpg.xp - from) / Math.max(1, xpForLevel(level + 1) - from);
};

const menuProps = (): CommandMenuProps => {
  const due = rentDue(progress);
  const xp = progress.rpg ? ownerXpTile(progress.rpg) : null;
  return {
    clubName: progress.clubName,
    ownerName: progress.ownerName || progress.clubName,
    ownerLevel: progress.rpg ? ownerLabel(progress.rpg) : 'No owner yet',
    xpLabel: xp ? `${xp.label}: ${xp.value}` : '',
    xpShare: xpShare(),
    // The panel fits $999,999; past that it shows $1.23m.
    cash: Math.abs(progress.cash) < 1_000_000 ? money(progress.cash) : shortMoney(progress.cash),
    credibility: progress.credibility,
    rentWhen: due.nights <= 1 ? 'due tonight' : `in ${due.nights} nights`,
    rentAmount: money(due.amount),
    rank: boardPlace()?.rank ?? null,
    upgradesBadge: affordable(),
    perksOwed: progress.rpg ? perksOwed(progress.rpg) : 0,
    hasOwner: progress.rpg !== null,
    muted: musicMuted(),
    tester: testerOn,
    warning: moneyWarning(progress),
  };
};

const renderStart = (): string => `${stage(badges())}${commandPanel(menuProps(), menuSub)}`;

const nightStage = (night: Night, arrival: boolean): string =>
  `${hud(night)}${stage(`${tonight ? tonightLine(tonight) : ''}${tonight && arrival ? arrivalNote(tonight) : ''}`)}`;

const renderMoment = (night: Night): string => {
  const moment = night.current;
  if (!moment) return '';
  return `
    ${nightStage(night, night.index === 0)}
    <main class="moment-panel">
      ${storyWindow(moment.title, moment.id, moment.text)}
      <section class="choices-block">
        <h2 class="tab bold">Your call</h2>
        <div class="window choices-window">
          <div class="choices menu">
            ${moment.choices
              .map((c, i) => {
                const lock = choiceLock(c, night);
                return `<button class="btn choice menu-item" data-action="choose" data-index="${i}"${lock === null ? '' : ' disabled'}><span class="tile">${smallIcon(choiceIcon(c, lock !== null))}</span><span class="choice-label">${escapeHtml(c.label)}${lock === null ? '' : `<small>${lock}</small>`}</span>${choiceHint(c, night)}</button>`;
              })
              .join('')}
          </div>
        </div>
      </section>
    </main>`;
};

const renderResult = (night: Night, resolution: Resolution): string => {
  const { entry, takings } = resolution;
  const badge =
    entry.gamble === 'win'
      ? `<span class="badge win">${icon('gamble')}Paid off</span>`
      : entry.gamble === 'lose'
        ? `<span class="badge lose">${icon('gamble')}Backfired</span>`
        : '';
  const shut = night.shutDown
    ? `<div class="shutdown window alert">${icon('risk')}<span>Police closed you down. Credibility −${TUNING.shutdownCredibilityPenalty}</span></div>`
    : '';
  const last = night.shutDown || night.index + 1 >= night.club.momentsPerNight;
  return `
    ${nightStage(night, false)}
    <main class="moment-panel result">
      ${storyWindow(entry.momentTitle, entry.momentId, entry.text)}
      <section class="choices-block">
        <h2 class="tab bold">${escapeHtml(entry.choiceLabel)}</h2>
        <div class="window choices-window result-window">
          <div class="chips">${badge}${changeChips(entry)}<span class="takings">${icon('bar')}Bar <b>${money(takings)}</b></span></div>
          ${shut}
          <button class="btn primary" data-action="next">${last ? 'Close up' : 'Keep going'}</button>
        </div>
      </section>
    </main>`;
};

// The owner's XP after a night, and a level-up with its perk when there is one.
const xpLine = (xpGained: number, levelsGained: number): string => {
  const rpg = progress.rpg;
  if (!rpg) return '';
  const owed = perksOwed(rpg);
  const label = levelsGained > 0 ? `Level up: ${ownerLabel(rpg)}` : ownerLabel(rpg);
  return `
      <div class="result-line"><b>${escapeHtml(label)}</b>${xpBar(xpShare(), ownerXpLine(rpg))}<span>+${xpGained} XP</span></div>
      ${owed > 0 ? `<button class="btn secondary result-perk" data-action="perk">Pick a perk${owed > 1 ? ` (${owed})` : ''}</button>` : ''}`;
};

// The night in full: the receipt, what changed and why, and the best moments.
const nightDetails = (night: Night, credibilityGained: number, fee: number, settled: Settlement): string => {
  const hl = highlights(night);
  const due = rentDue(progress);
  return `
    <div class="cmd-sub-head"><h2 class="window-title">Night ${progress.nightsPlayed}</h2><button class="btn ghost small done" data-action="summary-back">Back</button></div>
    <div class="night-details">
      ${accounts(night, fee, settled)}
      <div class="ledger">
        <div>${icon('credibility')}<span>Credibility</span><b class="${credibilityGained >= 0 ? 'up' : 'down'}">${signed(credibilityGained)}</b></div>
        <div>${icon('crowd')}<span>Crowd peak</span><b>${night.crowdPeak}</b></div>
      </div>
      ${staffNotes(night, settled)}
      ${tonight ? tonightLine(tonight) : ''}
      ${night.upgradeCredibility !== 0 ? `<div class="totals">Your club, music, DJ and owner added ${signed(night.upgradeCredibility)} credibility at closing.</div>` : ''}
      <div class="totals">Next rent: <b>${money(due.amount)}</b> in ${due.nights === 1 ? '1 night' : `${due.nights} nights`}</div>
      ${
        hl.length > 0
          ? `<h3>Highlights</h3><ul class="highlights">${hl
              .map((e) => `<li>${icon(e.icon)}<div><b>${escapeHtml(e.momentTitle)}</b><p>${escapeHtml(e.text)}</p></div></li>`)
              .join('')}</ul>`
          : ''
      }
    </div>`;
};

const rankMove = (moved: number): string =>
  moved > 0 ? `<small class="up">up ${moved}</small>` : moved < 0 ? `<small class="down">down ${-moved}</small>` : '<small>no change</small>';

// After a night: the result at a glance, one screen, with the full night behind Details.
const renderSummary = (
  night: Night,
  credibilityGained: number,
  xpGained: number,
  levelsGained: number,
  fee: number,
  settled: Settlement,
): string => {
  const profit = nightProfit(night, fee, settled);
  const place = boardPlace();
  const closing = night.shutDown ? 'Closed early' : `Lights on, ${hourLabel(night.club.closingHour)}`;
  const tag = `<div class="night-tag window">Night ${progress.nightsPlayed}<small>${closing}</small></div>`;
  if (summaryDetails) {
    return `${stage(tag)}<main class="panel cmd-panel details">${nightDetails(night, credibilityGained, fee, settled)}</main>`;
  }
  const trouble = night.shutDown
    ? `<div class="result-alert window alert">${icon('risk')}<span>Police closed you down.</span></div>`
    : settled.owed > 0
      ? `<div class="result-alert window alert">${icon('risk')}<span>You owe ${money(settled.owed)}. It comes out of the next takings.</span></div>`
      : '';
  return `
    ${stage(tag)}
    <main class="panel cmd-panel summary">
      <div class="result-head"><span>Profit tonight</span><b class="${profit >= 0 ? 'up' : 'down'}">${profit > 0 ? '+' : ''}${money(profit)}</b></div>
      <div class="result-stats">
        <div><span>${icon('cash')}Cash</span><b>${money(progress.cash)}</b></div>
        <div><span>${icon('credibility')}Cred</span><b>${progress.credibility}</b><small class="${credibilityGained >= 0 ? 'up' : 'down'}">${signed(credibilityGained)}</small></div>
        <div><span>${icon('trophy')}Rank</span><b>${place ? `#${place.rank}` : '–'}</b>${place ? rankMove(place.moved) : '<small>offline</small>'}</div>
      </div>
      ${trouble}
      ${xpLine(xpGained, levelsGained)}
      <button class="btn primary" data-action="again">Play another night</button>
      <div class="menu result-commands">
        <button class="btn menu-item" data-action="upgrades"><span>Upgrades</span>${countBadge(affordable(), 'you can buy')}</button>
        <button class="btn menu-item" data-action="staff"><span>Staff</span></button>
        <button class="btn menu-item" data-action="summary-details"><span>Details</span></button>
        <button class="btn menu-item" data-action="home"><span>Club</span></button>
      </div>
    </main>`;
};

const nightScene = (night: Night, reaction: SceneState['reaction'], phase: SceneState['phase']): SceneState => ({
  upgrades: progress.upgrades,
  decor: progress.decor,
  clubName: progress.clubName,
  player: ownerFigure(progress),
  crew: crewFigures(progress),
  crowd: night.stats.crowd,
  capacity: night.club.capacity,
  credibility: night.stats.credibility,
  risk: night.stats.risk,
  shutDown: night.shutDown,
  reaction,
  phase,
  motion: 'live',
});

// The player's club outside a night, with the crowd it would draw.
const clubAtRest = (): SceneState => ({
  upgrades: progress.upgrades,
  decor: progress.decor,
  clubName: progress.clubName,
  player: ownerFigure(progress),
  crew: crewFigures(progress),
  crowd: Math.round(TUNING.startCrowdBase + progress.credibility * TUNING.startCrowdPerCredibility),
  capacity: clubNumbers(progress.upgrades).capacity,
  credibility: progress.credibility,
  risk: 0,
  shutDown: false,
  reaction: null,
  phase: 'open',
  motion: 'live',
});

const sceneFor = (current: Screen): SceneState => {
  // A new game's decor step shows the bare club the player is about to open, with them in it.
  if (current.kind === 'create' && current.flow.step === 'decor' && current.flow.purpose === 'new') {
    return {
      upgrades: {},
      decor: current.flow.decor,
      clubName: current.flow.clubName,
      player: flowFigure(current.flow),
      crew: [],
      crowd: Math.round(TUNING.startCrowdBase + TUNING.startingCredibility * TUNING.startCrowdPerCredibility),
      capacity: TUNING.capacity,
      credibility: TUNING.startingCredibility,
      risk: 0,
      shutDown: false,
      reaction: null,
      phase: 'open',
      motion: 'live',
    };
  }
  switch (current.kind) {
    // Between nights the club is shut: no crowd or staff, lights down, a cleaner sweeping.
    case 'start':
      return { ...clubAtRest(), phase: 'home' };
    case 'prenight':
    case 'upgrades':
    case 'staff':
    case 'rpg':
    case 'title':
    case 'slots':
    case 'create':
    case 'decor':
      return {
        ...clubAtRest(),
        decor: current.kind === 'decor' ? current.choice : current.kind === 'create' ? current.flow.decor : progress.decor,
      };
    case 'visit': {
      const club = current.club.progress;
      return {
        upgrades: club.upgrades,
        decor: club.decor,
        clubName: club.clubName,
        player: ownerFigure(club),
        crew: crewFigures(club),
        crowd: Math.round(TUNING.startCrowdBase + club.credibility * TUNING.startCrowdPerCredibility),
        capacity: clubNumbers(club.upgrades).capacity,
        credibility: club.credibility,
        risk: 0,
        shutDown: false,
        reaction: null,
        phase: 'open',
        motion: 'live',
      };
    }
    case 'cards':
      return cardsScene();
    case 'moment':
      return nightScene(current.night, reactionFor(current.night.current?.id), 'open');
    case 'result':
      return nightScene(current.night, null, 'open');
    case 'summary':
      return nightScene(current.night, null, 'closed');
  }
};

const screenHtml = (current: Screen): string => {
  switch (current.kind) {
    case 'start':
      return renderStart();
    case 'prenight':
      return `${stage(`<div class="shop-cash">${icon('cash', 2, 'Cash')}<b>${money(progress.cash)}</b></div><div class="shop-cash wages-tag"><span>Wages</span><b>${money(wagesTonight(progress))}</b></div>${badges()}`, 'contain')}${renderPreNight(current.plan, progress)}`;
    case 'moment':
      return renderMoment(current.night);
    case 'result':
      return renderResult(current.night, current.resolution);
    case 'summary':
      return renderSummary(current.night, current.credibilityGained, current.xpGained, current.levelsGained, current.fee, current.settled);
    case 'upgrades':
      return renderUpgrades();
    case 'staff':
      return `${stage(`<div class="shop-cash">${icon('cash', 2, 'Cash')}<b>${money(progress.cash)}</b></div>${badges()}`, 'contain')}${renderStaff(progress)}`;
    case 'decor':
      return renderDecorPicker({
        selected: current.choice,
        title: 'Club decor',
        head: `<div class="head-buttons">${soundButton()}<button class="btn ghost small done" data-action="decor-cancel">Back</button></div>`,
        pickAction: 'decor-pick',
        doneAction: 'decor-save',
        doneLabel: current.choice === progress.decor ? 'Keep this decor' : `Change to ${decorById(current.choice).name}`,
        note: 'Free to change. Looks only: it changes how the room and your upgrades look, never the numbers.',
      });
    case 'rpg':
      return `${stage(`<div class="shop-cash"><b>${money(progress.cash)}</b></div>${badges()}`, 'contain')}${renderRpg(current.view, progress)}`;
    case 'visit':
      return `${stage('<div class="shop-cash"><span>Visiting</span></div>', 'contain')}${renderVisitPanel(current.club)}`;
    case 'cards':
      return renderCards(soundButton());
    case 'title':
    case 'slots':
    case 'create':
      return renderMenu(current, progress, soundButton());
  }
};

// Music follows the night: the booked style, busier as the room fills and the night goes on.
const nightCue = (night: Night): MusicCue => ({
  style: night.shutDown || !tonight ? null : tonight.style.id,
  intensity: 0.2 + 0.6 * Math.min(1, night.stats.crowd / Math.max(1, night.club.capacity)) + 0.25 * nightProgress(night.index, night.club),
});

const musicCueFor = (current: Screen): MusicCue => {
  switch (current.kind) {
    // The music steps play the highlighted style as a short, full loop so each style is easy to tell apart.
    case 'prenight':
      if (current.plan.step === 'style' || current.plan.step === 'second') return { style: current.plan.focus, intensity: 0.85, preview: true };
      return { style: current.plan.step === 'dj' ? current.plan.style : null, intensity: 0.3 };
    case 'moment':
    case 'result':
      return nightCue(current.night);
    case 'start':
    case 'upgrades':
    case 'staff':
    case 'decor':
    case 'summary':
    case 'rpg':
      return { style: null, intensity: 0 };
    case 'cards':
      return cardsMusic();
    // A visited club plays its own music, quietly.
    case 'visit':
      return { style: current.club.progress.lastStyle, intensity: 0.3 };
    // Music starts on the first tap on the title screen and plays through character creation.
    case 'title':
    case 'slots':
    case 'create':
      return { style: 'house', intensity: 0.3 };
  }
};

// An invite reward waiting to be claimed shows on the street screen, where it goes to the club in play.
const rewardWindow = (): string => {
  const reward = nextReward();
  return reward && screen.kind === 'start' && progress.rpg && howTo === null && passStatus === null && !boardOpen ? renderReward(reward) : '';
};

// Tips visitors left show on the street screen too, after any invite reward.
const giftsWindow = (): string => {
  const g = waitingGifts();
  return g && screen.kind === 'start' && progress.rpg && howTo === null && passStatus === null && !boardOpen && !nextReward() ? renderGifts(g) : '';
};

const render = (): void => {
  unmountMenu();
  app.className = `screen-${screen.kind}${screen.kind === 'summary' && summaryDetails ? ' details' : ''}${screen.kind === 'cards' ? ` cards-${cardsStep()}` : ''}`;
  app.innerHTML =
    screenHtml(screen) +
    (howTo === null ? '' : renderHowTo(howTo)) +
    (passStatus === null ? '' : renderPass(progress, passStatus)) +
    (boardOpen ? renderBoard(board(progress, previousHeat())) : '') +
    (testerOn && testerOpen ? renderTester() : '') +
    renderAccountPanel() +
    rewardWindow() +
    renderStreet() +
    giftsWindow();
  if (passStatus !== null) mountPass(app);
  scene.update(sceneFor(screen));
  const slot = app.querySelector<HTMLElement>('.scene-slot');
  if (slot) scene.mount(slot);
  if (screen.kind === 'title' || screen.kind === 'slots' || screen.kind === 'create') unmountMenu = mountMenu(screen, app);
  if (screen.kind === 'cards') unmountMenu = mountCards(app);
  cueMusic(musicCueFor(screen));
};

const finishNight = (night: Night): void => {
  // Wages are paid at every close, rent on rent day. The night's own cash never goes below zero:
  // anything short is owed (src/staff.ts).
  const wages = wagesTonight(progress);
  const rentNight = progress.nightsPlayed + 1 >= progress.rentDueNight;
  const settled = settleNight(
    { cash: Math.max(0, night.stats.cash), owed: progress.owed - Math.min(0, night.stats.cash), missedRents: progress.missedRents },
    wages,
    rentNight ? rentDue(progress).amount : 0,
  );
  // XP and the best night count wages like the DJ fee, but not rent, so rent day is not a bad night.
  const earned = night.stats.cash - night.startCash - wages;
  const credibilityAfter = Math.max(0, night.stats.credibility - settled.credibilityHit);
  const credibilityGained = credibilityAfter - night.startCredibility;
  const booking = tonight;
  const djPlayed = booking !== null && booking.arrival !== 'cancelled' && booking.dj.kind === 'resident' && booking.dj.id !== OWN_SET_ID;
  const xpGained = progress.rpg ? xpForNight({ earned, credibilityGained, shutDown: night.shutDown }) : 0;
  const levelBefore = progress.rpg ? levelFor(progress.rpg.xp) : 1;
  const rpg = progress.rpg ? { ...progress.rpg, xp: progress.rpg.xp + xpGained } : null;
  const gigs = djPlayed ? (progress.residentGigs[booking.dj.id] ?? 0) + 1 : 0;
  progress = {
    ...progress,
    cash: settled.cash,
    credibility: credibilityAfter,
    owed: settled.owed,
    missedRents: settled.missedRents,
    rentDueNight: rentNight ? progress.nightsPlayed + 1 + RENT.cycle : progress.rentDueNight,
    lastCrowdPeak: night.crowdPeak,
    nightsPlayed: progress.nightsPlayed + 1,
    bestNight: Math.max(progress.bestNight, earned),
    residentGigs: djPlayed ? { ...progress.residentGigs, [booking.dj.id]: gigs } : progress.residentGigs,
    clubNight:
      booking?.booked.isClubNight ? { held: (progress.clubNight?.held ?? 0) + 1 } : progress.clubNight,
    rpg,
  };
  saveProgress(progress);
  const levelsGained = rpg ? levelFor(rpg.xp) - levelBefore : 0;
  screen = { kind: 'summary', night, earned, credibilityGained, xpGained, levelsGained, fee: booking ? booking.booked.fee : 0, settled };
  lastSummary = screen;
  summaryDetails = false;
};

const buy = (id: string): void => {
  const upgrade = upgradeById(id);
  if (!upgrade) return;
  const next = nextLevel(upgrade, progress.upgrades);
  if (!next || next.cost > progress.cash || missingPrerequisites(upgrade, progress.upgrades).length > 0) return;
  progress = {
    ...progress,
    cash: progress.cash - next.cost,
    upgrades: { ...progress.upgrades, [id]: levelOf(progress.upgrades, id) + 1 },
  };
  saveProgress(progress);
};

const closeHowTo = (): void => {
  howTo = null;
  if (!progress.seenHowTo) {
    progress = { ...progress, seenHowTo: true };
    saveProgress(progress);
  }
};

// Test links for checking the scene, in development builds only. ?scene=quiet|packed|heat|raid opens a
// night straight away with these stats; ?moment=<id> from src/data/moments.ts makes that the first
// moment. Both work together.
interface TestLink {
  preset: Partial<Stats> | undefined;
  moment: Moment | undefined;
  maxUpgrades: boolean;
}

const readTestLink = (): TestLink | null => {
  const presets: Readonly<Record<string, Partial<Stats>>> = {
    quiet: { crowd: 22, credibility: 5, risk: 10 },
    packed: { crowd: 205, credibility: 85, risk: 35 },
    heat: { crowd: 130, credibility: 45, risk: 88 },
    raid: { crowd: 150, credibility: 60, risk: 99 },
  };
  const params = new URLSearchParams(window.location.search);
  const preset = presets[params.get('scene') ?? ''];
  const moment = MOMENTS.find((m) => m.id === params.get('moment'));
  const maxUpgrades = params.get('upgrades') === 'max';
  return preset !== undefined || moment !== undefined || maxUpgrades ? { preset, moment, maxUpgrades } : null;
};

const testLink: TestLink | null = import.meta.env.DEV ? readTestLink() : null;

// Starts the night with tonight's booking applied. The DJ fee and any cancellation count in the
// night's takings and credibility, so the summary shows them.
const openNight = (booking: Tonight | null): void => {
  tonight = booking;
  // The owner's class, perks and crew add to the club after the booking (src/rpg.ts).
  // Staff add-ons on a day off count as not bought tonight; the roster sets the bar and the guards.
  const base = booking ? booking.booked.club : clubNumbers(workingLevels(progress.upgrades, progress.roster));
  const club = withStaff(applyBonus(base, partyBonus(progress.rpg)), progress.roster);
  const fee = booking ? booking.booked.fee : 0;
  const credibility = Math.min(100, Math.max(0, progress.credibility + (booking ? booking.booked.credibilityNow : 0)));
  const night = startNight(progress.cash - fee, credibility, club, partyStats(progress.rpg));
  night.startCash = progress.cash;
  night.startCredibility = progress.credibility;
  if (testLink?.preset) night.stats = { ...night.stats, ...testLink.preset };
  const lateMoment = booking?.arrival === 'late' ? MOMENTS.find((m) => m.id === DJ_LATE_MOMENT) : undefined;
  const firstMoment = testLink?.moment ?? (lateMoment && !night.club.blockedMoments.has(DJ_LATE_MOMENT) ? lateMoment : undefined);
  if (firstMoment) {
    if (night.current) night.used.delete(night.current.id);
    night.current = firstMoment;
    night.used.add(firstMoment.id);
  }
  screen = { kind: 'moment', night };
};

const handle = (action: string, target: HTMLElement): void => {
  // The card game keeps its own state and save; it only tells us when to go back to the title.
  if (action.startsWith('cards-')) {
    screen = handleCards(action, target) === 'title' ? { kind: 'title' } : { kind: 'cards' };
    render();
    window.scrollTo({ top: 0 });
    return;
  }
  if (action === 'gifts-claim') {
    void claimGifts().then((g) => {
      if (g && g.tips > 0) {
        progress = { ...progress, cash: progress.cash + g.cash, credibility: Math.min(100, progress.credibility + g.credibility) };
        saveProgress(progress);
      }
      render();
    });
    return;
  }
  if (action.startsWith('street-')) {
    // The street and visits: the first render shows the change at once, the second once the server answers.
    void handleStreet(action, target, app, screen.kind === 'visit' ? screen.club : null).then((outcome) => {
      if (outcome.to === 'visit') screen = { kind: 'visit', club: outcome.club };
      if (outcome.to === 'street') screen = { kind: 'start' };
      if (outcome.to === 'cash') {
        if (outcome.amount > 0) {
          progress = { ...progress, cash: progress.cash + outcome.amount };
          saveProgress(progress);
        }
        if (screen.kind === 'visit') screen = { kind: 'visit', club: outcome.club };
      }
      if (action === 'street-close') void checkGifts().then((waiting) => waiting && render());
      render();
    });
    render();
    return;
  }
  if (action === 'reward-claim') {
    const id = target.dataset.reward ?? '';
    void claimReward(id).then((reward) => {
      if (reward) {
        progress = { ...progress, cash: progress.cash + REWARDS[reward.kind].cash };
        saveProgress(progress);
      }
      render();
    });
    return;
  }
  if (action.startsWith('account-')) {
    // The account window: the first render shows it at once, the second once the server has answered.
    void handleAccount(action, app).then((outcome) => {
      if (outcome === 'reload') {
        progress = loadProgress();
        lastSummary = null;
        screen = { kind: 'title' };
      }
      render();
    });
    render();
    return;
  }
  switch (action) {
    case 'open':
    case 'again':
      // A save from before classes picks an owner once, on the class stage.
      screen = progress.rpg ? { kind: 'prenight', plan: startPreNight(progress) } : { kind: 'create', flow: newFlow('adopt', progress) };
      break;
    case 'owner':
      screen = progress.rpg ? { kind: 'rpg', view: { view: 'owner' } } : { kind: 'create', flow: newFlow('adopt', progress) };
      break;
    case 'edit-look':
      if (!progress.rpg) return;
      screen = { kind: 'create', flow: newFlow('edit-owner', progress) };
      break;
    case 'rpg-crew-open':
      // Crew are picked on the class stage and dressed in the look editor; the fee is paid on the last step.
      screen = { kind: 'create', flow: newFlow('crew', progress) };
      break;
    case 'perk':
      screen = { kind: 'rpg', view: { view: 'perk' } };
      break;
    case 'prenight-home':
      screen = { kind: 'start' };
      break;
    case 'prenight-style':
    case 'prenight-second':
    case 'prenight-door': {
      if (screen.kind !== 'prenight') return;
      const step = action === 'prenight-style' ? 'style' : action === 'prenight-second' ? 'second' : 'door';
      const focus = step === 'style' ? screen.plan.style : step === 'second' ? screen.plan.secondStyle : screen.plan.focus;
      screen = { kind: 'prenight', plan: { ...screen.plan, step, focus } };
      break;
    }
    // Highlights a style on a music step; its preview plays through musicCueFor.
    case 'hear-style': {
      const id = target.dataset.id;
      if (screen.kind !== 'prenight') return;
      screen = { kind: 'prenight', plan: { ...screen.plan, focus: isStyleId(id) ? id : null } };
      break;
    }
    case 'pick-style': {
      const id = screen.kind === 'prenight' ? screen.plan.focus : null;
      if (screen.kind !== 'prenight' || id === null) return;
      const second = screen.plan.secondStyle === id ? null : screen.plan.secondStyle;
      const step = hasSecondRoom(progress) ? 'second' : 'door';
      screen = { kind: 'prenight', plan: { ...screen.plan, step, style: id, secondStyle: second, focus: step === 'second' ? second : id } };
      break;
    }
    case 'pick-second': {
      if (screen.kind !== 'prenight') return;
      const second = screen.plan.focus === screen.plan.style ? null : screen.plan.focus;
      screen = { kind: 'prenight', plan: { ...screen.plan, step: 'door', secondStyle: second } };
      break;
    }
    case 'pick-door': {
      const id = target.dataset.id;
      if (screen.kind !== 'prenight' || !isDoorPolicyId(id)) return;
      screen = { kind: 'prenight', plan: { ...screen.plan, step: 'dj', door: id } };
      break;
    }
    case 'book-dj': {
      const id = target.dataset.id;
      if (screen.kind !== 'prenight' || id === undefined) return;
      const booking = bookTonight(screen.plan, id, { ...progress, upgrades: workingLevels(progress.upgrades, progress.roster) }, Math.random);
      if (!booking) return;
      progress = { ...progress, lastStyle: screen.plan.style, lastSecondStyle: screen.plan.secondStyle, lastDoor: screen.plan.door, lastDj: id };
      saveProgress(progress);
      openNight(booking);
      break;
    }
    case 'music-mute':
      toggleMusicMute();
      // The corner button swaps in place; the Menu entry re-renders with its new label.
      if (target.classList.contains('sound-toggle')) {
        target.outerHTML = soundButton();
        return;
      }
      break;
    case 'cmd-sub': {
      const sub = target.dataset.sub;
      menuSub = isMenuSub(sub) ? sub : null;
      break;
    }
    case 'cmd-back':
      menuSub = null;
      break;
    case 'summary-details':
      summaryDetails = true;
      break;
    case 'summary-back':
      summaryDetails = false;
      break;
    case 'home':
      screen = { kind: 'start' };
      menuSub = null;
      break;
    case 'reset':
      progress = resetProgress(progress.seenHowTo);
      lastSummary = null;
      break;
    case 'upgrades':
      screen = { kind: 'upgrades', from: screen.kind === 'summary' ? 'summary' : 'start' };
      break;
    case 'staff':
      screen = { kind: 'staff', from: screen.kind === 'summary' ? 'summary' : 'start' };
      break;
    case 'staff-done':
      screen = screen.kind === 'staff' && screen.from === 'summary' && lastSummary ? lastSummary : { kind: 'start' };
      break;
    case 'staff-step':
    case 'staff-shift':
    case 'staff-pay': {
      if (screen.kind !== 'staff') return;
      const next = handleStaff(action, target, progress);
      if (!next) return;
      progress = next;
      saveProgress(progress);
      // Keep the list where it was, so a tap does not jump to the top.
      const scroll = app.querySelector<HTMLElement>('.panel.staff')?.scrollTop ?? 0;
      render();
      const after = app.querySelector<HTMLElement>('.panel.staff');
      if (after) after.scrollTop = scroll;
      return;
    }
    case 'done':
      screen = screen.kind === 'upgrades' && screen.from === 'summary' && lastSummary ? lastSummary : { kind: 'start' };
      break;
    case 'decor-open':
      if (screen.kind !== 'upgrades') return;
      screen = { kind: 'decor', choice: progress.decor, from: screen.from };
      break;
    case 'decor-pick': {
      const id = target.dataset.decor;
      if (screen.kind !== 'decor' || !isDecorId(id)) return;
      screen = { ...screen, choice: id };
      break;
    }
    case 'decor-save':
      if (screen.kind !== 'decor') return;
      progress = { ...progress, decor: screen.choice };
      saveProgress(progress);
      screen = { kind: 'upgrades', from: screen.from };
      break;
    case 'decor-cancel':
      if (screen.kind !== 'decor') return;
      screen = { kind: 'upgrades', from: screen.from };
      break;
    case 'buy': {
      const id = target.dataset.id;
      if (screen.kind !== 'upgrades' || id === undefined) return;
      buy(id);
      // Keep the list where it was, so buying does not jump to the top.
      const list = app.querySelector<HTMLElement>('.panel.upgrades');
      const scroll = list?.scrollTop ?? 0;
      render();
      const after = app.querySelector<HTMLElement>('.panel.upgrades');
      if (after) after.scrollTop = scroll;
      return;
    }
    case 'checkin':
      openCheckIn({
        tester: testerOn,
        addCredibility: (amount) => {
          progress = { ...progress, credibility: Math.min(100, progress.credibility + amount) };
          saveProgress(progress);
          render();
        },
      });
      return;
    case 'howto':
      howTo = 0;
      break;
    case 'pass-open':
      passStatus = '';
      break;
    case 'pass-close':
      passStatus = null;
      break;
    case 'pass-share':
      void sharePass(progress).then((status) => {
        if (passStatus === null) return;
        passStatus = status;
        // Only the status line changes, so the pass does not animate in again.
        const line = app.querySelector<HTMLElement>('.pass-status');
        if (line) line.textContent = status;
      });
      return;
    case 'board-open':
      boardOpen = true;
      // Shows the board straight away, then again with the player clubs once they arrive.
      void refreshBoard().then((changed) => {
        if (changed && boardOpen) render();
      });
      break;
    case 'board-close':
      boardOpen = false;
      break;
    case 'howto-next':
      howTo = howTo === null ? null : howTo + 1;
      break;
    case 'howto-close':
      closeHowTo();
      break;
    case 'tester-open':
      testerOpen = true;
      break;
    case 'tester-close':
      testerOpen = false;
      break;
    case 'tester-add': {
      const cash = readNumber('tester-cash', progress.cash) + Number(target.dataset.amount ?? 0);
      progress = { ...progress, cash };
      saveProgress(progress);
      break;
    }
    case 'tester-save':
      progress = {
        ...progress,
        cash: readNumber('tester-cash', progress.cash),
        credibility: Math.min(100, Math.max(0, readNumber('tester-cred', progress.credibility))),
      };
      saveProgress(progress);
      testerOpen = false;
      break;
    case 'tester-rent-day':
      progress = { ...progress, rentDueNight: progress.nightsPlayed + 1 };
      saveProgress(progress);
      break;
    case 'tester-clear-owed':
      progress = { ...progress, owed: 0, missedRents: 0 };
      saveProgress(progress);
      break;
    case 'tester-reset':
      progress = resetProgress(true);
      lastSummary = null;
      screen = { kind: 'start' };
      testerOpen = false;
      break;
    case 'tester-off':
      try {
        window.localStorage.removeItem(TESTER_KEY);
      } catch (error: unknown) {
        console.warn('Could not clear tester mode.', error);
      }
      testerOn = false;
      testerOpen = false;
      break;
    case 'choose': {
      if (screen.kind !== 'moment') return;
      const index = Number(target.dataset.index);
      const resolution = choose(screen.night, index);
      if (!resolution) return;
      screen = { kind: 'result', night: screen.night, resolution };
      break;
    }
    case 'next': {
      if (screen.kind !== 'result') return;
      const night = screen.night;
      advance(night);
      if (isOver(night)) finishNight(night);
      else screen = { kind: 'moment', night };
      break;
    }
    default: {
      if (action.startsWith('menu-') || action.startsWith('cc-')) {
        const current: MenuScreen = screen.kind === 'title' || screen.kind === 'slots' || screen.kind === 'create' ? screen : { kind: 'title' };
        const result = handleMenu(action, target, current, progress, app);
        if (!result) return;
        if (result.to === 'menu') screen = result.screen;
        else if (result.to === 'stay') screen = current;
        else {
          progress = result.progress;
          saveProgress(progress);
          lastSummary = null;
          menuState.confirm = null;
          if (result.to === 'owner') screen = { kind: 'rpg', view: { view: 'owner' } };
          else {
            screen = { kind: 'start' };
            howTo = progress.seenHowTo ? null : 0;
          }
        }
        break;
      }
      if (screen.kind !== 'rpg') return;
      const result = handleRpg(action, target, screen.view, progress);
      if (!result) return;
      if (result.progress !== progress) {
        progress = result.progress;
        saveProgress(progress);
      }
      screen = result.next
        ? { kind: 'rpg', view: result.next }
        : result.leaveTo === 'open'
          ? { kind: 'prenight', plan: startPreNight(progress) }
          : { kind: 'start' };
      break;
    }
  }
  render();
  window.scrollTo({ top: 0 });
};

// Phones allow sound only after a tap, so the first tap anywhere lets the music start.
document.addEventListener('pointerdown', unlockMusic, { capture: true });
document.addEventListener('click', unlockMusic, { capture: true });

app.addEventListener('click', (event) => {
  const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-action]');
  const action = target?.dataset.action;
  if (target && action) handle(action, target);
});

app.addEventListener('change', (event) => {
  const target = event.target as HTMLElement | null;
  if (target instanceof HTMLInputElement && target.id === 'club-name') {
    const name = target.value.trim();
    progress = { ...progress, clubName: name.length > 0 ? name : progress.clubName };
    saveProgress(progress);
  }
});

if (testLink?.maxUpgrades) {
  progress = { ...progress, upgrades: Object.fromEntries(UPGRADES.map((u) => [u.id, u.levels.length])), seenHowTo: true };
  howTo = null;
}
// Development only: ?owner=<class id from src/data/classes.ts>&xp=<number>&crew=<class ids, comma-separated>
// sets the owner for this visit, and ?rpg=pick|owner|perk|crew|change opens that owner screen.
if (import.meta.env.DEV) {
  const params = new URLSearchParams(window.location.search);
  const owner = params.get('owner');
  if (isClassId(owner)) {
    const xp = Number(params.get('xp') ?? 0);
    const crew = (params.get('crew') ?? '').split(',').filter(isClassId);
    progress = { ...progress, rpg: { ownerClass: owner, xp: Number.isFinite(xp) ? xp : 0, perks: [], crew }, seenHowTo: true };
    howTo = null;
  }
  const views: Readonly<Record<string, RpgView>> = {
    pick: { view: 'pick-class', then: 'open' },
    owner: { view: 'owner' },
    perk: { view: 'perk' },
    crew: { view: 'crew' },
    change: { view: 'change-class' },
  };
  const view = views[params.get('rpg') ?? ''];
  if (view) {
    screen = { kind: 'rpg', view };
    howTo = null;
  }
  // ?decor=<id from src/scene/decor.ts> sets the decor for this visit.
  const decor = params.get('decor');
  if (isDecorId(decor)) progress = { ...progress, decor };
  // Test links skip the title screen. ?menu=slots|class|look|name|crew|decor opens a menu screen.
  if (['scene', 'moment', 'upgrades', 'owner'].some((key) => params.has(key)) && screen.kind === 'title') screen = { kind: 'start' };
  // ?cards=class|location|music|night|event|report|shop|over opens the card game on that screen.
  if (openCardsTest(params.get('cards') ?? '')) screen = { kind: 'cards' };
  const menu = params.get('menu');
  if (menu === 'slots') screen = { kind: 'slots', mode: 'load' };
  if (menu === 'class' || menu === 'look' || menu === 'name' || menu === 'crew' || menu === 'decor') {
    const flow = newFlow(menu === 'crew' ? 'crew' : 'new', progress);
    screen = { kind: 'create', flow: { ...flow, step: menu === 'crew' || menu === 'class' ? 'class' : menu, decor: isDecorId(decor) ? decor : flow.decor } };
  }
}
if (testLink?.preset !== undefined || testLink?.moment !== undefined) openNight(null);
render();
keepTextOnPixels(app);
startSync();
// A friend's pass link opens the game with ?invite=<code>; rewards show on the street screen when earned.
captureInvite();
const showRewards = (): void => {
  void checkRewards().then((waiting) => {
    const typing = document.activeElement instanceof HTMLInputElement;
    if (waiting && screen.kind === 'start' && !typing) render();
  });
};
onRewards(showRewards);
window.setTimeout(() => void startInvites().then(showRewards).then(() => checkGifts()).then((waiting) => waiting && screen.kind === 'start' && render()), 3_500);
// A sign-in link from an email opens the game with ?sign-in=<token>.
const signInToken = takeSignInToken();
if (signInToken !== null) {
  void finishSignIn(signInToken).then(render);
  render();
}
// Loads the online board in the background, so the street screen's place uses it from the next screen on.
window.setTimeout(() => void refreshBoard(), 4_000);
