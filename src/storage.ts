import { isClassId } from './data/classes';
import { TUNING } from './data/moments';
import { DEFAULT_DOOR, isDoorPolicyId } from './data/doorPolicies';
import type { DoorPolicyId } from './data/doorPolicies';
import { isStyleId } from './data/styles';
import type { StyleId } from './data/styles';
import { STARTER_KIT, cleanLevels, clubNumbers } from './data/upgrades';
import type { UpgradeLevels } from './data/upgrades';
import type { RpgState } from './rpg';
import { RENT, defaultRoster, parseRoster } from './staff';
import type { Roster } from './staff';
import { classSpec, parseSpec } from './looks';
import type { LookSpec } from './looks';
import { NEW_GAME_DECOR, OLD_SAVE_DECOR, isDecorId } from './scene/decor';
import type { DecorId } from './scene/decor';

export interface Progress {
  clubName: string;
  cash: number;
  credibility: number;
  nightsPlayed: number;
  bestNight: number;
  upgrades: UpgradeLevels;
  seenHowTo: boolean;
  // Tonight's booking choices, kept so the pre-night screen opens on last night's picks.
  lastStyle: StyleId;
  lastSecondStyle: StyleId | null;
  lastDj: string;
  lastDoor: DoorPolicyId;
  // Nights each resident has played here (they grow with each gig).
  residentGigs: Readonly<Record<string, number>>;
  // The weekly club night's style and how many club nights have run in it.
  clubNight: { style: StyleId; held: number } | null;
  // The owner's class, XP, perks and crew. Null until the player picks a class (older saves too).
  rpg: RpgState | null;
  // The player's name and look. The look is null until it is made (older saves use the class look).
  ownerName: string;
  ownerLook: LookSpec | null;
  // One look per crew member, in the same order as rpg.crew.
  crewLooks: readonly LookSpec[];
  // Who works tonight, and the money side of running the club (src/staff.ts).
  roster: Roster;
  // Rent is paid at closing on this night (counted like nightsPlayed).
  rentDueNight: number;
  // Rent and wages the club could not pay yet, late fees included.
  owed: number;
  // Rent days in a row that ended with money still owed.
  missedRents: number;
  // Last night's crowd peak, for the roster advice. 0 before the first night.
  lastCrowdPeak: number;
  // The club's decor style. Looks only.
  decor: DecorId;
}

// Three save slots, each under its own key, plus the slot in play.
export const SLOT_COUNT = 3;
const slotKey = (slot: number): string => `nightclubbing:slot:${slot}`;
const ACTIVE_KEY = 'nightclubbing:active-slot';
// The single save from before slots. Moved into slot 1 once, then removed.
const KEY = 'nightclubbing:progress:v2';
// Saves from before the game was renamed.
const OLD_KEYS = ['last-call:progress:v1'];

export const defaultProgress = (): Progress => ({
  clubName: 'The Velvet Fuse',
  cash: TUNING.startingCash,
  credibility: TUNING.startingCredibility,
  nightsPlayed: 0,
  bestNight: 0,
  upgrades: {},
  seenHowTo: false,
  lastStyle: 'house',
  lastSecondStyle: null,
  lastDj: 'playlist',
  lastDoor: DEFAULT_DOOR,
  residentGigs: {},
  clubNight: null,
  rpg: null,
  ownerName: '',
  ownerLook: null,
  crewLooks: [],
  roster: defaultRoster(clubNumbers({}).capacity),
  rentDueNight: RENT.cycle,
  owed: 0,
  missedRents: 0,
  lastCrowdPeak: 0,
  decor: NEW_GAME_DECOR,
});

const wholeNumber = (value: unknown, otherwise: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : otherwise;

const parseGigs = (value: unknown): Record<string, number> => {
  if (typeof value !== 'object' || value === null) return {};
  return Object.fromEntries(
    Object.entries(value as Record<string, unknown>).filter(
      (entry): entry is [string, number] => typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] > 0,
    ),
  );
};

const parseClubNight = (value: unknown): Progress['clubNight'] => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!isStyleId(v.style)) return null;
  const held = typeof v.held === 'number' && Number.isInteger(v.held) && v.held > 0 ? v.held : 0;
  return { style: v.style, held };
};

const parseRpg = (value: unknown): RpgState | null => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (!isClassId(v.ownerClass)) return null;
  const xp = typeof v.xp === 'number' && Number.isFinite(v.xp) && v.xp > 0 ? Math.floor(v.xp) : 0;
  const perks = Array.isArray(v.perks) ? v.perks.filter((p): p is string => typeof p === 'string') : [];
  const crew = Array.isArray(v.crew) ? v.crew.filter(isClassId) : [];
  return { ownerClass: v.ownerClass, xp, perks, crew };
};

// Accepts any older save shape: fields it lacks take their default.
const parseProgress = (value: unknown): Progress | null => {
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  if (
    typeof v.clubName !== 'string' ||
    typeof v.cash !== 'number' ||
    typeof v.credibility !== 'number' ||
    typeof v.nightsPlayed !== 'number' ||
    typeof v.bestNight !== 'number'
  ) {
    return null;
  }
  const saved = typeof v.upgrades === 'object' && v.upgrades !== null ? cleanLevels(v.upgrades as Record<string, unknown>) : {};
  // Saves from before decor styles had the starter kit's lights for free: they keep them.
  const fromBeforeDecor = !isDecorId(v.decor);
  const upgrades = fromBeforeDecor ? { ...Object.fromEntries(STARTER_KIT.map((id) => [id, 1])), ...saved } : saved;
  const rpg = parseRpg(v.rpg);
  const savedCrew = Array.isArray(v.crewLooks) ? (v.crewLooks as unknown[]) : [];
  return {
    clubName: v.clubName,
    cash: v.cash,
    credibility: v.credibility,
    nightsPlayed: v.nightsPlayed,
    bestNight: v.bestNight,
    upgrades,
    // Players with an older save have already played, so they skip the how-to.
    seenHowTo: typeof v.seenHowTo === 'boolean' ? v.seenHowTo : v.nightsPlayed > 0,
    lastStyle: isStyleId(v.lastStyle) ? v.lastStyle : 'house',
    lastSecondStyle: isStyleId(v.lastSecondStyle) ? v.lastSecondStyle : null,
    lastDj: typeof v.lastDj === 'string' ? v.lastDj : 'playlist',
    lastDoor: isDoorPolicyId(v.lastDoor) ? v.lastDoor : DEFAULT_DOOR,
    residentGigs: parseGigs(v.residentGigs),
    clubNight: parseClubNight(v.clubNight),
    rpg,
    ownerName: typeof v.ownerName === 'string' ? v.ownerName.slice(0, 20) : '',
    ownerLook: rpg && v.ownerLook !== null && v.ownerLook !== undefined ? parseSpec(v.ownerLook, classSpec(rpg.ownerClass)) : null,
    crewLooks: rpg ? rpg.crew.map((id, i) => parseSpec(savedCrew[i], classSpec(id))) : [],
    // Older saves get a roster sized to their club, and a full week before the first rent.
    roster: parseRoster(v.roster, clubNumbers(upgrades).capacity),
    rentDueNight:
      typeof v.rentDueNight === 'number' && Number.isInteger(v.rentDueNight) && v.rentDueNight > v.nightsPlayed
        ? v.rentDueNight
        : v.nightsPlayed + RENT.cycle,
    owed: wholeNumber(v.owed, 0),
    missedRents: wholeNumber(v.missedRents, 0),
    lastCrowdPeak: wholeNumber(v.lastCrowdPeak, 0),
    decor: isDecorId(v.decor) ? v.decor : OLD_SAVE_DECOR,
  };
};

const readKey = (key: string): Progress | null => {
  const raw = window.localStorage.getItem(key);
  if (raw === null) return null;
  const parsed = parseProgress(JSON.parse(raw) as unknown);
  if (parsed === null) console.warn(`Saved progress under ${key} had an unexpected shape; ignoring it.`);
  return parsed;
};

export interface Slot {
  progress: Progress;
  // When this slot was last saved, as an ISO time.
  lastPlayed: string;
}

const readSlot = (slot: number): Slot | null => {
  const raw = window.localStorage.getItem(slotKey(slot));
  if (raw === null) return null;
  const value = JSON.parse(raw) as unknown;
  if (typeof value !== 'object' || value === null) return null;
  const v = value as Record<string, unknown>;
  const progress = parseProgress(v.progress);
  if (progress === null) {
    console.warn(`Save slot ${slot} had an unexpected shape; ignoring it.`);
    return null;
  }
  return { progress, lastPlayed: typeof v.lastPlayed === 'string' ? v.lastPlayed : new Date(0).toISOString() };
};

// Told about every slot saved or deleted, so the online sync (src/online/sync.ts) knows what changed.
type SlotListener = (slot: number, kind: 'write' | 'delete') => void;
const slotListeners: SlotListener[] = [];
export const onSlotChange = (listener: SlotListener): void => {
  slotListeners.push(listener);
};

const writeSlot = (slot: number, progress: Progress, lastPlayed = new Date().toISOString()): void => {
  const value: Slot = { progress, lastPlayed };
  window.localStorage.setItem(slotKey(slot), JSON.stringify(value));
  slotListeners.forEach((listener) => listener(slot, 'write'));
};

// Reads a save in any shape, as the game would load it, for another player's club seen on a visit.
export const readSave = (value: unknown): Progress | null => parseProgress(value);

// Puts a save from the server into a slot, keeping its last played time. False if the save is not usable.
export const restoreSlot = (slot: number, saved: unknown, lastPlayed: string): boolean => {
  const progress = parseProgress(saved);
  if (progress === null) return false;
  try {
    writeSlot(slot, progress, lastPlayed);
    return true;
  } catch (error: unknown) {
    console.warn(`Could not restore save slot ${slot}.`, error);
    return false;
  }
};

// Moves the single save from before slots into slot 1 (or the first empty slot). The old keys are removed only once the
// slot is written, so this runs once and a deleted slot 1 never comes back.
const migrateOldSave = (): void => {
  try {
    const old = [KEY, ...OLD_KEYS].map((key) => (window.localStorage.getItem(key) === null ? null : readKey(key))).find((p) => p !== null);
    if (!old) return;
    const empty = Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).find((n) => window.localStorage.getItem(slotKey(n)) === null);
    // With every slot full, leave the old save where it is.
    if (empty === undefined) return;
    writeSlot(empty, old);
    window.localStorage.setItem(ACTIVE_KEY, String(empty));
    [KEY, ...OLD_KEYS].forEach((key) => window.localStorage.removeItem(key));
  } catch (error: unknown) {
    console.warn('Could not move the old save into slot 1.', error);
  }
};

migrateOldSave();

const readActive = (): number => {
  try {
    const n = Number(window.localStorage.getItem(ACTIVE_KEY));
    return Number.isInteger(n) && n >= 1 && n <= SLOT_COUNT ? n : 1;
  } catch (error: unknown) {
    console.warn('Could not read the save slot in use.', error);
    return 1;
  }
};

// The slot that saveProgress writes to.
let activeSlot = readActive();

export const currentSlot = (): number => activeSlot;

export const useSlot = (slot: number): void => {
  activeSlot = slot;
  try {
    window.localStorage.setItem(ACTIVE_KEY, String(slot));
  } catch (error: unknown) {
    console.warn('Could not remember the save slot in use.', error);
  }
};

// Every slot, 1 to SLOT_COUNT, with null for an empty one.
export const listSlots = (): (Slot | null)[] =>
  Array.from({ length: SLOT_COUNT }, (_, i) => {
    try {
      return readSlot(i + 1);
    } catch (error: unknown) {
      console.warn(`Could not read save slot ${i + 1}.`, error);
      return null;
    }
  });

export const hasSaves = (): boolean => listSlots().some((s) => s !== null);

// The first empty slot, or null when all are full.
export const freeSlot = (): number | null => {
  const index = listSlots().findIndex((s) => s === null);
  return index < 0 ? null : index + 1;
};

export const loadSlot = (slot: number): Progress | null => listSlots()[slot - 1]?.progress ?? null;

export const deleteSlot = (slot: number): void => {
  try {
    window.localStorage.removeItem(slotKey(slot));
    slotListeners.forEach((listener) => listener(slot, 'delete'));
  } catch (error: unknown) {
    console.warn(`Could not delete save slot ${slot}.`, error);
  }
};

export const loadProgress = (): Progress => loadSlot(activeSlot) ?? defaultProgress();

export const saveProgress = (progress: Progress): void => {
  try {
    writeSlot(activeSlot, progress);
  } catch (error: unknown) {
    console.warn('Could not save progress; it will last until this tab closes.', error);
  }
};

// Starts the slot in play again from nothing.
export const resetProgress = (keepSeenHowTo: boolean): Progress => {
  deleteSlot(activeSlot);
  return { ...defaultProgress(), seenHowTo: keepSeenHowTo };
};
