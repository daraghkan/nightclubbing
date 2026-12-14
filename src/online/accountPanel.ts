// The Account window: optional email-link sign-in, so a guest account's clubs can move to another phone.
// There are no passwords. Opening a sign-in link (?sign-in=<token>) finishes it, on any phone.

import { listSlots } from '../storage';
import { request } from './api';
import type { Credentials } from './api';
import { ensureAccount, readAccount } from './identity';
import { forgetInviteCode, startInvites } from './invites';
import { adoptAccount } from './sync';
import type { ServerClub } from './sync';

type Panel =
  | { view: 'main'; email: string | null; draft: string; online: boolean; note: string; devLink: string | null; busy: boolean }
  | { view: 'switch'; account: Credentials; email: string; clubs: readonly ServerClub[] }
  | { view: 'message'; title: string; text: string };

let panel: Panel | null = null;

export const accountPanelOpen = (): boolean => panel !== null;

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const ERRORS: Readonly<Record<string, string>> = {
  email_unavailable: 'Email sign-in is not switched on yet. Your clubs are still backed up on this phone’s guest account.',
  rate_limited: 'Too many links asked for. Try again in an hour.',
  bad_request: 'That email address does not look right.',
  invalid_link: 'That sign-in link has expired or was already used. Ask for a new one.',
};
const errorText = (code: string): string => ERRORS[code] ?? 'Could not reach the server. Check you are online and try again.';

const clubName = (club: ServerClub): string => {
  const p = club.progress;
  return typeof p === 'object' && p !== null && typeof (p as Record<string, unknown>).clubName === 'string'
    ? ((p as Record<string, unknown>).clubName as string)
    : `Slot ${club.slot}`;
};

const renderMain = (p: Extract<Panel, { view: 'main' }>): string => {
  const status = !p.online
    ? 'You are offline, or the server is not set up. Your clubs are saved on this phone.'
    : p.email
      ? `Signed in as <b>${escapeHtml(p.email)}</b>. Open a sign-in link on another phone to play your clubs there.`
      : 'Guest account: your clubs are backed up online, tied to this phone. Add an email to play them on another phone too.';
  return `
    <p>${status}</p>
    ${
      p.online
        ? `<div class="name-fields">
            <label><span>Email</span><input id="account-email" type="email" inputmode="email" autocomplete="email" maxlength="254" value="${escapeHtml(p.draft || (p.email ?? ''))}" /></label>
          </div>
          <button class="btn primary" data-action="account-send"${p.busy ? ' disabled' : ''}>Send sign-in link</button>
          <p class="hint">No password. Your email is used only to send sign-in links, and no one else sees it. <a href="/privacy.html">Privacy</a></p>`
        : ''
    }
    ${p.note ? `<p class="hint" aria-live="polite">${escapeHtml(p.note)}</p>` : '<p class="hint" aria-live="polite"></p>'}
    ${p.devLink ? `<p class="hint">Test link (local server only): <a href="${escapeHtml(p.devLink)}">open</a></p>` : ''}
    ${p.online && p.email ? '<button class="btn ghost small" data-action="account-forget">Remove email</button>' : ''}
    <button class="btn secondary" data-action="account-close">Close</button>`;
};

const renderSwitch = (p: Extract<Panel, { view: 'switch' }>): string => {
  const here = listSlots();
  const replaced = p.clubs.filter((c) => here[c.slot - 1] != null).map((c) => `slot ${c.slot}`);
  const names = p.clubs.map((c) => escapeHtml(clubName(c))).join(', ');
  return `
    <p>Signing in as <b>${escapeHtml(p.email)}</b> brings ${p.clubs.length === 1 ? 'this club' : 'these clubs'} to this phone: ${names || 'none yet'}.</p>
    ${replaced.length > 0 ? `<p>This phone’s club in ${replaced.join(' and ')} will be replaced. Clubs in other slots stay and join the account.</p>` : '<p>This phone’s clubs stay and join the account.</p>'}
    <div class="row">
      <button class="btn secondary" data-action="account-close">Not now</button>
      <button class="btn secondary confirm-yes" data-action="account-switch">Sign in</button>
    </div>`;
};

export const renderAccountPanel = (): string => {
  if (!panel) return '';
  const body =
    panel.view === 'main'
      ? renderMain(panel)
      : panel.view === 'switch'
        ? renderSwitch(panel)
        : `<p>${escapeHtml(panel.text)}</p><button class="btn primary" data-action="account-close">OK</button>`;
  const title = panel.view === 'message' ? panel.title : panel.view === 'switch' ? 'Sign in on this phone?' : 'Your account';
  return `
    <div class="menu-overlay" role="dialog" aria-modal="true" aria-labelledby="account-title">
      <div class="window menu-card account-card">
        <h2 class="window-title" id="account-title">${escapeHtml(title)}</h2>
        ${body}
      </div>
    </div>`;
};

// Opens the window, then fills in the account's email once the server answers.
export const openAccountPanel = async (): Promise<void> => {
  panel = { view: 'main', email: null, draft: '', online: readAccount() !== null, note: '', devLink: null, busy: false };
  const account = await ensureAccount();
  if (!account) {
    if (panel?.view === 'main') panel = { ...panel, online: false };
    return;
  }
  const result = await request<{ email: string | null }>('GET', '/api/account', { credentials: account });
  if (panel?.view !== 'main') return;
  panel = result.ok ? { ...panel, online: true, email: result.data.email } : { ...panel, online: false };
};

// Handles the window's buttons. Resolves 'reload' when this phone's saves changed.
export const handleAccount = async (action: string, root: HTMLElement): Promise<'stay' | 'reload'> => {
  const account = readAccount();
  switch (action) {
    case 'account-open':
      await openAccountPanel();
      return 'stay';
    case 'account-close':
      panel = null;
      return 'stay';
    case 'account-send': {
      if (panel?.view !== 'main' || !account) return 'stay';
      const email = root.querySelector<HTMLInputElement>('#account-email')?.value.trim() ?? '';
      panel = { ...panel, draft: email, busy: true, note: 'Sending...' };
      const result = await request<{ sent: boolean; devLink?: string }>('POST', '/api/sign-in/email', { credentials: account, body: { email } });
      if (panel?.view !== 'main') return 'stay';
      panel = result.ok
        ? { ...panel, busy: false, note: `Link sent to ${email}. Open it on the phone you want your clubs on. It works once, for 30 minutes.`, devLink: result.data.devLink ?? null }
        : { ...panel, busy: false, note: errorText(result.code) };
      return 'stay';
    }
    case 'account-forget': {
      if (panel?.view !== 'main' || !account) return 'stay';
      const result = await request<{ email: null }>('DELETE', '/api/sign-in/email', { credentials: account });
      if (panel?.view !== 'main') return 'stay';
      panel = result.ok ? { ...panel, email: null, note: 'Email removed. Your clubs stay on this phone’s guest account.' } : { ...panel, note: errorText(result.code) };
      return 'stay';
    }
    case 'account-switch': {
      if (panel?.view !== 'switch') return 'stay';
      // A guest account with no email can never be reached again once this phone leaves it, so its clubs come
      // off the board and the street. This phone's clubs that are not replaced move to the new account.
      const old = readAccount();
      if (old && old.accountId !== panel.account.accountId) {
        const me = await request<{ email: string | null }>('GET', '/api/account', { credentials: old });
        if (me.ok && me.data.email === null) {
          for (const slot of [1, 2, 3]) await request<null>('DELETE', `/api/clubs/${slot}`, { credentials: old });
        }
      }
      if (panel?.view !== 'switch') return 'stay';
      adoptAccount(panel.account, panel.clubs);
      forgetInviteCode();
      void startInvites();
      panel = { view: 'message', title: 'Signed in', text: `This phone now plays the clubs of ${panel.email}.` };
      return 'reload';
    }
    default:
      return 'stay';
  }
};

// Reads ?sign-in=<token> from the address and removes it, so a reload does not use the link twice.
export const takeSignInToken = (): string | null => {
  const url = new URL(window.location.href);
  const token = url.searchParams.get('sign-in');
  if (token === null) return null;
  url.searchParams.delete('sign-in');
  window.history.replaceState(null, '', url.pathname + url.search + url.hash);
  return /^[a-z0-9]{40}$/.test(token) ? token : null;
};

interface VerifyReply {
  email: string;
  switched: boolean;
  accountId?: string;
  secret?: string;
}

// Uses a sign-in link opened on this phone. Shows the result in the window.
export const finishSignIn = async (token: string): Promise<void> => {
  panel = { view: 'message', title: 'Signing in', text: 'Checking your link...' };
  const account = await ensureAccount();
  if (!account) {
    panel = { view: 'message', title: 'Could not sign in', text: errorText('offline') };
    return;
  }
  const result = await request<VerifyReply>('POST', '/api/sign-in/verify', { credentials: account, body: { token } });
  if (!result.ok) {
    panel = { view: 'message', title: 'Could not sign in', text: errorText(result.code) };
    return;
  }
  const reply = result.data;
  if (!reply.switched || !reply.accountId || !reply.secret) {
    panel = { view: 'message', title: 'Email added', text: `Your clubs are now saved to ${reply.email}. Open a new sign-in link on another phone to play them there.` };
    return;
  }
  const next: Credentials = { accountId: reply.accountId, secret: reply.secret };
  const clubs = await request<{ clubs: ServerClub[] }>('GET', '/api/clubs', { credentials: next });
  if (!clubs.ok) {
    panel = { view: 'message', title: 'Could not sign in', text: errorText(clubs.code) };
    return;
  }
  panel = { view: 'switch', account: next, email: reply.email, clubs: clubs.data.clubs };
};
