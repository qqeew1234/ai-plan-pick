import { describe, expect, it, vi } from 'vitest';
import {
  extractGenaiPrices,
  extractLitellmPrices,
  mergePlanData,
  parseAwesomeCodingPlanMarkdown,
} from '../lib/parsers.ts';
import { PlansLatestSchema, type OverridesFile, type PlansLatest } from '../../src/lib/types.ts';

const SAMPLE_MARKDOWN = `
# Awesome Coding Plan

| 厂商 | 价格(mo) | 官方说明 | 额度倍率(5h) | 额度倍率(w) | 💰额度价值(mo) | ⏫额度倍率(mo) |
|---|---|---|---|---|---|---|
| <img src="a.svg" /> [Claude Pro](https://claude.ai) (Claude Code claude-opus-5.5 更新于 2026-11-24) | $20.00 | More usage | 1.9 | 11.9 | $952 | 47.6 |
| <img src="g.svg" /> [Google AI Ultra 20TB 5x](https://antigravity.google) (Antigravity gemini-4-carbon) | ₺1989.99 (折合 $39.99，美区 $99.99) | Even more | 2.44 | 8.55 | $1368 | 34.2（如果按美区价格 $99.99 为 13.68） |
| [Aliyun Lite](https://aliyun.com) (qwen4-max) | ￥39.00 | Credits | / | / | / | ~25 (无折扣时5) |
| [Broken Row](https://example.com) | $20.00 | N/A | / | / | / | / |
`;

const SAMPLE_OVERRIDES: OverridesFile = {
  providers: [
    { id: 'anthropic', name: 'Anthropic', color: '#D97757' },
    { id: 'google', name: 'Google', color: '#4285F4' },
  ],
  plans: [
    {
      id: 'anthropic-pro-20',
      providerId: 'anthropic',
      name: 'Claude Pro',
      priceUsd: 20,
      tierBucket: '20',
      tierRatioFrom: null,
      models: [
        {
          id: 'claude-opus-5-5',
          displayName: 'Claude Opus 5.5',
          priceKey: 'claude-opus-5-5',
          score: 96,
          scoreSource: 'curated',
          multiplierOverride: null,
          multiplierFallback: 40,
          multiplierSource: 'community',
          matchTokens: ['Claude Pro', 'claude-opus-5.5'],
          fallbackPrice: { inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20 },
        },
      ],
    },
    {
      id: 'anthropic-max-200',
      providerId: 'anthropic',
      name: 'Claude Max 20x',
      priceUsd: 200,
      tierBucket: '200',
      tierRatioFrom: { planId: 'anthropic-pro-20', ratio: 20 },
      models: [],
    },
    {
      id: 'google-ai-ultra-100',
      providerId: 'google',
      name: 'Google AI Ultra',
      priceUsd: 99.99,
      tierBucket: '100',
      tierRatioFrom: null,
      models: [
        {
          id: 'gemini-4-carbon',
          displayName: 'Gemini 4 Carbon',
          priceKey: 'gemini/gemini-4-carbon',
          score: 95,
          scoreSource: 'curated',
          multiplierOverride: null,
          multiplierFallback: 12,
          multiplierSource: 'community',
          matchTokens: ['Google AI Ultra', 'gemini-4-carbon'],
          fallbackPrice: { inputPer1M: 4, cachedInputPer1M: 0.2, outputPer1M: 20 },
        },
      ],
    },
  ],
};

describe('fetch-data parsers & fallback safety', () => {
  it('parses monthly multiplier column, US price conversions, and parentheticals cleanly', () => {
    const res = parseAwesomeCodingPlanMarkdown(SAMPLE_MARKDOWN);
    expect(res.tableFound).toBe(true);
    expect(res.rows).toHaveLength(3);

    const claude = res.rows.find((r) => r.cleanName.includes('Claude Pro'));
    expect(claude?.multiplier).toBe(47.6);
    expect(claude?.priceUsd).toBe(20);

    const googleUltra = res.rows.find((r) => r.cleanName.includes('Google AI Ultra'));
    expect(googleUltra?.multiplier).toBe(13.68);
    expect(googleUltra?.priceUsd).toBe(99.99);

    const aliyun = res.rows.find((r) => r.cleanName.includes('Aliyun Lite'));
    expect(aliyun?.multiplier).toBe(25);
  });

  it('handles broken/corrupted markdown without crashing and preserves previous fallback values', () => {
    const brokenMd = '<<< NOT A TABLE AT ALL >>>\n| col1 | col2 |\n| broken | NaN |';
    const parsed = parseAwesomeCodingPlanMarkdown(brokenMd);
    expect(parsed.tableFound).toBe(false);
    expect(parsed.rows).toHaveLength(0);

    const previousPlans: PlansLatest = {
      schemaVersion: 1,
      updatedAt: '2026-12-13T03:00:00.000Z',
      dataHealth: { pricesStatus: 'ok', multipliersStatus: 'ok', fallbackUsedCount: 0 },
      sources: [
        { name: 'BerriAI/litellm', license: 'MIT', url: 'https://github.com/BerriAI/litellm', modified: true },
      ],
      plans: [
        {
          id: 'anthropic-pro-20',
          providerId: 'anthropic',
          providerName: 'Anthropic',
          providerColor: '#D97757',
          name: 'Claude Pro',
          priceUsd: 20,
          tierBucket: '20',
          models: [
            {
              id: 'claude-opus-5-5',
              displayName: 'Claude Opus 5.5',
              score: 96,
              inputPer1M: 4,
              cachedInputPer1M: 0.2,
              outputPer1M: 20,
              multiplier: 45.5,
              multiplierOrigin: 'community',
              priceOrigin: 'litellm',
              lastVerifiedAt: '2026-12-13',
            },
          ],
        },
      ],
    };

    const merged = mergePlanData({
      overrides: SAMPLE_OVERRIDES,
      litellmPrices: {},
      parsedRows: parsed.rows,
      previousPlans,
      nowIso: '2026-12-14T03:00:00.000Z',
      pricesFetchOk: false,
      multipliersFetchOk: false,
    });

    const pro = merged.plans.find((p) => p.id === 'anthropic-pro-20');
    expect(pro?.models[0].multiplier).toBe(45.5);
    expect(pro?.models[0].multiplierOrigin).toBe('fallback');
    expect(merged.dataHealth.multipliersStatus).toBe('fallback');
    expect(merged.dataHealth.fallbackUsedCount).toBeGreaterThan(0);

    // Must still pass strict Zod schema and contain MIT + CC BY 4.0 licenses
    const validated = PlansLatestSchema.parse(merged);
    const licenses = validated.sources.map((s) => s.license);
    expect(licenses).toContain('MIT');
    expect(licenses).toContain('CC BY 4.0');
  });

  it('rejects >5x or <0.2x outlier jumps against previous valid multiplier', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const previousPlans: PlansLatest = {
      schemaVersion: 1,
      updatedAt: '2026-12-13T03:00:00.000Z',
      dataHealth: { pricesStatus: 'ok', multipliersStatus: 'ok', fallbackUsedCount: 0 },
      sources: [
        { name: 'BerriAI/litellm', license: 'MIT', url: 'https://github.com/BerriAI/litellm', modified: true },
      ],
      plans: [
        {
          id: 'anthropic-pro-20',
          providerId: 'anthropic',
          providerName: 'Anthropic',
          providerColor: '#D97757',
          name: 'Claude Pro',
          priceUsd: 20,
          tierBucket: '20',
          models: [
            {
              id: 'claude-opus-5-5',
              displayName: 'Claude Opus 5.5',
              score: 96,
              inputPer1M: 4,
              cachedInputPer1M: 0.2,
              outputPer1M: 20,
              multiplier: 20,
              multiplierOrigin: 'community',
              priceOrigin: 'litellm',
              lastVerifiedAt: '2026-12-13',
            },
          ],
        },
      ],
    };

    const merged = mergePlanData({
      overrides: SAMPLE_OVERRIDES,
      litellmPrices: extractLitellmPrices(
        {
          'claude-opus-5-5': {
            input_cost_per_token: 0.000004,
            cache_read_input_token_cost: 0.0000002,
            output_cost_per_token: 0.00002,
          },
        },
        ['claude-opus-5-5']
      ),
      parsedRows: [
        {
          rawName: 'Claude Pro (claude-opus-5.5)',
          cleanName: 'Claude Pro (claude-opus-5.5)',
          priceUsd: 20,
          multiplier: 150, // 7.5x jump from 20 -> outlier!
        },
      ],
      previousPlans,
      nowIso: '2026-12-14T03:00:00.000Z',
      pricesFetchOk: true,
      multipliersFetchOk: true,
    });

    const pro = merged.plans.find((p) => p.id === 'anthropic-pro-20');
    expect(pro?.models[0].multiplier).toBe(20);
    expect(pro?.models[0].multiplierOrigin).toBe('fallback');
    expect(warnSpy).toHaveBeenCalled();

    warnSpy.mockRestore();
  });

  it('scales tierRatioFrom plans accurately (Claude Max 20x = 2x Pro multiplier)', () => {
    const parsed = parseAwesomeCodingPlanMarkdown(SAMPLE_MARKDOWN);
    const merged = mergePlanData({
      overrides: SAMPLE_OVERRIDES,
      litellmPrices: {},
      parsedRows: parsed.rows,
      previousPlans: null,
      nowIso: '2026-12-14T03:00:00.000Z',
      pricesFetchOk: false,
      multipliersFetchOk: true,
    });

    const pro = merged.plans.find((p) => p.id === 'anthropic-pro-20');
    const max20 = merged.plans.find((p) => p.id === 'anthropic-max-200');
    expect(pro?.models[0].multiplier).toBe(47.6);
    // ratio 20 / ($200 / $20) = 2x -> 47.6 * 2 = 95.2
    expect(max20?.models[0].multiplier).toBe(95.2);
    expect(max20?.models[0].multiplierOrigin).toBe('scaled');
  });

  it('scales secondary model multiplier using multiplierRatio and marks origin scaled', () => {
    const parsed = parseAwesomeCodingPlanMarkdown(SAMPLE_MARKDOWN);
    const overridesWithRatio: OverridesFile = {
      ...SAMPLE_OVERRIDES,
      plans: [
        {
          ...SAMPLE_OVERRIDES.plans[0],
          models: [
            ...SAMPLE_OVERRIDES.plans[0].models,
            {
              id: 'claude-sonnet-5-5',
              displayName: 'Claude Sonnet 5.5',
              priceKey: 'claude-sonnet-5-5',
              score: 91,
              scoreSource: 'curated',
              multiplierOverride: null,
              multiplierFallback: 33.3,
              multiplierRatio: 0.7,
              multiplierSource: 'community',
              matchTokens: ['Claude Pro', 'claude-opus-5.5'],
              fallbackPrice: { inputPer1M: 2, cachedInputPer1M: 0.1, outputPer1M: 10 },
            },
          ],
        },
      ],
    };

    const merged = mergePlanData({
      overrides: overridesWithRatio,
      litellmPrices: {},
      parsedRows: parsed.rows,
      previousPlans: null,
      nowIso: '2026-12-14T03:00:00.000Z',
      pricesFetchOk: false,
      multipliersFetchOk: true,
    });

    const sonnet = merged.plans[0].models.find((m) => m.id === 'claude-sonnet-5-5');
    // 47.6 * 0.7 = 33.32
    expect(sonnet?.multiplier).toBe(33.32);
    expect(sonnet?.multiplierOrigin).toBe('scaled');
  });

  it('falls back to live pydantic/genai-prices and derives tierBucket automatically when omitted', () => {
    const genaiPrices = extractGenaiPrices(
      [
        {
          id: 'anthropic',
          models: [
            {
              id: 'claude-opus-5-5',
              prices: { input_mtok: { base: 4 }, cache_read_mtok: 0.2, output_mtok: 20 },
            },
          ],
        },
      ],
      ['claude-opus-5-5']
    );

    expect(genaiPrices['claude-opus-5-5']?.priceOrigin).toBe('genai-prices');
    expect(genaiPrices['claude-opus-5-5']?.inputPer1M).toBe(4);
    expect(genaiPrices['claude-opus-5-5']?.outputPer1M).toBe(20);

    const overridesNoBucket: OverridesFile = {
      providers: SAMPLE_OVERRIDES.providers,
      plans: [
        {
          ...SAMPLE_OVERRIDES.plans[0],
          tierBucket: undefined,
        },
      ],
    };

    const merged = mergePlanData({
      overrides: overridesNoBucket,
      litellmPrices: {},
      genaiPrices,
      parsedRows: [],
      previousPlans: null,
      nowIso: '2026-12-14T03:00:00.000Z',
      pricesFetchOk: true,
      multipliersFetchOk: false,
    });

    expect(merged.plans[0].tierBucket).toBe('20');
    expect(merged.plans[0].models[0].priceOrigin).toBe('genai-prices');
  });
});
