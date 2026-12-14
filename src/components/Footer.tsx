import type { Translations } from '../lib/i18n.ts';
import type { SourceEntry } from '../lib/types.ts';

interface FooterProps {
  t: Translations;
  sources: SourceEntry[];
}

export function Footer({ t, sources }: FooterProps) {
  const mitSources = sources.filter((s) => s.license.toUpperCase().includes('MIT'));
  const ccSources = sources.filter((s) => !s.license.toUpperCase().includes('MIT'));

  return (
    <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-[72rem] space-y-2.5 px-4 py-6 text-xs leading-relaxed text-[var(--text-muted)] sm:px-6">
        <div className="space-y-1">
          {mitSources.length > 0 && (
            <p>
              {t.footerApiPrices} —{' '}
              {mitSources.map((src, idx) => (
                <span key={src.name}>
                  {idx > 0 ? ' / ' : ''}
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[var(--text-primary)]"
                  >
                    {src.name}
                  </a>{' '}
                  ({src.license})
                </span>
              ))}
            </p>
          )}
          {ccSources.length > 0 && (
            <p>
              {t.footerMultipliers} —{' '}
              {ccSources.map((src, idx) => (
                <span key={src.name}>
                  {idx > 0 ? ' / ' : ''}
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[var(--text-primary)]"
                  >
                    {src.name}
                  </a>{' '}
                  (
                  <a
                    href="https://creativecommons.org/licenses/by/4.0/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[var(--text-primary)]"
                  >
                    {src.license}
                  </a>
                  )
                </span>
              ))}
              . {t.footerModifiedNote}
            </p>
          )}
        </div>
        <p className="pt-1 text-[11px]">{t.footerDisclaimer}</p>
      </div>
    </footer>
  );
}
