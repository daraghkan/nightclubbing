// The shared street: your friends' clubs, and the hottest neighbours. Visit one to see its club, and leave
// a tip once a day: the club gets $100 and +1 credibility, and you get $50 for the night out (limits in
// functions/_lib/street.ts). Nothing a visitor does can hurt a club.

import { currentSlot, readSave } from '../storage';
import type { Progress } from '../storage';
import { request } from './api';
import { ensureAccount, readAccount } from './identity';
import { inviteLink } from './invites';
import { clubIdFor } from './sync';

interface StreetClub {
  clubId: string;
  name: string;
  heat: number;
  tier: number;
  nights: number;
  visited: boolean;
  friend: boolean;
}

export interface VisitedClub {
  clubId: string;
  name: string;
  heat: number;
  tier: number;
  nights: number;
  visited: boolean;
  // The club as a save, for drawing its scene: its look only, with no owner name or cash.
  progress: Progress;
  note: string;
}

type StreetState = { clubs: readonly StreetClub[] | null; note: string; busy: boolean };

let street: StreetState | null = null;

export const streetOpen = (): boolean => street !== null;

const TIERS = ['Bar', 'Club', 'Superclub', 'Festival stage'];

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const inviteCode = (): string | null => {
  const match = /invite=([a-z0-9]{8})/.exec(inviteLink());
  return match?.[1] ?? null;
};

const ERRORS: Readonly<Record<string, string>> = {
  not_found: 'No club has that code. Check it and try again.',
  bad_request: 'A code is 8 letters and numbers.',
  rate_limited: 'That is enough friends added for today.',
  conflict: 'Your street is full.',
};
const errorText = (code: string): string => ERRORS[code] ?? 'The street needs the internet. Check you are online and try again.';

const row = (c: StreetClub): string => `
  <li class="board-row street-row">
    <span class="street-tag${c.friend ? ' friend' : ''}">${c.friend ? 'Friend' : 'Near'}</span>
    <div class="board-name"><b>${escapeHtml(c.name)}</b><small>${escapeHtml(TIERS[c.tier] ?? 'Bar')}, ${c.nights} ${c.nights === 1 ? 'night' : 'nights'}, heat ${c.heat}</small></div>
    <button class="btn secondary small" data-action="street-visit" data-club="${escapeHtml(c.clubId)}">${c.visited ? 'Visit again' : 'Visit'}</button>
  </li>`;

export const renderStreet = (): string => {
  if (!street) return '';
  const code = inviteCode();
  const list =
    street.clubs === null
      ? `<p class="hint">${street.busy ? 'Walking down the street...' : ''}</p>`
      : street.clubs.length === 0
        ? '<p class="hint">No clubs here yet. Share your free entry pass, or add a friend by their code.</p>'
        : `<ol class="board-list">${street.clubs.map(row).join('')}</ol>`;
  return `
    <div class="board-overlay" role="dialog" aria-modal="true" aria-labelledby="street-title">
      <div class="window board street">
        <div class="shop-head">
          <h2 id="street-title">Your street</h2>
          <button class="btn ghost small done" data-action="street-close">Close</button>
        </div>
        <p class="hint">Friends' clubs, then the hottest nearby. Visit one and leave a tip once a day: they get $100 and +1 credibility, you get $50.</p>
        ${list}
        <div class="street-add">
          <div class="name-fields"><label><span>Add a friend by code</span><input id="street-code" maxlength="8" autocomplete="off" autocapitalize="none" spellcheck="false" /></label></div>
          <button class="btn secondary small" data-action="street-add">Add</button>
        </div>
        ${code ? `<p class="hint">Your code: <b class="street-code">${code}</b></p>` : ''}
        <p class="hint" aria-live="polite">${escapeHtml(street.note)}</p>
      </div>
    </div>`;
};

const loadStreet = async (): Promise<void> => {
  const account = await ensureAccount();
  if (!street) return;
  if (!account) {
    street = { ...street, busy: false, note: errorText('offline') };
    return;
  }
  const result = await request<{ clubs: StreetClub[] }>('GET', '/api/street', { credentials: account });
  if (!street) return;
  street = result.ok ? { clubs: result.data.clubs, busy: false, note: street.note } : { ...street, busy: false, note: errorText(result.code) };
};

interface VisitReply {
  clubId: string;
  name: string;
  heat: number;
  tier: number;
  nights: number;
  visited: boolean;
  view: Record<string, unknown>;
}

export type StreetOutcome = { to: 'stay' } | { to: 'visit'; club: VisitedClub } | { to: 'street' } | { to: 'cash'; amount: number; club: VisitedClub };

// Handles the street's buttons, and the visit screen's.
export const handleStreet = async (action: string, target: HTMLElement, root: HTMLElement, visiting: VisitedClub | null): Promise<StreetOutcome> => {
  switch (action) {
    case 'street-open':
      street = { clubs: null, note: '', busy: true };
      await loadStreet();
      return { to: 'stay' };
    case 'street-close':
      street = null;
      return { to: 'stay' };
    case 'street-add': {
      if (!street) return { to: 'stay' };
      const code = root.querySelector<HTMLInputElement>('#street-code')?.value.trim().toLowerCase() ?? '';
      const account = readAccount();
      if (!account) return { to: 'stay' };
      const result = await request<{ added: boolean }>('POST', '/api/friends', { credentials: account, body: { code } });
      if (!street) return { to: 'stay' };
      street = { ...street, note: result.ok ? 'Added. Their clubs are on your street now, and yours on theirs.' : errorText(result.code) };
      if (result.ok) await loadStreet();
      return { to: 'stay' };
    }
    case 'street-visit': {
      const clubId = target.dataset.club ?? '';
      const account = readAccount();
      if (!account || !street) return { to: 'stay' };
      street = { ...street, note: 'Heading over...' };
      const result = await request<VisitReply>('GET', `/api/visit/${encodeURIComponent(clubId)}`, { credentials: account });
      if (!result.ok) {
        if (street) street = { ...street, note: errorText(result.code) };
        return { to: 'stay' };
      }
      const r = result.data;
      const progress = readSave({ ...r.view, clubName: r.name, cash: 0, nightsPlayed: r.nights, bestNight: 0, seenHowTo: true });
      if (!progress) {
        if (street) street = { ...street, note: 'Could not open that club.' };
        return { to: 'stay' };
      }
      street = null;
      return { to: 'visit', club: { clubId: r.clubId, name: r.name, heat: r.heat, tier: r.tier, nights: r.nights, visited: r.visited, progress, note: '' } };
    }
    case 'street-tip': {
      const account = readAccount();
      if (!account || !visiting || visiting.visited) return { to: 'stay' };
      const result = await request<{ visitorCash: number; clubTipped: boolean }>('POST', `/api/visit/${encodeURIComponent(visiting.clubId)}/tip`, { credentials: account });
      if (!result.ok) {
        const note = result.code === 'stale' ? 'You have already tipped here today.' : errorText(result.code);
        return { to: 'cash', amount: 0, club: { ...visiting, visited: result.code === 'stale', note } };
      }
      const { visitorCash, clubTipped } = result.data;
      const theirs = clubTipped ? 'They get $100 and +1 credibility' : 'They have had plenty of tips today';
      const yours = visitorCash > 0 ? `, and you get $${visitorCash} for the night out.` : '. You have had your three paid nights out today.';
      return { to: 'cash', amount: visitorCash, club: { ...visiting, visited: true, note: `Tip left. ${theirs}${yours}` } };
    }
    case 'street-back':
      street = { clubs: null, note: '', busy: true };
      await loadStreet();
      return { to: 'street' };
    default:
      return { to: 'stay' };
  }
};

export const renderVisitPanel = (club: VisitedClub): string => `
  <section class="window visit-panel">
    <h2 class="window-title">${escapeHtml(club.name)}</h2>
    <p>${escapeHtml(TIERS[club.tier] ?? 'Bar')}, ${club.nights} ${club.nights === 1 ? 'night' : 'nights'} run, heat ${club.heat}.</p>
    <button class="btn primary" data-action="street-tip"${club.visited ? ' disabled' : ''}>${club.visited ? 'Tipped today' : 'Leave a tip'}</button>
    <p class="hint" aria-live="polite">${escapeHtml(club.note)}</p>
    <button class="btn secondary" data-action="street-back">Back to the street</button>
  </section>`;

// Tips visitors left at the club in play, waiting to be claimed.
export interface Gifts {
  tips: number;
  cash: number;
  credibility: number;
}

let gifts: { clubId: string; totals: Gifts } | null = null;

// Tips for the club in play only; a check made for another slot does not count.
export const waitingGifts = (): Gifts | null =>
  gifts && gifts.totals.tips > 0 && gifts.clubId === clubIdFor(currentSlot()) ? gifts.totals : null;

export const checkGifts = async (): Promise<boolean> => {
  const account = readAccount();
  const club = clubIdFor(currentSlot());
  if (!account || !club) return false;
  const result = await request<Gifts>('GET', `/api/gifts?club=${encodeURIComponent(club)}`, { credentials: account });
  gifts = result.ok ? { clubId: club, totals: result.data } : null;
  return waitingGifts() !== null;
};

// Claims the tips for the club in play. Returns them for the game to add, or null.
export const claimGifts = async (): Promise<Gifts | null> => {
  const account = readAccount();
  const club = clubIdFor(currentSlot());
  gifts = null;
  if (!account || !club) return null;
  const result = await request<Gifts>('POST', '/api/gifts', { credentials: account, body: { clubId: club } });
  return result.ok ? result.data : null;
};

export const renderGifts = (g: Gifts): string => `
  <div class="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="gifts-title">
    <div class="window menu-card">
      <h2 class="window-title" id="gifts-title">Visitors came by</h2>
      <p>${g.tips === 1 ? 'A visitor' : `${g.tips} visitors`} left tips: $${g.cash.toLocaleString('en-AU')} and +${g.credibility} credibility.</p>
      <button class="btn primary" data-action="gifts-claim">Collect</button>
    </div>
  </div>`;
