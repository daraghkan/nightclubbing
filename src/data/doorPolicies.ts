// Tonight's door policy, picked on the pre-night screen (src/preNight.ts) and applied in bookNight (src/booking.ts).
// Normal changes nothing, so every balance figure from before door policies still holds for it.

import type { ClubNumbers } from './upgrades';

export type DoorPolicyId = 'strict' | 'normal' | 'free';

export interface DoorPolicy {
  id: DoorPolicyId;
  name: string;
  blurb: string;
  startCrowd: number;
  crowdDriftPerMoment: number;
  barSpendPerHead: number;
  startRisk: number;
  riskCreepPerMoment: number;
  credibilityPerNight: number;
}

export const DOOR_POLICIES: readonly DoorPolicy[] = [
  {
    id: 'strict',
    name: 'Strict door',
    blurb: 'Dress code, ID checks and a long wait. Fewer guests, but they spend more and cause less trouble.',
    startCrowd: -15,
    crowdDriftPerMoment: -5,
    barSpendPerHead: 0.1,
    startRisk: -5,
    riskCreepPerMoment: -1,
    credibilityPerNight: 1,
  },
  {
    id: 'normal',
    name: 'Normal door',
    blurb: 'A quick look and a stamp. Nothing changes.',
    startCrowd: 0,
    crowdDriftPerMoment: 0,
    barSpendPerHead: 0,
    startRisk: 0,
    riskCreepPerMoment: 0,
    credibilityPerNight: 0,
  },
  {
    id: 'free',
    name: 'Free entry',
    blurb: 'Doors wide open. A packed room early, but guests spend less and trouble walks in with them.',
    startCrowd: 20,
    crowdDriftPerMoment: 5,
    barSpendPerHead: -0.05,
    startRisk: 4,
    riskCreepPerMoment: 0,
    credibilityPerNight: -1,
  },
];

export const DEFAULT_DOOR: DoorPolicyId = 'normal';

export const isDoorPolicyId = (value: unknown): value is DoorPolicyId =>
  typeof value === 'string' && DOOR_POLICIES.some((p) => p.id === value);

export const doorPolicyById = (id: DoorPolicyId): DoorPolicy => {
  const policy = DOOR_POLICIES.find((p) => p.id === id);
  if (!policy) throw new Error(`Door policy ${id} is missing from DOOR_POLICIES.`);
  return policy;
};

export const applyDoorPolicy = (club: ClubNumbers, policy: DoorPolicy): ClubNumbers => ({
  ...club,
  startCrowd: club.startCrowd + policy.startCrowd,
  crowdDriftPerMoment: club.crowdDriftPerMoment + policy.crowdDriftPerMoment,
  barSpendPerHead: Math.max(0.1, club.barSpendPerHead + policy.barSpendPerHead),
  startRisk: Math.max(0, club.startRisk + policy.startRisk),
  riskCreepPerMoment: Math.max(0, club.riskCreepPerMoment + policy.riskCreepPerMoment),
  lateRiskCreep: Math.max(0, club.lateRiskCreep + policy.riskCreepPerMoment),
  credibilityPerNight: club.credibilityPerNight + policy.credibilityPerNight,
});
