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

  it('selects Pareto-top in SOTA and respects custom cutline in Balanced mode', () => {
    const pareto = [
      makeModel({ id: 'flagship', score: 96, monthlyTasks: 500 }),
      makeModel({ id: 'balanced', score: 90, monthlyTasks: 1400 }),
      makeModel({ id: 'cheap', score: 78, monthlyTasks: 5000 }),
    ];

    const sota = selectBestModel(pareto, 'sota', 96, 0.9);
    expect(sota?.model.id).toBe('flagship');
    expect(sota?.belowCutline).toBe(false);

    // 90% of 96 = 86.4 -> balanced (90) passes, cheap (78) fails
    const balanced90 = selectBestModel(pareto, 'balanced', 96, 0.9);
    expect(balanced90?.model.id).toBe('balanced');
    expect(balanced90?.belowCutline).toBe(false);

    // 80% of 96 = 76.8 -> cheap (78) passes and wins on volume
    const balanced80 = selectBestModel(pareto, 'balanced', 96, 0.8);
    expect(balanced80?.model.id).toBe('cheap');
    expect(balanced80?.belowCutline).toBe(false);

    // 95% of 96 = 91.2 -> only flagship (96) passes
    const balanced95 = selectBestModel(pareto, 'balanced', 96, 0.95);
    expect(balanced95?.model.id).toBe('flagship');
    expect(balanced95?.belowCutline).toBe(false);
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

  it('supports api-value metric (Pareto on score vs multiplier) and sorts paretoModels top-down by score', () => {
    const plans: PlanEntry[] = [
      {
        id: 'anthropic-20',
        providerId: 'anthropic',
        providerName: 'Anthropic',
        providerColor: '#D97757',
        name: 'Claude Pro',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'opus',
            displayName: 'Opus',
            score: 96,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 47.6,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
          {
            id: 'sonnet',
            displayName: 'Sonnet',
            score: 91,
            inputPer1M: 2,
            cachedInputPer1M: 0.1,
            outputPer1M: 10,
            multiplier: 33.3,
            multiplierOrigin: 'scaled',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
      {
        id: 'google-20',
        providerId: 'google',
        providerName: 'Google',
        providerColor: '#4285F4',
        name: 'Google AI Pro',
        priceUsd: 20,
        tierBucket: '20',
        models: [
          {
            id: 'carbon',
            displayName: 'Carbon',
            score: 95,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 15.5,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
          {
            id: 'neon',
            displayName: 'Neon',
            score: 90.5,
            inputPer1M: 3,
            cachedInputPer1M: 0.15,
            outputPer1M: 15,
            multiplier: 20.7,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
    ];

    const apiValueSota = computeComparisonRows(plans, {
      tab: '20',
      mode: 'sota',
      metric: 'api-value',
      task: { inputTokens: 10000, cacheHitRate: 0.5, outputTokens: 1000 },
      cutlineRatio: 0.9,
    });

    expect(apiValueSota[0].planId).toBe('anthropic-20');
    expect(apiValueSota[0].model.id).toBe('opus');
    expect(apiValueSota[0].relativePercent).toBe(100);
    expect(apiValueSota[0].normalizedBy).toBe('multiplier');
    expect(apiValueSota[0].monthlyApiValueUsd).toBe(952);
    // Opus dominates Sonnet on both score (96>91) and multiplier (47.6>33.3)
    expect(apiValueSota[0].paretoModels.map((m) => m.id)).toEqual(['opus']);

    // Google: Carbon (95, 15.5x) and Neon (90.5, 20.7x) are both Pareto-optimal, sorted top-down by score
    expect(apiValueSota[1].planId).toBe('google-20');
    expect(apiValueSota[1].model.id).toBe('carbon');
    expect(apiValueSota[1].paretoModels.map((m) => m.id)).toEqual(['carbon', 'neon']);
    expect(apiValueSota[1].relativePercent).toBe(Math.round((15.5 / 47.6) * 100));

    // In Balanced mode with api-value metric, Google picks Neon (20.7x > 15.5x) above 90% cutline (86.4)
    const apiValueBalanced = computeComparisonRows(plans, {
      tab: '20',
      mode: 'balanced',
      metric: 'api-value',
      task: { inputTokens: 10000, cacheHitRate: 0.5, outputTokens: 1000 },
      cutlineRatio: 0.9,
    });
    const googleBalanced = apiValueBalanced.find((r) => r.planId === 'google-20');
    expect(googleBalanced?.model.id).toBe('neon');
  });

  it('ranks passing plans above below-cutline plans and eliminates Carbon when dominated by Neon', () => {
    const plans: PlanEntry[] = [
      {
        id: 'google-20',
        providerId: 'google',
        providerName: 'Google',
        providerColor: '#4285F4',
        name: 'Google AI Pro',
        priceUsd: 19.99,
        tierBucket: '20',
        models: [
          {
            id: 'gemini-4-carbon',
            displayName: 'Gemini 4 Carbon',
            score: 60.0,
            inputPer1M: 4,
            cachedInputPer1M: 0.2,
            outputPer1M: 20,
            multiplier: 15.49,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
          {
            id: 'gemini-4-neon',
            displayName: 'Gemini 4 Neon',
            score: 62.0,
            inputPer1M: 3,
            cachedInputPer1M: 0.15,
            outputPer1M: 15,
            multiplier: 20.72,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
      {
        id: 'xai-30',
        providerId: 'xai',
        providerName: 'xAI',
        providerColor: '#111827',
        name: 'X Premium+',
        priceUsd: 30,
        tierBucket: '20',
        models: [
          {
            id: 'grok-4.7',
            displayName: 'Grok 4.7',
            score: 46.4,
            inputPer1M: 2,
            cachedInputPer1M: 0.5,
            outputPer1M: 6,
            multiplier: 30.8,
            multiplierOrigin: 'community',
            priceOrigin: 'litellm',
            lastVerifiedAt: '2026-12-14',
          },
        ],
      },
    ];

    const rows = computeComparisonRows(plans, {
      tab: '20',
      mode: 'balanced',
      metric: 'tasks',
      task: { inputTokens: 15000, cacheHitRate: 0.7, outputTokens: 2000 },
      cutlineRatio: 0.9,
    });

    // Google AI Pro passes 90% cutline (55.8) with Neon (62.0) and dominates Carbon (60.0)
    expect(rows[0].planId).toBe('google-20');
    expect(rows[0].model.id).toBe('gemini-4-neon');
    expect(rows[0].isWinner).toBe(true);
    expect(rows[0].relativePercent).toBe(100);
    expect(rows[0].paretoModels.map((m) => m.id)).toEqual(['gemini-4-neon']);

    // xAI Grok 4.7 (46.4 < 55.8) is below cutline so it ranks below Google and is unranked (0%)
    expect(rows[1].planId).toBe('xai-30');
    expect(rows[1].belowCutline).toBe(true);
    expect(rows[1].isWinner).toBe(false);
    expect(rows[1].relativePercent).toBe(0);
  });
});
