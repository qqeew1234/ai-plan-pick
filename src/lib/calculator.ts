import { DEFAULT_CUTLINE_RATIO } from './constants.ts';
import type {
  CompareMetric,
  PlanEntry,
  PlanModelEntry,
  SelectionMode,
  TaskConfig,
  TierBucket,
  ViewTab,
} from './types.ts';

export interface EvaluatedModel extends PlanModelEntry {
  taskCost: number;
  monthlyTasks: number;
  tasksPerDollar: number;
}

export interface SelectedModelResult {
  model: EvaluatedModel;
  belowCutline: boolean;
}

export interface ComparisonRow {
  rank: number;
  isWinner: boolean;
  planId: string;
  providerId: string;
  providerName: string;
  providerColor: string;
  planName: string;
  priceUsd: number;
  tierBucket: TierBucket;
  model: EvaluatedModel;
  paretoModels: EvaluatedModel[];
  cutlineScore: number;
  belowCutline: boolean;
  monthlyTasks: number;
  displayMonthlyTasks: number;
  tasksPerDollar: number;
  monthlyApiValueUsd: number;
  relativePercent: number;
  normalizedBy: 'monthlyTasks' | 'tasksPerDollar' | 'multiplier';
}

export interface ComputeOptions {
  tab: ViewTab;
  mode: SelectionMode;
  metric?: CompareMetric;
  task: TaskConfig;
  cutlineRatio?: number;
}

export function classifyTierBucket(priceUsd: number): TierBucket {
  if (priceUsd >= 19.99 && priceUsd <= 30) return '20';
  if (priceUsd >= 90 && priceUsd <= 120) return '100';
  if (priceUsd >= 190 && priceUsd <= 300) return '200';
  return 'other';
}

export function calculateTaskCost(
  model: Pick<PlanModelEntry, 'inputPer1M' | 'cachedInputPer1M' | 'outputPer1M'>,
  task: TaskConfig
): number {
  const hitRate = Math.min(1, Math.max(0, Number.isFinite(task.cacheHitRate) ? task.cacheHitRate : 0));
  const inputTokens = Math.max(0, Number.isFinite(task.inputTokens) ? task.inputTokens : 0);
  const outputTokens = Math.max(0, Number.isFinite(task.outputTokens) ? task.outputTokens : 0);

  const uncachedIn = inputTokens * (1 - hitRate);
  const cachedIn = inputTokens * hitRate;

  const cost =
    (uncachedIn * model.inputPer1M +
      cachedIn * model.cachedInputPer1M +
      outputTokens * model.outputPer1M) /
    1_000_000;

  return Number.isFinite(cost) && cost > 0 ? cost : 0;
}

export function calculateMonthlyTasks(
  priceUsd: number,
  multiplier: number,
  taskCost: number
): number {
  if (
    !Number.isFinite(priceUsd) ||
    !Number.isFinite(multiplier) ||
    !Number.isFinite(taskCost) ||
    priceUsd <= 0 ||
    multiplier <= 0 ||
    taskCost <= 0
  ) {
    return 0;
  }

  const tasks = (priceUsd * multiplier) / taskCost;
  return Number.isFinite(tasks) && tasks > 0 ? tasks : 0;
}

export function filterPareto<T extends { score: number; monthlyTasks: number }>(
  models: T[],
  getVolume: (m: T) => number = (m) => m.monthlyTasks
): T[] {
  return models.filter((a) => {
    const volA = getVolume(a);
    const isDominated = models.some((b) => {
      if (b === a) return false;
      const volB = getVolume(b);
      return b.score >= a.score && volB >= volA && (b.score > a.score || volB > volA);
    });
    return !isDominated;
  });
}

export function selectBestModel(
  paretoModels: EvaluatedModel[],
  mode: SelectionMode,
  globalMaxScore: number,
  cutlineRatio = DEFAULT_CUTLINE_RATIO,
  metric: CompareMetric = 'tasks'
): SelectedModelResult | null {
  if (paretoModels.length === 0) return null;

  const axisVal = (m: EvaluatedModel) => (metric === 'api-value' ? m.multiplier : m.monthlyTasks);

  if (mode === 'sota') {
    const sorted = [...paretoModels].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return axisVal(b) - axisVal(a);
    });
    return { model: sorted[0], belowCutline: false };
  }

  // Balanced mode: pass cutlineRatio of globalMaxScore, then pick highest volume/value
  const cutline = globalMaxScore * cutlineRatio;
  const passing = paretoModels.filter((m) => m.score >= cutline);

  if (passing.length > 0) {
    const sorted = [...passing].sort((a, b) => {
      if (axisVal(b) !== axisVal(a)) return axisVal(b) - axisVal(a);
      return b.score - a.score;
    });
    return { model: sorted[0], belowCutline: false };
  }

  // Fallback: highest score model in this plan, marked belowCutline
  const fallbackSorted = [...paretoModels].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return axisVal(b) - axisVal(a);
  });
  return { model: fallbackSorted[0], belowCutline: true };
}

export function formatMonthlyTasks(tasks: number): number {
  if (!Number.isFinite(tasks) || tasks <= 0) return 0;
  if (tasks < 100) return Math.round(tasks);
  return Math.round(tasks / 10) * 10;
}

export function computeComparisonRows(
  plans: PlanEntry[],
  options: ComputeOptions
): ComparisonRow[] {
  const { tab, mode, metric = 'tasks', task, cutlineRatio = DEFAULT_CUTLINE_RATIO } = options;

  const candidatePlans =
    tab === 'best-tier' ? plans : plans.filter((p) => p.tierBucket === tab);

  if (candidatePlans.length === 0) return [];

  const paretoAxis = (m: EvaluatedModel) => (metric === 'api-value' ? m.multiplier : m.monthlyTasks);

  // Evaluate all models in candidate plans
  const evaluatedPlans = candidatePlans.map((plan) => {
    const evaluatedModels: EvaluatedModel[] = plan.models.map((m) => {
      const taskCost = calculateTaskCost(m, task);
      const monthlyTasks = calculateMonthlyTasks(plan.priceUsd, m.multiplier, taskCost);
      const tasksPerDollar = plan.priceUsd > 0 ? monthlyTasks / plan.priceUsd : 0;
      return {
        ...m,
        taskCost,
        monthlyTasks,
        tasksPerDollar,
      };
    });
    return {
      plan,
      paretoModels: filterPareto(evaluatedModels, paretoAxis),
      allModels: evaluatedModels,
    };
  });

  // Global max score across all models in the active comparison tab
  let globalMaxScore = 0;
  for (const ep of evaluatedPlans) {
    for (const m of ep.allModels) {
      if (m.score > globalMaxScore) globalMaxScore = m.score;
    }
  }

  interface CandidateRow {
    plan: PlanEntry;
    selected: SelectedModelResult;
    paretoModels: EvaluatedModel[];
  }

  let selectedRows: CandidateRow[] = [];
  for (const ep of evaluatedPlans) {
    const selected = selectBestModel(ep.paretoModels, mode, globalMaxScore, cutlineRatio, metric);
    if (selected) {
      // Order Pareto models from top of frontier (highest score) down
      const sortedPareto = [...ep.paretoModels].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return paretoAxis(b) - paretoAxis(a);
      });
      selectedRows.push({ plan: ep.plan, selected, paretoModels: sortedPareto });
    }
  }

  // In Best Tier mode, pick 1 plan per provider with highest tasksPerDollar (or multiplier)
  if (tab === 'best-tier') {
    const bestByProvider = new Map<string, CandidateRow>();
    for (const row of selectedRows) {
      const existing = bestByProvider.get(row.plan.providerId);
      if (!existing) {
        bestByProvider.set(row.plan.providerId, row);
      } else {
        const curVal =
          metric === 'api-value'
            ? row.selected.model.multiplier
            : row.selected.model.tasksPerDollar;
        const prevVal =
          metric === 'api-value'
            ? existing.selected.model.multiplier
            : existing.selected.model.tasksPerDollar;
        if (
          curVal > prevVal ||
          (curVal === prevVal && row.selected.model.score > existing.selected.model.score)
        ) {
          bestByProvider.set(row.plan.providerId, row);
        }
      }
    }
    selectedRows = Array.from(bestByProvider.values());
  }

  const normalizedBy: 'monthlyTasks' | 'tasksPerDollar' | 'multiplier' =
    metric === 'api-value'
      ? 'multiplier'
      : tab === 'best-tier'
        ? 'tasksPerDollar'
        : 'monthlyTasks';

  const getRankMetric = (row: CandidateRow): number => {
    if (normalizedBy === 'multiplier') return row.selected.model.multiplier;
    if (normalizedBy === 'tasksPerDollar') return row.selected.model.tasksPerDollar;
    return row.selected.model.monthlyTasks;
  };

  selectedRows.sort((a, b) => {
    // Plans passing the cutline always rank above below-cutline plans
    if (a.selected.belowCutline !== b.selected.belowCutline) {
      return a.selected.belowCutline ? 1 : -1;
    }
    const metricA = getRankMetric(a);
    const metricB = getRankMetric(b);
    if (metricB !== metricA) return metricB - metricA;
    return b.selected.model.score - a.selected.model.score;
  });

  const firstPassing = selectedRows.find((r) => !r.selected.belowCutline);
  const referenceRow = firstPassing ?? selectedRows[0];
  const maxMetric = referenceRow ? getRankMetric(referenceRow) : 0;
  const cutlineScore = Math.round(globalMaxScore * cutlineRatio * 10) / 10;

  return selectedRows.map((entry, index) => {
    const value = getRankMetric(entry);
    const isPassingWinner = index === 0 && !entry.selected.belowCutline && maxMetric > 0;

    const relativePercent =
      entry.selected.belowCutline && firstPassing
        ? 0
        : maxMetric > 0
          ? isPassingWinner
            ? 100
            : Math.round((value / maxMetric) * 100)
          : 0;

    return {
      rank: index + 1,
      isWinner: isPassingWinner,
      planId: entry.plan.id,
      providerId: entry.plan.providerId,
      providerName: entry.plan.providerName,
      providerColor: entry.plan.providerColor,
      planName: entry.plan.name,
      priceUsd: entry.plan.priceUsd,
      tierBucket: entry.plan.tierBucket,
      model: entry.selected.model,
      paretoModels: entry.paretoModels,
      cutlineScore,
      belowCutline: entry.selected.belowCutline,
      monthlyTasks: entry.selected.model.monthlyTasks,
      displayMonthlyTasks: formatMonthlyTasks(entry.selected.model.monthlyTasks),
      tasksPerDollar: entry.selected.model.tasksPerDollar,
      monthlyApiValueUsd: Math.round(entry.plan.priceUsd * entry.selected.model.multiplier),
      relativePercent,
      normalizedBy,
    };
  });
}
