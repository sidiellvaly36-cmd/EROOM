# EROOM 2026

EROOM is a lightweight, accessible website in plain HTML, CSS and JavaScript for the "Vous connaissez la loi de Moore ? découvrez EROOM !!" eco-conception challenge.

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

This runs the linter, the tests, the type check and production build, then the browser checks: page weights, routes, links, text contrast, layout, the journey indicator and the interactive features. It takes about ten minutes. It needs Chrome or Edge. To view the production build, run `npm run preview`.

## Measurements

Challenge rule: `weight(N) <= max(14 KB, 2/3 × weight(N-1))`. The team's chosen minimum threshold is 14 KB, read as 14,000 bytes. Home weighs 9,786 B. The original React Home was measured at 77,139 B.

| Transition | Weight | Reduction | One third lighter | Under 14 KB | Result |
|---|---:|---:|---|---|---|
| Home → Explore | 8,592 B | 12.20% | No | Yes | PASS |
| Explore → Lab | 10,082 B | -17.34% | No | Yes | PASS |
| Lab → Challenge | 10,834 B | -7.46% | No | Yes | PASS |
| Challenge → Impact | 8,296 B | 23.43% | No | Yes | PASS |
| Impact → Resources | 8,351 B | -0.66% | No | Yes | PASS |

The rule accepts either condition. Of the 30 possible transitions between the six pages, none is one third lighter. All 30 pass only because the page is under 14 KB.

### Method

- Weight is the number of bytes the browser receives over the network, including response headers.
- Each page of the production build was loaded 5 times in Chrome 158 with an empty cache, on 2026-12-03. All 5 runs gave the same result.
- The build was served locally by `vite preview`. The deployed site may differ, because hosts use different compression and headers.

A bar on every page shows the visitor the current page's weight and the session total. `PERFORMANCE.md` explains how both are calculated.

## Pages

- `/`: Mission Control
- `/explore`: where page weight comes from
- `/lab`: a simulator where visitors make a heavy page lighter
- `/challenge`: a quiz that shows one question at a time, explains each answer and ends with a score
- `/impact`: measured results
- `/resources`: references, and how the site is measured

The site has no backend, tracking, external services or runtime dependencies.
