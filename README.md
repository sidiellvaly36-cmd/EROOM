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

This runs the linter, the tests, the type check and production build, then the browser checks: page weights, routes, links, text contrast and layout. It needs Chrome or Edge. To view the production build, run `npm run preview`.

## Measurements

Challenge rule: `weight(N) <= max(14 KB, 2/3 × weight(N-1))`. The team's chosen minimum threshold is 14 KB, read as 14,000 bytes. Home weighs 6,711 B. The original React Home was measured at 77,139 B.

| Transition | Weight | Reduction | One third lighter | Under 14 KB | Result |
|---|---:|---:|---|---|---|
| Home → Explore | 4,951 B | 26.23% | No | Yes | PASS |
| Explore → Lab | 4,588 B | 7.33% | No | Yes | PASS |
| Lab → Challenge | 4,636 B | -1.05% | No | Yes | PASS |
| Challenge → Impact | 3,424 B | 26.14% | No | Yes | PASS |
| Impact → Resources | 3,988 B | -16.47% | No | Yes | PASS |

The rule accepts either condition. Of the 30 possible transitions between the six pages, 2 are at least one third lighter (Home → Impact and Home → Resources). The other 28 pass only because the page is under 14 KB.

### Method

- Weight is the number of bytes the browser receives over the network, including response headers.
- Each page of the production build was loaded 5 times in Chrome 158 with an empty cache, on 2026-12-03. All 5 runs gave the same result.
- The build was served locally by `vite preview`. The deployed site may differ, because hosts use different compression and headers.

A bar on every page shows the visitor the current page's weight and the session total. `PERFORMANCE.md` explains how both are calculated.

## Pages

- `/`: Mission Control
- `/explore`: where page weight comes from
- `/lab`: what to cut first
- `/challenge`: short questions
- `/impact`: results
- `/resources`: guidelines and references

The site has no backend, tracking, external services or runtime dependencies.
