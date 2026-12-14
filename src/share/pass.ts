// The free entry pass: a ticket to your club that shares the game. A friend can scan its QR code
// or open the link. The link is always the production game, never the build it was made on. It
// carries your invite code once the server has given one (src/online/invites.ts), so you both earn
// rewards when the friend plays, and no club or owner name: those show on the pass only.

import { lookImage } from '../creator/sprite';
import { ownerLook } from '../creator/menus';
import { board, playerRank } from '../hottest';
import type { Progress } from '../storage';
import { inviteLink } from '../online/invites';
import { qrModules } from './qr';


const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

// The club's place on the hottest clubs board (src/hottest.ts), for the pass and the share message.
const streetRank = (progress: Progress): number | null => playerRank(board(progress, null))?.rank ?? null;

const shareText = (progress: Progress): string => {
  const rank = streetRank(progress);
  const hot = rank === null ? '' : ` It is the number ${rank} hottest club on my street.`;
  return `Free entry to ${progress.clubName}.${hot} Come and run your own club in Nightclubbing.`;
};

export const renderPass = (progress: Progress, status: string): string => {
  const look = ownerLook(progress);
  const host = progress.ownerName.trim();
  const rank = streetRank(progress);
  return `
    <div class="pass-overlay" role="dialog" aria-modal="true" aria-labelledby="pass-title">
      <div class="pass">
        <div class="pass-ticket">
          <p class="pass-kicker">Nightclubbing</p>
          <h2 class="pass-title" id="pass-title">Free entry</h2>
          <p class="pass-club">${escapeHtml(progress.clubName)}</p>
          ${rank === null ? '' : `<p class="pass-rank">#${rank} hottest on the street</p>`}
          <div class="pass-body">
            ${look ? `<img class="pass-owner" src="${lookImage(look, 3)}" alt="" />` : ''}
            <canvas class="pass-qr" role="img" aria-label="QR code for the game link"></canvas>
          </div>
          <p class="pass-host">${host ? `Guest of ${escapeHtml(host)}` : 'Guest of the owner'} · Admit one</p>
        </div>
        <div class="pass-stub">
          <p>Scan the code, or send the link. When your friend runs their first night, you both get a gift.</p>
          <button class="btn primary" data-action="pass-share">Share link</button>
          <p class="pass-status" aria-live="polite">${escapeHtml(status)}</p>
          <button class="btn ghost small" data-action="pass-close">Close</button>
        </div>
      </div>
    </div>`;
};

// Draws the QR code, one module per 4 canvas pixels with a 4-module quiet zone, dark on the pass's light ink.
export const mountPass = (root: HTMLElement): void => {
  const canvas = root.querySelector<HTMLCanvasElement>('.pass-qr');
  const g = canvas?.getContext('2d');
  if (!canvas || !g) return;
  const modules = qrModules(inviteLink());
  const scale = 4;
  const quiet = 4;
  const size = (modules.length + quiet * 2) * scale;
  canvas.width = size;
  canvas.height = size;
  g.fillStyle = '#f4f1ff';
  g.fillRect(0, 0, size, size);
  g.fillStyle = '#120a1c';
  modules.forEach((row, r) =>
    row.forEach((dark, c) => {
      if (dark) g.fillRect((c + quiet) * scale, (r + quiet) * scale, scale, scale);
    }),
  );
};

// Opens the phone's share sheet, or copies the link where there is none. Returns a line for the pass.
export const sharePass = async (progress: Progress): Promise<string> => {
  const data = { title: 'Nightclubbing', text: shareText(progress), url: inviteLink() };
  if (typeof navigator.share === 'function' && (navigator.canShare?.(data) ?? true)) {
    try {
      await navigator.share(data);
      return '';
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') return '';
      console.warn('Sharing the pass failed; copying the link instead.', error);
    }
  }
  try {
    await navigator.clipboard.writeText(`${shareText(progress)} ${inviteLink()}`);
    return 'Link copied. Paste it to a friend.';
  } catch (error: unknown) {
    console.warn('Could not copy the pass link.', error);
    return `Copy this link: ${inviteLink()}`;
  }
};
