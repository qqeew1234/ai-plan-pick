import type { TierBucket } from './types.ts';

/**
 * Price ranges that map a subscription to a budget tab.
 * Documented in README ("Budget tiers"): $20 → $19.99–$30, $100 → $90–$120,
 * $200 → $190–$300. Plans outside every range are bucketed as "other".
 */
export const TIER_RANGES = {
  '20': { minUsd: 19.99, maxUsd: 30 },
  '100': { minUsd: 90, maxUsd: 120 },
  '200': { minUsd: 190, maxUsd: 300 },
} as const satisfies Record<Exclude<TierBucket, 'other'>, { minUsd: number; maxUsd: number }>;

export type BudgetTier = keyof typeof TIER_RANGES;

const BUDGET_TIERS = Object.keys(TIER_RANGES) as BudgetTier[];

export function classifyTierBucket(priceUsd: number): TierBucket {
  for (const tier of BUDGET_TIERS) {
    const range = TIER_RANGES[tier];
    if (priceUsd >= range.minUsd && priceUsd <= range.maxUsd) return tier;
  }
  return 'other';
}
