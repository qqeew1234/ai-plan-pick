import { useRef, useState } from 'react';
import { ChevronDown, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  CACHE_RATE_RANGE,
  CUTLINE_MAX_PERCENT,
  CUTLINE_MIN_PERCENT,
  INPUT_TOKENS_RANGE,
  OUTPUT_TOKENS_RANGE,
} from '../lib/constants.ts';
import type {
  CompareMetric,
  Lang,
  SelectionMode,
  TaskConfig,
  TaskPreset,
  ViewTab,
} from '../lib/types.ts';
import type { Translations } from '../lib/i18n.ts';

interface ControlBarProps {
  lang: Lang;
  t: Translations;
  tab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  mode: SelectionMode;
  onModeChange: (mode: SelectionMode) => void;
  metric: CompareMetric;
  onMetricChange: (metric: CompareMetric) => void;
  cutlineRatio: number;
  cutlineScore: number;
  onCutlineRatioChange: (ratio: number) => void;
  presets: TaskPreset[];
  activePresetId: string;
  onPresetSelect: (preset: TaskPreset) => void;
  task: TaskConfig;
  onTaskChange: (next: TaskConfig) => void;
  isCustomized: boolean;
  onResetCustom: () => void;
}

const TABS: ViewTab[] = ['20', '100', '200', 'best-tier'];

export function ControlBar({
  lang,
  t,
  tab,
  onTabChange,
  mode,
  onModeChange,
  metric,
  onMetricChange,
  cutlineRatio,
  cutlineScore,
  onCutlineRatioChange,
  presets,
  activePresetId,
  onPresetSelect,
  task,
  onTaskChange,
  isCustomized,
  onResetCustom,
}: ControlBarProps) {
  const [slidersOpen, setSlidersOpen] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = idx;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % TABS.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + TABS.length) % TABS.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = TABS.length - 1;
    else return;

    e.preventDefault();
    onTabChange(TABS[nextIdx]);
    tabRefs.current[nextIdx]?.focus();
  };

  return (
    <section aria-label={t.budgetLabel} className="space-y-3.5">
      {/* Row 1: Budget Tabs + Metric & Mode Toggles */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div role="tablist" aria-label={t.budgetLabel} className="budget-tablist">
          {TABS.map((tabKey, idx) => {
            const selected = tab === tabKey;
            return (
              <button
                key={tabKey}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                id={`tab-${tabKey}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onClick={() => onTabChange(tabKey)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className="budget-tab"
              >
                {t.tabs[tabKey]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Metric Toggle: Monthly Tasks vs API Value / $1 */}
          <div
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
            role="group"
            aria-label={t.metricLabel}
          >
            <button
              type="button"
              onClick={() => onMetricChange('tasks')}
              aria-pressed={metric === 'tasks'}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                metric === 'tasks'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.metricTasks}
            </button>
            <button
              type="button"
              onClick={() => onMetricChange('api-value')}
              aria-pressed={metric === 'api-value'}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                metric === 'api-value'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.metricApiValue}
            </button>
          </div>

          {/* Selection Mode Toggle: Balanced (default) vs SOTA (Pareto top) */}
          <div
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1"
            role="group"
            aria-label={t.modeLabel}
          >
            <button
              type="button"
              onClick={() => onModeChange('balanced')}
              aria-pressed={mode === 'balanced'}
              title={t.modeBalancedHint}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'balanced'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.modeBalanced}
            </button>
            <button
              type="button"
              onClick={() => onModeChange('sota')}
              aria-pressed={mode === 'sota'}
              title={t.modeSotaHint}
              className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                mode === 'sota'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {t.modeSota}
            </button>
          </div>
        </div>
      </div>

      {/* Inline Cutline Slider when Balanced mode is active */}
      {mode === 'balanced' && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs">
          <span className="font-medium text-[var(--text-muted)]">{t.cutlineLabel}</span>
          <input
            type="range"
            min={CUTLINE_MIN_PERCENT}
            max={CUTLINE_MAX_PERCENT}
            step={1}
            value={Math.round(cutlineRatio * 100)}
            onChange={(e) => onCutlineRatioChange(Number(e.target.value) / 100)}
            aria-label={t.cutlineLabel}
            className="w-36 cursor-pointer sm:w-44"
          />
          <span className="tabular-nums font-semibold text-[var(--text-primary)]">
            ≥ {Math.round(cutlineRatio * 100)}%
            {cutlineScore > 0 ? ` (${cutlineScore.toFixed(1)}+)` : ''}
          </span>
        </div>
      )}

      {/* Row 2: Task Presets + Collapsible Custom Token Sliders (for Monthly Tasks metric) */}
      {metric === 'tasks' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label={t.presetLabel}
            >
              {presets.map((preset) => {
                const active = activePresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => onPresetSelect(preset)}
                    aria-pressed={active}
                    title={preset.description[lang]}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-[var(--accent-winner)] bg-[var(--accent-winner-bg)] text-[var(--text-primary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset.label[lang]}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2">
              {isCustomized && (
                <button
                  type="button"
                  onClick={onResetCustom}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t.resetPreset}
                </button>
              )}
              <button
                type="button"
                onClick={() => setSlidersOpen((o) => !o)}
                aria-expanded={slidersOpen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{t.customizeTokens}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${slidersOpen ? 'rotate-180' : ''}`}
                />
              </button>
            </div>
          </div>

          {slidersOpen && (
            <div className="grid gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:grid-cols-3">
              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[var(--text-muted)]">{t.inputTokens}</span>
                  <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {task.inputTokens.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={INPUT_TOKENS_RANGE.min}
                  max={INPUT_TOKENS_RANGE.max}
                  step={INPUT_TOKENS_RANGE.step}
                  value={task.inputTokens}
                  onChange={(e) => onTaskChange({ ...task, inputTokens: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[var(--text-muted)]">{t.cacheHitRate}</span>
                  <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {Math.round(task.cacheHitRate * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={CACHE_RATE_RANGE.min}
                  max={CACHE_RATE_RANGE.max}
                  step={CACHE_RATE_RANGE.step}
                  value={Math.round(task.cacheHitRate * 100)}
                  onChange={(e) =>
                    onTaskChange({ ...task, cacheHitRate: Number(e.target.value) / 100 })
                  }
                  className="w-full cursor-pointer"
                />
              </label>

              <label className="block space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[var(--text-muted)]">{t.outputTokens}</span>
                  <span className="tabular-nums font-semibold text-[var(--text-primary)]">
                    {task.outputTokens.toLocaleString()}
                  </span>
                </div>
                <input
                  type="range"
                  min={OUTPUT_TOKENS_RANGE.min}
                  max={OUTPUT_TOKENS_RANGE.max}
                  step={OUTPUT_TOKENS_RANGE.step}
                  value={task.outputTokens}
                  onChange={(e) => onTaskChange({ ...task, outputTokens: Number(e.target.value) })}
                  className="w-full cursor-pointer"
                />
              </label>
            </div>
          )}
        </>
      )}
    </section>
  );
}
