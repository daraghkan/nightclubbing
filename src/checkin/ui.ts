// "Check in at a real club": an optional bonus for visiting real Melbourne nightclubs.
// Runs in its own overlay so the game screens stay untouched. Location is asked for only after the
// player taps "Check in now", read once, matched against the venue list and then thrown away.

import './checkin.css';
import { distanceM, venuesNear } from '../venues/nearby';
import type { NearbyVenue, Venue } from '../venues/nearby';
import {
  CLOSE_HOUR,
  OPEN_HOUR,
  STAY_MINUTES,
  TOO_ROUGH_M,
  clockLabel,
  inClubHours,
  matchRadius,
  nightLabel,
  stampsFrom,
  tonightAt,
  verdictFor,
} from './rules';
import type { Verdict } from './rules';
import { loadCheckIns, saveCheckIns } from './store';
import type { CheckInState } from './store';

export interface CheckInDeps {
  readonly tester: boolean;
  readonly addCredibility: (amount: number) => void;
}

type View =
  | { readonly kind: 'intro' }
  | { readonly kind: 'hub'; readonly note?: string }
  | { readonly kind: 'locating' }
  | { readonly kind: 'pick'; readonly matches: readonly NearbyVenue[]; readonly at: number }
  | { readonly kind: 'result'; readonly venue: Venue; readonly verdict: Verdict }
  | { readonly kind: 'none'; readonly nearest: NearbyVenue | null }
  | { readonly kind: 'error'; readonly message: string }
  | { readonly kind: 'stamps' };

const VENUES_URL = `${import.meta.env.BASE_URL}data/venues/melbourne.json`;
const MINUTE_MS = 60_000;

let deps: CheckInDeps = { tester: false, addCredibility: () => undefined };
let state: CheckInState = loadCheckIns();
let view: View = { kind: 'intro' };
let venues: readonly Venue[] | null = null;
let venuesPromise: Promise<readonly Venue[]> | null = null;
// Tester clock: how far the pretend time is from real time. Only used while tester mode is on.
let testerOffsetMs = 0;
let root: HTMLDivElement | null = null;

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const now = (): number => Date.now() + (deps.tester ? testerOffsetMs : 0);

const hourLabel = (hour: number): string => `${hour % 12 === 0 ? 12 : hour % 12} ${hour >= 12 ? 'pm' : 'am'}`;
const HOURS_TEXT = `${hourLabel(OPEN_HOUR)} and ${hourLabel(CLOSE_HOUR)} Melbourne time`;

const isVenue = (value: unknown): value is Venue => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && typeof v.name === 'string' && typeof v.lat === 'number' && typeof v.lon === 'number';
};

class VenueLoadError extends Error {}

// The venue file is fetched only once the player uses check-in.
const loadVenues = (): Promise<readonly Venue[]> => {
  venuesPromise ??= fetch(VENUES_URL)
    .then(async (response) => {
      if (!response.ok) throw new VenueLoadError(`Venue list returned ${response.status}`);
      const body: unknown = await response.json();
      if (!Array.isArray(body)) throw new VenueLoadError('Venue list is not an array');
      venues = body.filter(isVenue);
      return venues;
    })
    .catch((error: unknown) => {
      venuesPromise = null;
      throw error;
    });
  return venuesPromise;
};

const venueName = (id: string): string => venues?.find((v) => v.id === id)?.name ?? 'A club no longer on the list';

const credit = (): string =>
  '<p class="checkin-credit">Venue data <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></p>';

const card = (title: string, body: string, closeLabel = 'Close'): string => `
  <div class="howto checkin" role="dialog" aria-modal="true" aria-labelledby="checkin-title">
    <div class="howto-card checkin-card">
      <button class="howto-skip" data-checkin="close">${closeLabel}</button>
      <h2 id="checkin-title">${title}</h2>
      ${body}
    </div>
  </div>`;

const renderIntro = (): string =>
  card(
    'Check in at a real club',
    `<p>Out at a real Melbourne nightclub? Check in to earn credibility for your club and collect a stamp for each venue you visit.</p>
    <ul class="checkin-points">
      <li>Works between ${HOURS_TEXT}, once per venue each night.</li>
      <li>Check in again after ${STAY_MINUTES} minutes at the same venue for a bigger bonus.</li>
      <li>Your phone's location is checked once, when you tap "Check in now". It is never saved or sent anywhere. The game keeps only which venue you checked in at and when.</li>
      <li>The venue list loads only when you check in.</li>
      <li>Optional. Playing without it loses nothing but the bonus.</li>
    </ul>
    <p><b>This is for people aged 18 or over.</b></p>
    <button class="btn primary" data-checkin="confirm">I am 18 or over, turn it on</button>
    <button class="btn ghost small" data-checkin="close">Not now</button>
    ${credit()}`,
    'Skip',
  );

const testerPanel = (): string => {
  if (!deps.tester) return '';
  const options =
    venues === null
      ? '<option value="">Loading venues...</option>'
      : venues.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.name)}</option>`).join('');
  return `
    <div class="checkin-tester">
      <b>Tester tools</b>
      <p class="tester-note">Pretend clock: ${escapeHtml(clockLabel(now()))}${testerOffsetMs === 0 ? ' (real time)' : ''}</p>
      <div class="tester-quick">
        <button class="btn secondary" data-checkin="tester-11pm">11 pm tonight</button>
        <button class="btn secondary" data-checkin="tester-plus20">+20 min</button>
        <button class="btn secondary" data-checkin="tester-real">Real time</button>
      </div>
      <label class="tester-field"><span>Pretend to be at</span><select id="checkin-pretend">${options}</select></label>
      <button class="btn secondary" data-checkin="tester-pretend" ${venues === null ? 'disabled' : ''}>Check in there</button>
    </div>`;
};

const renderHub = (note: string | undefined): string => {
  const open = inClubHours(now());
  const count = stampsFrom(state.checkIns).length;
  return card(
    'Check in at a real club',
    `${note ? `<p class="checkin-note">${escapeHtml(note)}</p>` : ''}
    <p>${open ? 'Clubs are open. At a real club? Check in now.' : `Check-ins open between ${HOURS_TEXT}.`}</p>
    <button class="btn primary" data-checkin="locate" ${open ? '' : 'disabled'}>Check in now</button>
    <button class="btn secondary" data-checkin="stamps">My stamps (${count})</button>
    ${testerPanel()}
    <button class="btn ghost small" data-checkin="disable">Turn off check-ins</button>
    ${credit()}`,
  );
};

const renderPick = (matches: readonly NearbyVenue[]): string =>
  card(
    'Which club are you at?',
    `<p>More than one club is close by. Pick the one you are in.</p>
    <div class="checkin-picks">${matches
      .map(
        (v, i) =>
          `<button class="btn secondary" data-checkin="pick" data-index="${i}">${escapeHtml(v.name)} <small>about ${Math.round(v.distanceM)} m</small></button>`,
      )
      .join('')}</div>
    ${credit()}`,
  );

const verdictText = (verdict: Verdict): string => {
  switch (verdict.kind) {
    case 'first':
      return `<p class="checkin-reward">Credibility +${verdict.reward}</p><p>Stamp collected. Still here in ${STAY_MINUTES} minutes? Check in again for a bigger bonus.</p>`;
    case 'stay':
      return `<p class="checkin-reward">Credibility +${verdict.reward}</p><p>You stayed. That is the full bonus for this venue tonight.</p>`;
    case 'wait':
      return `<p>You have already checked in here tonight. The stay bonus opens in ${verdict.minutesLeft} minute${verdict.minutesLeft === 1 ? '' : 's'}.</p>`;
    case 'done':
      return '<p>You have both check-ins for this venue tonight. Try another club, or come back another night.</p>';
  }
};

const renderResult = (venue: Venue, verdict: Verdict): string =>
  card(
    verdict.kind === 'first' || verdict.kind === 'stay' ? `Checked in at ${escapeHtml(venue.name)}` : escapeHtml(venue.name),
    `${venue.suburb ? `<p class="checkin-note">${escapeHtml(venue.suburb)}</p>` : ''}
    ${verdictText(verdict)}
    <button class="btn primary" data-checkin="close">Back to the club</button>
    <button class="btn secondary" data-checkin="stamps">My stamps</button>
    ${credit()}`,
  );

const renderNone = (nearest: NearbyVenue | null): string =>
  card(
    'No club here',
    `<p>There is no club from our list where you are.${
      nearest
        ? ` The closest is ${escapeHtml(nearest.name)}, about ${nearest.distanceM >= 1000 ? `${(nearest.distanceM / 1000).toFixed(1)} km` : `${Math.round(nearest.distanceM)} m`} away.`
        : ''
    }</p>
    <p>The list covers Greater Melbourne only, for now.</p>
    <button class="btn secondary" data-checkin="hub">Back</button>
    ${credit()}`,
  );

const renderStamps = (): string => {
  const stamps = stampsFrom(state.checkIns);
  const list =
    stamps.length === 0
      ? '<p>No stamps yet. Check in at a real club between ' + HOURS_TEXT + ' to collect one.</p>'
      : venues === null
        ? '<p>Loading venues...</p>'
        : `<ul class="highlights checkin-stamps">${stamps
            .map(
              (s) =>
                `<li><div><b>${escapeHtml(venueName(s.venueId))}</b><p>${s.nights.map(nightLabel).join(', ')}${s.stays > 0 ? ` · stayed ${s.stays === 1 ? 'once' : `${s.stays} times`}` : ''}</p></div></li>`,
            )
            .join('')}</ul>`;
  return card(
    'My stamps',
    `<p>${stamps.length} venue${stamps.length === 1 ? '' : 's'} visited.</p>
    ${list}
    <button class="btn secondary" data-checkin="hub">Back</button>
    ${credit()}`,
  );
};

const viewHtml = (): string => {
  switch (view.kind) {
    case 'intro':
      return renderIntro();
    case 'hub':
      return renderHub(view.note);
    case 'locating':
      return card('Finding you', '<p>Checking your location once...</p>');
    case 'pick':
      return renderPick(view.matches);
    case 'result':
      return renderResult(view.venue, view.verdict);
    case 'none':
      return renderNone(view.nearest);
    case 'error':
      return card(
        'Could not check in',
        `<p>${escapeHtml(view.message)}</p><button class="btn secondary" data-checkin="hub">Back</button>${credit()}`,
      );
    case 'stamps':
      return renderStamps();
  }
};

const draw = (): void => {
  if (root) root.innerHTML = viewHtml();
};

const show = (next: View): void => {
  view = next;
  draw();
};

const complete = (venue: Venue, at: number): void => {
  const verdict = verdictFor(state.checkIns, venue.id, at);
  if (verdict.kind === 'first' || verdict.kind === 'stay') {
    state = { ...state, checkIns: [...state.checkIns, { venueId: venue.id, at }] };
    saveCheckIns(state);
    deps.addCredibility(verdict.reward);
  }
  show({ kind: 'result', venue, verdict });
};

// Matches a position against the venue list. The position is used here and not kept.
const matchPosition = (list: readonly Venue[], lat: number, lon: number, accuracyM: number, at: number): void => {
  if (accuracyM > TOO_ROUGH_M) {
    show({
      kind: 'error',
      message: `Your location is only accurate to about ${Math.round(accuracyM)} m, too rough to tell which club you are in. Step outside or turn on precise location, then try again.`,
    });
    return;
  }
  const matches = venuesNear(list, lat, lon, matchRadius(accuracyM));
  const only = matches[0];
  if (matches.length === 1 && only) {
    complete(only, at);
    return;
  }
  if (matches.length > 1) {
    show({ kind: 'pick', matches, at });
    return;
  }
  const nearest =
    list
      .map((v) => ({ ...v, distanceM: distanceM(lat, lon, v.lat, v.lon) }))
      .sort((a, b) => a.distanceM - b.distanceM)[0] ?? null;
  show({ kind: 'none', nearest });
};

const positionErrorText = (error: GeolocationPositionError): string => {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location is blocked for this page. To check in, allow location for this site in your browser settings, then try again.';
    case error.POSITION_UNAVAILABLE:
      return 'Your phone could not work out where you are. Turn on location services or step outside, then try again.';
    case error.TIMEOUT:
      return 'Finding your location took too long. Try again.';
    default:
      return 'Your location could not be read. Try again.';
  }
};

const locate = (): void => {
  const at = now();
  if (!inClubHours(at)) {
    show({ kind: 'hub', note: `Check-ins open between ${HOURS_TEXT}.` });
    return;
  }
  if (!window.isSecureContext || !('geolocation' in navigator)) {
    show({ kind: 'error', message: 'This browser cannot share location here. Check-ins need the game\'s secure (https) link.' });
    return;
  }
  const list = loadVenues();
  show({ kind: 'locating' });
  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude, accuracy } = position.coords;
      list
        .then((loaded) => matchPosition(loaded, latitude, longitude, accuracy, at))
        .catch((error: unknown) => {
          console.warn('Could not load the venue list.', error);
          show({ kind: 'error', message: 'The club list did not load. Check your connection and try again.' });
        });
    },
    (error) => show({ kind: 'error', message: positionErrorText(error) }),
    { enableHighAccuracy: true, maximumAge: 0, timeout: 20_000 },
  );
};

// Tester only: skips location and checks in at the chosen venue, under the same time and night rules.
const pretend = (): void => {
  const select = root?.querySelector<HTMLSelectElement>('#checkin-pretend');
  const venue = venues?.find((v) => v.id === select?.value);
  if (!venue) return;
  const at = now();
  if (!inClubHours(at)) {
    show({ kind: 'hub', note: `Check-ins open between ${HOURS_TEXT}. Use the pretend clock to test outside those hours.` });
    return;
  }
  matchPosition(venues ?? [], venue.lat, venue.lon, 10, at);
};

const ensureVenues = (): void => {
  if (venues !== null) return;
  loadVenues()
    .then(draw)
    .catch((error: unknown) => {
      console.warn('Could not load the venue list.', error);
      if (view.kind === 'stamps' || view.kind === 'hub') show({ kind: 'error', message: 'The club list did not load. Check your connection and try again.' });
    });
};

const close = (): void => {
  if (root) root.innerHTML = '';
};

const handle = (action: string, target: HTMLElement): void => {
  switch (action) {
    case 'close':
      close();
      return;
    case 'confirm':
      state = { ...state, enabled: true };
      saveCheckIns(state);
      show({ kind: 'hub' });
      if (deps.tester) ensureVenues();
      return;
    case 'disable':
      state = { ...state, enabled: false };
      saveCheckIns(state);
      close();
      return;
    case 'hub':
      show({ kind: 'hub' });
      return;
    case 'locate':
      locate();
      return;
    case 'stamps':
      show({ kind: 'stamps' });
      ensureVenues();
      return;
    case 'pick': {
      if (view.kind !== 'pick') return;
      const venue = view.matches[Number(target.dataset.index)];
      if (venue) complete(venue, view.at);
      return;
    }
    case 'tester-11pm':
      testerOffsetMs = tonightAt(Date.now(), 23) - Date.now();
      draw();
      return;
    case 'tester-plus20':
      testerOffsetMs += STAY_MINUTES * MINUTE_MS;
      draw();
      return;
    case 'tester-real':
      testerOffsetMs = 0;
      draw();
      return;
    case 'tester-pretend':
      pretend();
      return;
    default:
      return;
  }
};

export const openCheckIn = (next: CheckInDeps): void => {
  deps = next;
  state = loadCheckIns();
  if (!root) {
    root = document.createElement('div');
    root.id = 'checkin-root';
    root.addEventListener('click', (event) => {
      const target = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-checkin]');
      const action = target?.dataset.checkin;
      if (target && action) handle(action, target);
    });
    document.body.append(root);
  }
  show(state.enabled ? { kind: 'hub' } : { kind: 'intro' });
  if (state.enabled && deps.tester) ensureVenues();
};
