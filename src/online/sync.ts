// Copies save slots to the server when it can be reached. Local play never waits for it: a save marks its
// slot as changed, and the changes go up a little later, when the game is put away, or when the phone
// comes back online. Each slot is one club on the server, linked by the club id kept here.

import { listSlots, onSlotChange, restoreSlot, SLOT_COUNT } from '../storage';
import { request } from './api';
import type { Credentials } from './api';
import { ensureAccount, forgetAccount, writeAccount } from './identity';

interface SlotSync {
  clubId: string | null;
  // Saved here since the last upload.
  changed: boolean;
  // Deleted here; the server's copy is still to be removed.
  deleted: boolean;
}

type SyncState = Record<number, SlotSync>;

const KEY = 'nightclubbing:sync';
// Seconds after the last save before uploading, so a run of saves sends once.
const QUIET_MS = 20_000;

const blank = (): SlotSync => ({ clubId: null, changed: false, deleted: false });

const readState = (): SyncState | null => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return null;
    const value = JSON.parse(raw) as unknown;
    if (typeof value !== 'object' || value === null) return null;
    const v = value as Record<string, unknown>;
    return Object.fromEntries(
      Array.from({ length: SLOT_COUNT }, (_, i) => {
        const s = v[String(i + 1)] as Record<string, unknown> | undefined;
        const entry: SlotSync = {
          clubId: typeof s?.clubId === 'string' ? s.clubId : null,
          changed: s?.changed === true,
          deleted: s?.deleted === true,
        };
        return [i + 1, entry];
      }),
    );
  } catch (error: unknown) {
    console.warn('Could not read the sync state.', error);
    return null;
  }
};

// The first time, every slot already saved counts as changed, so saves from before accounts go up too.
let state: SyncState =
  readState() ?? Object.fromEntries(listSlots().map((slot, i) => [i + 1, { ...blank(), changed: slot !== null }]));

const writeState = (): void => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error: unknown) {
    console.warn('Could not keep the sync state.', error);
  }
};

const slotState = (slot: number): SlotSync => state[slot] ?? blank();

const setSlot = (slot: number, next: SlotSync): void => {
  state = { ...state, [slot]: next };
  writeState();
};

// The server's id for the club in a slot, once it has been uploaded.
export const clubIdFor = (slot: number): string | null => slotState(slot).clubId;

// Set when the server is missing or has no database, so the game stops asking until the next launch.
let serverMissing = false;
let running: Promise<void> | null = null;
let timer: number | undefined;

interface SaveReply {
  clubId: string;
  // Invite rewards waiting to be claimed (src/online/invites.ts).
  rewards?: number;
}

const rewardListeners: (() => void)[] = [];
// Told when the server says an invite reward is waiting.
export const onRewards = (listener: () => void): void => {
  rewardListeners.push(listener);
};

const uploadSlot = async (account: Credentials, slot: number, keepalive: boolean, again = true): Promise<'done' | 'retry' | 'stop'> => {
  const s = slotState(slot);
  if (s.deleted) {
    const result = await request<null>('DELETE', `/api/clubs/${slot}`, { credentials: account, keepalive });
    if (!result.ok) return result.status === 401 ? 'stop' : 'retry';
    setSlot(slot, { clubId: null, changed: slotState(slot).changed, deleted: false });
  }
  const current = slotState(slot);
  if (!current.changed) return 'done';
  const saved = listSlots()[slot - 1];
  if (!saved) {
    setSlot(slot, { ...current, changed: false });
    return 'done';
  }
  const body = { clubId: current.clubId, lastPlayed: saved.lastPlayed, progress: saved.progress };
  const result = await request<SaveReply>('PUT', `/api/clubs/${slot}`, { credentials: account, body, keepalive });
  if (result.ok) {
    // Another save may have landed while this one was in flight; it stays marked as changed.
    const after = listSlots()[slot - 1];
    setSlot(slot, { clubId: result.data.clubId, changed: after?.lastPlayed !== saved.lastPlayed, deleted: false });
    if ((result.data.rewards ?? 0) > 0) rewardListeners.forEach((listener) => listener());
    return 'done';
  }
  if (result.status === 401) return 'stop';
  // The server's club for this slot is a different one (a new game was started over this slot, or the
  // slot was replaced elsewhere): send it again as a new club.
  if (result.code === 'conflict') {
    setSlot(slot, { ...current, clubId: null });
    return again ? uploadSlot(account, slot, keepalive, false) : 'retry';
  }
  // The server holds a newer save for this club; keep the local one as it is.
  if (result.code === 'stale') setSlot(slot, { ...current, changed: false });
  if (result.code === 'no_database' || result.code === 'no_server') serverMissing = true;
  return 'retry';
};

const flushNow = async (keepalive: boolean): Promise<void> => {
  if (serverMissing || !navigator.onLine) return;
  const pending = Array.from({ length: SLOT_COUNT }, (_, i) => i + 1).filter((n) => slotState(n).changed || slotState(n).deleted);
  if (pending.length === 0) return;
  const account = await ensureAccount();
  if (!account) return;
  for (const slot of pending) {
    const outcome = await uploadSlot(account, slot, keepalive);
    if (outcome === 'stop') {
      // The server does not know this account any more: start a new one and upload every slot to it.
      forgetAccount();
      state = Object.fromEntries(listSlots().map((saved, i) => [i + 1, { ...blank(), changed: saved !== null }]));
      writeState();
      return;
    }
    if (serverMissing) return;
  }
};

export const flush = (keepalive = false): Promise<void> => {
  window.clearTimeout(timer);
  running ??= flushNow(keepalive)
    .catch((error: unknown) => console.warn('Sync with the server failed; the save is safe on this phone.', error))
    .finally(() => {
      running = null;
    });
  return running;
};

const later = (): void => {
  window.clearTimeout(timer);
  timer = window.setTimeout(() => void flush(), QUIET_MS);
};

// Starts syncing: listens for saves, for the game being put away and for the phone coming back online.
export const startSync = (): void => {
  onSlotChange((slot, kind) => {
    const s = slotState(slot);
    setSlot(slot, kind === 'write' ? { ...s, changed: true } : { clubId: s.clubId, changed: false, deleted: s.clubId !== null });
    later();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void flush(true);
  });
  window.addEventListener('online', () => {
    serverMissing = false;
    void flush();
  });
  // Makes the guest account on first launch, and sends anything left over from last time.
  window.setTimeout(() => {
    void ensureAccount().then(() => flush());
  }, 3_000);
};

export interface ServerClub {
  clubId: string;
  slot: number;
  lastPlayed: string;
  progress: unknown;
}

// Switches this phone to another account (after an email sign-in): its clubs go into their slots, replacing
// what was there, and this phone's clubs in the other slots upload to it as new clubs.
export const adoptAccount = (account: Credentials, clubs: readonly ServerClub[]): void => {
  writeAccount(account);
  const restored = new Map<number, string>();
  clubs.forEach((club) => {
    if (restoreSlot(club.slot, club.progress, club.lastPlayed)) restored.set(club.slot, club.clubId);
  });
  const saved = listSlots();
  state = Object.fromEntries(
    Array.from({ length: SLOT_COUNT }, (_, i) => {
      const clubId = restored.get(i + 1) ?? null;
      const entry: SlotSync = { clubId, changed: clubId === null && saved[i] !== null, deleted: false };
      return [i + 1, entry];
    }),
  );
  writeState();
  void flush();
};
