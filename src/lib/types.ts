import { z } from 'zod';

export type TierBucket = '20' | '100' | '200' | 'other';
export type ViewTab = '20' | '100' | '200' | 'best-tier';
export type SelectionMode = 'sota' | 'balanced';
export type CompareMetric = 'tasks' | 'api-value';
export type MultiplierOrigin = 'override' | 'community' | 'scaled' | 'fallback';
export type PriceOrigin =
  | 'litellm'
  | 'litellm-estimated-cache'
  | 'genai-prices'
  | 'fallback'
  | 'override';
export type Lang = 'en' | 'ko';

export interface LocalizedText {
  en: string;
  ko: string;
}

export interface TaskPreset {
  id: string;
  label: LocalizedText;
  description: LocalizedText;
  inputTokens: number;
  cacheHitRate: number;
  outputTokens: number;
}

export interface TaskPresetsFile {
  presets: TaskPreset[];
}

export interface TaskConfig {
  inputTokens: number;
  cacheHitRate: number;
  outputTokens: number;
}

export interface ProviderInfo {
  id: string;
  name: string;
  color: string;
}

export interface FallbackPrice {
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
}

export interface OverrideModelConfig {
  id: string;
  displayName: string;
  priceKey: string;
  score: number;
  scoreSource: string;
  multiplierOverride: number | null;
  multiplierFallback: number;
  multiplierRatio?: number;
  multiplierSource: 'override' | 'community';
  matchTokens?: string[];
  fallbackPrice: FallbackPrice;
}

export interface OverridePlanConfig {
  id: string;
  providerId: string;
  name: string;
  priceUsd: number;
  tierBucket?: TierBucket;
  tierRatioFrom: { planId: string; ratio: number } | null;
  models: OverrideModelConfig[];
}

export interface OverridesFile {
  providers: ProviderInfo[];
  plans: OverridePlanConfig[];
}

export const TierBucketSchema = z.enum(['20', '100', '200', 'other']);
export const MultiplierOriginSchema = z.enum(['override', 'community', 'scaled', 'fallback']);
export const PriceOriginSchema = z.enum([
  'litellm',
  'litellm-estimated-cache',
  'genai-prices',
  'fallback',
  'override',
]);

export const PlanModelEntrySchema = z.object({
  id: z.string().min(1).max(100),
  displayName: z.string().min(1).max(120),
  score: z.number().positive().max(1000),
  inputPer1M: z.number().gt(0).lt(500),
  cachedInputPer1M: z.number().min(0).lt(500),
  outputPer1M: z.number().gt(0).lt(1000),
  multiplier: z.number().min(0.5).max(300),
  multiplierOrigin: MultiplierOriginSchema,
  priceOrigin: PriceOriginSchema,
  lastVerifiedAt: z.string().min(1).max(40),
});

export type PlanModelEntry = z.infer<typeof PlanModelEntrySchema>;

export const PlanEntrySchema = z.object({
  id: z.string().min(1).max(100),
  providerId: z.string().min(1).max(100),
  providerName: z.string().min(1).max(120),
  providerColor: z.string().min(1).max(32),
  name: z.string().min(1).max(120),
  priceUsd: z.number().positive().max(100000),
  tierBucket: TierBucketSchema,
  models: z.array(PlanModelEntrySchema).min(1).max(50),
});

export type PlanEntry = z.infer<typeof PlanEntrySchema>;

export const SourceEntrySchema = z.object({
  name: z.string().min(1).max(200),
  license: z.string().min(1).max(64),
  url: z.string().url().max(500),
  modified: z.boolean(),
});

export type SourceEntry = z.infer<typeof SourceEntrySchema>;

export const DataHealthSchema = z.object({
  pricesStatus: z.enum(['ok', 'partial', 'fallback']),
  multipliersStatus: z.enum(['ok', 'partial', 'fallback']),
  fallbackUsedCount: z.number().int().min(0).max(100000),
});

export type DataHealth = z.infer<typeof DataHealthSchema>;

export const PlansLatestSchema = z.object({
  schemaVersion: z.literal(1),
  updatedAt: z.string().min(1).max(40),
  dataHealth: DataHealthSchema,
  sources: z.array(SourceEntrySchema).min(1).max(20),
  plans: z.array(PlanEntrySchema).min(1).max(100),
});

export type PlansLatest = z.infer<typeof PlansLatestSchema>;

export const PricesSnapshotSchema = z.object({
  updatedAt: z.string().min(1).max(40),
  source: z.string().min(1).max(200),
  license: z.string().min(1).max(64),
  models: z.record(
    z.string().max(200),
    z.object({
      inputPer1M: z.number().gt(0).lt(500),
      cachedInputPer1M: z.number().min(0).lt(500),
      outputPer1M: z.number().gt(0).lt(1000),
      priceOrigin: PriceOriginSchema,
    })
  ),
});

export type PricesSnapshot = z.infer<typeof PricesSnapshotSchema>;
