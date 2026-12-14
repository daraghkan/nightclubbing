// Club add-ons bought between nights. Tune costs, effects and prerequisites here.
// Each level's effect is the total at that level, not an addition to the level before.

import type { IconKey } from '../ui/icons';
import { MOMENTS, TUNING } from './moments';

export type UpgradeCategory = 'starter' | 'rooms' | 'gear' | 'staff' | 'bar' | 'looks' | 'unlocks';

export const CATEGORIES: readonly { id: UpgradeCategory; title: string }[] = [
  { id: 'starter', title: 'Starter kit' },
  { id: 'rooms', title: 'Rooms and spaces' },
  { id: 'gear', title: 'Gear' },
  { id: 'staff', title: 'Staff' },
  { id: 'bar', title: 'Bar and food' },
  { id: 'looks', title: 'Looks' },
  { id: 'unlocks', title: 'Bigger unlocks' },
];

// What an add-on level changes. Every field is optional and adds to the base club.
export interface UpgradeEffect {
  capacity?: number;
  barSpendPerHead?: number;
  // Guests who arrive each moment before the late part of the night.
  crowdDriftPerMoment?: number;
  // Fewer guests leave each moment in the late part of the night.
  lateCrowdHold?: number;
  riskCreepPerMoment?: number;
  // Lowers risk creep in the late part of the night only.
  lateRiskRelief?: number;
  startRisk?: number;
  startCrowd?: number;
  cashPerMoment?: number;
  credibilityPerNight?: number;
  // Moments with these ids can now appear.
  unlockMoments?: readonly string[];
  // Moments with these ids no longer appear.
  blockMoments?: readonly string[];
  // More moments a night, and how many hours later the club closes.
  extraMoments?: number;
  extraHours?: number;
}

export interface UpgradeLevel {
  cost: number;
  name: string;
  effect: UpgradeEffect;
  // Needed before this level can be bought, on top of the add-on's own prerequisites.
  requires?: readonly Prerequisite[];
  // Effects that depend on the night's booking (src/booking.ts), shown as extra lines on the upgrade screen.
  notes?: readonly string[];
}

export interface Prerequisite {
  id: string;
  level: number;
}

export interface Upgrade {
  id: string;
  category: UpgradeCategory;
  icon: IconKey;
  title: string;
  blurb: string;
  levels: readonly UpgradeLevel[];
  requires?: readonly Prerequisite[];
  // Looks change only how the club is drawn, never the numbers.
  cosmetic?: boolean;
  // How the add-on shows in the club scene, for whoever draws it. 'icon' means a badge only.
  scene: string;
}

export type UpgradeLevels = Readonly<Record<string, number>>;

export const UPGRADES: readonly Upgrade[] = [
  // ---------- Starter kit: a new club opens bare, with house lights only ----------
  {
    id: 'rig',
    category: 'starter',
    icon: 'lighting',
    title: 'Basic lighting',
    blurb: 'A truss and four lamps in place of the house lights. The room goes dark and the beams come on.',
    cosmetic: true,
    levels: [{ cost: 200, name: 'Truss and four lamps', effect: {} }],
    scene: 'A truss with four lamps replaces the two house lamps; the room dims and the beams sweep the floor.',
  },
  {
    id: 'ledfloor',
    category: 'starter',
    icon: 'tiles',
    title: 'Light-up dance floor',
    blurb: 'Tiles that light up on the beat, brighter as credibility rises.',
    cosmetic: true,
    levels: [{ cost: 350, name: 'Light-up tiles', effect: {} }],
    scene: 'The plain floor in the middle of the room becomes tiles that light up with the music.',
  },
  {
    id: 'ledwall',
    category: 'starter',
    icon: 'strobe',
    title: 'LED wall',
    blurb: 'A video wall behind the DJ, and lights along the booth.',
    cosmetic: true,
    levels: [{ cost: 400, name: 'LED wall', effect: {} }],
    scene: 'A screen of moving colour behind the DJ and a row of lights on the booth front.',
  },
  {
    id: 'mirrorball',
    category: 'starter',
    icon: 'ball',
    title: 'Mirror ball',
    blurb: 'A silver mirror ball over the dance floor.',
    cosmetic: true,
    levels: [{ cost: 250, name: 'Silver ball', effect: {} }],
    scene: 'A spinning silver ball over the floor, with sparkles on busy nights.',
  },
  {
    id: 'sign',
    category: 'starter',
    icon: 'neon',
    title: 'Neon sign',
    blurb: 'Light up the club name and a cocktail sign, in your decor colours.',
    cosmetic: true,
    levels: [{ cost: 150, name: 'Neon sign', effect: {} }],
    scene: 'The painted name board becomes neon, and a neon cocktail sign goes up over the bar.',
  },
  {
    id: 'sound',
    category: 'gear',
    icon: 'sound',
    title: 'Sound system',
    blurb: 'Bigger sound pulls people in off the street.',
    levels: [
      { cost: 800, name: 'Subwoofers', effect: { crowdDriftPerMoment: 2, credibilityPerNight: 1 } },
      { cost: 2000, name: 'Hanging speakers', effect: { crowdDriftPerMoment: 4, credibilityPerNight: 2 } },
      { cost: 4500, name: 'Club-grade rig', effect: { crowdDriftPerMoment: 6, credibilityPerNight: 3 } },
    ],
    scene: 'Subwoofers by the booth, then speakers hung from the truss, then longer hangs.',
  },
  {
    id: 'lighting',
    category: 'gear',
    icon: 'lighting',
    title: 'Lighting',
    blurb: 'A better show builds credibility every night.',
    levels: [
      { cost: 700, name: 'Extra moving heads', effect: { credibilityPerNight: 2 } },
      { cost: 1800, name: 'LED truss strip', effect: { credibilityPerNight: 4 } },
      { cost: 4000, name: 'Beam show', effect: { credibilityPerNight: 6, crowdDriftPerMoment: 2 } },
    ],
    requires: [{ id: 'rig', level: 1 }],
    scene: 'Two more lamps and beams, then a colour-chasing truss strip, then every lamp at once.',
  },
  {
    id: 'floor',
    category: 'rooms',
    icon: 'floor',
    title: 'Dance floor',
    blurb: 'More room before the floor counts as over capacity.',
    levels: [
      { cost: 1000, name: 'LED edge', effect: { capacity: 30, crowdDriftPerMoment: 1 } },
      { cost: 2500, name: 'Dancer podiums', effect: { capacity: 60, crowdDriftPerMoment: 2 } },
      { cost: 5500, name: 'Full floor rebuild', effect: { capacity: 100, crowdDriftPerMoment: 4 } },
    ],
    scene: 'Chasing lights on the floor edge, then podiums with dancers, then brighter tiles and more dancers.',
  },
  {
    id: 'bar',
    category: 'bar',
    icon: 'pint',
    title: 'Bar',
    blurb: 'Every guest spends more at the bar.',
    levels: [
      { cost: 900, name: 'Beer taps', effect: { barSpendPerHead: 0.2 } },
      { cost: 2200, name: 'Second bartender', effect: { barSpendPerHead: 0.4 } },
      { cost: 5000, name: 'Backlit back bar', effect: { barSpendPerHead: 0.6, credibilityPerNight: 1 } },
    ],
    scene: 'Beer taps, then a second bartender, then an amber back bar with gold trim.',
  },
  {
    id: 'vip',
    category: 'rooms',
    icon: 'vip',
    title: 'VIP area',
    blurb: 'Big spenders pay every moment, but bring a little heat.',
    levels: [
      { cost: 1000, name: 'Rope and booth', effect: { cashPerMoment: 20 } },
      { cost: 2500, name: 'VIP sign', effect: { cashPerMoment: 45, credibilityPerNight: 1, riskCreepPerMoment: 1 } },
      { cost: 5500, name: 'Gold lounge', effect: { cashPerMoment: 80, credibilityPerNight: 2, riskCreepPerMoment: 1 } },
    ],
    scene: 'Rope and a VIP guest, then a VIP neon sign, then gold trim, champagne and a second guest.',
  },
  {
    id: 'door',
    category: 'staff',
    icon: 'door',
    title: 'Door staff',
    blurb: 'A tighter door keeps trouble and risk down.',
    levels: [
      { cost: 600, name: 'Second bouncer', effect: { riskCreepPerMoment: -1, startRisk: -3 } },
      { cost: 1500, name: 'Door host', effect: { riskCreepPerMoment: -1, startRisk: -8 } },
      { cost: 3500, name: 'ID scanner and cameras', effect: { riskCreepPerMoment: -1, startRisk: -15 } },
    ],
    scene: 'A second bouncer, then a door host, then a camera over the door and an ID scanner.',
  },

  // ---------- Rooms and spaces ----------
  {
    id: 'rooftop',
    category: 'rooms',
    icon: 'rooftop',
    title: 'Rooftop terrace',
    blurb: 'More room and a summer crowd, until it rains.',
    levels: [{ cost: 6000, name: 'Rooftop terrace', effect: { capacity: 40, crowdDriftPerMoment: 2, unlockMoments: ['rooftop-rain'] } }],
    requires: [{ id: 'floor', level: 1 }],
    scene: 'Night sky and festoon lights above the truss.',
  },
  {
    id: 'second-room',
    category: 'rooms',
    icon: 'rooms',
    title: 'Second room',
    blurb: 'Play a second music style at the same time, for a second crowd.',
    levels: [
      {
        cost: 7000,
        name: 'Second room',
        effect: { capacity: 60, crowdDriftPerMoment: 3 },
        notes: ['Pick a second style each night: half its crowd, cash and credibility'],
      },
    ],
    requires: [{ id: 'sound', level: 1 }],
    scene: 'icon',
  },
  {
    id: 'courtyard',
    category: 'rooms',
    icon: 'plant',
    title: 'Smoking courtyard',
    blurb: 'People step out instead of leaving. The neighbours may hear.',
    levels: [{ cost: 1800, name: 'Smoking courtyard', effect: { lateCrowdHold: 4, unlockMoments: ['courtyard-noise'] } }],
    scene: 'icon',
  },
  {
    id: 'cloakroom',
    category: 'rooms',
    icon: 'hanger',
    title: 'Cloakroom',
    blurb: 'A small, steady income, and phones stop going missing.',
    levels: [{ cost: 1200, name: 'Cloakroom', effect: { cashPerMoment: 10, blockMoments: ['lost-phone'] } }],
    scene: 'icon',
  },
  {
    id: 'chillout',
    category: 'rooms',
    icon: 'sofa',
    title: 'Chill-out room',
    blurb: 'Somewhere to cool off, so risk climbs slower late in the night.',
    levels: [{ cost: 2500, name: 'Chill-out room', effect: { lateRiskRelief: 2 } }],
    scene: 'icon',
  },

  // ---------- Gear ----------
  {
    id: 'fog',
    category: 'gear',
    icon: 'fog',
    title: 'Fog machine and lasers',
    blurb: 'A big boost to credibility. Fog can set off the fire alarm.',
    levels: [{ cost: 3500, name: 'Fog and lasers', effect: { credibilityPerNight: 4, unlockMoments: ['fire-alarm'] } }],
    requires: [{ id: 'lighting', level: 1 }],
    scene: 'Haze over the dance floor and lasers fanning out from the booth.',
  },
  {
    id: 'strobe',
    category: 'gear',
    icon: 'strobe',
    title: 'Strobe',
    blurb: 'Pulls in a younger crowd early.',
    levels: [{ cost: 2200, name: 'Strobe', effect: { startCrowd: 10, crowdDriftPerMoment: 2 } }],
    requires: [{ id: 'ledwall', level: 1 }],
    scene: 'A brighter, faster LED wall and a strobe flash on the beat.',
  },
  {
    id: 'booth',
    category: 'gear',
    icon: 'booth',
    title: 'Better DJ booth',
    blurb: 'Guest DJs are happier and stop turning up late.',
    levels: [{ cost: 2000, name: 'Better DJ booth', effect: { credibilityPerNight: 1, blockMoments: ['dj-late'] } }],
    scene: 'Gold trim and a lit front panel on the booth.',
  },
  {
    id: 'aircon',
    category: 'gear',
    icon: 'cool',
    title: 'Air conditioning',
    blurb: 'The crowd stays longer on packed nights.',
    levels: [{ cost: 1600, name: 'Air conditioning', effect: { lateCrowdHold: 5 } }],
    scene: 'Air-conditioning units on the back wall.',
  },

  // ---------- Staff ----------
  {
    id: 'security',
    category: 'staff',
    icon: 'shield',
    title: 'Security team',
    blurb: 'Lower risk, and fights are stopped before they start.',
    levels: [{ cost: 3000, name: 'Security team', effect: { riskCreepPerMoment: -1, blockMoments: ['fight'] } }],
    requires: [{ id: 'door', level: 1 }],
    scene: 'A guard in black at the edge of the dance floor.',
  },
  {
    id: 'promoters',
    category: 'staff',
    icon: 'megaphone',
    title: 'Promoters',
    blurb: 'A longer queue and more guests early.',
    levels: [{ cost: 1500, name: 'Promoters', effect: { startCrowd: 20 } }],
    scene: 'A longer queue outside.',
  },
  {
    id: 'mixologist',
    category: 'staff',
    icon: 'shaker',
    title: 'Mixologist',
    blurb: 'Higher bar takings and showy cocktail moments.',
    levels: [{ cost: 2800, name: 'Mixologist', effect: { barSpendPerHead: 0.3, unlockMoments: ['signature-serve'] } }],
    requires: [{ id: 'cocktails', level: 1 }],
    scene: 'icon',
  },
  {
    id: 'photographer',
    category: 'staff',
    icon: 'camera',
    title: 'Photographer',
    blurb: 'Photos posted the next day build credibility.',
    levels: [{ cost: 1800, name: 'Photographer', effect: { credibilityPerNight: 3, unlockMoments: ['photo-viral'] } }],
    scene: 'Camera flashes around the dance floor.',
  },
  {
    id: 'coatcheck',
    category: 'staff',
    icon: 'ticket',
    title: 'Coat check',
    blurb: 'A small income, and the crew keeps the floor dry.',
    levels: [{ cost: 900, name: 'Coat check', effect: { cashPerMoment: 8, blockMoments: ['spill'] } }],
    requires: [{ id: 'cloakroom', level: 1 }],
    scene: 'icon',
  },

  // ---------- Bar and food ----------
  {
    id: 'cocktails',
    category: 'bar',
    icon: 'cocktail',
    title: 'Cocktail menu',
    blurb: 'Guests spend more, and cocktail specials come up.',
    levels: [{ cost: 1500, name: 'Cocktail menu', effect: { barSpendPerHead: 0.25, unlockMoments: ['cocktail-special'] } }],
    requires: [{ id: 'bar', level: 1 }],
    scene: 'icon',
  },
  {
    id: 'bottles',
    category: 'bar',
    icon: 'bottle',
    title: 'Bottle service',
    blurb: 'Bottles to the VIP area every moment.',
    levels: [{ cost: 3000, name: 'Bottle service', effect: { cashPerMoment: 30 } }],
    requires: [{ id: 'vip', level: 1 }],
    scene: 'icon',
  },
  {
    id: 'foodtruck',
    category: 'bar',
    icon: 'truck',
    title: 'Late-night food truck',
    blurb: 'Food outside keeps people around and earns a little.',
    levels: [{ cost: 2000, name: 'Food truck', effect: { lateCrowdHold: 3, cashPerMoment: 12 } }],
    scene: 'A food truck parked at the kerb.',
  },
  {
    id: 'water',
    category: 'bar',
    icon: 'water',
    title: 'Free water station',
    blurb: 'Lowers risk and earns goodwill.',
    levels: [{ cost: 700, name: 'Water station', effect: { riskCreepPerMoment: -1, credibilityPerNight: 1 } }],
    scene: 'A blue water cooler by the bar.',
  },

  // ---------- Looks (cosmetic) ----------
  {
    id: 'neon',
    category: 'looks',
    icon: 'neon',
    title: 'Neon colours',
    blurb: 'Change the colour of the club sign and neon.',
    cosmetic: true,
    requires: [{ id: 'sign', level: 1 }],
    levels: [
      { cost: 400, name: 'Cyan neon', effect: {} },
      { cost: 400, name: 'Lime neon', effect: {} },
      { cost: 600, name: 'Gold neon', effect: {} },
    ],
    scene: 'Recolours the cocktail sign and the name bar.',
  },
  {
    id: 'tiles',
    category: 'looks',
    icon: 'tiles',
    title: 'Floor tile patterns',
    blurb: 'A new pattern for the dance floor lights.',
    cosmetic: true,
    requires: [{ id: 'ledfloor', level: 1 }],
    levels: [
      { cost: 500, name: 'Checkerboard', effect: {} },
      { cost: 700, name: 'Ripple', effect: {} },
    ],
    scene: 'Changes how the floor tiles light up.',
  },
  {
    id: 'ball',
    category: 'looks',
    icon: 'ball',
    title: 'Mirror ball',
    blurb: 'Swap the mirror ball.',
    cosmetic: true,
    requires: [{ id: 'mirrorball', level: 1 }],
    levels: [
      { cost: 500, name: 'Gold ball', effect: {} },
      { cost: 900, name: 'Giant ball', effect: {} },
    ],
    scene: 'A gold mirror ball, then a bigger one.',
  },
  {
    id: 'outfits',
    category: 'looks',
    icon: 'shirt',
    title: 'Staff outfits',
    blurb: 'Matching outfits for the door and bar staff.',
    cosmetic: true,
    levels: [
      { cost: 400, name: 'Red uniforms', effect: {} },
      { cost: 600, name: 'Gold uniforms', effect: {} },
    ],
    scene: 'Recolours the bouncers, host and bartenders.',
  },
  {
    id: 'mascot',
    category: 'looks',
    icon: 'penguin',
    title: 'Mascot',
    blurb: 'A dancing penguin by the DJ booth.',
    cosmetic: true,
    levels: [{ cost: 800, name: 'Disco penguin', effect: {} }],
    scene: 'A penguin dancing beside the booth.',
  },

  // ---------- Bigger unlocks ----------
  {
    id: 'tier',
    category: 'unlocks',
    icon: 'tier',
    title: 'Club tier',
    blurb: 'Grow from a bar to a festival stage. Bigger venues draw bigger crowds and more attention.',
    levels: [
      { cost: 5000, name: 'Club', effect: { capacity: 50, crowdDriftPerMoment: 2 }, requires: [{ id: 'floor', level: 1 }] },
      {
        cost: 15000,
        name: 'Superclub',
        effect: { capacity: 120, crowdDriftPerMoment: 5, riskCreepPerMoment: 1 },
        requires: [
          { id: 'floor', level: 2 },
          { id: 'sound', level: 2 },
        ],
      },
      {
        cost: 40000,
        name: 'Festival stage',
        effect: { capacity: 250, crowdDriftPerMoment: 10, riskCreepPerMoment: 1, credibilityPerNight: 3 },
        requires: [
          { id: 'floor', level: 3 },
          { id: 'sound', level: 3 },
          { id: 'security', level: 1 },
        ],
      },
    ],
    scene: 'The tier name shows on the sign, and the club scene keeps its size.',
  },
  {
    id: 'licence',
    category: 'unlocks',
    icon: 'licence',
    title: 'Late licence',
    blurb: 'Stay open until 5 am: three more moments of takings, and more risk.',
    levels: [{ cost: 8000, name: 'Open until 5 am', effect: { extraMoments: 3, extraHours: 2 } }],
    requires: [{ id: 'door', level: 2 }],
    scene: 'icon',
  },
  {
    id: 'clubnight',
    category: 'unlocks',
    icon: 'calendar',
    title: 'Club night',
    blurb: 'Pick a style for your regular night, like Techno Tuesdays. Its regulars come back, and bring friends.',
    levels: [
      {
        cost: 3500,
        name: 'Weekly club night',
        effect: {},
        notes: ['Nights in your club night style: +2 credibility and regulars at opening', 'More regulars each club night, up to +30'],
      },
    ],
    requires: [{ id: 'sound', level: 1 }],
    scene: 'icon',
  },
];

// What every club had before the starter kit could be bought. Saves from before then get these free,
// so their club looks the same as it did.
export const STARTER_KIT: readonly string[] = ['rig', 'ledfloor', 'ledwall', 'mirrorball', 'sign'];

export const levelOf = (levels: UpgradeLevels, id: string): number => levels[id] ?? 0;

export const upgradeById = (id: string): Upgrade | undefined => UPGRADES.find((u) => u.id === id);

// The level a player can buy next, or null at the top level.
export const nextLevel = (upgrade: Upgrade, levels: UpgradeLevels): UpgradeLevel | null =>
  upgrade.levels[levelOf(levels, upgrade.id)] ?? null;

// Prerequisites the player has not met yet.
export const missingPrerequisites = (upgrade: Upgrade, levels: UpgradeLevels): Prerequisite[] =>
  [...(upgrade.requires ?? []), ...(nextLevel(upgrade, levels)?.requires ?? [])].filter((p) => levelOf(levels, p.id) < p.level);

// Keep only known add-ons, at levels that exist.
export const cleanLevels = (raw: Readonly<Record<string, unknown>>): Record<string, number> => {
  const levels: Record<string, number> = {};
  UPGRADES.forEach((u) => {
    const value = raw[u.id];
    if (typeof value === 'number' && Number.isInteger(value) && value > 0) levels[u.id] = Math.min(value, u.levels.length);
  });
  return levels;
};

// The club's numbers for a night, after every add-on.
export interface ClubNumbers {
  capacity: number;
  hardCap: number;
  barSpendPerHead: number;
  crowdDriftPerMoment: number;
  lateCrowdDrift: number;
  riskCreepPerMoment: number;
  lateRiskCreep: number;
  startRisk: number;
  startCrowd: number;
  cashPerMoment: number;
  credibilityPerNight: number;
  momentsPerNight: number;
  closingHour: number;
  unlockedMoments: ReadonlySet<string>;
  blockedMoments: ReadonlySet<string>;
  // Bar staff and security guards on shift (src/staff.ts). Null: no staffing rules, every guest is served.
  staff: { bar: number; security: number } | null;
}

const activeEffects = (levels: UpgradeLevels): UpgradeEffect[] =>
  UPGRADES.flatMap((u) => {
    const level = u.levels[levelOf(levels, u.id) - 1];
    return level ? [level.effect] : [];
  });

export const clubNumbers = (levels: UpgradeLevels): ClubNumbers => {
  const effects = activeEffects(levels);
  type NumberKey = { [K in keyof UpgradeEffect]-?: UpgradeEffect[K] extends number | undefined ? K : never }[keyof UpgradeEffect];
  const total = (key: NumberKey): number => effects.reduce((sum, e) => sum + (e[key] ?? 0), 0);
  const capacity = TUNING.capacity + total('capacity');
  const riskCreep = Math.max(0, TUNING.riskCreepPerMoment + total('riskCreepPerMoment'));
  return {
    capacity,
    hardCap: capacity + (TUNING.hardCap - TUNING.capacity),
    barSpendPerHead: TUNING.barSpendPerHead + total('barSpendPerHead'),
    crowdDriftPerMoment: TUNING.crowdDriftPerMoment + total('crowdDriftPerMoment'),
    lateCrowdDrift: Math.max(0, TUNING.crowdDriftPerMoment - total('lateCrowdHold')),
    riskCreepPerMoment: riskCreep,
    lateRiskCreep: Math.max(0, riskCreep - total('lateRiskRelief')),
    startRisk: Math.max(0, TUNING.startRisk + total('startRisk')),
    startCrowd: total('startCrowd'),
    cashPerMoment: total('cashPerMoment'),
    credibilityPerNight: total('credibilityPerNight'),
    momentsPerNight: TUNING.momentsPerNight + total('extraMoments'),
    closingHour: TUNING.closingHour + total('extraHours'),
    unlockedMoments: new Set(effects.flatMap((e) => e.unlockMoments ?? [])),
    blockedMoments: new Set(effects.flatMap((e) => e.blockMoments ?? [])),
    staff: null,
  };
};

// Short lines for the upgrade screen: what a level does compared with no add-on.
export interface EffectLine {
  icon: IconKey;
  text: string;
}

export const effectLines = (effect: UpgradeEffect): EffectLine[] => {
  const lines: EffectLine[] = [];
  const add = (icon: IconKey, text: string): void => {
    lines.push({ icon, text });
  };
  const signed = (n: number): string => (n > 0 ? `+${n}` : `−${Math.abs(n)}`);
  if (effect.capacity) add('crowd', `Capacity ${signed(effect.capacity)}`);
  if (effect.barSpendPerHead) add('bar', `${signed(Math.round(effect.barSpendPerHead * 100))}¢ a head at the bar`);
  if (effect.crowdDriftPerMoment) add('crowd', `${signed(effect.crowdDriftPerMoment)} guests a moment`);
  if (effect.startCrowd) add('crowd', `${signed(effect.startCrowd)} guests at opening`);
  if (effect.lateCrowdHold) add('crowd', `${effect.lateCrowdHold} fewer leave late`);
  if (effect.cashPerMoment) add('cash', `${signed(effect.cashPerMoment)} a moment`);
  if (effect.credibilityPerNight) add('credibility', `${signed(effect.credibilityPerNight)} a night`);
  if (effect.riskCreepPerMoment) add('risk', `${signed(effect.riskCreepPerMoment)} risk a moment`);
  if (effect.lateRiskRelief) add('risk', `−${effect.lateRiskRelief} risk a moment late`);
  if (effect.startRisk) add('risk', `${signed(effect.startRisk)} starting risk`);
  if (effect.extraMoments) add('clock', `${signed(effect.extraMoments)} moments a night`);
  const title = (id: string): string => MOMENTS.find((m) => m.id === id)?.title ?? id;
  effect.unlockMoments?.forEach((id) => add('maxed', `New moment: ${title(id)}`));
  effect.blockMoments?.forEach((id) => add('locked', `No more: ${title(id)}`));
  return lines;
};
