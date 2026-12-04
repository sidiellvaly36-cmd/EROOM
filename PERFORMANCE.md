# Performance measurement

```powershell
npm run build
npm run measure
```

Requires Node.js 22.18 or later, and Chrome or Edge. Set `CHROME_PATH` to choose a browser. Use `npm run measure -- --runs=10` to change the number of runs.

## Method

`scripts/measure.mjs` serves `dist/` and opens it in a headless browser. It counts the bytes received over the network, including response headers.

1. **Cold loads.** Each page is opened directly in a new browser context, so nothing is cached. The median of 5 runs is compared with the limit in `CHALLENGE_COMPLIANCE.md`.
2. **One session.** A visitor follows the links from Home to Resources with a normal cache. Only newly transferred bytes count for each page.
3. **Checks.** Routes are tested directly, with a trailing slash, after a refresh and with unknown addresses. All 36 navigation links are followed. Text must have a contrast of at least 4.5:1, and no page may overflow at 320 or 1280 px.

The command exits with code 1 if any check or transition fails.

## Journey indicator

Every page shows a bar with the visitor's journey so far. It keeps these figures separate:

| Figure | How it is calculated |
|---|---|
| Page weight | Everything the page needs on a first visit, as measured by `npm run weigh`. Files that interactive features load later are added. Caching does not change it. |
| Downloaded now | Files downloaded during this visit to the page, as reported by the browser. Files reused from the cache count as 0. |
| Session total | The sum of "Downloaded now" for every visit in this browser tab. Each visit has one record, so nothing is counted twice. |
| Challenge rule | Compares page weight with the last different stage visited, and says which condition is met: one third lighter, or under 14 KB. The first stage visited shows "Starting page". |

The 404 page adds to the session total, but it is not a stage and is never used in a comparison.

`npm run weigh` must run between two builds, because the recorded weights are written into the pages. `npm run check` does this. `npm run journey` tests the indicator against the bytes the browser received. `npm run interact` uses the Lab, the Challenge and the achievements at three screen widths, and presses Tab through every page. It also checks that motion can be paused and never leaves content hidden.

Known limits:

- Browsers report a fixed 300 bytes for response headers, so totals differ slightly from the real figure.
- When a server confirms that a cached file is unchanged, its short reply (about 130 to 180 bytes) is not counted.
- A session covers one tab. A link opened in a new tab may start a new total.
- The session total needs JavaScript. Without it, the bar shows the stage and page weight only.

## Limits

Results depend on the server's compression and headers. The small pages are sensitive to both, so measure the deployed site separately before quoting figures for it.

## Figures shown on the pages

- Home lists what the current visit downloaded, as reported by the browser. Files reused from the cache count as 0 KB.
- Impact's current weights, reductions and transition count are written at build time from `measurements/weights.json`. The original weights are in `src/stages.ts`, from Git commit `e11048a`. `npm run journey` checks Impact's figures against `measurements/latest.json`.
- The Lab's bakery is a simulation with example sizes. Its "We made these choices too" section uses measured figures.
- Explore's breakdown of the original Home is a fixed historical measurement.
