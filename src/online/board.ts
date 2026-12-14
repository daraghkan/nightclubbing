// The hottest clubs board from the server: real players' clubs, by heat the server checked. Kept in memory
// only, so the board falls back to the made-up rivals when offline. See functions/api/board.ts.

import { currentSlot } from '../storage';
import { request } from './api';
import { clubIdFor, flush } from './sync';

export interface OnlineClub {
  clubId: string;
  name: string;
  heat: number;
  tier: number;
  nights: number;
}

export interface OnlineBoard {
  clubs: readonly OnlineClub[];
  total: number;
  // Your club's place among every club on the server, worked out from the server's heat.
  you: { clubId: string; heat: number; rank: number } | null;
}

// A board this old is not shown; the rivals come back.
const STALE_MS = 10 * 60_000;
// The board is fetched again only after this long.
const REFRESH_MS = 60_000;

let cached: { board: OnlineBoard; at: number; slot: number } | null = null;
let fetching: Promise<boolean> | null = null;

// The board for the slot in play, or null when there is none recent enough.
export const onlineBoard = (): OnlineBoard | null => {
  if (!cached || Date.now() - cached.at > STALE_MS) return null;
  return cached.slot === currentSlot() ? cached.board : { ...cached.board, you: null };
};

// The server's id for the club in play, so the board can leave it out of the other clubs.
export const ownClubId = (): string | null => clubIdFor(currentSlot());

const fetchBoard = async (): Promise<boolean> => {
  // Sends this phone's latest save first, so your own heat on the server is up to date.
  await flush();
  const slot = currentSlot();
  const club = clubIdFor(slot);
  const result = await request<OnlineBoard>('GET', `/api/board${club ? `?club=${encodeURIComponent(club)}` : ''}`);
  if (!result.ok || !Array.isArray(result.data.clubs)) return false;
  cached = { board: result.data, at: Date.now(), slot };
  return true;
};

// Fetches the board if it is due. Resolves true when a new board arrived.
export const refreshBoard = (): Promise<boolean> => {
  if (cached && Date.now() - cached.at < REFRESH_MS && cached.slot === currentSlot()) return Promise.resolve(false);
  fetching ??= fetchBoard()
    .catch((error: unknown) => {
      console.warn('Could not load the online board; showing the rivals.', error);
      return false;
    })
    .finally(() => {
      fetching = null;
    });
  return fetching;
};
