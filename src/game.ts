import { MOMENTS, TUNING } from './data/moments';
import type { Choice, Effect, Moment, Outcome, Phase, Requirement } from './data/moments';
import type { ClubNumbers } from './data/upgrades';
import type { StatBlock } from './data/classes';
import { NEUTRAL_STATS, chanceFor, meetsCheck } from './rpg';
import { barTakings, hasStaffFor, shortCreep, troubleScale } from './staff';
import type { IconKey } from './ui/icons';

export interface Stats {
  cash: number;
  credibility: number;
  crowd: number;
  risk: number;
}

export interface LogEntry {
  momentId: string;
  momentTitle: string;
  icon: IconKey;
  choiceLabel: string;
  text: string;
  effect: Effect;
  staff: Outcome['staff'];
  gamble: 'win' | 'lose' | null;
}

export interface Night {
  club: ClubNumbers;
  stats: Stats;
  startCash: number;
  startCredibility: number;
  crowdPeak: number;
  takings: number;
  index: number;
  current: Moment | null;
  used: Set<string>;
  log: LogEntry[];
  shutDown: boolean;
  // Credibility the club's upgrades added at closing time.
  upgradeCredibility: number;
  // The owner's and crew's stats (src/rpg.ts): they shift gamble odds and open stat checks.
  skills: StatBlock;
  // Bar takings lost to slow service, and moments with too few guards for the crowd (src/staff.ts).
  lostTakings: number;
  shortGuardMoments: number;
}

export interface Resolution {
  entry: LogEntry;
  takings: number;
}


const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, value));

export const clockLabel = (index: number, club: ClubNumbers): string => {
  const start = TUNING.openingHour * 60;
  const end = club.closingHour * 60;
  const total = start + Math.round(((end - start) * index) / club.momentsPerNight);
  const hour24 = Math.floor(total / 60) % 24;
  const minutes = total % 60;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  const suffix = hour24 >= 12 ? 'pm' : 'am';
  return `${hour12}:${minutes.toString().padStart(2, '0')} ${suffix}`;
};

export const nightProgress = (index: number, club: ClubNumbers): number => clamp(index / club.momentsPerNight, 0, 1);

const phaseFor = (index: number, club: ClubNumbers): Phase => {
  const progress = index / club.momentsPerNight;
  if (progress < 0.3) return 'early';
  if (progress < 0.7) return 'mid';
  return 'late';
};

const meets = (req: Requirement | undefined, stats: Stats): boolean => {
  if (!req) return true;
  if (req.minCrowd !== undefined && stats.crowd < req.minCrowd) return false;
  if (req.maxCrowd !== undefined && stats.crowd > req.maxCrowd) return false;
  if (req.minCredibility !== undefined && stats.credibility < req.minCredibility) return false;
  return true;
};

const pickRandom = <T>(items: readonly T[]): T | undefined => items[Math.floor(Math.random() * items.length)];

// A locked moment appears only once an add-on unlocks it; an add-on can also block a moment.
const available = (moment: Moment, club: ClubNumbers): boolean =>
  !club.blockedMoments.has(moment.id) && (!moment.locked || club.unlockedMoments.has(moment.id));

const drawMoment = (night: Night): Moment | null => {
  const phase = phaseFor(night.index, night.club);
  const unused = MOMENTS.filter((m) => !night.used.has(m.id) && available(m, night.club));
  const eligible = unused.filter((m) => meets(m.requires, night.stats));
  const inPhase = eligible.filter((m) => m.phases.includes(phase));
  return pickRandom(inPhase) ?? pickRandom(eligible) ?? pickRandom(unused) ?? null;
};

export const startNight = (cash: number, credibility: number, club: ClubNumbers, skills: StatBlock = NEUTRAL_STATS): Night => {
  const crowd = Math.round(TUNING.startCrowdBase + credibility * TUNING.startCrowdPerCredibility) + club.startCrowd;
  const night: Night = {
    club,
    stats: { cash, credibility, crowd, risk: club.startRisk },
    startCash: cash,
    startCredibility: credibility,
    crowdPeak: crowd,
    takings: 0,
    index: 0,
    current: null,
    used: new Set(),
    log: [],
    shutDown: false,
    upgradeCredibility: 0,
    skills,
    lostTakings: 0,
    shortGuardMoments: 0,
  };
  night.current = drawMoment(night);
  if (night.current) night.used.add(night.current.id);
  return night;
};

const applyEffect = (stats: Stats, effect: Effect, hardCap: number): Stats => ({
  cash: Math.round(stats.cash + (effect.cash ?? 0)),
  credibility: clamp(stats.credibility + (effect.credibility ?? 0), 0, 100),
  crowd: clamp(stats.crowd + (effect.crowd ?? 0), 0, hardCap),
  risk: clamp(stats.risk + (effect.risk ?? 0), 0, TUNING.riskShutdown),
});

const resolveChoice = (choice: Choice, skills: StatBlock): { outcome: Outcome; gamble: 'win' | 'lose' | null } => {
  if ('outcome' in choice) return { outcome: choice.outcome, gamble: null };
  const won = Math.random() < chanceFor(choice.gamble, skills);
  return won ? { outcome: choice.gamble.win, gamble: 'win' } : { outcome: choice.gamble.lose, gamble: 'lose' };
};

export const choose = (night: Night, choiceIndex: number): Resolution | null => {
  const moment = night.current;
  const choice = moment?.choices[choiceIndex];
  if (!moment || !choice || !meetsCheck(choice, night.skills) || !hasStaffFor(choice, night.club.staff)) return null;

  const { outcome, gamble } = resolveChoice(choice, night.skills);
  const staff = night.club.staff;
  if (staff && outcome.staff) {
    night.club = {
      ...night.club,
      staff: {
        bar: Math.max(0, staff.bar + (outcome.staff.bar ?? 0)),
        security: Math.max(0, staff.security + (outcome.staff.security ?? 0)),
      },
    };
  }
  const { club } = night;
  // Risk a choice brings lands harder with too few guards for the crowd, and a little softer with a spare one.
  const risk = outcome.effect.risk ?? 0;
  const effect: Effect = risk > 0 ? { ...outcome.effect, risk: Math.round(risk * troubleScale(night.stats.crowd, club.staff)) } : outcome.effect;
  night.stats = applyEffect(night.stats, effect, club.hardCap);

  const phase = phaseFor(night.index, night.club);
  const drift =
    phase === 'late'
      ? -club.lateCrowdDrift
      : club.crowdDriftPerMoment + Math.round(night.stats.credibility * TUNING.crowdDriftPerCredibility);
  const overCapacity = Math.max(0, night.stats.crowd - club.capacity);
  const creep = phase === 'late' ? club.lateRiskCreep : club.riskCreepPerMoment;
  const short = shortCreep(night.stats.crowd, club.staff);
  if (short > 0) night.shortGuardMoments += 1;
  night.stats = applyEffect(night.stats, { crowd: drift, risk: creep + short + Math.round(overCapacity / 5) }, club.hardCap);

  const bar = barTakings(night.stats.crowd, club.barSpendPerHead, club.staff);
  night.lostTakings += bar.lost;
  const takings = Math.round(bar.takings) + club.cashPerMoment;
  night.stats.cash += takings;
  night.takings += takings;
  night.crowdPeak = Math.max(night.crowdPeak, night.stats.crowd);

  const entry: LogEntry = {
    momentId: moment.id,
    momentTitle: moment.title,
    icon: moment.icon,
    choiceLabel: choice.label,
    text: outcome.text,
    effect,
    staff: outcome.staff,
    gamble,
  };
  night.log.push(entry);

  if (night.stats.risk >= TUNING.riskShutdown) {
    night.shutDown = true;
    night.stats.credibility = clamp(night.stats.credibility - TUNING.shutdownCredibilityPenalty, 0, 100);
  }
  return { entry, takings };
};

export const advance = (night: Night): void => {
  night.index += 1;
  if (night.shutDown || night.index >= night.club.momentsPerNight) {
    if (!night.shutDown && night.current !== null) {
      const before = night.stats.credibility;
      night.stats.credibility = clamp(before + night.club.credibilityPerNight, 0, 100);
      night.upgradeCredibility = night.stats.credibility - before;
    }
    night.current = null;
    return;
  }
  night.current = drawMoment(night);
  if (night.current) night.used.add(night.current.id);
};

export const isOver = (night: Night): boolean => night.current === null;

const entryScore = (entry: LogEntry): number =>
  (entry.effect.cash ?? 0) / 10 + (entry.effect.credibility ?? 0) * 2 + (entry.effect.crowd ?? 0) / 2;

export const highlights = (night: Night): LogEntry[] => {
  const picks: LogEntry[] = [];
  const wins = night.log.filter((e) => e.gamble === 'win').sort((a, b) => entryScore(b) - entryScore(a));
  const best = [...night.log].sort((a, b) => entryScore(b) - entryScore(a));
  const worst = [...night.log].sort((a, b) => entryScore(a) - entryScore(b));

  const firstWin = wins[0];
  if (firstWin) picks.push(firstWin);
  const firstBest = best.find((e) => !picks.includes(e));
  if (firstBest && entryScore(firstBest) > 0) picks.push(firstBest);
  if (night.shutDown) {
    const last = night.log[night.log.length - 1];
    if (last && !picks.includes(last)) picks.unshift(last);
  } else {
    const firstWorst = worst[0];
    if (picks.length < 2 && firstWorst && entryScore(firstWorst) < 0 && !picks.includes(firstWorst)) {
      picks.push(firstWorst);
    }
  }
  return picks.slice(0, 2);
};
