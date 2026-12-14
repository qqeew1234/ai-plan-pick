import {
  PlansLatestSchema,
  type MultiplierOrigin,
  type OverridesFile,
  type PlanEntry,
  type PlanModelEntry,
  type PlansLatest,
  type PriceOrigin,
  type TierBucket,
} from '../../src/lib/types.ts';

export interface FetchResult {
  ok: boolean;
  text?: string;
  error?: string;
}

export interface ExtractedPrice {
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
  priceOrigin: PriceOrigin;
}

export interface ParsedPlanRow {
  rawName: string;
  cleanName: string;
  priceUsd: number | null;
  multiplier: number;
}

export interface ParseMarkdownResult {
  rows: ParsedPlanRow[];
  tableFound: boolean;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchWithRetry(
  url: string,
  timeoutMs = 15000,
  retries = 2
): Promise<FetchResult> {
  const backoffs = [1000, 3000];
  let lastError = 'Unknown fetch error';

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { 'User-Agent': 'AiPlanPick-DataFetcher/1.0' },
      });
      if (!response.ok) {
        lastError = `HTTP ${response.status} ${response.statusText}`;
      } else {
        const text = await response.text();
        return { ok: true, text };
      }
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }

    if (attempt < retries) {
      await sleep(backoffs[attempt] ?? 3000);
    }
  }

  return { ok: false, error: lastError };
}

export function extractLitellmPrices(
  rawJson: Record<string, unknown>,
  requiredKeys: string[]
): Record<string, ExtractedPrice> {
  const result: Record<string, ExtractedPrice> = {};

  for (const key of requiredKeys) {
    const entry = rawJson[key];
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;

    const rawIn = Number(record.input_cost_per_token);
    const rawOut = Number(record.output_cost_per_token);
    if (!Number.isFinite(rawIn) || !Number.isFinite(rawOut)) continue;

    const inputPer1M = roundTo(rawIn * 1_000_000, 6);
    const outputPer1M = roundTo(rawOut * 1_000_000, 6);

    if (inputPer1M <= 0 || inputPer1M >= 500 || outputPer1M <= 0 || outputPer1M >= 1000) {
      continue;
    }

    const rawCache = record.cache_read_input_token_cost;
    const parsedCache = rawCache !== undefined && rawCache !== null ? Number(rawCache) : NaN;

    let cachedInputPer1M: number;
    let priceOrigin: PriceOrigin;

    if (Number.isFinite(parsedCache) && parsedCache >= 0 && parsedCache * 1_000_000 < 500) {
      cachedInputPer1M = roundTo(parsedCache * 1_000_000, 6);
      priceOrigin = 'litellm';
    } else {
      cachedInputPer1M = roundTo(inputPer1M * 0.5, 6);
      priceOrigin = 'litellm-estimated-cache';
    }

    result[key] = {
      inputPer1M,
      cachedInputPer1M,
      outputPer1M,
      priceOrigin,
    };
  }

  return result;
}

function readNumericPrice(val: unknown): number {
  if (typeof val === 'number') return val;
  if (val && typeof val === 'object' && 'base' in val) {
    return Number((val as { base: unknown }).base);
  }
  return NaN;
}

export function extractGenaiPrices(
  rawProviders: unknown,
  requiredKeys: string[]
): Record<string, ExtractedPrice> {
  const result: Record<string, ExtractedPrice> = {};
  if (!Array.isArray(rawProviders)) return result;

  // Build map of bare model id -> prices object
  const byModelId = new Map<string, Record<string, unknown>>();
  for (const prov of rawProviders) {
    if (!prov || typeof prov !== 'object') continue;
    const models = (prov as { models?: unknown }).models;
    if (!Array.isArray(models)) continue;
    for (const m of models) {
      if (!m || typeof m !== 'object') continue;
      const rec = m as { id?: unknown; prices?: unknown };
      if (typeof rec.id === 'string' && rec.prices && typeof rec.prices === 'object') {
        byModelId.set(rec.id.toLowerCase(), rec.prices as Record<string, unknown>);
      }
    }
  }

  for (const key of requiredKeys) {
    const bare = key.includes('/') ? key.slice(key.indexOf('/') + 1) : key;
    const prices = byModelId.get(key.toLowerCase()) ?? byModelId.get(bare.toLowerCase());
    if (!prices) continue;

    const inputPer1M = roundTo(readNumericPrice(prices.input_mtok), 6);
    const outputPer1M = roundTo(readNumericPrice(prices.output_mtok), 6);
    if (
      !Number.isFinite(inputPer1M) ||
      !Number.isFinite(outputPer1M) ||
      inputPer1M <= 0 ||
      inputPer1M >= 500 ||
      outputPer1M <= 0 ||
      outputPer1M >= 1000
    ) {
      continue;
    }

    const rawCache = readNumericPrice(prices.cache_read_mtok);
    const cachedInputPer1M =
      Number.isFinite(rawCache) && rawCache >= 0 && rawCache < 500
        ? roundTo(rawCache, 6)
        : roundTo(inputPer1M * 0.5, 6);

    result[key] = {
      inputPer1M,
      cachedInputPer1M,
      outputPer1M,
      priceOrigin: 'genai-prices',
    };
  }

  return result;
}

function deriveTierBucket(priceUsd: number): TierBucket {
  if (priceUsd >= 19.99 && priceUsd <= 30) return '20';
  if (priceUsd >= 90 && priceUsd <= 120) return '100';
  if (priceUsd >= 190 && priceUsd <= 300) return '200';
  return 'other';
}

function splitMarkdownRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
}

function normalizeHeader(cell: string): string {
  return cell
    .replace(/[\p{Emoji_Presentation}\p{Extended_Pictographic}]/gu, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function cleanNameCell(cell: string): string {
  return cell
    .replace(/<[^>]+>/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractUsdPrice(cell: string): number | null {
  // Prefer explicit US region dollar price if present (e.g. "美区 $99.99")
  const usMatch = cell.match(/美区[^0-9$]*\$\s*([0-9]+(?:\.[0-9]+)?)/);
  if (usMatch) {
    const val = Number(usMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }

  const dollarMatch = cell.match(/\$\s*([0-9]+(?:\.[0-9]+)?)/);
  if (dollarMatch) {
    const val = Number(dollarMatch[1]);
    if (Number.isFinite(val) && val > 0) return val;
  }

  return null;
}

function extractMultiplier(cell: string): number | null {
  if (!cell || cell === '/' || cell === '-') return null;

  // Prefer US-price converted multiplier when explicitly noted (e.g. "34.2（如果按美区价格 $99.99 为 13.68）")
  const usMultiplierMatch = cell.match(/美区[^0-9]*\$?[0-9.,]+[^0-9]*([0-9]+(?:\.[0-9]+)?)/);
  if (usMultiplierMatch) {
    const val = Number(usMultiplierMatch[1]);
    if (Number.isFinite(val) && val >= 0.5 && val <= 300) {
      return val;
    }
  }

  // Otherwise strip parenthetical notes like "(无折扣时5)" or "（...）" first
  const withoutParens = cell
    .replace(/\([^)]*\)/g, ' ')
    .replace(/（[^）]*）/g, ' ')
    .replace(/[~×xX]/g, ' ')
    .trim();

  const match = withoutParens.match(/([0-9]+(?:\.[0-9]+)?)/);
  if (!match) return null;

  const val = Number(match[1]);
  if (!Number.isFinite(val) || val < 0.5 || val > 300) {
    return null;
  }
  return val;
}

export function parseAwesomeCodingPlanMarkdown(markdown: string): ParseMarkdownResult {
  if (!markdown || typeof markdown !== 'string') {
    return { rows: [], tableFound: false };
  }

  const lines = markdown.split(/\r?\n/);
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const line of lines) {
    if (line.trim().startsWith('|')) {
      currentBlock.push(line);
    } else if (currentBlock.length > 0) {
      blocks.push(currentBlock);
      currentBlock = [];
    }
  }
  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  for (const block of blocks) {
    if (block.length < 3) continue;

    const headerCells = splitMarkdownRow(block[0]);
    const normalizedHeaders = headerCells.map(normalizeHeader);

    const hasMultiplierHeader = normalizedHeaders.some(
      (h) => h.includes('额度倍率') || h.includes('multiplier')
    );
    const hasPriceHeader = normalizedHeaders.some(
      (h) =>
        h.includes('价格') ||
        h.includes('price') ||
        h.includes('$') ||
        h.includes('￥') ||
        h.includes('¥') ||
        h.includes('月')
    );

    if (!hasMultiplierHeader || !hasPriceHeader) continue;

    let nameCol = normalizedHeaders.findIndex(
      (h) => h.includes('厂商') || h.includes('plan') || h.includes('provider') || h.includes('name')
    );
    if (nameCol < 0) nameCol = 0;

    const priceCol = normalizedHeaders.findIndex(
      (h) => h.includes('价格') || h.includes('price')
    );

    // Prefer monthly multiplier column: (mo) / 月 / month
    let multiplierCol = normalizedHeaders.findIndex(
      (h) =>
        (h.includes('额度倍率') || h.includes('multiplier')) &&
        (h.includes('mo') || h.includes('月') || h.includes('month'))
    );
    if (multiplierCol < 0) {
      // Fallback to the LAST multiplier column (typically monthly in 5h / w / mo order)
      for (let i = normalizedHeaders.length - 1; i >= 0; i--) {
        if (
          normalizedHeaders[i].includes('额度倍率') ||
          normalizedHeaders[i].includes('multiplier')
        ) {
          multiplierCol = i;
          break;
        }
      }
    }

    if (multiplierCol < 0) continue;

    const rows: ParsedPlanRow[] = [];
    // Skip header row (index 0) and separator row (index 1)
    for (let i = 2; i < block.length; i++) {
      const cells = splitMarkdownRow(block[i]);
      if (cells.length <= multiplierCol) continue;

      const rawName = cells[nameCol] ?? '';
      const cleanName = cleanNameCell(rawName);
      if (!cleanName) continue;

      const multiplier = extractMultiplier(cells[multiplierCol] ?? '');
      if (multiplier === null) continue;

      const priceUsd = priceCol >= 0 && cells[priceCol] ? extractUsdPrice(cells[priceCol]) : null;
      rows.push({
        rawName,
        cleanName,
        priceUsd,
        multiplier,
      });
    }

    if (rows.length > 0) {
      return { rows, tableFound: true };
    }
  }

  return { rows: [], tableFound: false };
}

function roundTo(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export interface MergePlanDataInput {
  overrides: OverridesFile;
  litellmPrices: Record<string, ExtractedPrice>;
  genaiPrices?: Record<string, ExtractedPrice>;
  parsedRows: ParsedPlanRow[];
  previousPlans: PlansLatest | null;
  nowIso: string;
  pricesFetchOk: boolean;
  multipliersFetchOk: boolean;
}

export function mergePlanData(input: MergePlanDataInput): PlansLatest {
  const {
    overrides,
    litellmPrices,
    genaiPrices = {},
    parsedRows,
    previousPlans,
    nowIso,
    pricesFetchOk,
    multipliersFetchOk,
  } = input;

  const verifiedDate = nowIso.slice(0, 10);
  const providerMap = new Map(overrides.providers.map((p) => [p.id, p]));

  // Map previous models by planId -> modelId
  const prevModelMap = new Map<string, PlanModelEntry>();
  if (previousPlans) {
    for (const plan of previousPlans.plans) {
      for (const model of plan.models) {
        prevModelMap.set(`${plan.id}::${model.id}`, model);
      }
    }
  }

  let fallbackUsedCount = 0;
  let totalPriceLookups = 0;
  let livePriceHits = 0;
  let totalCommunityLookups = 0;
  let liveCommunityHits = 0;

  const resolvedPlans = new Map<string, PlanEntry>();

  // Pass 1: Resolve base plans (tierRatioFrom === null)
  for (const planCfg of overrides.plans) {
    if (planCfg.tierRatioFrom !== null) continue;
    const provider = providerMap.get(planCfg.providerId);
    const providerName = provider?.name ?? planCfg.providerId;
    const providerColor = provider?.color ?? '#475569';

    const resolvedModels: PlanModelEntry[] = planCfg.models.map((mCfg) => {
      const prev = prevModelMap.get(`${planCfg.id}::${mCfg.id}`);

      // Resolve price
      totalPriceLookups++;
      let inputPer1M: number;
      let cachedInputPer1M: number;
      let outputPer1M: number;
      let priceOrigin: PriceOrigin;

      const livePrice = litellmPrices[mCfg.priceKey] ?? genaiPrices[mCfg.priceKey];
      if (livePrice) {
        inputPer1M = livePrice.inputPer1M;
        cachedInputPer1M = livePrice.cachedInputPer1M;
        outputPer1M = livePrice.outputPer1M;
        priceOrigin = livePrice.priceOrigin;
        livePriceHits++;
      } else if (prev) {
        inputPer1M = prev.inputPer1M;
        cachedInputPer1M = prev.cachedInputPer1M;
        outputPer1M = prev.outputPer1M;
        priceOrigin = 'fallback';
        fallbackUsedCount++;
      } else {
        inputPer1M = mCfg.fallbackPrice.inputPer1M;
        cachedInputPer1M = mCfg.fallbackPrice.cachedInputPer1M;
        outputPer1M = mCfg.fallbackPrice.outputPer1M;
        priceOrigin = 'fallback';
        fallbackUsedCount++;
      }

      // Resolve multiplier
      let multiplier: number;
      let multiplierOrigin: MultiplierOrigin;
      let lastVerifiedAt = verifiedDate;

      if (mCfg.multiplierOverride !== null) {
        multiplier = mCfg.multiplierOverride;
        multiplierOrigin = 'override';
      } else {
        totalCommunityLookups++;
        const matchedRow = findMatchingRow(parsedRows, mCfg.matchTokens ?? []);
        if (matchedRow) {
          const ratio = mCfg.multiplierRatio ?? 1;
          const isScaledFromFlagship = ratio !== 1;
          const candidate = Math.min(300, Math.max(0.5, roundTo(matchedRow.multiplier * ratio, 2)));
          const prevVal = prev?.multiplier;
          const isOutlier =
            prevVal !== undefined &&
            (candidate > prevVal * 5 || candidate < prevVal * 0.2);

          if (isOutlier && prevVal !== undefined) {
            console.warn(
              `[fetch-data] Outlier multiplier rejected for ${planCfg.id}/${mCfg.id}: ${candidate} vs previous ${prevVal}. Keeping fallback.`
            );
            multiplier = prevVal;
            multiplierOrigin = 'fallback';
            lastVerifiedAt = prev?.lastVerifiedAt ?? verifiedDate;
            fallbackUsedCount++;
          } else {
            multiplier = candidate;
            multiplierOrigin = isScaledFromFlagship ? 'scaled' : 'community';
            liveCommunityHits++;
          }
        } else if (prev) {
          multiplier = prev.multiplier;
          multiplierOrigin = 'fallback';
          lastVerifiedAt = prev.lastVerifiedAt;
          fallbackUsedCount++;
        } else {
          multiplier = mCfg.multiplierFallback;
          multiplierOrigin = 'fallback';
          fallbackUsedCount++;
        }
      }

      return {
        id: mCfg.id,
        displayName: mCfg.displayName,
        score: mCfg.score,
        inputPer1M,
        cachedInputPer1M,
        outputPer1M,
        multiplier,
        multiplierOrigin,
        priceOrigin,
        lastVerifiedAt,
      };
    });

    resolvedPlans.set(planCfg.id, {
      id: planCfg.id,
      providerId: planCfg.providerId,
      providerName,
      providerColor,
      name: planCfg.name,
      priceUsd: planCfg.priceUsd,
      tierBucket: planCfg.tierBucket ?? deriveTierBucket(planCfg.priceUsd),
      models: resolvedModels,
    });
  }

  // Pass 2: Resolve scaled plans (tierRatioFrom !== null)
  for (const planCfg of overrides.plans) {
    if (planCfg.tierRatioFrom === null) continue;
    const provider = providerMap.get(planCfg.providerId);
    const providerName = provider?.name ?? planCfg.providerId;
    const providerColor = provider?.color ?? '#475569';

    const basePlan = resolvedPlans.get(planCfg.tierRatioFrom.planId);
    if (!basePlan) {
      throw new Error(
        `Base plan "${planCfg.tierRatioFrom.planId}" not found for scaled plan "${planCfg.id}"`
      );
    }

    const priceRatio = planCfg.priceUsd / basePlan.priceUsd;
    const multiplierFactor = planCfg.tierRatioFrom.ratio / priceRatio;

    const scaledModels: PlanModelEntry[] = basePlan.models.map((baseModel) => {
      const rawScaled = baseModel.multiplier * multiplierFactor;
      const clamped = Math.min(300, Math.max(0.5, roundTo(rawScaled, 2)));
      return {
        ...baseModel,
        multiplier: clamped,
        multiplierOrigin: 'scaled',
      };
    });

    resolvedPlans.set(planCfg.id, {
      id: planCfg.id,
      providerId: planCfg.providerId,
      providerName,
      providerColor,
      name: planCfg.name,
      priceUsd: planCfg.priceUsd,
      tierBucket: planCfg.tierBucket ?? deriveTierBucket(planCfg.priceUsd),
      models: scaledModels,
    });
  }

  // Preserve original overrides plan ordering
  const orderedPlans: PlanEntry[] = overrides.plans
    .map((p) => resolvedPlans.get(p.id))
    .filter((p): p is PlanEntry => p !== undefined);

  const pricesStatus: 'ok' | 'partial' | 'fallback' = !pricesFetchOk
    ? 'fallback'
    : livePriceHits === totalPriceLookups
      ? 'ok'
      : livePriceHits > 0
        ? 'partial'
        : 'fallback';

  const multipliersStatus: 'ok' | 'partial' | 'fallback' = !multipliersFetchOk
    ? 'fallback'
    : totalCommunityLookups === 0 || liveCommunityHits === totalCommunityLookups
      ? 'ok'
      : liveCommunityHits > 0
        ? 'partial'
        : 'fallback';

  const output: PlansLatest = {
    schemaVersion: 1,
    updatedAt: nowIso,
    dataHealth: {
      pricesStatus,
      multipliersStatus,
      fallbackUsedCount,
    },
    sources: [
      {
        name: 'BerriAI/litellm (model_prices_and_context_window.json)',
        license: 'MIT',
        url: 'https://github.com/BerriAI/litellm',
        modified: true,
      },
      {
        name: 'pydantic/genai-prices',
        license: 'MIT',
        url: 'https://github.com/pydantic/genai-prices',
        modified: true,
      },
      {
        name: 'mahonzhan/awesome-coding-plan',
        license: 'CC BY 4.0',
        url: 'https://github.com/mahonzhan/awesome-coding-plan',
        modified: true,
      },
    ],
    plans: orderedPlans,
  };

  return PlansLatestSchema.parse(output);
}

function findMatchingRow(
  rows: ParsedPlanRow[],
  matchTokens: string[]
): ParsedPlanRow | undefined {
  if (matchTokens.length === 0) return undefined;
  const loweredTokens = matchTokens.map((t) => t.toLowerCase());
  return rows.find((row) => {
    const hay = row.cleanName.toLowerCase();
    return loweredTokens.every((token) => hay.includes(token));
  });
}
