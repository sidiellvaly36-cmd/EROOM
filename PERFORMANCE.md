# Performance measurement

```powershell
npm run build
npm run measure
```

Requires Node.js 22.18 or later, and Chrome or Edge. Set `CHROME_PATH` to choose a browser. Use `npm run measure -- --runs=10` to change the number of runs.

## Method

`scripts/measure.mjs` serves `dist/` and opens it in a headless browser. It counts the bytes received over the network, including response headers.

1. **Cold loads.** Each page is opened directly in a new browser context, so nothing is cached. The median of 5 runs is compared with the limit in `CHALLENGE_COMPLIANCE.md`.
2. **One session.** A visitor follows the links from Home to Impact with a normal cache. Only newly transferred bytes count for each page.
3. **Checks.** Routes are tested directly, with a trailing slash, after a refresh and with unknown addresses. All 16 navigation links are followed. Text must have a contrast of at least 4.5:1, and no page may overflow at 320 or 1280 px.

The command exits with code 1 if any check or transition fails.

## Limits

Results depend on the server's compression and headers. The small pages are sensitive to both, so measure the deployed site separately before quoting figures for it.

## Home dashboard

The dashboard shows Home's own transfer, using the browser's timing APIs. On a return visit it shows CACHED VISIT, because cached files make the total too low to use as a baseline.
