# EROOM 2026

EROOM is a lightweight, accessible website (a React home page and three static HTML pages) for the "Vous connaissez la loi de Moore ? découvrez EROOM !!" eco-conception challenge.

## Requirements

- Node.js 22.18 or later
- npm

## Run

```powershell
npm install
npm run dev
```

Open the URL printed by Vite.

## Verify

```powershell
npm run check
```

This runs the linter, the tests, the type check and production build, then the browser checks: page weights, routes, links, text contrast and layout. It needs Chrome or Edge. To view the production build, run `npm run preview`.

## Measurements

Challenge rule: `weight(N) <= max(14 KB, 2/3 × weight(N-1))`. Home is the baseline, at 73,255 B.

| Transition | Weight | Limit | Result | Reduction |
|---|---:|---:|---|---:|
| Home → Explore | 2,435 B | 48,836 B | PASS | 96.68% |
| Explore → Resources | 1,453 B | 14,000 B | PASS | 40.33% |
| Resources → Impact | 1,188 B | 14,000 B | PASS | 18.24% |

The last two transitions pass because the pages are under the 14 KB minimum. Impact is 18% lighter than Resources, not a third lighter.

### Method

- Weight is the number of bytes the browser receives over the network, including response headers.
- Each page of the production build was loaded 5 times in Chrome 158 with an empty cache, on 2026-12-03. All 5 runs gave the same result.
- Following the links from Home to Impact in one visit gave the same weights.
- 14 KB is read as 14,000 bytes, the stricter interpretation.
- The build was served locally by `vite preview`. The deployed site may differ, because hosts use different compression and headers.

Run `npm run build`, then `npm run measure` to reproduce. See `PERFORMANCE.md` for details.

## Pages

- `/` — baseline and project introduction
- `/explore` — concise optimization method
- `/resources` — text-first resources
- `/impact` — final lightweight impact summary

The application has no backend, tracking, external APIs or UI library.
