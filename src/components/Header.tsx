import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { Lang } from '../lib/types.ts';
import type { Translations } from '../lib/i18n.ts';

interface HeaderProps {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  t: Translations;
}

function getEffectiveScheme(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta?.content === 'dark') return 'dark';
  if (meta?.content === 'light') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function Header({ lang, onLangChange, t }: HeaderProps) {
  const [renderedScheme, setRenderedScheme] = useState<'light' | 'dark'>(getEffectiveScheme);

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const sync = () => setRenderedScheme(getEffectiveScheme());

    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'color-scheme') {
        const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
        if (meta) {
          meta.content = e.newValue === 'light' || e.newValue === 'dark' ? e.newValue : 'light dark';
        }
        sync();
      }
    };

    media.addEventListener('change', sync);
    window.addEventListener('storage', handleStorage);
    return () => {
      media.removeEventListener('change', sync);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  const toggleTheme = () => {
    const current = getEffectiveScheme();
    const target: 'light' | 'dark' = current === 'dark' ? 'light' : 'dark';
    const system: 'light' | 'dark' = window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';

    const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
    try {
      if (target === system) {
        localStorage.removeItem('color-scheme');
        if (meta) meta.content = 'light dark';
      } else {
        localStorage.setItem('color-scheme', target);
        if (meta) meta.content = target;
      }
    } catch {
      if (meta) meta.content = target;
    }
    setRenderedScheme(target);
  };

  return (
    <header className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--accent-winner)' }}
              aria-hidden="true"
            >
              A
            </span>
            <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
              AiPlanPick
            </h1>
          </div>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t.tagline}</p>
        </div>

        <div className="flex items-center gap-2">
          <div
            className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-0.5 text-xs font-semibold"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onLangChange('en')}
              aria-pressed={lang === 'en'}
              className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onLangChange('ko')}
              aria-pressed={lang === 'ko'}
              className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                lang === 'ko'
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              KO
            </button>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={renderedScheme === 'dark' ? t.themeToLight : t.themeToDark}
            title={renderedScheme === 'dark' ? t.themeToLight : t.themeToDark}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {renderedScheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
