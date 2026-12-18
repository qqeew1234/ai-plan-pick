import { Fragment, useState } from 'react';
import { ChevronDown, Trophy } from 'lucide-react';
import { formatMonthlyTasks, type ComparisonRow } from '../lib/calculator.ts';
import type { Translations } from '../lib/i18n.ts';
import type { CompareMetric, Lang, SelectionMode, ViewTab } from '../lib/types.ts';

interface ComparisonTableProps {
  rows: ComparisonRow[];
  activeTab: ViewTab;
  mode: SelectionMode;
  metric: CompareMetric;
  lang: Lang;
  t: Translations;
}

function formatPrice(priceUsd: number): string {
  return Number.isInteger(priceUsd) ? `$${priceUsd}` : `$${priceUsd.toFixed(2)}`;
}

function formatCostPerTask(cost: number): string {
  if (cost <= 0 || !Number.isFinite(cost)) return '$0';
  if (cost < 0.001) return `$${cost.toFixed(5)}`;
  if (cost < 0.01) return `$${cost.toFixed(4)}`;
  return `$${cost.toFixed(3)}`;
}

export function ComparisonTable({
  rows,
  activeTab,
  mode,
  metric,
  lang,
  t,
}: ComparisonTableProps) {
  const locale = lang === 'ko' ? 'ko-KR' : 'en-US';
  const [expandedPlanIds, setExpandedPlanIds] = useState<Record<string, boolean>>({});

  const toggleExpand = (planId: string) => {
    setExpandedPlanIds((prev) => ({ ...prev, [planId]: !prev[planId] }));
  };

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
        {t.emptyState}
      </div>
    );
  }

  return (
    <div id="comparison-table" role="tabpanel" aria-labelledby={`tab-${activeTab}`}>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="comparison-table-caption"
        className="table-wrapper"
      >
        <table className="comparison-table">
          <caption id="comparison-table-caption" className="sr-only">
            {t.tableCaption}
          </caption>
          <thead>
            <tr>
              <th scope="col">{t.colPlan}</th>
              <th scope="col">{t.colModel}</th>
              <th scope="col" className="text-right">
                {t.colScore}
              </th>
              <th scope="col" className="w-[34%]">
                {t.colRelative}
              </th>
              <th scope="col" className="text-right">
                {metric === 'api-value' ? t.colApiValue : t.colMonthlyTasks}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isExpanded = Boolean(expandedPlanIds[row.planId]);
              const hasMultiple = row.paretoModels.length > 1;

              return (
                <Fragment key={row.planId}>
                  <tr className={row.isWinner ? 'is-winner' : undefined}>
                    <th scope="row" className="font-normal">
                      <div className="flex items-center justify-between gap-2 sm:justify-start">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{
                              backgroundColor:
                                row.providerColor.toLowerCase() === '#111827'
                                  ? 'light-dark(#111827, #E2E8F0)'
                                  : row.providerColor,
                            }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                                {row.planName}
                              </span>
                              {row.isWinner && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                                  style={{
                                    backgroundColor: 'var(--accent-winner)',
                                    color: 'var(--accent-winner-on)',
                                  }}
                                >
                                  <Trophy className="h-3 w-3" aria-hidden="true" />
                                  {t.winnerBadge}
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 text-[13px] text-[var(--text-muted)]">
                              {row.providerName} ·{' '}
                              <span className="tabular-nums font-medium text-[var(--text-primary)]">
                                {formatPrice(row.priceUsd)}
                                {t.perMonth}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </th>

                    <td data-label={t.colModel}>
                      <div className="flex flex-col items-end gap-1 sm:items-start">
                        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:justify-start">
                          <span className="text-[14px] font-medium text-[var(--text-primary)]">
                            {row.model.displayName}
                          </span>
                          <span
                            className="origin-badge rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--badge-bg)',
                              color: 'var(--badge-text)',
                            }}
                          >
                            {t.origins[row.model.multiplierOrigin]}
                          </span>
                          {row.belowCutline && (
                            <span
                              className="rounded-[6px] px-1.5 py-0.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: 'var(--warn-bg)',
                                color: 'var(--warn-text)',
                              }}
                            >
                              {t.belowCutline}
                            </span>
                          )}
                        </div>
                        {hasMultiple && (
                          <button
                            type="button"
                            onClick={() => toggleExpand(row.planId)}
                            aria-expanded={isExpanded}
                            className="pareto-toggle inline-flex min-h-6 items-center gap-1 text-xs font-semibold text-[var(--text-primary)] cursor-pointer"
                          >
                            <ChevronDown
                              className={`h-3 w-3 transition-transform ${
                                isExpanded ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                            <span>{t.showModels(row.paretoModels.length)}</span>
                          </button>
                        )}
                      </div>
                    </td>

                    <td data-label={t.colScore} className="sm:text-right">
                      <span className="tabular-nums text-[15px] font-semibold text-[var(--text-primary)]">
                        {row.model.score.toFixed(1)}
                      </span>
                    </td>

                    <td data-label={t.colRelative} className="bar-cell">
                      <div className="bar-cell-inner flex items-center gap-3">
                        <span className="bar-cell-label" aria-hidden="true">
                          {t.colRelative}
                        </span>
                        <div
                          className="capacity-track h-3 min-w-[96px] flex-1 overflow-hidden rounded-full"
                          style={{ backgroundColor: 'var(--bar-track)' }}
                          role="progressbar"
                          aria-valuenow={row.belowCutline ? 0 : row.relativePercent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={
                            row.belowCutline
                              ? `${row.planName} ${t.belowCutline}`
                              : `${row.planName} ${row.relativePercent}%`
                          }
                        >
                          {!row.belowCutline && (
                            <div
                              className="capacity-bar-fill"
                              style={{
                                width: `${Math.min(100, Math.max(row.relativePercent, 2))}%`,
                                backgroundColor: row.isWinner
                                  ? 'var(--accent-winner)'
                                  : 'var(--bar-default)',
                              }}
                            />
                          )}
                        </div>
                        <span
                          className={`bar-percent tabular-nums w-12 text-right text-[14px] font-bold ${
                            row.isWinner
                              ? 'text-[var(--accent-winner-deep)]'
                              : row.belowCutline
                                ? 'text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {row.belowCutline ? '—' : `${row.relativePercent}%`}
                        </span>
                      </div>
                    </td>

                    <td
                      data-label={metric === 'api-value' ? t.colApiValue : t.colMonthlyTasks}
                      className="sm:text-right"
                    >
                      {metric === 'api-value' ? (
                        <div className="text-right">
                          <div
                            className={`tabular-nums text-[15px] font-bold ${
                              row.belowCutline
                                ? 'text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            ×{row.model.multiplier.toFixed(1)}
                          </div>
                          <div className="tabular-nums text-xs text-[var(--text-muted)]">
                            {t.monthlyApiValueSub(row.monthlyApiValueUsd.toLocaleString(locale))}
                          </div>
                        </div>
                      ) : (
                        <div className="text-right">
                          <div
                            className={`tabular-nums text-[15px] font-bold ${
                              row.belowCutline
                                ? 'text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]'
                            }`}
                          >
                            {t.approxTasks(row.displayMonthlyTasks.toLocaleString(locale))}
                          </div>
                          <div className="tabular-nums text-xs text-[var(--text-muted)]">
                            {row.normalizedBy === 'tasksPerDollar'
                              ? t.perDollarSub(Math.round(row.tasksPerDollar).toLocaleString(locale))
                              : t.multiplierSub(row.model.multiplier.toFixed(1))}
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>

                  {isExpanded && hasMultiple && (
                    <tr className="pareto-detail-row">
                      <td colSpan={5} className="pareto-detail-cell">
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                          <span className="font-bold uppercase tracking-wider">
                            <span className="pareto-title-desktop">
                              {t.paretoFrontierTitle(
                                row.planName,
                                `${formatPrice(row.priceUsd)}${t.perMonth}`
                              )}
                            </span>
                            <span className="pareto-title-mobile">
                              {t.paretoFrontierTitleMobile(row.paretoModels.length)}
                            </span>
                          </span>
                          {mode === 'balanced' && row.cutlineScore > 0 && (
                            <span className="pareto-cutline-note tabular-nums">
                              {t.cutlineScoreNote(row.cutlineScore.toFixed(1))}
                            </span>
                          )}
                        </div>
                        <div className="pareto-list grid gap-1.5">
                          {row.paretoModels.map((m) => {
                            const selected = m.id === row.model.id;
                            const isBelowCutline =
                              mode === 'balanced' &&
                              row.cutlineScore > 0 &&
                              m.score < row.cutlineScore;
                            const effectiveCost =
                              m.multiplier > 0 ? m.taskCost / m.multiplier : m.taskCost;
                            const strongText =
                              isBelowCutline && !selected
                                ? 'text-[var(--text-muted)]'
                                : 'text-[var(--text-primary)]';
                            return (
                              <div
                                key={m.id}
                                className={`pareto-model-row flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-xs ${
                                  selected
                                    ? 'border-[var(--accent-winner)] bg-[var(--accent-winner-bg)]'
                                    : isBelowCutline
                                      ? 'border-[var(--border-subtle)] bg-[var(--bg-whisper-low)]'
                                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`font-semibold ${
                                      isBelowCutline && !selected
                                        ? 'text-[var(--text-muted)]'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {m.displayName}
                                  </span>
                                  {selected && (
                                    <span
                                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold"
                                      style={{
                                        backgroundColor: 'var(--accent-winner)',
                                        color: 'var(--accent-winner-on)',
                                      }}
                                    >
                                      {t.selectedBadge}
                                    </span>
                                  )}
                                  {isBelowCutline && !selected && (
                                    <span
                                      className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                                      style={{
                                        backgroundColor: 'var(--warn-bg)',
                                        color: 'var(--warn-text)',
                                      }}
                                    >
                                      {t.belowCutline}
                                    </span>
                                  )}
                                </div>
                                <div className="pareto-metrics tabular-nums flex flex-wrap items-center gap-4 text-[var(--text-muted)]">
                                  <span className="pareto-metric">
                                    <span className="pareto-metric-label">{t.colScore}: </span>
                                    <strong className={strongText}>
                                      {m.score.toFixed(1)}
                                    </strong>
                                  </span>
                                  <span className="pareto-metric pareto-mult">
                                    <strong className={strongText}>
                                      ×{m.multiplier.toFixed(1)}
                                    </strong>
                                  </span>
                                  <span className="pareto-metric pareto-cost">
                                    <span className="pareto-metric-label">{t.costPerTask}: </span>
                                    <strong className={strongText}>
                                      {formatCostPerTask(effectiveCost)}
                                    </strong>
                                  </span>
                                  <span className="pareto-metric pareto-tasks">
                                    <strong className={strongText}>
                                      {t.approxTasks(
                                        formatMonthlyTasks(m.monthlyTasks).toLocaleString(locale)
                                      )}
                                    </strong>
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="sr-only" aria-live="polite">
        {rows[0]
          ? t.liveSummary(rows.length, rows[0].planName, rows[0].relativePercent)
          : ''}
      </div>
    </div>
  );
}
