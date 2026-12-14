// Rules for the real-world check-in bonus: club hours, nights, match radius and rewards.
// All times are Melbourne time, whatever the phone's own time zone is.

export const TIME_ZONE = 'Australia/Melbourne';
export const OPEN_HOUR = 21;
export const CLOSE_HOUR = 5;

// A venue matches within 75 m, plus the phone's reported accuracy up to another 75 m.
export const BASE_RADIUS_M = 75;
export const MAX_ACCURACY_ALLOWANCE_M = 75;
// Fixes rougher than this are refused rather than matched.
export const TOO_ROUGH_M = 300;

export const STAY_MINUTES = 20;
export const FIRST_REWARD = 3;
export const STAY_REWARD = 6;

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;

export interface CheckIn {
  readonly venueId: string;
  readonly at: number;
}

export type Verdict =
  | { readonly kind: 'first'; readonly reward: number }
  | { readonly kind: 'stay'; readonly reward: number }
  | { readonly kind: 'wait'; readonly minutesLeft: number }
  | { readonly kind: 'done' };

interface WallClock {
  readonly year: number;
  readonly month: number;
  readonly day: number;
  readonly hour: number;
  readonly minute: number;
}

const clockFormat = new Intl.DateTimeFormat('en-AU', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const wallClock = (at: number): WallClock => {
  const parts = clockFormat.formatToParts(new Date(at));
  const part = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: part('year'), month: part('month'), day: part('day'), hour: part('hour') % 24, minute: part('minute') };
};

export const inClubHours = (at: number): boolean => {
  const { hour } = wallClock(at);
  return hour >= OPEN_HOUR || hour < CLOSE_HOUR;
};

// A night runs from evening to 5 am, so it is named after the date it started on.
export const nightKey = (at: number): string => {
  const { year, month, day } = wallClock(at - CLOSE_HOUR * HOUR_MS);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};

export const nightLabel = (key: string): string => {
  const [year, month, day] = key.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
  return date.toLocaleDateString('en-AU', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

export const clockLabel = (at: number): string =>
  new Date(at).toLocaleString('en-AU', { timeZone: TIME_ZONE, weekday: 'short', hour: 'numeric', minute: '2-digit' });

// The instant when Melbourne's clock shows the given hour on the evening that starts the current night.
export const tonightAt = (now: number, hour: number): number => {
  const [year, month, day] = nightKey(now).split('-').map(Number);
  const asUtc = Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, hour);
  const shown = wallClock(asUtc);
  const offset = Date.UTC(shown.year, shown.month - 1, shown.day, shown.hour, shown.minute) - asUtc;
  return asUtc - offset;
};

export const matchRadius = (accuracyM: number): number =>
  BASE_RADIUS_M + Math.min(Math.max(accuracyM, 0), MAX_ACCURACY_ALLOWANCE_M);

export const verdictFor = (history: readonly CheckIn[], venueId: string, at: number): Verdict => {
  const night = nightKey(at);
  const tonight = history.filter((c) => c.venueId === venueId && nightKey(c.at) === night).sort((a, b) => a.at - b.at);
  const first = tonight[0];
  if (first === undefined) return { kind: 'first', reward: FIRST_REWARD };
  if (tonight.length >= 2) return { kind: 'done' };
  const waited = at - first.at;
  if (waited >= STAY_MINUTES * MINUTE_MS) return { kind: 'stay', reward: STAY_REWARD };
  return { kind: 'wait', minutesLeft: Math.max(1, Math.ceil((STAY_MINUTES * MINUTE_MS - waited) / MINUTE_MS)) };
};

export interface Stamp {
  readonly venueId: string;
  readonly nights: readonly string[];
  readonly stays: number;
  readonly lastAt: number;
}

// One stamp per venue, listing the nights it was visited, most recent venue first.
export const stampsFrom = (history: readonly CheckIn[]): Stamp[] => {
  const byVenue = new Map<string, CheckIn[]>();
  history.forEach((c) => byVenue.set(c.venueId, [...(byVenue.get(c.venueId) ?? []), c]));
  return [...byVenue.entries()]
    .map(([venueId, list]) => {
      const nights = [...new Set(list.map((c) => nightKey(c.at)))].sort().reverse();
      const stays = nights.filter((n) => list.filter((c) => nightKey(c.at) === n).length >= 2).length;
      return { venueId, nights, stays, lastAt: Math.max(...list.map((c) => c.at)) };
    })
    .sort((a, b) => b.lastAt - a.lastAt);
};
