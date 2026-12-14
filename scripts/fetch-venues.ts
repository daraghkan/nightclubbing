// Fetches nightclubs in Greater Melbourne from OpenStreetMap through the Overpass API and writes
// public/data/venues/melbourne.json. Data is © OpenStreetMap contributors (ODbL); see docs/DATA.md.
// Hand-kept additions and removals come from scripts/venue-overrides.json.
// Run with: pnpm venues (set OVERPASS_URL to use another Overpass server)

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { setDefaultAutoSelectFamilyAttemptTimeout } from 'node:net';
import { dirname } from 'node:path';

import type { Venue } from '../src/venues/nearby.ts';

// Node gives each IPv4/IPv6 address only 250 ms to connect, too short for Overpass on a slow link.
setDefaultAutoSelectFamilyAttemptTimeout(3000);

const ENDPOINT = process.env.OVERPASS_URL ?? 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'nightclubbing-game-venue-fetch/0.1 (open-source browser game; github.com/daraghkan/nightclubbing)';
const OUT_FILE = 'public/data/venues/melbourne.json';

// Greater Melbourne as a box: south, west, north, east. The west edge at 144.50 leaves out Geelong
// but keeps Werribee and Melton.
const BBOX = '-38.55,144.50,-37.15,145.90';

const OVERRIDES_FILE = 'scripts/venue-overrides.json';

type OsmType = 'node' | 'way' | 'relation';

type Override = { readonly id: string; readonly name: string; readonly suburb?: string };
type Overrides = { readonly add: readonly Override[]; readonly remove: readonly Override[] };

class OverridesError extends Error {}

const isOverride = (value: unknown): value is Override => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === 'string' &&
    /^(node|way|relation)\/\d+$/.test(v.id) &&
    typeof v.name === 'string' &&
    (v.suburb === undefined || typeof v.suburb === 'string')
  );
};

const readOverrides = (): Overrides => {
  const body: unknown = JSON.parse(readFileSync(OVERRIDES_FILE, 'utf8'));
  if (typeof body !== 'object' || body === null) throw new OverridesError(`${OVERRIDES_FILE} is not an object`);
  const { add, remove } = body as { add?: unknown; remove?: unknown };
  if (!Array.isArray(add) || !add.every(isOverride)) throw new OverridesError(`${OVERRIDES_FILE}: bad "add" list`);
  if (!Array.isArray(remove) || !remove.every(isOverride)) throw new OverridesError(`${OVERRIDES_FILE}: bad "remove" list`);
  return { add, remove };
};

const OVERRIDES = readOverrides();

const idsOf = (type: OsmType): string =>
  OVERRIDES.add.filter((v) => v.id.startsWith(`${type}/`))
    .map((v) => v.id.slice(type.length + 1))
    .join(',');

const byId = (type: OsmType): string => {
  const ids = idsOf(type);
  return ids.length > 0 ? `${type}(id:${ids});` : '';
};

// amenity=nightclub, bars and pubs tagged as nightclubs or dance venues, and the hand-added elements.
const QUERY = `
[out:json][timeout:120];
(
  nwr["amenity"="nightclub"](${BBOX});
  nwr["amenity"~"^(bar|pub)$"]["nightclub"="yes"](${BBOX});
  nwr["amenity"~"^(bar|pub)$"]["dance:venue"="yes"](${BBOX});
  ${byId('node')}
  ${byId('way')}
  ${byId('relation')}
);
out center tags;
`;

type OverpassElement = {
  readonly type: OsmType;
  readonly id: number;
  readonly lat?: number;
  readonly lon?: number;
  readonly center?: { readonly lat: number; readonly lon: number };
  readonly tags?: Readonly<Record<string, string>>;
};

class OverpassError extends Error {}

const isElement = (value: unknown): value is OverpassElement => {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return (v.type === 'node' || v.type === 'way' || v.type === 'relation') && typeof v.id === 'number';
};

const fetchOnce = async (): Promise<OverpassElement[]> => {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ data: QUERY }),
  });
  if (!response.ok) throw new OverpassError(`Overpass returned ${response.status} ${response.statusText}`);
  const body: unknown = await response.json();
  if (typeof body !== 'object' || body === null || !Array.isArray((body as { elements?: unknown }).elements)) {
    throw new OverpassError('Overpass response has no elements array');
  }
  return ((body as { elements: unknown[] }).elements).filter(isElement);
};

// The public Overpass server is often busy, so try a few times with growing waits.
const fetchElements = async (attempt = 1): Promise<OverpassElement[]> => {
  try {
    return await fetchOnce();
  } catch (error: unknown) {
    if (attempt >= 4) throw error;
    const waitMs = 5000 * 2 ** (attempt - 1);
    console.warn(`Overpass attempt ${attempt} failed (${error instanceof Error ? error.message : String(error)}); retrying in ${waitMs / 1000} s`);
    await new Promise((resolve) => setTimeout(resolve, waitMs));
    return fetchElements(attempt + 1);
  }
};

const round = (n: number): number => Math.round(n * 1e6) / 1e6;

const toVenue = (el: OverpassElement): Venue | null => {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  const lat = el.lat ?? el.center?.lat;
  const lon = el.lon ?? el.center?.lon;
  if (!name || lat === undefined || lon === undefined) return null;
  const suburb = tags['addr:suburb'] ?? tags['addr:city'];
  const hours = tags.opening_hours;
  return {
    id: `${el.type}/${el.id}`,
    name,
    lat: round(lat),
    lon: round(lon),
    ...(suburb ? { suburb } : {}),
    ...(hours ? { opening_hours: hours } : {}),
  };
};

// Hand-added elements take the override's name and suburb and are marked as hand-checked.
const applyOverrides = (fetched: readonly Venue[], elements: readonly OverpassElement[]): Venue[] => {
  const removed = new Set(OVERRIDES.remove.map((o) => o.id));
  const added = new Map(OVERRIDES.add.map((o) => [o.id, o]));
  const missing = OVERRIDES.add.filter((o) => !elements.some((el) => `${el.type}/${el.id}` === o.id));
  if (missing.length > 0) {
    throw new OverridesError(`Not found in OpenStreetMap: ${missing.map((o) => `${o.name} (${o.id})`).join(', ')}`);
  }
  const fromOsm = fetched.filter((v) => !removed.has(v.id) && !added.has(v.id));
  const hand = elements.flatMap((el): Venue[] => {
    const o = added.get(`${el.type}/${el.id}`);
    const lat = el.lat ?? el.center?.lat;
    const lon = el.lon ?? el.center?.lon;
    if (!o || lat === undefined || lon === undefined) return [];
    const suburb = o.suburb ?? el.tags?.['addr:suburb'] ?? el.tags?.['addr:city'];
    const hours = el.tags?.opening_hours;
    return [
      {
        id: o.id,
        name: o.name,
        lat: round(lat),
        lon: round(lon),
        ...(suburb ? { suburb } : {}),
        ...(hours ? { opening_hours: hours } : {}),
        handChecked: true,
      },
    ];
  });
  return [...fromOsm, ...hand];
};

const main = async (): Promise<void> => {
  const elements = await fetchElements();
  const fetched = elements.map(toVenue).filter((v): v is Venue => v !== null);
  const venues = applyOverrides(fetched, elements)
    .sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, `${JSON.stringify(venues)}\n`);
  console.log(`${elements.length} elements from Overpass, ${venues.length} named venues written to ${OUT_FILE}`);
};

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
