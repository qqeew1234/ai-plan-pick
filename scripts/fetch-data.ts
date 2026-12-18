import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  PlansLatestSchema,
  PricesSnapshotSchema,
  type OverridesFile,
  type PlansLatest,
} from '../src/lib/types.ts';
import {
  extractGenaiPrices,
  extractLitellmPrices,
  fetchWithRetry,
  mergePlanData,
  parseAwesomeCodingPlanMarkdown,
  type ExtractedPrice,
} from './lib/parsers.ts';

const LITELLM_URL =
  'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
const GENAI_PRICES_URL =
  'https://raw.githubusercontent.com/pydantic/genai-prices/main/prices/data.json';
const AWESOME_CODING_PLAN_URL =
  'https://raw.githubusercontent.com/mahonzhan/awesome-coding-plan/main/README.md';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

async function loadJsonFile<T>(filePath: string): Promise<T | null> {
  try {
    const raw = await readFile(filePath, 'utf-8');
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

async function main() {
  const overridesPath = path.join(ROOT_DIR, 'data', 'overrides.json');
  const publicDataDir = path.join(ROOT_DIR, 'public', 'data');
  const pricesOutPath = path.join(publicDataDir, 'prices.json');
  const plansOutPath = path.join(publicDataDir, 'plans-latest.json');
  // Bundled offline snapshot lives under src/ so Vite can import it without warnings.
  const snapshotOutPath = path.join(ROOT_DIR, 'src', 'data', 'plans-snapshot.json');

  const overrides = await loadJsonFile<OverridesFile>(overridesPath);
  if (!overrides || !Array.isArray(overrides.plans)) {
    console.error(`[fetch-data] Fatal: missing or invalid ${overridesPath}`);
    process.exit(1);
  }

  let previousPlans: PlansLatest | null = null;
  const rawPrev = await loadJsonFile<unknown>(plansOutPath);
  if (rawPrev) {
    const parsedPrev = PlansLatestSchema.safeParse(rawPrev);
    if (parsedPrev.success) {
      previousPlans = parsedPrev.data;
    } else {
      console.warn('[fetch-data] Existing plans-latest.json failed schema validation; ignoring.');
    }
  }

  const requiredPriceKeys = Array.from(
    new Set(overrides.plans.flatMap((p) => p.models.map((m) => m.priceKey)))
  );

  const [litellmRes, markdownRes] = await Promise.all([
    fetchWithRetry(LITELLM_URL, 15000, 2),
    fetchWithRetry(AWESOME_CODING_PLAN_URL, 15000, 2),
  ]);

  let litellmPrices: Record<string, ExtractedPrice> = {};
  let pricesFetchOk = false;

  if (litellmRes.ok && litellmRes.text) {
    try {
      const parsed = JSON.parse(litellmRes.text) as Record<string, unknown>;
      litellmPrices = extractLitellmPrices(parsed, requiredPriceKeys);
      pricesFetchOk = Object.keys(litellmPrices).length > 0;
    } catch (err) {
      console.warn('[fetch-data] Failed to parse litellm JSON; using fallback.', err);
    }
  } else {
    console.warn(`[fetch-data] Failed to fetch litellm prices: ${litellmRes.error}`);
  }

  let genaiPrices: Record<string, ExtractedPrice> = {};
  const missingPriceKeys = requiredPriceKeys.filter((k) => !litellmPrices[k]);
  if (missingPriceKeys.length > 0) {
    console.warn(
      `[fetch-data] ${missingPriceKeys.length} model(s) missing from litellm; trying pydantic/genai-prices fallback...`
    );
    const genaiRes = await fetchWithRetry(GENAI_PRICES_URL, 15000, 2);
    if (genaiRes.ok && genaiRes.text) {
      try {
        const parsedGenai = JSON.parse(genaiRes.text) as unknown;
        genaiPrices = extractGenaiPrices(parsedGenai, missingPriceKeys);
        if (Object.keys(genaiPrices).length > 0) {
          pricesFetchOk = true;
        }
      } catch (err) {
        console.warn('[fetch-data] Failed to parse pydantic/genai-prices JSON.', err);
      }
    }
  }

  let parsedRows = [] as ReturnType<typeof parseAwesomeCodingPlanMarkdown>['rows'];
  let multipliersFetchOk = false;

  if (markdownRes.ok && markdownRes.text) {
    const mdResult = parseAwesomeCodingPlanMarkdown(markdownRes.text);
    parsedRows = mdResult.rows;
    multipliersFetchOk = mdResult.tableFound && parsedRows.length > 0;
    if (!multipliersFetchOk) {
      console.warn('[fetch-data] Could not parse multiplier table from awesome-coding-plan; using fallback.');
    }
  } else {
    console.warn(`[fetch-data] Failed to fetch awesome-coding-plan README: ${markdownRes.error}`);
  }

  const nowIso = new Date().toISOString();

  const mergedPlans = mergePlanData({
    overrides,
    litellmPrices,
    genaiPrices,
    parsedRows,
    previousPlans,
    nowIso,
    pricesFetchOk,
    multipliersFetchOk,
  });

  // Build prices snapshot (prefer live litellm, then genai-prices, then merged fallback)
  const snapshotModels: Record<string, ExtractedPrice> = { ...genaiPrices, ...litellmPrices };
  for (const planCfg of overrides.plans) {
    const resolvedPlan = mergedPlans.plans.find((p) => p.id === planCfg.id);
    if (!resolvedPlan) continue;
    for (const mCfg of planCfg.models) {
      if (!snapshotModels[mCfg.priceKey]) {
        const resolvedModel = resolvedPlan.models.find((m) => m.id === mCfg.id);
        if (resolvedModel) {
          snapshotModels[mCfg.priceKey] = {
            inputPer1M: resolvedModel.inputPer1M,
            cachedInputPer1M: resolvedModel.cachedInputPer1M,
            outputPer1M: resolvedModel.outputPer1M,
            priceOrigin: resolvedModel.priceOrigin,
          };
        }
      }
    }
  }

  const pricesSnapshot = PricesSnapshotSchema.parse({
    updatedAt: nowIso,
    source: 'BerriAI/litellm (model_prices_and_context_window.json)',
    license: 'MIT',
    models: snapshotModels,
  });

  const plansJson = JSON.stringify(mergedPlans, null, 2) + '\n';

  await mkdir(publicDataDir, { recursive: true });
  await mkdir(path.dirname(snapshotOutPath), { recursive: true });
  await writeFile(pricesOutPath, JSON.stringify(pricesSnapshot, null, 2) + '\n', 'utf-8');
  await writeFile(plansOutPath, plansJson, 'utf-8');
  await writeFile(snapshotOutPath, plansJson, 'utf-8');

  console.log(
    `[fetch-data] Done. pricesStatus=${mergedPlans.dataHealth.pricesStatus}, multipliersStatus=${mergedPlans.dataHealth.multipliersStatus}, fallbackUsedCount=${mergedPlans.dataHealth.fallbackUsedCount}, plans=${mergedPlans.plans.length}`
  );
}

main().catch((err) => {
  console.error('[fetch-data] Unexpected fatal error:', err);
  process.exit(1);
});
