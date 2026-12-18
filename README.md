# AiPlanPick

Compare real monthly task capacity across **$20, $100, and $200 AI subscription plans** in a single normalized comparison table (**best plan = 100%**).

- **Stack**: Vite + React + TypeScript + Tailwind CSS v4 + Zod + Vitest
- **Hosting**: Cloudflare Pages (static `dist/` build)
- **Data Automation**: GitHub Actions daily sync (`03:00 UTC`) with schema validation & fallback safety

## Local Development

```bash
# Install dependencies
npm install

# Start local dev server
npm run dev

# Fetch & merge latest open-license pricing & multiplier data
npm run fetch-data

# Run unit tests (calculator + markdown parser / fallback safety)
npm test

# Type-check and build static production bundle
npm run build
```

## Manual Calibration (`data/overrides.json`)

`data/overrides.json` is the source of truth for plans, model mappings, benchmark scores, official tier scaling ratios, and manual overrides.

- **Override a multiplier**: Set `multiplierOverride` to a number (e.g., `25.0`) instead of `null`. Override values always take precedence over community-parsed values and are labeled `Measured` (`실측`).
- **Map a model's API price**: Set `priceKey` to the exact model key in `BerriAI/litellm`'s `model_prices_and_context_window.json`, and provide a `fallbackPrice` for offline/error safety.
- **Scale a higher tier automatically**: Set `tierRatioFrom: { "planId": "<base-plan-id>", "ratio": <usage-ratio> }` with `"models": []`. The fetcher automatically scales the base plan's models using `baseMultiplier * (ratio / (planPrice / basePrice))` and labels them `Scaled` (`환산`).
- **Task presets**: Edit `data/task-presets.json` to adjust default input tokens, prompt cache hit rates, or output tokens.

After editing `data/overrides.json`, run `npm run fetch-data` to regenerate `public/data/prices.json` and `public/data/plans-latest.json`.

## Budget Tiers

The `$20` / `$100` / `$200` tabs group plans by subscription price (single source of truth: `src/lib/tiers.ts`):

| Tab | Price range |
| :--- | :--- |
| `$20` | $19.99 – $30 |
| `$100` | $90 – $120 |
| `$200` | $190 – $300 |

Plans outside these ranges are bucketed as `other` and appear only in **Best Tier**.

## Cloudflare Pages Deployment

Production deploys run from GitHub Actions (`.github/workflows/update-data.yml`) using Wrangler, and the static site is hosted on Cloudflare Pages project `aiplanpick`.

- **Required repository secrets**: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`
- **Deploy command**: `npx wrangler pages deploy dist --project-name=aiplanpick --branch=main`
- **Runtime**: Node.js 24 (`engines.node >= 24`, `actions/setup-node` with `node-version: 24`)

Security and caching headers are preconfigured in `public/_headers` (including `Cache-Control: public, max-age=0, must-revalidate` for `/data/*.json`, which keeps the daily data fresh), and unknown paths return `public/404.html` with a real 404 status. There is no SPA fallback because the app has no client-side routes.

After attaching a custom domain, enable **Always Use HTTPS** and update `<link rel="canonical">` in `index.html`, `public/robots.txt`, and `public/sitemap.xml`.

## Open Data Licenses

- **API Prices**: [BerriAI/litellm](https://github.com/BerriAI/litellm) (MIT) / [pydantic/genai-prices](https://github.com/pydantic/genai-prices) (MIT)
- **Subscription Multipliers**: [mahonzhan/awesome-coding-plan](https://github.com/mahonzhan/awesome-coding-plan) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) — modified and reprocessed by AiPlanPick with outlier guards and manual overrides.
