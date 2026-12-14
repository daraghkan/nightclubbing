// The shared street: friends' clubs, visits and tips. Nothing a visitor does can hurt a club.
// A visitor can tip each club once a day. A tip gives the club TIP.cash and TIP.credibility (claimed by its
// owner from the street screen) and the visitor VISITOR_CASH. Limits stop tips being farmed with many
// guest accounts: a visitor is paid for at most VISITS_PAID_PER_DAY visits a day, and a club takes at
// most TIPS_PER_CLUB_PER_DAY tips a day.

export const TIP = { cash: 100, credibility: 1 } as const;
export const VISITOR_CASH = 50;
export const VISITS_PAID_PER_DAY = 3;
export const TIPS_PER_CLUB_PER_DAY = 5;
export const MAX_FRIENDS = 100;

// The day in Melbourne, where the game is set, so "once a day" turns over at local midnight.
export const today = (): string => new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Melbourne' });

// The parts of a save other players may see in a visit: the club's look, never the owner's name or cash.
export const publicView = (progressJson: string): Record<string, unknown> => {
  const p = JSON.parse(progressJson) as Record<string, unknown>;
  const rpg = typeof p.rpg === 'object' && p.rpg !== null ? (p.rpg as Record<string, unknown>) : null;
  return {
    upgrades: p.upgrades ?? {},
    decor: p.decor ?? null,
    lastStyle: p.lastStyle ?? null,
    credibility: p.credibility ?? 0,
    ownerLook: p.ownerLook ?? null,
    crewLooks: p.crewLooks ?? [],
    rpg: rpg ? { ownerClass: rpg.ownerClass, crew: rpg.crew ?? [], xp: 0, perks: [] } : null,
  };
};
