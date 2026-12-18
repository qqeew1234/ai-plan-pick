import { CheckCircle2, AlertTriangle, ExternalLink } from 'lucide-react';
import type { DataHealth, Lang, SourceEntry, TaskConfig, TaskPreset } from '../lib/types.ts';
import type { Translations } from '../lib/i18n.ts';

interface InfoSectionsProps {
  lang: Lang;
  t: Translations;
  task: TaskConfig;
  presets: TaskPreset[];
  updatedAt: string;
  dataHealth: DataHealth;
  sources: SourceEntry[];
}

export function InfoSections({
  lang,
  t,
  task,
  presets,
  updatedAt,
  dataHealth,
  sources,
}: InfoSectionsProps) {
  const locale = lang === 'ko' ? 'ko-KR' : 'en-US';
  const updatedDate = updatedAt.slice(0, 10);
  const healthOk =
    dataHealth.pricesStatus === 'ok' &&
    dataHealth.multipliersStatus === 'ok' &&
    dataHealth.fallbackUsedCount === 0;

  return (
    <div className="space-y-8">
      {/* Compact Calculation Summary Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-[13px] text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-semibold text-[var(--text-primary)]">{t.summaryPrefix}</span>
          <span className="tabular-nums">
            {t.inputTokens}: {task.inputTokens.toLocaleString(locale)}
          </span>
          <span className="tabular-nums">
            {t.cacheHitRate}: {Math.round(task.cacheHitRate * 100)}%
          </span>
          <span className="tabular-nums">
            {t.outputTokens}: {task.outputTokens.toLocaleString(locale)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <span className="tabular-nums">
            {t.summaryUpdated}: {updatedDate}
          </span>
          <span
            className="inline-flex items-center gap-1 font-medium"
            style={{ color: healthOk ? 'var(--accent-winner)' : 'var(--warn-text)' }}
          >
            {healthOk ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {healthOk ? t.summaryHealthOk : t.summaryHealthFallback}
          </span>
        </div>
      </div>

      {/* Methodology Section */}
      <section
        aria-labelledby="methodology-heading"
        className="space-y-5 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <div className="space-y-1.5">
          <h2
            id="methodology-heading"
            className="text-[20px] font-bold leading-[28px] tracking-[-0.01em] text-[var(--text-primary)]"
          >
            {t.methodologyTitle}
          </h2>
          <p className="max-w-[65ch] text-[15px] leading-[24px] text-[var(--text-muted)]">
            {t.methodologyIntro}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="min-w-0 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
              {t.methodologyFormulaTitle}
            </h3>
            <pre className="font-mono-code mt-2.5 overflow-x-auto text-[13px] font-medium leading-5 text-[var(--text-primary)]">
{`taskCost = (uncachedIn × priceIn
          + cachedIn   × priceCached
          + output     × priceOut) / 1,000,000

monthlyTasks = (planPrice × multiplier) / taskCost`}
            </pre>
          </div>

          <div className="min-w-0 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
            <h3 className="text-[15px] font-bold text-[var(--text-primary)]">
              {t.methodologyParetoTitle}
            </h3>
            <p className="mt-2.5 text-[13px] leading-5 text-[var(--text-muted)]">
              {t.methodologyParetoBody}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h3 className="text-[13px] font-bold uppercase tracking-[0.04em] text-[var(--text-muted)]">
            {t.methodologyPresetsTitle}
          </h3>
          <div className="grid divide-y divide-[var(--border-subtle)] rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {presets.map((p) => (
              <div key={p.id} className="min-w-0 p-3.5 text-[13px]">
                <div className="font-semibold text-[var(--text-primary)]">{p.label[lang]}</div>
                <div className="mt-0.5 text-[var(--text-muted)]">{p.description[lang]}</div>
                <div className="tabular-nums mt-2 text-xs font-medium text-[var(--text-muted)]">
                  In {p.inputTokens.toLocaleString(locale)} · Cache{' '}
                  {Math.round(p.cacheHitRate * 100)}% · Out {p.outputTokens.toLocaleString(locale)}
                </div>
              </div>
            ))}
          </div>
          <p className="text-[13px] leading-5 text-[var(--text-muted)]">{t.methodologyTierNote}</p>
        </div>
      </section>

      {/* Data Sources & Open Licenses */}
      <section
        aria-labelledby="sources-heading"
        className="space-y-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="sources-heading"
            className="text-[20px] font-bold leading-[28px] tracking-[-0.01em] text-[var(--text-primary)]"
          >
            {t.sourcesTitle}
          </h2>
          <span className="tabular-nums text-xs font-medium text-[var(--text-muted)]">
            {t.summaryUpdated}: {updatedAt.replace('T', ' ').slice(0, 16)} UTC
          </span>
        </div>
        <p className="max-w-[65ch] text-[15px] leading-[24px] text-[var(--text-muted)]">
          {t.sourcesNote}
        </p>
        <ul className="divide-y divide-[var(--border-subtle)] text-[14px]">
          {sources.map((src) => (
            <li
              key={src.name}
              className="flex flex-wrap items-center justify-between gap-2 py-3"
            >
              <a
                href={src.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-w-0 max-w-full items-center gap-1.5 font-semibold text-[var(--text-primary)] hover:underline"
              >
                <span className="min-w-0 break-all sm:break-normal">{src.name}</span>
                <ExternalLink
                  className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                  aria-hidden="true"
                />
              </a>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="rounded-[6px] px-2 py-0.5 font-semibold"
                  style={{
                    backgroundColor: 'var(--badge-bg)',
                    color: 'var(--badge-text)',
                  }}
                >
                  {src.license}
                </span>
                {src.modified && (
                  <span className="text-[var(--text-muted)]">{t.modifiedBadge}</span>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* FAQ Section */}
      <section
        aria-labelledby="faq-heading"
        className="space-y-3 rounded-[16px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6"
      >
        <h2
          id="faq-heading"
          className="text-[20px] font-bold leading-[28px] tracking-[-0.01em] text-[var(--text-primary)]"
        >
          {t.faqTitle}
        </h2>
        <div className="divide-y divide-[var(--border-subtle)]">
          {t.faqs.map((item) => (
            <details key={item.q} className="group py-3.5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-semibold text-[var(--text-primary)]">
                <span>{item.q}</span>
                <span
                  className="text-lg font-normal text-[var(--text-muted)] transition-transform duration-200 group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <p className="mt-2.5 max-w-[65ch] text-[14px] leading-[22px] text-[var(--text-muted)]">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
