// The decor picker: the six styles as pixel swatches cut from the room itself, under a live view of
// the club in the style picked. Used after the names in a new game, and from the upgrade screen.

import { DECORS, decorById } from '../scene/decor';
import type { DecorId } from '../scene/decor';
import { roomImage } from '../scene/room';
import { hasUnlock } from '../online/invites';

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

// Each swatch is a corner of the bare room where the wall meets the floor, shown at one art pixel per pixel.
const SWATCH = { x: 160, y: 26, w: 20, h: 20 } as const;
const swatches = new Map<DecorId, string>();
const swatchUrl = (id: DecorId): string => {
  const cached = swatches.get(id);
  if (cached) return cached;
  const room = roomImage(id, {});
  const canvas = document.createElement('canvas');
  canvas.width = SWATCH.w;
  canvas.height = SWATCH.h;
  const g = canvas.getContext('2d');
  if (!g) return '';
  g.drawImage(room, SWATCH.x, SWATCH.y, SWATCH.w, SWATCH.h, 0, 0, SWATCH.w, SWATCH.h);
  const url = canvas.toDataURL('image/png');
  swatches.set(id, url);
  return url;
};

export interface PickerOptions {
  selected: DecorId;
  title: string;
  // The header buttons, already rendered.
  head: string;
  // data-action for tapping a style, and for the main button.
  pickAction: string;
  doneAction: string;
  doneLabel: string;
  note: string;
}

export const renderDecorPicker = (o: PickerOptions): string => {
  const chosen = decorById(o.selected);
  // Friends-only styles show once earned by inviting a friend.
  const shown = DECORS.filter((d) => !d.friendsOnly || d.id === o.selected || hasUnlock(`decor:${d.id}`));
  return `
    <main class="menu-screen create-screen decor-screen">
      <div class="shop-head">
        <h2>${escapeHtml(o.title)}</h2>
        ${o.head}
      </div>
      <div class="scene-slot decor-stage" data-fit="room"></div>
      <section class="window decor-info" aria-live="polite">
        <h2 class="window-title">${escapeHtml(chosen.name)}</h2>
        <p>${escapeHtml(chosen.blurb)}</p>
      </section>
      <div class="decor-grid${shown.length > 6 ? ' decor-grid-wide' : ''}" role="radiogroup" aria-label="Decor style">
        ${shown.map(
          (d) => `
          <button class="decor-option${d.id === o.selected ? ' on' : ''}" role="radio" aria-checked="${d.id === o.selected}" data-action="${o.pickAction}" data-decor="${d.id}">
            <img class="decor-swatch" src="${swatchUrl(d.id)}" alt="" width="${SWATCH.w}" height="${SWATCH.h}" />
            <span>${escapeHtml(d.name)}</span>
          </button>`,
        ).join('')}
      </div>
      <p class="up-blurb decor-note">${escapeHtml(o.note)}</p>
      <button class="btn primary" data-action="${o.doneAction}">${escapeHtml(o.doneLabel)}</button>
    </main>`;
};
