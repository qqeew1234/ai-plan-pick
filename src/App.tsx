import { useEffect, useMemo, useState } from 'react';
import presetsData from '../data/task-presets.json';
import bundledPlans from './data/plans-snapshot.json';
import { computeComparisonRows } from './lib/calculator.ts';
import {
  CUTLINE_MAX_PERCENT,
  CUTLINE_MIN_PERCENT,
  DEFAULT_CUTLINE_RATIO,
} from './lib/constants.ts';
import { TRANSLATIONS } from './lib/i18n.ts';
import {
  PlansLatestSchema,
  type CompareMetric,
  type Lang,
  type PlansLatest,
  type SelectionMode,
  type TaskConfig,
  type TaskPreset,
  type TaskPresetsFile,
  type ViewTab,
} from './lib/types.ts';
import { Header } from './components/Header.tsx';
import { ControlBar } from './components/ControlBar.tsx';
import { ComparisonTable } from './components/ComparisonTable.tsx';
import { AdSlot } from './components/AdSlot.tsx';
import { InfoSections } from './components/InfoSections.tsx';
import { Footer } from './components/Footer.tsx';

const FALLBACK_PRESET: TaskPreset = {
  id: 'coding-agent',
  label: { en: 'Coding Agent', ko: '코딩 에이전트' },
  description: {
    en: 'Multi-turn edit with prompt caching',
    ko: '프롬프트 캐싱 포함 다중 턴 코딩',
  },
  inputTokens: 15000,
  cacheHitRate: 0.7,
  outputTokens: 2000,
};

const RAW_PRESETS = (presetsData as TaskPresetsFile)?.presets;
const PRESETS: TaskPreset[] =
  Array.isArray(RAW_PRESETS) && RAW_PRESETS.length > 0 ? RAW_PRESETS : [FALLBACK_PRESET];

const TABS: ViewTab[] = ['20', '100', '200', 'best-tier'];
const MODES: SelectionMode[] = ['balanced', 'sota'];
const METRICS: CompareMetric[] = ['tasks', 'api-value'];
const DATA_FETCH_TIMEOUT_MS = 8000;

function getInitialLang(): Lang {
  try {
    const stored = localStorage.getItem('aiplanpick-lang');
    if (stored === 'en' || stored === 'ko') return stored;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

interface UrlState {
  tab: ViewTab;
  mode: SelectionMode;
  metric: CompareMetric;
  cutlineRatio: number;
  presetId: string;
  task: TaskConfig;
}

function readUrlState(): UrlState {
  const params =
    typeof window === 'undefined'
      ? new URLSearchParams()
      : new URLSearchParams(window.location.search);

  const presetParam = params.get('preset');
  const preset = PRESETS.find((p) => p.id === presetParam) ?? PRESETS[0];

  const tabParam = params.get('tab');
  const modeParam = params.get('mode');
  const metricParam = params.get('metric');
  const cutlineParam = Number(params.get('cutline'));

  const numberParam = (key: string, fallback: number) => {
    const value = Number(params.get(key));
    return Number.isFinite(value) ? value : fallback;
  };

  return {
    tab: TABS.includes(tabParam as ViewTab) ? (tabParam as ViewTab) : '20',
    mode: MODES.includes(modeParam as SelectionMode) ? (modeParam as SelectionMode) : 'balanced',
    metric: METRICS.includes(metricParam as CompareMetric)
      ? (metricParam as CompareMetric)
      : 'tasks',
    cutlineRatio:
      Number.isFinite(cutlineParam) &&
      cutlineParam >= CUTLINE_MIN_PERCENT / 100 &&
      cutlineParam <= CUTLINE_MAX_PERCENT / 100
        ? cutlineParam
        : DEFAULT_CUTLINE_RATIO,
    presetId: preset.id,
    task: {
      inputTokens: Math.max(0, numberParam('in', preset.inputTokens)),
      cacheHitRate: Math.min(1, Math.max(0, numberParam('cache', preset.cacheHitRate))),
      outputTokens: Math.max(0, numberParam('out', preset.outputTokens)),
    },
  };
}

export default function App() {
  const parsedBundled = useMemo(() => PlansLatestSchema.safeParse(bundledPlans), []);

  if (!parsedBundled.success) {
    return <DataFallback />;
  }

  return <AppShell initialPlans={parsedBundled.data} />;
}

function AppShell({ initialPlans }: { initialPlans: PlansLatest }) {
  const [initialState] = useState(readUrlState);
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [data, setData] = useState<PlansLatest>(initialPlans);
  const [tab, setTab] = useState<ViewTab>(initialState.tab);
  const [mode, setMode] = useState<SelectionMode>(initialState.mode);
  const [metric, setMetric] = useState<CompareMetric>(initialState.metric);
  const [cutlineRatio, setCutlineRatio] = useState<number>(initialState.cutlineRatio);
  const [activePresetId, setActivePresetId] = useState<string>(initialState.presetId);
  const [task, setTask] = useState<TaskConfig>(initialState.task);

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('aiplanpick-lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Always revalidate the latest static JSON via HTTP ETag, with a bounded request.
  const bundledUpdatedAt = initialPlans.updatedAt;
  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), DATA_FETCH_TIMEOUT_MS);
    let cancelled = false;

    fetch('/data/plans-latest.json', { cache: 'no-cache', signal: controller.signal })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const parsed = PlansLatestSchema.safeParse(json);
        if (
          parsed.success &&
          Date.parse(parsed.data.updatedAt) >= Date.parse(bundledUpdatedAt)
        ) {
          setData(parsed.data);
        }
      })
      .catch(() => {
        // Silently keep the bundled snapshot when offline, timed out or aborted.
      })
      .finally(() => window.clearTimeout(timeoutId));

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timeoutId);
    };
  }, [bundledUpdatedAt]);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];
  const isCustomized =
    task.inputTokens !== activePreset.inputTokens ||
    Math.abs(task.cacheHitRate - activePreset.cacheHitRate) > 0.001 ||
    task.outputTokens !== activePreset.outputTokens;

  // Keep the current view shareable: tab, mode, metric, preset, cutline and custom tokens.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams();
    params.set('tab', tab);
    params.set('mode', mode);
    params.set('metric', metric);
    params.set('preset', activePresetId);
    params.set('cutline', String(Math.round(cutlineRatio * 100) / 100));
    if (isCustomized) {
      params.set('in', String(task.inputTokens));
      params.set('cache', String(task.cacheHitRate));
      params.set('out', String(task.outputTokens));
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
    window.history.replaceState(null, '', nextUrl);
  }, [tab, mode, metric, activePresetId, cutlineRatio, task, isCustomized]);

  const handlePresetSelect = (preset: TaskPreset) => {
    setActivePresetId(preset.id);
    setTask({
      inputTokens: preset.inputTokens,
      cacheHitRate: preset.cacheHitRate,
      outputTokens: preset.outputTokens,
    });
  };

  const handleResetCustom = () => {
    setTask({
      inputTokens: activePreset.inputTokens,
      cacheHitRate: activePreset.cacheHitRate,
      outputTokens: activePreset.outputTokens,
    });
  };

  const rows = useMemo(
    () =>
      computeComparisonRows(data.plans, {
        tab,
        mode,
        metric,
        task,
        cutlineRatio,
      }),
    [data.plans, tab, mode, metric, task, cutlineRatio]
  );

  const cutlineScore = rows[0]?.cutlineScore ?? 0;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#comparison-table"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-[10px] focus:bg-[var(--bg-surface)] focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--text-primary)] focus:shadow-md"
      >
        {t.skipToTable}
      </a>

      <Header lang={lang} onLangChange={setLang} t={t} />

      <main className="mx-auto w-full max-w-[72rem] flex-1 space-y-6 px-4 py-6 sm:px-6">
        <ControlBar
          lang={lang}
          t={t}
          tab={tab}
          onTabChange={setTab}
          mode={mode}
          onModeChange={setMode}
          metric={metric}
          onMetricChange={setMetric}
          cutlineRatio={cutlineRatio}
          cutlineScore={cutlineScore}
          onCutlineRatioChange={setCutlineRatio}
          presets={PRESETS}
          activePresetId={activePresetId}
          onPresetSelect={handlePresetSelect}
          task={task}
          onTaskChange={setTask}
          isCustomized={isCustomized}
          onResetCustom={handleResetCustom}
        />

        <ComparisonTable
          rows={rows}
          activeTab={tab}
          mode={mode}
          metric={metric}
          lang={lang}
          t={t}
        />

        {/* Ad Slot 1: Below main comparison table, never above */}
        <AdSlot slotId="below-table" label={t.adPlaceholder} />

        <InfoSections
          lang={lang}
          t={t}
          task={task}
          presets={PRESETS}
          updatedAt={data.updatedAt}
          dataHealth={data.dataHealth}
          sources={data.sources}
        />

        {/* Ad Slot 2: Between FAQ and Footer */}
        <AdSlot slotId="above-footer" label={t.adPlaceholder} />
      </main>

      <Footer t={t} sources={data.sources} />
    </div>
  );
}

function DataFallback() {
  const t = TRANSLATIONS[getInitialLang()];
  return (
    <div
      role="alert"
      className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center"
    >
      <h1 className="text-[22px] font-extrabold text-[var(--text-primary)]">{t.dataErrorTitle}</h1>
      <p className="max-w-[60ch] text-sm text-[var(--text-muted)]">{t.dataErrorBody}</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-10 rounded-[10px] border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-winner)]"
      >
        {t.reloadAction}
      </button>
    </div>
  );
}
