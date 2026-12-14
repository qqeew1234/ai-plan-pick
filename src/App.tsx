import { useEffect, useMemo, useState } from 'react';
import presetsData from '../data/task-presets.json';
import bundledPlans from '../public/data/plans-latest.json';
import { computeComparisonRows } from './lib/calculator.ts';
import { DEFAULT_CUTLINE_RATIO } from './lib/constants.ts';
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

const PRESETS: TaskPreset[] = (presetsData as TaskPresetsFile).presets;
const INITIAL_PLANS: PlansLatest = PlansLatestSchema.parse(bundledPlans);

function getInitialLang(): Lang {
  try {
    const stored = localStorage.getItem('aiplanpick-lang');
    if (stored === 'en' || stored === 'ko') return stored;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [data, setData] = useState<PlansLatest>(INITIAL_PLANS);
  const [tab, setTab] = useState<ViewTab>('20');
  const [mode, setMode] = useState<SelectionMode>('balanced');
  const [metric, setMetric] = useState<CompareMetric>('tasks');
  const [cutlineRatio, setCutlineRatio] = useState<number>(DEFAULT_CUTLINE_RATIO);
  const [activePresetId, setActivePresetId] = useState<string>(PRESETS[0].id);
  const [task, setTask] = useState<TaskConfig>({
    inputTokens: PRESETS[0].inputTokens,
    cacheHitRate: PRESETS[0].cacheHitRate,
    outputTokens: PRESETS[0].outputTokens,
  });

  const t = TRANSLATIONS[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    try {
      localStorage.setItem('aiplanpick-lang', lang);
    } catch {
      // ignore storage errors
    }
  }, [lang]);

  // Always revalidate latest static JSON via HTTP ETag (never serve stale browser cache)
  useEffect(() => {
    let cancelled = false;
    fetch('/data/plans-latest.json', { cache: 'no-cache' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json) return;
        const parsed = PlansLatestSchema.safeParse(json);
        if (
          parsed.success &&
          Date.parse(parsed.data.updatedAt) >= Date.parse(INITIAL_PLANS.updatedAt)
        ) {
          setData(parsed.data);
        }
      })
      .catch(() => {
        // Silently keep bundled snapshot when offline
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const activePreset = PRESETS.find((p) => p.id === activePresetId) ?? PRESETS[0];
  const isCustomized =
    task.inputTokens !== activePreset.inputTokens ||
    Math.abs(task.cacheHitRate - activePreset.cacheHitRate) > 0.001 ||
    task.outputTokens !== activePreset.outputTokens;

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

        <ComparisonTable rows={rows} activeTab={tab} mode={mode} metric={metric} t={t} />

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
