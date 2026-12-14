// Hottest clubs: your club ranked against other clubs on the street.
// Online, the other clubs are real players' clubs from the server (src/online/board.ts), with made-up
// rivals filling the gaps. Offline, the rivals alone: their heat comes from the night count, so they need
// no saved data. See docs/online-leaderboard.md.

import { heatOf } from './data/heat';
import { levelOf } from './data/upgrades';
import { onlineBoard, ownClubId } from './online/board';
import type { OnlineBoard } from './online/board';
import type { Progress } from './storage';

interface Rival {
  name: string;
  scene: string;
  // Heat on the first night, how much it gains each night, and the night it stops growing.
  start: number;
  growth: number;
  peakNight: number;
}

// Invented clubs. None is a real venue.
const RIVALS: readonly Rival[] = [
  { name: 'Club Kaleido', scene: 'Superclub, trance', start: 620, growth: 9, peakNight: 40 },
  { name: 'The Low Ceiling', scene: 'Basement techno', start: 430, growth: 12, peakNight: 45 },
  { name: 'Moonbeam Social', scene: 'Disco and soul', start: 360, growth: 8, peakNight: 35 },
  { name: 'Hot Tin Roof', scene: 'Rooftop house', start: 250, growth: 14, peakNight: 40 },
  { name: 'Pixel Palace', scene: 'Arcade bar, chiptune', start: 180, growth: 7, peakNight: 30 },
  { name: 'Velour', scene: 'Cocktail lounge', start: 140, growth: 10, peakNight: 35 },
  { name: 'Static Garden', scene: 'Warehouse jungle', start: 95, growth: 16, peakNight: 40 },
  { name: 'Neon Laundromat', scene: 'Pop-up, open format', start: 60, growth: 11, peakNight: 30 },
  { name: 'The Last Tram', scene: 'Late-night pub', start: 40, growth: 5, peakNight: 25 },
];

export const playerHeat = (progress: Progress): number =>
  heatOf({ credibility: progress.credibility, tier: levelOf(progress.upgrades, 'tier'), nights: progress.nightsPlayed });

// A steady wobble of up to 30 either way, so rivals have good and bad weeks.
const wobble = (index: number, night: number): number => {
  const x = Math.sin((index + 1) * 12.9898 + night * 78.233) * 43758.5453;
  return Math.round((x - Math.floor(x) - 0.5) * 60);
};

const rivalHeat = (rival: Rival, index: number, night: number): number =>
  Math.max(10, rival.start + rival.growth * Math.min(night, rival.peakNight) + wobble(index, night));

export interface BoardRow {
  rank: number;
  name: string;
  scene: string;
  heat: number;
  you: boolean;
  // Places gained since the night before: positive is up.
  moved: number;
}

interface Entry {
  key: string;
  name: string;
  scene: string;
  heat: number;
  you: boolean;
}

// The board always has ten clubs at least: yours, real ones, then rivals to fill.
const BOARD_SIZE = 10;
const TIERS = ['Bar', 'Club', 'Superclub', 'Festival stage'];

const realScene = (tier: number, nights: number): string =>
  `Player club: ${TIERS[tier] ?? 'Bar'}, ${nights} ${nights === 1 ? 'night' : 'nights'}`;

const rank = (progress: Progress, night: number, heat: number, online: OnlineBoard | null): Entry[] => {
  const own = ownClubId();
  const real: Entry[] = (online?.clubs ?? [])
    .filter((c) => c.clubId !== own)
    .map((c) => ({ key: `club:${c.clubId}`, name: c.name, scene: realScene(c.tier, c.nights), heat: c.heat, you: false }));
  const rivals: Entry[] = RIVALS.slice(0, Math.max(0, BOARD_SIZE - 1 - real.length)).map((r, i) => ({
    key: `rival:${r.name}`,
    name: r.name,
    scene: r.scene,
    heat: rivalHeat(r, i, night),
    you: false,
  }));
  return [{ key: 'you', name: progress.clubName, scene: 'Your club', heat, you: true }, ...real, ...rivals].sort(
    (a, b) => b.heat - a.heat || Number(b.you) - Number(a.you),
  );
};

export const isOnlineBoard = (): boolean => onlineBoard() !== null;

export const board = (progress: Progress, previousHeat: number | null): BoardRow[] => {
  const night = progress.nightsPlayed;
  const online = onlineBoard();
  const now = rank(progress, night, playerHeat(progress), online);
  const before = night > 0 ? rank(progress, night - 1, previousHeat ?? playerHeat(progress), online) : now;
  return now.map((row, i) => {
    const was = before.findIndex((b) => b.key === row.key);
    // Below the top clubs the server sent, your place comes from the server's count of every club.
    const last = i === now.length - 1 && online?.you && online.total > now.length;
    const place = row.you && last && online?.you ? Math.max(i + 1, online.you.rank) : i + 1;
    return { name: row.name, scene: row.scene, heat: row.heat, you: row.you, rank: place, moved: was < 0 ? 0 : was - i };
  });
};

export const playerRank = (rows: readonly BoardRow[]): BoardRow | undefined => rows.find((r) => r.you);

const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

const movedLabel = (moved: number): string =>
  moved > 0 ? `<span class="chip up">Up ${moved}</span>` : moved < 0 ? `<span class="chip down">Down ${-moved}</span>` : '';

export const renderBoard = (rows: readonly BoardRow[]): string => {
  const top = Math.max(1, ...rows.map((r) => r.heat));
  return `
    <div class="board-overlay" role="dialog" aria-modal="true" aria-labelledby="board-title">
      <div class="window board">
        <div class="shop-head">
          <h2 id="board-title">Hottest clubs</h2>
          <button class="btn ghost small done" data-action="board-close">Close</button>
        </div>
        <p class="hint">${
          isOnlineBoard()
            ? 'Player clubs from the street, with heat checked by the server. Made-up rivals fill the gaps.'
            : 'Heat comes from credibility, your club tier and nights run. Rivals change every night.'
        }</p>
        <ol class="board-list">
          ${rows
            .map(
              (r) => `
            <li class="board-row${r.you ? ' you' : ''}">
              <span class="board-rank">${r.rank}</span>
              <div class="board-name"><b>${escapeHtml(r.name)}</b><small>${escapeHtml(r.scene)}</small></div>
              <div class="board-heat">
                <span class="board-bar" style="--heat: ${Math.round((r.heat / top) * 100)}%"></span>
                <span>${r.heat}${r.you ? movedLabel(r.moved) : ''}</span>
              </div>
            </li>`,
            )
            .join('')}
        </ol>
      </div>
    </div>`;
};
