import { Trophy } from 'lucide-react';
import type { ComparisonRow } from '../lib/calculator.ts';
import type { Translations } from '../lib/i18n.ts';
import type { ViewTab } from '../lib/types.ts';

interface ComparisonTableProps {
  rows: ComparisonRow[];
  activeTab: ViewTab;
  t: Translations;
}

function formatPrice(priceUsd: number): string {
  return Number.isInteger(priceUsd) ? `$${priceUsd}` : `$${priceUsd.toFixed(2)}`;
}

export function ComparisonTable({ rows, activeTab, t }: ComparisonTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-muted)]">
        {t.emptyState}
      </div>
    );
  }

  return (
    <div
      id="comparison-table"
      role="tabpanel"
      aria-labelledby={`tab-${activeTab}`}
    >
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
                {t.colMonthlyTasks}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.planId} className={row.isWinner ? 'is-winner' : undefined}>
                <th scope="row" className="font-normal">
                  <div className="flex items-center justify-between gap-2 sm:justify-start">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor:
                            row.providerId === 'xai'
                              ? 'light-dark(#111827, #E2E8F0)'
                              : row.providerColor,
                        }}
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {row.planName}
                          </span>
                          {row.isWinner && (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-white"
                              style={{ backgroundColor: 'var(--accent-winner)' }}
                            >
                              <Trophy className="h-3 w-3" aria-hidden="true" />
                              {t.winnerBadge}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[var(--text-muted)]">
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
                  <div className="flex flex-wrap items-center justify-end gap-1.5 sm:justify-start">
                    <span className="font-medium text-[var(--text-primary)]">
                      {row.model.displayName}
                    </span>
                    <span
                      className="rounded px-1.5 py-0.5 text-[11px] font-medium"
                      style={{
                        backgroundColor: 'var(--badge-bg)',
                        color: 'var(--badge-text)',
                      }}
                    >
                      {t.origins[row.model.multiplierOrigin]}
                    </span>
                    {row.belowCutline && (
                      <span
                        className="rounded px-1.5 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--warn-bg)',
                          color: 'var(--warn-text)',
                        }}
                      >
                        {t.belowCutline}
                      </span>
                    )}
                  </div>
                </td>

                <td data-label={t.colScore} className="sm:text-right">
                  <span className="tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                    {row.model.score.toFixed(1)}
                  </span>
                </td>

                <td data-label={t.colRelative} className="bar-cell">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-3 flex-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--bar-track)' }}
                      role="progressbar"
                      aria-valuenow={row.relativePercent}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`${row.planName} ${row.relativePercent}%`}
                    >
                      <div
                        className="capacity-bar-fill"
                        style={{
                          width: `${Math.max(row.relativePercent, 2)}%`,
                          backgroundColor: row.isWinner
                            ? 'var(--accent-winner)'
                            : 'var(--bar-default)',
                        }}
                      />
                    </div>
                    <span
                      className={`tabular-nums w-11 text-right text-sm font-bold ${
                        row.isWinner
                          ? 'text-[var(--accent-winner)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {row.relativePercent}%
                    </span>
                  </div>
                </td>

                <td data-label={t.colMonthlyTasks} className="sm:text-right">
                  <div className="text-right">
                    <div className="tabular-nums text-sm font-semibold text-[var(--text-primary)]">
                      {t.approxTasks(row.displayMonthlyTasks.toLocaleString())}
                    </div>
                    {row.normalizedBy === 'tasksPerDollar' && (
                      <div className="tabular-nums text-xs text-[var(--text-muted)]">
                        {t.perDollarSub(Math.round(row.tasksPerDollar).toLocaleString())}
                      </div>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="sr-only" aria-live="polite">
        {rows[0] ? `${rows[0].planName}: 100%` : ''}
      </div>
    </div>
  );
}
