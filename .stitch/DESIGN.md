---
name: AiPlanPick Signal Ledger
colors:
  background: '#F5F4EF'
  surface: '#FFFFFF'
  surface-dim: '#ECEAE2'
  surface-container-lowest: '#FFFFFF'
  surface-container-low: '#F0EEE6'
  surface-container: '#ECEAE2'
  surface-container-high: '#E2E0D4'
  surface-container-highest: '#D9D7CC'
  on-background: '#17191D'
  on-surface: '#17191D'
  on-surface-variant: '#59606A'
  inverse-surface: '#26292F'
  inverse-on-surface: '#F1F2EC'
  outline: '#D9D7CC'
  outline-variant: '#C9C7B8'
  primary: '#0E7C66'
  on-primary: '#FFFFFF'
  primary-container: '#E1F1E9'
  on-primary-container: '#0B3D33'
  secondary: '#454B54'
  on-secondary: '#FFFFFF'
  secondary-container: '#E2E0D4'
  on-secondary-container: '#26292F'
  tertiary: '#454B54'
  on-tertiary: '#FFFFFF'
  error: '#B3261E'
  on-error: '#FFFFFF'
  error-container: '#F9DEDC'
  on-error-container: '#410E0B'
  bar-graphite: '#454B54'
  warn: '#B45309'
  warn-container: '#FBF0DC'
  on-warn-container: '#7A3A06'
typography:
  display-lg:
    fontFamily: Outfit
    fontSize: 30px
    fontWeight: '800'
    lineHeight: 36px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Outfit
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-sm:
    fontFamily: Outfit
    fontSize: 15px
    fontWeight: '700'
    lineHeight: 22px
    letterSpacing: -0.01em
  body-md:
    fontFamily: Pretendard Variable, Outfit
    fontSize: 15px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-sm:
    fontFamily: Pretendard Variable, Outfit
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  label-md:
    fontFamily: Outfit
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
    letterSpacing: 0.04em
  mono-md:
    fontFamily: JetBrains Mono
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 20px
    letterSpacing: 0em
rounded:
  DEFAULT: 10px
  sm: 6px
  md: 10px
  lg: 16px
  xl: 20px
  full: 9999px
spacing:
  unit: 4px
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
---

# Design System: AiPlanPick Signal Ledger

**Project:** AiPlanPick — AI 구독제($20/$100/$200) 월간 실제 작업량 정규화 비교 도구. 1등 플랜 = 100% 막대.
**Project ID:** 4648299805654442139

## 1. Visual Theme & Atmosphere

A balanced, ledger-like data instrument — density 6 of 10, variance 6, motion 5. Warm porcelain paper canvas with crisp white surfaces and hairline warm-gray rules; one deep signal-green accent reserved exclusively for the winner, focus rings, and active states. The page reads like a well-kept account ledger: calm, tabular, trustworthy, with a single confident spotlight on the #1 plan. Asymmetric header (brand left, controls right), a wide comparison table that breathes at 72rem, and generous row padding so numbers can be scanned without effort. No gradients, no glows, no decoration that does not carry data.

Dark mode is a true counterpart, not an inversion: charcoal-slate surfaces (#101216 canvas, #1A1D23 surface, #22262E container), porcelain ink text, and a lighter signal green (#35C49C) so the accent keeps contrast on dark. Every color role must exist in both modes as a pair.

## 2. Color Palette & Roles

### Primary Foundation
- **Porcelain Paper** (#F5F4EF) — page canvas, light mode. Dark counterpart: **Charcoal Slate** (#101216)
- **Ledger White** (#FFFFFF) — table, cards, header surface. Dark: **Graphite Surface** (#1A1D23)
- **Whisper Container** (#ECEAE2) — subtle fills, table head, summary strips. Dark: #22262E
- **Hairline Rule** (#D9D7CC) — 1px borders and row dividers. Dark: #30353F

### Accent & Interactive (single accent)
- **Signal Green** (#0E7C66 light / #35C49C dark) — THE only accent: winner row tint + left bar, winner badge, capacity bar of the winner, active budget tab indicator, focus ring, preset chip active state. Saturation below 80%. Never purple, never neon, never a gradient.
- **Signal Tint** (#E1F1E9 light / rgba(53,196,156,0.14) dark) — winner row background wash
- **Graphite Bar** (#454B54 light / #A7B0BC dark) — capacity bars for non-winner rows. Neutral graphite, NOT blue: the green accent must be the only chromatic signal. Provider identity dots are small 10px dots using provider brand colors supplied by data — decorative only, never interactive color.

### Typography & Text Hierarchy
- **Ink Charcoal** (#17191D light / #F1F2EC dark) — primary text, plan names, all numbers
- **Slate Muted** (#59606A light / #9AA3AD dark) — provider sublabels, metadata, inactive controls, table captions

### Functional States
- **Amber Caution** (#B45309 text on #FBF0DC wash light; #F5B544 on rgba(245,181,68,0.14) dark) — "below cutline" badge and data-health fallback warning only
- **Error Red** (#B3261E) — reserved, rarely shown

## 3. Typography Rules

### Hierarchy & Weights
- **Display/Brand:** Outfit 800, 30px/1.2, tracking -0.02em — brand wordmark and section headlines only. Hierarchy through weight and color, never oversized display type.
- **Headings:** Outfit 700, 20px/28px — section titles (Methodology, Sources, FAQ)
- **Body:** Pretendard Variable (Korean) + Outfit (Latin) 400, 15px/24px — descriptions, max ~65ch measure
- **Small text:** 13px/20px — sublabels, badges text, table secondary values
- **Labels:** Outfit 700, 12px, +0.04em tracking — control group captions
- **Numbers:** always tabular-nums, semibold at minimum for scores, bold for the monthly-tasks figure and the relative percent. In dense cells, mono JetBrains Mono 500 for formula/code only.

### Spacing Principles
- Headings tight (1.2), body relaxed (1.6), table cells vertically centered with 14–16px row padding
- Korean labels may run longer than English equivalents — controls must wrap or scroll gracefully, never clip

## 4. Component Stylings

### Buttons & Segmented Controls
- Pill segmented groups (budget context ≠ tabs): container Whisper fill, 1px hairline, 10px radius, 4px padding; active segment Ledger White with soft shadow and ink text; inactive Slate Muted. Tactile -1px translate on active press. No outer glow.
- Budget tier tabs: text tabs with Signal Green 3px underline indicator on the selected tab, horizontal scroll on narrow widths, never wrap to two rows.
- Preset chips: fully rounded pills, hairline border; active chip Signal Tint fill + Signal Green border + ink text.
- Icon buttons (theme toggle): 36px square, 10px radius, hairline border, surface fill.

### Cards & Table (domain core)
- Comparison table is THE hero component: white surface, 16px radius, 1px hairline border, header row Whisper fill with 13px semibold muted labels.
- Winner row: Signal Tint wash + 3px inset Signal Green left bar + solid Signal Green pill badge with trophy icon and white text ("#1 Best" / "1등"). The winner must be identifiable in under one second.
- Row cells: provider dot + plan name (semibold) over provider · $price/mo (muted, tabular price); model name with origin badge (Measured/Scaled/Community/Cached — small neutral pill) and amber below-cutline badge when applicable; score tabular semibold right-aligned; relative-volume graphite bar (winner bar Signal Green) on a Whisper track with bold percent; monthly tasks bold tabular with muted per-dollar/multiplier sublabel.
- Below-cutline rows: percent shown as em dash, bar track empty, row slightly muted.
- Pareto detail expansion: full-width sub-row on Whisper fill listing alternative models with selected state (Signal Tint + green border + Selected badge), score ×multiplier, cost/task, tasks — all tabular.
- Mobile (<640px container): table transforms to stacked cards — plan header band on top, then label/value rows with muted labels left and values right, bar cell full-width on its own line. No horizontal scrolling of the page.
- Ad slots: quiet bordered placeholder bands, muted centered label, placed only below the table and above the footer — never above the table, never inside controls.

### Navigation (Header)
- Sticky top bar, Ledger White surface with hairline bottom rule (subtle blur allowed). Left: brand mark (three stacked rounded bars — green, graphite, gray — inside a dark rounded square) + wordmark + tagline beneath. Right: EN/KO segmented pill + theme icon button. Asymmetric: brand block left-aligned, controls right, tagline wraps under wordmark on mobile.

### Inputs & Forms (sliders)
- Native range sliders with Signal Green accent-color. Cutline slider sits in its own bordered strip with tabular "≥ 90% (score+)" readout. Custom token sliders (input tokens, cache hit rate, output tokens) live in a collapsible 3-column panel (1 column mobile), numeric readout right-aligned above each slider. Reset-to-preset text button appears only when customized.

### Empty / Summary / FAQ
- Summary strip: single hairline-bordered band, muted small text, left = active workload values, right = updated date + health indicator (green check when live, amber triangle when fallback).
- Methodology: bordered section, formula in mono block on Whisper fill, two explanation panels (formula | Pareto selection), preset cards row — never a generic 3-equal-card feature row; use bordered panels with dividers.
- FAQ: native details/summary rows with hairline dividers, plus icon rotates to × when open. Sources list with license pills.

## 5. Layout Principles

### Grid & Structure
- Max content width 72rem (1152px), page padding 16px mobile / 24px desktop. CSS Grid for multi-column areas (slider panel, methodology panels), flex only for control rows.
- Single-column flow: Header → ControlBar → Comparison Table → Ad → Summary/Methodology/Sources/FAQ → Ad → Footer.
- Full-height page uses min-h-dvh semantics; no absolute-positioned overlapping elements anywhere.

### Whitespace Strategy
- 4px base unit; section gaps 24–32px; control groups 12–14px; table internal padding 14px vertical / 16px horizontal. Airy around the table (it is the hero), compact inside controls.

### Alignment & Visual Balance
- Left-aligned asymmetry throughout; no centered hero. Numbers tabular and right-aligned in their columns; bars left-aligned with percent fixed-width right of track.

### Responsive Behavior & Touch
- <768px: all multi-column layouts collapse to single column; header wraps (brand above controls); budget tabs scroll horizontally; comparison table becomes stacked cards at <640px container width.
- Touch targets ≥40px height for chips/tabs/buttons on mobile.
- No page-level horizontal scroll at any viewport. Type scales down via clamp-like steps, body never below 13px.

## 6. Motion & Interaction

- Capacity bar width transitions 320ms on a spring-like cubic-bezier(0.22, 1, 0.36, 1); color/fill transitions 150ms ease. Transform and opacity only — never animate layout properties.
- Tab indicator, chip, and segment state changes: 150ms color transitions. Expand/collapse (Pareto detail, token panel, FAQ): the native open state with a rotating chevron (180deg, 200ms).
- `prefers-reduced-motion: reduce` disables the bar transition entirely.
- Hover: row background shifts to Whisper on non-winner rows; controls darken text from muted to ink. No perpetual loops, no parallax — this is an instrument, not a showcase.

## 7. Anti-Patterns (Banned)

- No emojis anywhere; no Inter font; no generic serif fonts; no pure black (#000000)
- No purple/blue neon, no glow shadows, no gradient text, no oversaturated accents — Signal Green is the only chromatic accent
- No blue capacity bars (graphite instead), no invented metrics or fake statistics, no placeholder names
- No overlapping elements, no centered hero, no 3-equal-column feature cards, no custom cursors
- No "scroll to explore" filler, no AI copywriting clichés ("Elevate", "Seamless", "Unleash")
- No fabricated data in mock screens — use realistic plan/model names from the product domain only as layout placeholders; the production app always renders real computed data
- Never place advertising above the comparison table; never hardcode provider colors as UI chrome (dots only, data-driven)

## 8. Design System Notes for Stitch Generation

### Language to Use
"Ledger-like data table with one signal-green winner spotlight, warm porcelain paper canvas, graphite capacity bars, segmented pill controls, stacked-card mobile table, sticky asymmetric header, tabular numerals everywhere."

### Color References
Porcelain Paper #F5F4EF canvas · Ledger White #FFFFFF surfaces · Ink Charcoal #17191D text · Slate Muted #59606A secondary · Hairline #D9D7CC borders · Signal Green #0E7C66 single accent · Graphite #454B54 bars · Amber Caution #B45309 warnings.

### Component Prompts
- "Sticky header: dark rounded-square logo mark with three horizontal bars (green, graphite, gray) left, bold wordmark AiPlanPick with muted tagline underneath, right side EN/KO pill segmented control and a sun/moon icon button"
- "Comparison table: five columns Plan/Provider, Pareto model with small origin badge, score, relative volume bar to 100 percent for the winner row highlighted in soft green tint with a number-one best badge, monthly tasks column with per-dollar sublabel"
- "Mobile stacked cards: each plan is a white rounded card, winner card green-tinted, model score and tasks as label-value rows, full-width progress bar"

### Incremental Iteration
One edit per pass: spotlight strength → control density → mobile card details. Keep the winner row unmistakable in every iteration; if an edit weakens it, revert that edit.
