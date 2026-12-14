// Heat: how hot a club is on the hottest clubs board. Shared by the game (src/hottest.ts) and the
// server (functions/), so both work it out the same way. No browser code here.

// Credibility counts most; a bigger club tier and a run of nights add to it.
export const HEAT = { perCredibility: 8, perTier: 120, perNight: 4, nightCap: 30 } as const;

export interface HeatInputs {
  credibility: number;
  tier: number;
  nights: number;
}

export const heatOf = ({ credibility, tier, nights }: HeatInputs): number =>
  Math.round(credibility * HEAT.perCredibility + tier * HEAT.perTier + Math.min(nights, HEAT.nightCap) * HEAT.perNight);
