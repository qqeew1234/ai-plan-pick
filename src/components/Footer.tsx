import type { Translations } from '../lib/i18n.ts';

interface FooterProps {
  t: Translations;
}

export function Footer({ t }: FooterProps) {
  return (
    <footer className="mt-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto max-w-5xl space-y-2.5 px-4 py-6 text-xs leading-relaxed text-[var(--text-muted)] sm:px-6">
        <div className="space-y-1">
          <p>
            {t.footerApiPrices} —{' '}
            <a
              href="https://github.com/BerriAI/litellm"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--text-primary)]"
            >
              BerriAI/litellm
            </a>{' '}
            /{' '}
            <a
              href="https://github.com/pydantic/genai-prices"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--text-primary)]"
            >
              pydantic/genai-prices
            </a>
          </p>
          <p>
            {t.footerMultipliers} —{' '}
            <a
              href="https://github.com/mahonzhan/awesome-coding-plan"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--text-primary)]"
            >
              mahonzhan/awesome-coding-plan
            </a>{' '}
            (
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="underline hover:text-[var(--text-primary)]"
            >
              CC BY 4.0
            </a>
            ). {t.footerModifiedNote}
          </p>
        </div>
        <p className="pt-1 text-[11px]">{t.footerDisclaimer}</p>
      </div>
    </footer>
  );
}
