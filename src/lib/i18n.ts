import type { Lang, MultiplierOrigin, ViewTab } from './types.ts';

export interface Translations {
  tagline: string;
  skipToTable: string;
  themeToDark: string;
  themeToLight: string;
  tabs: Record<ViewTab, string>;
  budgetLabel: string;
  languageLabel: string;
  modeLabel: string;
  modeSota: string;
  modeSotaHint: string;
  modeBalanced: string;
  modeBalancedHint: string;
  metricLabel: string;
  metricTasks: string;
  metricApiValue: string;
  colApiValue: string;
  monthlyApiValueSub: (usd: string) => string;
  multiplierSub: (m: string) => string;
  cutlineLabel: string;
  cutlineHint: string;
  paretoFrontierTitle: (plan: string, price: string) => string;
  paretoFrontierTitleMobile: (n: number) => string;
  cutlineScoreNote: (score: string) => string;
  showModels: (n: number) => string;
  costPerTask: string;
  selectedBadge: string;
  presetLabel: string;
  customizeTokens: string;
  resetPreset: string;
  inputTokens: string;
  cacheHitRate: string;
  outputTokens: string;
  tableCaption: string;
  liveSummary: (planCount: number, winner: string, percent: number) => string;
  colPlan: string;
  colModel: string;
  colScore: string;
  colRelative: string;
  colMonthlyTasks: string;
  winnerBadge: string;
  belowCutline: string;
  origins: Record<MultiplierOrigin, string>;
  approxTasks: (n: string) => string;
  perDollarSub: (n: string) => string;
  perMonth: string;
  emptyState: string;
  dataErrorTitle: string;
  dataErrorBody: string;
  reloadAction: string;
  summaryPrefix: string;
  summaryUpdated: string;
  summaryHealthOk: string;
  summaryHealthFallback: string;
  adPlaceholder: string;
  methodologyTitle: string;
  methodologyIntro: string;
  methodologyFormulaTitle: string;
  methodologyParetoTitle: string;
  methodologyParetoBody: string;
  methodologyPresetsTitle: string;
  methodologyTierNote: string;
  sourcesTitle: string;
  sourcesNote: string;
  modifiedBadge: string;
  faqTitle: string;
  faqs: Array<{ q: string; a: string }>;
  footerApiPrices: string;
  footerMultipliers: string;
  footerModifiedNote: string;
  footerDisclaimer: string;
}

export const TRANSLATIONS: Record<Lang, Translations> = {
  en: {
    tagline: 'Compare real task volume across $20, $100, and $200 AI plans — best plan = 100%',
    skipToTable: 'Skip to comparison table',
    themeToDark: 'Switch to dark theme',
    themeToLight: 'Switch to light theme',
    tabs: {
      '20': '$20',
      '100': '$100',
      '200': '$200',
      'best-tier': 'Best Tier',
    },
    budgetLabel: 'Budget tier',
    languageLabel: 'Language',
    modeLabel: 'Model selection',
    modeSota: 'SOTA',
    modeSotaHint: 'Top of Pareto frontier',
    modeBalanced: 'Balanced',
    modeBalancedHint: 'Best volume above cutline',
    metricLabel: 'Compare by',
    metricTasks: 'Monthly Tasks',
    metricApiValue: 'API Value / $1',
    colApiValue: 'API Value / $1',
    monthlyApiValueSub: (usd) => `$${usd}/mo API value`,
    multiplierSub: (m) => `×${m} API value`,
    cutlineLabel: 'Min score cutline',
    cutlineHint: 'Models below threshold are marked amber',
    paretoFrontierTitle: (plan, price) => `Pareto Frontier Models — ${plan} (${price})`,
    paretoFrontierTitleMobile: (n) => `Pareto Frontier (${n} models)`,
    cutlineScoreNote: (score) => `Cutline: ≥ ${score} score`,
    showModels: (n) => `${n} models`,
    costPerTask: 'Cost / task',
    selectedBadge: 'Selected',
    presetLabel: 'Task workload',
    customizeTokens: 'Customize tokens & cache',
    resetPreset: 'Reset',
    inputTokens: 'Input tokens',
    cacheHitRate: 'Cache hit rate',
    outputTokens: 'Output tokens',
    tableCaption: 'AI subscription plan comparison by estimated monthly task volume',
    liveSummary: (planCount, winner, percent) =>
      `${planCount} plans shown. #1 ${winner} at ${percent}%.`,
    colPlan: 'Plan / Provider',
    colModel: 'Pareto-Optimal Model',
    colScore: 'Score',
    colRelative: 'Relative Volume',
    colMonthlyTasks: 'Est. Monthly Tasks',
    winnerBadge: '#1 Best',
    belowCutline: 'Below cutline',
    origins: {
      override: 'Measured',
      scaled: 'Scaled',
      community: 'Community',
      fallback: 'Cached',
    },
    approxTasks: (n) => `~${n} tasks`,
    perDollarSub: (n) => `${n} tasks / $1`,
    perMonth: '/mo',
    emptyState: 'No plans match the selected tier.',
    dataErrorTitle: 'Data could not be loaded',
    dataErrorBody:
      'The bundled plan snapshot is invalid or unavailable. Reload to try again, or check that public/data/plans-latest.json is up to date.',
    reloadAction: 'Reload',
    summaryPrefix: 'Active workload:',
    summaryUpdated: 'Data updated',
    summaryHealthOk: 'Live sync OK',
    summaryHealthFallback: 'Fallback active',
    adPlaceholder: 'Advertisement space',
    methodologyTitle: 'Methodology',
    methodologyIntro:
      'AiPlanPick converts monthly AI subscription plans into comparable task capacity using open API token prices and observed subscription value multipliers.',
    methodologyFormulaTitle: 'Core formulas',
    methodologyParetoTitle: 'Automatic Pareto model selection',
    methodologyParetoBody:
      'Within each subscription tier, inferior models (lower score and lower volume/multiplier than another model in the same plan) are automatically removed. SOTA mode picks the top-of-frontier flagship model per plan; Balanced mode picks the highest-volume/value model meeting your configurable score cutline (default 90% of the tab leader). Switch between Monthly Tasks (workload-adjusted) and API Value / $1 (raw subscription multiplier) at any time.',
    methodologyPresetsTitle: 'Standard task presets',
    methodologyTierNote:
      'Budget tabs group plans by subscription price: $20 = $19.99–$30, $100 = $90–$120, $200 = $190–$300. Plans outside these ranges appear only in Best Tier.',
    sourcesTitle: 'Data Sources & Open Licenses',
    sourcesNote:
      'All pricing and multiplier datasets are derived from open-licensed repositories, validated with Zod schemas, and reprocessed by AiPlanPick with outlier guards and manual overrides.',
    modifiedBadge: 'Modified / reprocessed',
    faqTitle: 'Frequently Asked Questions',
    faqs: [
      {
        q: 'How are subscription API multipliers calculated?',
        a: 'Each plan has an effective monthly API budget estimated as subscription price multiplied by its multiplier (sourced from community coding-plan benchmarks, official tier scaling ratios, or manual measurements). Dividing that budget by the per-task API cost yields estimated monthly tasks.',
      },
      {
        q: 'Why can my actual usage limits differ?',
        a: 'Provider rate limits depend on rolling 5-hour or weekly windows, prompt cache hit rates, long-context overhead, peak-time throttling, and policy updates. Treat these numbers as directional benchmarks rather than contractual guarantees.',
      },
      {
        q: 'What is the difference between SOTA and Balanced mode, and Monthly Tasks vs API Value / $1?',
        a: 'SOTA compares the top model on each plan’s Pareto frontier (highest performance). Balanced selects the highest-volume model meeting your score cutline (default 90%, adjustable). Monthly Tasks factors in token pricing for your chosen workload, while API Value / $1 compares raw list-price API dollars received per subscription dollar.',
      },
      {
        q: 'How often is the data refreshed?',
        a: 'A scheduled GitHub Actions workflow runs daily at 03:00 UTC to fetch updated API prices and community multipliers. If an upstream source changes format or fails, AiPlanPick safely retains the last verified values.',
      },
    ],
    footerApiPrices: 'API Prices:',
    footerMultipliers: 'Subscription Multipliers:',
    footerModifiedNote: 'Modified and reprocessed by AiPlanPick for normalized comparison.',
    footerDisclaimer:
      'Disclaimer: Estimated task volumes are approximations and may vary with usage patterns, prompt cache hit rates, and provider policy changes.',
  },
  ko: {
    tagline: '$20 / $100 / $200 AI 구독제의 실제 월간 작업량을 1등 = 100% 막대로 한눈에 비교',
    skipToTable: '비교 표로 바로가기',
    themeToDark: '다크 모드로 전환',
    themeToLight: '라이트 모드로 전환',
    tabs: {
      '20': '$20',
      '100': '$100',
      '200': '$200',
      'best-tier': 'Best Tier',
    },
    budgetLabel: '예산 티어',
    languageLabel: '언어',
    modeLabel: '모델 선발 모드',
    modeSota: 'SOTA (파레토 최상단)',
    modeSotaHint: '각 서비스 파레토 라인 최상단 모델',
    modeBalanced: 'Balanced (가성비)',
    modeBalancedHint: '성능 컷라인 이상 최다 작업량/효율',
    metricLabel: '비교 기준',
    metricTasks: '월 작업량',
    metricApiValue: '$1당 API 배수',
    colApiValue: '$1당 API 배수',
    monthlyApiValueSub: (usd) => `월 $${usd} API 가치`,
    multiplierSub: (m) => `API ×${m}배`,
    cutlineLabel: '최소 성능 컷라인',
    cutlineHint: '컷라인 미만 모델은 앰버로 표시됩니다',
    paretoFrontierTitle: (plan, price) => `파레토 프론티어 모델 — ${plan} (${price})`,
    paretoFrontierTitleMobile: (n) => `파레토 프론티어 (모델 ${n}개)`,
    cutlineScoreNote: (score) => `컷라인: ≥ ${score}점`,
    showModels: (n) => `모델 ${n}개`,
    costPerTask: '작업당 비용',
    selectedBadge: '선택됨',
    presetLabel: '작업 프리셋',
    customizeTokens: '토큰 수 · 캐시율 직접 조정',
    resetPreset: '초기화',
    inputTokens: '입력 토큰',
    cacheHitRate: '캐시 적중률',
    outputTokens: '출력 토큰',
    tableCaption: '월 예상 작업량 기준 AI 구독제 비교 표',
    liveSummary: (planCount, winner, percent) =>
      `플랜 ${planCount}개 표시. 1위 ${winner}, ${percent}%.`,
    colPlan: '플랜 / 제공사',
    colModel: '파레토 최적 모델',
    colScore: '성능 지수',
    colRelative: '상대 제공량',
    colMonthlyTasks: '월 예상 작업량',
    winnerBadge: '1등',
    belowCutline: '컷라인 미달',
    origins: {
      override: '실측',
      scaled: '환산',
      community: '커뮤니티',
      fallback: '보존값',
    },
    approxTasks: (n) => `약 ${n}회`,
    perDollarSub: (n) => `$1당 약 ${n}회`,
    perMonth: '/월',
    emptyState: '선택한 예산대에 해당하는 요금제가 없습니다.',
    dataErrorTitle: '데이터를 불러오지 못했습니다',
    dataErrorBody:
      '번들 요금제 스냅샷이 유효하지 않거나 없습니다. 새로고침해 다시 시도하거나 public/data/plans-latest.json 최신 여부를 확인하세요.',
    reloadAction: '새로고침',
    summaryPrefix: '적용 기준:',
    summaryUpdated: '최종 갱신',
    summaryHealthOk: '정상 동기화',
    summaryHealthFallback: '폴백 유지',
    adPlaceholder: '광고 영역',
    methodologyTitle: '계산 방법론 (Methodology)',
    methodologyIntro:
      'AiPlanPick은 오픈 라이선스 API 토큰 단가와 커뮤니티 실측 구독 배수를 결합해 각 AI 구독제의 실질 월간 작업량을 계산합니다.',
    methodologyFormulaTitle: '핵심 계산 공식',
    methodologyParetoTitle: '파레토 프론티어 자동 선발',
    methodologyParetoBody:
      '각 요금제 내에서 성능과 효율이 모두 뒤처지는 열등 모델을 자동으로 제외합니다. SOTA 모드는 각 서비스 파레토 라인 최상단(최고 성능) 모델 1개를, Balanced 모드는 설정한 성능 컷라인(기본 90%)을 통과한 모델 중 작업량/배수가 가장 높은 모델을 선택합니다. 상단 토글로 월 예상 작업량 기준과 $1당 API 배수 기준을 즉시 전환할 수 있습니다.',
    methodologyPresetsTitle: '표준 작업 프리셋',
    methodologyTierNote:
      '예산 탭은 구독 가격대로 묶입니다: $20 = $19.99–$30, $100 = $90–$120, $200 = $190–$300. 범위 밖 요금제는 Best Tier에서만 표시됩니다.',
    sourcesTitle: '데이터 출처 및 라이선스',
    sourcesNote:
      '모든 단가 및 배수 데이터는 오픈 라이선스 저장소에서 자동 수집되며, 이상치 검증과 수동 보정(overrides)을 거쳐 AiPlanPick이 재가공하여 제공합니다.',
    modifiedBadge: '변경/재가공됨',
    faqTitle: '자주 묻는 질문 (FAQ)',
    faqs: [
      {
        q: '구독제 API 배수는 어떻게 계산하나요?',
        a: '월 구독료에 커뮤니티 실측 배수(또는 공식 티어 환산 배수)를 곱해 월간 API 환산 예산을 산출한 뒤, 선택된 작업 1회당 API 토큰 비용으로 나누어 월 예상 작업량을 계산합니다.',
      },
      {
        q: '실제 사용량(할당량)과 차이가 있을 수 있나요?',
        a: '네. 실제 할당량은 5시간·주간 롤링 제한, 프롬프트 캐시 적중률, 컨텍스트 길이, 피크 시간대 동적 제한 및 제공사 정책 변경에 따라 달라질 수 있습니다.',
      },
      {
        q: 'SOTA / Balanced 모드와 월 작업량 / $1당 API 배수 기준의 차이는 무엇인가요?',
        a: 'SOTA 모드는 각 구독제의 파레토 최상단(최고 성능) 모델을 비교하며, Balanced 모드는 최소 성능 컷라인(기본 90%, 슬라이더 조절 가능)을 넘는 모델 중 가장 효율이 좋은 모델을 선택합니다. 월 작업량은 선택한 프리셋 토큰 단가를 반영하고, $1당 API 배수는 구독료 $1당 제공되는 API 정가 가치를 직접 비교합니다.',
      },
      {
        q: '데이터는 얼마나 자주 갱신되나요?',
        a: 'GitHub Actions가 매일 UTC 03:00(한국 시간 낮 12:00)에 최신 단가와 배수 데이터를 자동 수집·검증합니다. 외부 문서 구조가 바뀌어도 기존 정상 값을 안전하게 유지합니다.',
      },
    ],
    footerApiPrices: 'API 단가:',
    footerMultipliers: '구독 배수:',
    footerModifiedNote: '원본 데이터를 AiPlanPick 기준에 맞게 변경 및 재가공하여 사용합니다.',
    footerDisclaimer:
      '면책 고지: 표시된 월 예상 작업량은 추정치이며 실제 할당량은 사용 패턴, 캐시 적중률, 제공사 정책 변경에 따라 달라질 수 있습니다.',
  },
};
