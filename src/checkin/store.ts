// Saved check-in state. Only the venue id and the time of each check-in are kept, never a position.

import type { CheckIn } from './rules';

export interface CheckInState {
  readonly enabled: boolean;
  readonly checkIns: readonly CheckIn[];
}

const KEY = 'nightclubbing:checkins:v1';

const emptyState = (): CheckInState => ({ enabled: false, checkIns: [] });

const isCheckIn = (value: unknown): value is CheckIn => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.venueId === 'string' && typeof v.at === 'number' && Number.isFinite(v.at);
};

export const loadCheckIns = (): CheckInState => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return emptyState();
    const v = JSON.parse(raw) as unknown;
    if (typeof v !== 'object' || v === null) return emptyState();
    const { enabled, checkIns } = v as { enabled?: unknown; checkIns?: unknown };
    return {
      enabled: enabled === true,
      checkIns: Array.isArray(checkIns) ? checkIns.filter(isCheckIn).map((c) => ({ venueId: c.venueId, at: c.at })) : [],
    };
  } catch (error: unknown) {
    console.warn('Could not load check-ins; starting with none.', error);
    return emptyState();
  }
};

export const saveCheckIns = (state: CheckInState): void => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch (error: unknown) {
    console.warn('Could not save check-ins; they will last until this tab closes.', error);
  }
};
