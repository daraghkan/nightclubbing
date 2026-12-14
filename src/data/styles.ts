// Music styles for the night. Tune the numbers here; src/booking.ts turns them into club numbers.
// Every number adds to the club's base numbers in src/data/moments.ts (TUNING) and its upgrades.
// Balance check: node --import ./scripts/ts-resolve.ts scripts/simulate-djs.ts

export type StyleId = 'house' | 'techno' | 'disco' | 'dnb' | 'hiphop' | 'minimal' | 'trance';

// Who a style brings through the door. Descriptive tags for now: no game rule reads them yet.
export type CrowdType =
  | 'locals'
  | 'students'
  | 'ravers'
  | 'industry'
  | 'tourists'
  | 'hens'
  | 'diggers'
  | 'shufflers';

export interface MusicStyle {
  id: StyleId;
  name: string;
  blurb: string;
  crowdTypes: readonly CrowdType[];
  // Extra guests at opening.
  baseCrowd: number;
  // Extra guests arriving each moment before the late part of the night.
  drawPerMoment: number;
  // Dollars added to what each guest spends per moment.
  barSpendPerHead: number;
  // More dollars per guest for every 10 credibility: a crowd that pays more once the club is respected.
  spendPerTenCredibility: number;
  // Flat dollars each moment from a crowd that pays at the door. Worth most to a small club.
  cashPerMoment: number;
  // Credibility added at closing time, if the police did not shut you down.
  credibilityPerNight: number;
  // Risk added every moment.
  riskPerMoment: number;
  // Risk added at opening.
  startRisk: number;
}

export const STYLES: readonly MusicStyle[] = [
  {
    id: 'house',
    name: 'House',
    blurb: 'Warm, safe and busy. Everyone knows what to do.',
    crowdTypes: ['locals', 'industry', 'hens'],
    baseCrowd: 10,
    drawPerMoment: 1,
    barSpendPerHead: 0.1,
    spendPerTenCredibility: 0,
    cashPerMoment: 0,
    credibilityPerNight: 1,
    riskPerMoment: 0,
    startRisk: 0,
  },
  {
    id: 'techno',
    name: 'Techno',
    blurb: 'Dark room, long night. Pulls hard once people trust your door.',
    crowdTypes: ['ravers', 'industry', 'diggers'],
    baseCrowd: 0,
    drawPerMoment: 0,
    barSpendPerHead: -0.1,
    spendPerTenCredibility: 0.05,
    cashPerMoment: 0,
    credibilityPerNight: 3,
    riskPerMoment: 0,
    startRisk: 5,
  },
  {
    id: 'disco',
    name: 'Disco',
    blurb: 'Glitter, singalongs and cocktails. Big bar, small reputation.',
    crowdTypes: ['hens', 'locals', 'tourists'],
    baseCrowd: 15,
    drawPerMoment: 0,
    barSpendPerHead: 0.2,
    spendPerTenCredibility: 0,
    cashPerMoment: 0,
    credibilityPerNight: -2,
    riskPerMoment: 0,
    startRisk: 0,
  },
  {
    id: 'dnb',
    name: 'Drum and bass',
    blurb: 'Fast, loud and young. The floor fills; the bar sells water.',
    crowdTypes: ['students', 'ravers'],
    baseCrowd: 5,
    drawPerMoment: 2,
    barSpendPerHead: -0.1,
    spendPerTenCredibility: 0,
    cashPerMoment: 45,
    credibilityPerNight: 1,
    riskPerMoment: 0,
    startRisk: 5,
  },
  {
    id: 'hiphop',
    name: 'Hip hop',
    blurb: 'A queue round the block from 10 pm. Watch the door.',
    crowdTypes: ['students', 'locals', 'tourists'],
    baseCrowd: 15,
    drawPerMoment: 1,
    barSpendPerHead: 0,
    spendPerTenCredibility: 0,
    cashPerMoment: 35,
    credibilityPerNight: 0,
    riskPerMoment: 0,
    startRisk: 4,
  },
  {
    id: 'minimal',
    name: 'Minimal',
    blurb: 'Twelve-minute grooves for people who own the record. Tiny room, huge respect.',
    crowdTypes: ['diggers', 'industry'],
    baseCrowd: -10,
    drawPerMoment: -2,
    barSpendPerHead: -0.1,
    spendPerTenCredibility: 0.045,
    cashPerMoment: 0,
    credibilityPerNight: 4,
    riskPerMoment: 0,
    startRisk: 0,
  },
  {
    id: 'trance',
    name: 'Trance and hard dance',
    blurb: 'Hands up and shuffling, Melbourne style. Huge crowd, critics roll their eyes.',
    crowdTypes: ['shufflers', 'ravers', 'tourists'],
    baseCrowd: 10,
    drawPerMoment: 2,
    barSpendPerHead: -0.1,
    spendPerTenCredibility: 0,
    cashPerMoment: 50,
    credibilityPerNight: -1,
    riskPerMoment: 0,
    startRisk: 0,
  },
];

export const styleById = (id: StyleId): MusicStyle | undefined => STYLES.find((s) => s.id === id);

export const STYLE_IDS: readonly StyleId[] = STYLES.map((s) => s.id);

export const isStyleId = (value: unknown): value is StyleId => STYLE_IDS.some((id) => id === value);
