# Performance measurement

EROOM uses `PerformanceNavigationTiming` and `PerformanceResourceTiming`. The dashboard records:

- navigation and resource transfer bytes
- encoded body bytes
- decoded body bytes
- JavaScript, CSS, image, font and other resource groups
- request count
- measurement reliability

A zero or unavailable `transferSize` is not converted into an exact measurement. Such cases produce INSUFFICIENT DATA.

## Automated measurement

```powershell
npm run build
npm run measure
```

`scripts/measure.mjs` serves `dist/` and loads each page 5 times in headless Chrome or Edge. Every load uses a new browser context, so nothing is cached. It records the bytes the browser received, prints the reduction for each page pair, and writes `measurements/latest.json`. Use `npm run measure -- --runs=10` to change the number of runs, and `CHROME_PATH` to choose a browser.

Results depend on the server's compression and headers. Measure the deployed site separately before quoting figures for it.

## Dashboard limitations

The dashboard cannot currently confirm the challenge target:

- Using the navigation buttons, each page's total includes everything loaded earlier in the session. Totals only grow, so every comparison shows FAIL.
- Opening or reloading a page directly clears the previous page's measurement, so the result is INSUFFICIENT DATA.

Use `npm run measure` for page comparisons.

## Manual cold-cache procedure

1. Open Chrome or Edge DevTools.
2. Open a new incognito window and disable cache while DevTools stays open.
3. Visit `/`, wait for the dashboard to settle, and copy its displayed transferred bytes.
4. Repeat in a new incognito window for `/explore`, `/resources` and `/impact`.
5. Record uncached runs in `CHALLENGE_COMPLIANCE.md`.

The latest results are in `CHALLENGE_COMPLIANCE.md`.
