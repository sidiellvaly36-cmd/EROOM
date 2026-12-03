# Challenge compliance

## Status

**Not compliant.** All three page pairs fail the threshold in cold-cache measurements of the production build.

## Rule

For every adjacent pair:

`reduction = (previous transferBytes - current transferBytes) / previous transferBytes * 100`

The challenge threshold is `33.333333%`.

## Results

Measured on 2026-12-03 with Chrome 158, 5 cold loads per page, against `vite preview` (gzip). All 5 runs of each page gave the same byte count. Bytes include response headers and the favicon.

Reproduce with `npm run build`, then `npm run measure`. Raw data is in `measurements/latest.json`.

| Pair | Previous bytes | Current bytes | Reduction | Status |
|---|---:|---:|---:|---|
| Home → Explore | 77,139 | 76,898 | 0.31% | FAIL |
| Explore → Resources | 76,898 | 77,069 | -0.22% | FAIL |
| Resources → Impact | 77,069 | 77,164 | -0.12% | FAIL |

A negative reduction means the page is heavier than the one before it. The cause is analysed in `OPTIMIZATION_REPORT.md`.
