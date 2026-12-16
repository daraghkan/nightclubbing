// The command menu between nights: a status window beside five commands, as in a 16-bit RPG pause menu.
// Owner, Street and Menu step into a sub-menu in the same window. Markup only; main.ts handles the actions.

import './commandMenu.css';
import { icon } from './ui/icons';

export type MenuSub = 'owner' | 'street' | 'system' | 'rename' | null;

export interface CommandMenuProps {
  clubName: string;
  ownerName: string;
  ownerLevel: string;
  xpLabel: string;
  xpShare: number;
  cash: string;
  credibility: number;
  rentWhen: string;
  rentAmount: string;
  rank: number | null;
  upgradesBadge: number;
  perksOwed: number;
  hasOwner: boolean;
  muted: boolean;
  tester: boolean;
  warning: string;
}

export const isMenuSub = (value: string | undefined): value is Exclude<MenuSub, null> =>
  value === 'owner' || value === 'street' || value === 'system' || value === 'rename';

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

export const countBadge = (n: number, label: string): string =>
  n > 0 ? `<span class="count" aria-label="${n} ${label}">${n}</span>` : '';

const perkDot = (on: boolean): string => (on ? '<span class="cmd-dot" aria-label="A perk to pick"></span>' : '');

const rankHint = (rank: number | null): string => (rank ? `<span class="hint">#${rank}</span>` : '');

const item = (action: string, label: string, extra = '', data = ''): string =>
  `<button class="btn menu-item" data-action="${action}"${data}><span>${label}</span>${extra}</button>`;

export const xpBar = (share: number, label: string): string =>
  `<div class="cmd-xp" role="img" aria-label="${escapeHtml(label)}"><span style="width:round(down, ${Math.round(Math.min(1, Math.max(0, share)) * 100)}%, 2px)"></span></div>`;

const subItems = (sub: Exclude<MenuSub, null>, p: CommandMenuProps): string => {
  switch (sub) {
    case 'owner':
      return [
        item('owner', 'Owner and crew', `<span class="hint">${escapeHtml(p.ownerLevel)}</span>`),
        p.perksOwed > 0 ? item('perk', 'Pick a perk', countBadge(p.perksOwed, 'perks to pick')) : '',
        p.hasOwner ? item('edit-look', 'Your look') : '',
      ].join('');
    case 'street':
      return [
        item('street-open', 'Visit friends'),
        item('board-open', 'Hottest clubs', rankHint(p.rank)),
        item('pass-open', 'Invite a friend: free entry'),
        item('checkin', 'Check in at a real club'),
      ].join('');
    case 'system':
      return [
        item('howto', 'How to play'),
        item('music-mute', p.muted ? 'Music: off' : 'Music: on'),
        item('cmd-sub', 'Rename club', '', ' data-sub="rename"'),
        item('account-open', 'Account'),
        item('menu-title', 'Save and quit to title'),
        p.tester ? item('tester-open', 'Tester tools') : '',
      ].join('');
    case 'rename':
      return `
        <label class="cmd-rename"><span>Club name</span>
          <input class="club-name" id="club-name" maxlength="28" value="${escapeHtml(p.clubName)}" />
        </label>`;
  }
};

const subTitle: Record<Exclude<MenuSub, null>, string> = {
  owner: 'Owner',
  street: 'Street',
  system: 'Menu',
  rename: 'Rename club',
};

const subWindow = (sub: Exclude<MenuSub, null>, p: CommandMenuProps): string => {
  const back = sub === 'rename' ? 'data-action="cmd-sub" data-sub="system">Done' : 'data-action="cmd-back">Back';
  return `
    <div class="cmd-sub">
      <div class="cmd-sub-head"><h2 class="window-title">${subTitle[sub]}</h2><button class="btn ghost small done" ${back}</button></div>
      <div class="menu">${subItems(sub, p)}</div>
    </div>`;
};

const statusWindow = (p: CommandMenuProps): string => `
  <div class="cmd-status">
    <div class="cmd-status-name"><b>${escapeHtml(p.ownerName)}</b><span>${escapeHtml(p.ownerLevel)}</span></div>
    ${p.hasOwner ? xpBar(p.xpShare, p.xpLabel) : ''}
    <dl>
      <div><dt>${icon('cash')}Cash</dt><dd>${escapeHtml(p.cash)}</dd></div>
      <div><dt>${icon('credibility')}Cred</dt><dd>${p.credibility}</dd></div>
      <div><dt>${icon('calendar')}Rent</dt><dd>${escapeHtml(p.rentAmount)}</dd></div>
      <div class="cmd-rent-when"><dt></dt><dd>${escapeHtml(p.rentWhen)}</dd></div>
    </dl>
  </div>`;

const commands = (p: CommandMenuProps): string => `
  <div class="menu cmd-list">
    ${item('upgrades', 'Upgrades', countBadge(p.upgradesBadge, 'you can buy'))}
    ${item('staff', 'Staff')}
    ${item('cmd-sub', 'Owner', perkDot(p.perksOwed > 0), ' data-sub="owner"')}
    ${item('cmd-sub', 'Street', rankHint(p.rank), ' data-sub="street"')}
    ${item('cmd-sub', 'Menu', '', ' data-sub="system"')}
  </div>`;

// The panel under the club scene. Open for the night comes first, so a browser bar at the bottom covers Menu, not it.
export const commandPanel = (p: CommandMenuProps, sub: MenuSub): string => `
  <main class="panel cmd-panel">
    ${p.warning ? `<div class="cmd-warning">${p.warning}</div>` : ''}
    <button class="btn primary" data-action="open">Open for the night</button>
    ${sub ? subWindow(sub, p) : `<div class="cmd-grid">${statusWindow(p)}${commands(p)}</div>`}
  </main>`;
