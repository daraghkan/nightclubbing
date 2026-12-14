// Finds real clubs near a position. Venue data comes from OpenStreetMap (© OpenStreetMap contributors,
// ODbL); see docs/DATA.md and scripts/fetch-venues.ts.

export type Venue = {
  readonly id: string;
  readonly name: string;
  readonly lat: number;
  readonly lon: number;
  readonly suburb?: string;
  readonly opening_hours?: string;
  readonly handChecked?: true;
};

export type NearbyVenue = Venue & { readonly distanceM: number };

export const DEFAULT_RADIUS_M = 75;

const EARTH_RADIUS_M = 6_371_008.8;
const toRad = (deg: number): number => (deg * Math.PI) / 180;

export const distanceM = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
};

export const venuesNear = (
  venues: readonly Venue[],
  lat: number,
  lon: number,
  radiusM: number = DEFAULT_RADIUS_M,
): NearbyVenue[] =>
  venues
    .map((v) => ({ ...v, distanceM: distanceM(lat, lon, v.lat, v.lon) }))
    .filter((v) => v.distanceM <= radiusM)
    .sort((a, b) => a.distanceM - b.distanceM);
