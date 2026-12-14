import { describe, expect, it } from 'vitest';
import {
  calculateMonthlyTasks,
  calculateTaskCost,
  classifyTierBucket,
  computeComparisonRows,
  filterPareto,
  formatMonthlyTasks,
  selectBestModel,
  type EvaluatedModel,
} from '../calculator.ts';
import type { PlanEntry } from '../types.ts';

function makeModel(overrides: Partial<EvaluatedModel> = {}): EvaluatedModel {
  return {
    id: 'm1',
    displayName: 'Model 1',
    score: 90,
    inputPer1M: 4,
    cachedInputPer1M: 0.2,
    outputPer1M: 20,
    multiplier: 20,
    multiplierOrigin: 'community',
    priceOrigin: 'litellm',
    lastVerifiedAt: '2026-12-14',
    taskCost: 0.05,
    monthlyTasks: 8000,
    tasksPerDollar: 400,
    ...overrides,
  };
}

describe('calculator.ts', () => {
  it('classifies tier buckets accurately', () => {
    expect(classifyTierBucket(19.99)).toBe('20');
    expect(classifyTierBucket(20)).toBe('20');
    expect(classifyTierBucket(30)).toBe('20');
    expect(classifyTierBucket(99.99)).toBe('100');
    expect(classifyTierBucket(100)).toBe('100');
    expect(classifyTierBucket(200)).toBe('200');
    expect(classifyTierBucket(249.99)).toBe('200');
    expect(classifyTierBucket(50)).toBe('other');
  });

  it('calculates task cost with 0%, 70%, and 100% cache hit rates', () => {
    const model = { inputPer1M: 10, cachedInputPer1M: 1, outputPer1M: 30 };

    // 0% cache: (10000*10 + 0 + 1000*30) / 1e6 = 0.13
    expect(
      calculateTaskCost(model, { inputTokens: 10000, cacheHitRate: 0, outputTokens: 1000 })
    ).toBeCloseTo(0.13, 8);

    // 70% cache: (3000*10 + 7000*1 + 1000*30) / 1e6 = 0.067
    expect(
      calculateTaskCost(model, { inputTokens: 10000, cacheHitRate: 0.7, outputTokens: 1000 })
    ).toBeCloseTo(0.067, 8);

    // 100% cache: (0 + 10000*1 + 1000*30) / 1e6 = 0.04
    expect(
      calculateTaskCost(model, { inputTokens: 10000, cacheHitRate: 1, outputTokens: 1000 })
    ).toBeCloseTo(0.04, 8);
  });

  it('guards against zero division, zero tokens, and invalid inputs', () => {
    const model = { inputPer1M: 5, cachedInputPer1M: 0.5, outputPer1M: 20 };
    expect(
      calculateTaskCost(model, { inputTokens: 0, cacheHitRate: 0.5, outputTokens: 0 })
    ).toBe(0);
    expect(calculateMonthlyTasks(20, 25, 0)).toBe(0);
    expect(calculateMonthlyTasks(0, 25, 0.05)).toBe(0);
    expect(calculateMonthlyTasks(20, -5, 0.05)).toBe(0);
    expect(calculateMonthlyTasks(20, 25, Number.NaN)).toBe(0);
  });

  it('filters strictly dominated models in filterPareto', () => {
    const models = [
      makeModel({ id: 'flagship', score: 95, monthlyTasks: 500 }),
      makeModel({ id: 'balanced', score: 90, monthlyTasks: 1200 }),
      makeModel({ id: 'dominated', score: 88, monthlyTasks: 1000 }), // dominated by balanced
      makeModel({ id: 'fast', score: 80, monthlyTasks: 3000 }),
      makeModel({ id: 'tie1', score: 90, monthlyTasks: 1200 }), // identical tie should not eliminate balanced
    ];

    const pareto = filterPareto(models);
    const ids = pareto.map((m) => m.id);
    expect(ids).toContain('flagship');
    expect(ids).toContain('balanced');
    expect(ids).toContain('fast');
    expect(ids).toContain('tie1');
    expect(ids).not.toContain('dominated');
  });

  it('selects highest score in SOTA mode and highest volume above cutline in Balanced mode', () => {
    const pareto = [
      makeModel({ id: 'flagship', score: 96, monthlyTasks: 500 }),
      makeModel({ id: 'balanced', score: 90, monthlyTasks: 1400 }),
      makeModel({ id: 'cheap', score: 75, monthlyTasks: 5000 }),
    ];

    const sota = selectBestModel(pareto, 'sota', 96, 0.9);
    expect(sota?.model.id).toBe('flagship');
    expect(sota?.belowCutline).toBe(false);

    // 90% of 96 = 86.4 -> balanced (90) passes, cheap (75) fails
    const balanced = selectBestModel(pareto, 'balanced', 96, 0.9);
    expect(balanced?.model.id).toBe('balanced');
    expect(balanced?.belowCutline).toBe(false);
  });

  it('marks belowCutline when no model in a plan meets the 90% global cutline', () => {
    const weakPlanModels = [
      makeModel({ id: 'weak-best', score: 82, monthlyTasks: 900 }),
      makeModel({ id: 'weak-fast', score: 70, monthlyTasks: 2500 }),
    ];

    // Global max score = 100 -> cutline = 90
    const res = selectBestModel(weakPlanModels, 'balanced', 100, 0.9);
    expect(res?.model.id).toBe('weak-best');
    expect(res?.belowCutline).toBe(true);
  });

  it('rounds display monthly tasks (<100 to 1, >=100 to nearest 10)', () => {
    expect(formatMonthlyTasks(0)).toBe(0);
    expect(formatMonthlyTasks(83.6)).toBe(84);
    expect(formatMonthlyTasks(99.4)).toBe(99);
    expect(formatMonthlyTasks(1243)).toBe(1240);
    expect(formatMonthlyTasks(1246)).toBe(1250);
  });

  it('normalizes budget tabs and Best Tier per-provider tasksPerDollar with #1 = 100%', () => {
    const plans: PlanEntry[] = [
      {
        id: 'prov-a-20',
        providerId: 'prov-a',
        providerName: 'Provider A',
        providerColor: '#111',
        name: 'A $20',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'a-pro',
            displayName: 'A Pro',
            score: 95,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 20,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
      {
        id: 'prov-a-200',
        providerId: 'prov-a',
        providerName: 'Provider A',
        providerColor: '#111',
        name: 'A $200 (2x efficiency)',
        priceUsd: 200,
        tierBucket: '200',
        models: [
          {
            id: 'a-pro',
            displayName: 'A Pro',
            score: 95,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 40, // 2x tasks per dollar vs $20 plan
            multiplierOrigin: 'scaled',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
      {
        id: 'prov-b-20',
        providerId: 'prov-b',
        providerName: 'Provider B',
        providerColor: '#222',
        name: 'B $20',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'b-pro',
            displayName: 'B Pro',
            score: 95,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 10,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
    ];

    const task = { inputTokens: 10000, cacheHitRate: 0.5, outputTokens: 1000 };

    const tab20 = computeComparisonRows(plans, { tab: '20', mode: 'sota', task });
    expect(tab20).toHaveLength(2);
    expect(tab20[0].planId).toBe('prov-a-20');
    expect(tab20[0].relativePercent).toBe(100);
    expect(tab20[0].isWinner).toBe(true);
    expect(tab20[1].planId).toBe('prov-b-20');
    expect(tab20[1].relativePercent).toBe(50);

    const bestTier = computeComparisonRows(plans, { tab: 'best-tier', mode: 'sota', task });
    expect(bestTier).toHaveLength(2);
    expect(bestTier[0].planId).toBe('prov-a-200');
    expect(bestTier[0].relativePercent).toBe(100);
    expect(bestTier[0].normalizedBy).toBe('tasksPerDollar');
    expect(bestTier[1].planId).toBe('prov-b-20');
    expect(bestTier[1].relativePercent).toBe(25);
  });
});
