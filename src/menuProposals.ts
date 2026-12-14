// Menu proposals for the start screen, shown with ?menu=a, ?menu=b or ?menu=c. A scratch-branch mock only.

import './menuProposals.css';
import { icon } from './ui/icons';
import type { IconKey } from './ui/icons';

export type MenuOption = 'a' | 'b' | 'c';
export type MenuSub = 'owner' | 'street' | 'system' | 'rename' | null;

export interface MenuProps {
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
  muted: boolean;
  tester: boolean;
  warning: string;
}

export const readMenuOption = (): MenuOption | null => {
  const value = new URLSearchParams(window.location.search).get('menu');
  return value === 'a' || value === 'b' || value === 'c' ? value : null;
};

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const count = (n: number, label: string): string => (n > 0 ? `<span class="count" aria-label="${n} ${label}">${n}</span>` : '');
const dot = (on: boolean, label: string): string => (on ? `<span class="mp-dot" aria-label="${label}"></span>` : '');

const soundButton = (p: MenuProps, extra = ''): string =>
  `<button class="btn ghost small mp-icon-btn${extra}" data-action="music-mute" aria-pressed="${p.muted}" aria-label="${p.muted ? 'Music off: turn on' : 'Music on: turn off'}">${icon(p.muted ? 'mute' : 'music')}</button>`;

// One strip for the numbers the player checks every night: cash, credibility, rent.
const strip = (p: MenuProps, buttons: string): string => `
  <div class="mp-strip">
    <div class="mp-strip-stats window">
      <span aria-label="Cash">${icon('cash')}<b>${escapeHtml(p.cash)}</b></span>
      <span aria-label="Credibility">${icon('credibility')}<b>${p.credibility}</b></span>
      <span aria-label="Rent ${escapeHtml(p.rentWhen)}">${icon('calendar')}<b>${escapeHtml(p.rentAmount)}</b><small>${escapeHtml(p.rentWhen)}</small></span>
    </div>
    ${buttons}
  </div>`;

const item = (action: string, label: string, extra = '', data = ''): string =>
  `<button class="btn menu-item" data-action="${action}"${data}><span>${label}</span>${extra}</button>`;

const subItems = (sub: Exclude<MenuSub, null>, p: MenuProps): string => {
  switch (sub) {
    case 'owner':
      return [
        item('owner', 'Owner and crew', `<span class="hint">${escapeHtml(p.ownerLevel)}</span>`),
        p.perksOwed > 0 ? item('perk', 'Pick a perk', count(p.perksOwed, 'perks to pick')) : '',
        item('edit-look', 'Your look'),
      ].join('');
    case 'street':
      return [
        item('street-open', 'Visit friends'),
        item('board-open', 'Hottest clubs', p.rank ? `<span class="hint">#${p.rank}</span>` : ''),
        item('pass-open', 'Invite a friend'),
        item('checkin', 'Check in at a real club'),
      ].join('');
    case 'system':
      return [
        item('howto', 'How to play'),
        item('music-mute', p.muted ? 'Music: off' : 'Music: on'),
        item('mp-sub', 'Rename club', '', ' data-sub="rename"'),
        item('account-open', 'Account'),
        item('menu-title', 'Save and quit to title'),
        p.tester ? item('tester-open', 'Tester tools') : '',
      ].join('');
    case 'rename':
      return `
        <label class="mp-rename"><span>Club name</span>
          <input class="club-name" id="club-name" maxlength="28" value="${escapeHtml(p.clubName)}" aria-label="Club name" />
        </label>`;
  }
};

const subTitle: Record<Exclude<MenuSub, null>, string> = {
  owner: 'Owner',
  street: 'Street',
  system: 'Menu',
  rename: 'Rename club',
};

const subWindow = (sub: Exclude<MenuSub, null>, p: MenuProps): string => `
  <div class="mp-sub">
    <div class="mp-sub-head"><h2 class="window-title">${subTitle[sub]}</h2>
      <button class="btn ghost small done" data-action="${sub === 'rename' ? 'mp-sub' : 'mp-back'}"${sub === 'rename' ? ' data-sub="system"' : ''}>${sub === 'rename' ? 'Done' : 'Back'}</button></div>
    <div class="menu">${subItems(sub, p)}</div>
  </div>`;

const menuButton = '<button class="btn ghost small mp-menu-btn" data-action="mp-sub" data-sub="system">Menu</button>';

const warning = (p: MenuProps): string => (p.warning ? `<div class="mp-warning">${p.warning}</div>` : '');

const openButton = '<button class="btn primary mp-open" data-action="open">Open for the night</button>';

// A: a JRPG pause menu. A status window and a command list side by side under the club.
const optionA = (p: MenuProps, sub: MenuSub): { overlay: string; panel: string } => ({
  overlay: soundButton(p, ' mp-corner'),
  panel: `
    <main class="panel mp-panel mp-a">
      ${warning(p)}
      ${openButton}
      ${
        sub
          ? subWindow(sub, p)
          : `<div class="mp-a-grid">
        <div class="mp-status">
          <div class="mp-status-name"><b>${escapeHtml(p.ownerName)}</b><span>${escapeHtml(p.ownerLevel)}</span></div>
          <div class="mp-xp" aria-label="${escapeHtml(p.xpLabel)}"><span style="width:${Math.round(p.xpShare * 100)}%"></span></div>
          <dl>
            <div><dt>${icon('cash')}Cash</dt><dd>${escapeHtml(p.cash)}</dd></div>
            <div><dt>${icon('credibility')}Cred</dt><dd>${p.credibility}</dd></div>
            <div><dt>${icon('calendar')}Rent</dt><dd>${escapeHtml(p.rentAmount)}</dd></div>
            <div class="mp-rent-when"><dt></dt><dd>${escapeHtml(p.rentWhen)}</dd></div>
          </dl>
        </div>
        <div class="menu mp-commands">
          ${item('upgrades', 'Upgrades', count(p.upgradesBadge, 'you can buy'))}
          ${item('staff', 'Staff')}
          ${item('mp-sub', 'Owner', dot(p.perksOwed > 0, 'Perk to pick'), ' data-sub="owner"')}
          ${item('mp-sub', 'Street', p.rank ? `<span class="hint">#${p.rank}</span>` : '', ' data-sub="street"')}
          ${item('mp-sub', 'Menu', '', ' data-sub="system"')}
        </div>
      </div>`
      }
    </main>`,
});

interface Spot {
  sub?: MenuSub;
  action: string;
  label: string;
  icon: IconKey;
  // Where the tag points, in scene pixels (180 x 260).
  x: number;
  y: number;
  extra: string;
}

// B: the club is the menu. Tags over the bar, the floor, the sofa and the door.
const optionB = (p: MenuProps, sub: MenuSub): { overlay: string; panel: string } => {
  const spots: Spot[] = [
    { action: 'staff', label: 'Staff', icon: 'shield', x: 26, y: 92, extra: '' },
    { action: 'upgrades', label: 'Upgrades', icon: 'build', x: 90, y: 150, extra: count(p.upgradesBadge, 'you can buy') },
    { action: 'mp-sub', sub: 'owner', label: 'Owner', icon: 'vip', x: 70, y: 186, extra: dot(p.perksOwed > 0, 'Perk to pick') },
    { action: 'mp-sub', sub: 'street', label: 'Street', icon: 'door', x: 146, y: 222, extra: p.rank ? `<span class="hint">#${p.rank}</span>` : '' },
  ];
  return {
    overlay: `
      ${strip(p, menuButton)}
      <div class="mp-spots" aria-label="Places in your club"${sub ? ' hidden' : ''}>
        ${spots
          .map(
            (s) =>
              `<button class="mp-spot" style="--x:${s.x};--y:${s.y}" data-action="${s.action}"${s.sub ? ` data-sub="${s.sub}"` : ''}>${icon(s.icon)}<span>${s.label}</span>${s.extra}</button>`,
          )
          .join('')}
      </div>`,
    panel: `
      <main class="panel mp-panel mp-b${sub ? ' mp-b-open' : ''}">
        ${warning(p)}
        ${sub ? subWindow(sub, p) : openButton}
      </main>`,
  };
};

// C: a bottom tab bar of five groups. The club tab holds tonight.
const tab = (action: string, label: string, key: IconKey, on: boolean, extra = '', data = ''): string =>
  `<button class="mp-tab${on ? ' on' : ''}" data-action="${action}"${data} aria-current="${on ? 'page' : 'false'}">${icon(key)}<span>${label}</span>${extra}</button>`;

const optionC = (p: MenuProps, sub: MenuSub): { overlay: string; panel: string } => ({
  overlay: strip(p, menuButton),
  panel: `
    <main class="panel mp-panel mp-c">
      ${warning(p)}
      ${
        sub
          ? subWindow(sub, p)
          : `${openButton}
      <div class="mp-c-line"><span>${escapeHtml(p.ownerName)} · ${escapeHtml(p.ownerLevel)}</span><span class="mp-xp"><span style="width:${Math.round(p.xpShare * 100)}%"></span></span></div>`
      }
      <nav class="mp-tabs" aria-label="Club menu">
        ${tab('mp-back', 'Club', 'night', sub === null)}
        ${tab('upgrades', 'Build', 'build', false, count(p.upgradesBadge, 'you can buy'))}
        ${tab('staff', 'Staff', 'shield', false)}
        ${tab('mp-sub', 'Owner', 'vip', sub === 'owner', dot(p.perksOwed > 0, 'Perk to pick'), ' data-sub="owner"')}
        ${tab('mp-sub', 'Street', 'door', sub === 'street', '', ' data-sub="street"')}
      </nav>
    </main>`,
});

export const renderMenuProposal = (option: MenuOption, p: MenuProps, sub: MenuSub): string => {
  const view = option === 'a' ? optionA(p, sub) : option === 'b' ? optionB(p, sub) : optionC(p, sub);
  const fit = option === 'b' ? 'contain' : 'cover';
  return `<div class="scene-slot mp-stage mp-stage-${option}" data-fit="${fit}">${view.overlay}</div>${view.panel}`;
};

// Option B's tags sit on the canvas, so they follow it when the scene is scaled to fit.
export const placeSpots = (root: HTMLElement): void => {
  const layer = root.querySelector<HTMLElement>('.mp-spots');
  const canvas = root.querySelector<HTMLCanvasElement>('.scene-canvas');
  const slot = root.querySelector<HTMLElement>('.mp-stage');
  if (!layer || !canvas || !slot) return;
  const place = (): void => {
    const c = canvas.getBoundingClientRect();
    const s = slot.getBoundingClientRect();
    layer.style.left = `${c.left - s.left}px`;
    layer.style.top = `${c.top - s.top}px`;
    layer.style.width = `${c.width}px`;
    layer.style.height = `${c.height}px`;
  };
  place();
  new ResizeObserver(place).observe(canvas);
};
