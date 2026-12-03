# Challenge compliance

## Status

**All transitions pass** in local measurements of the production build. The deployed site has not been measured.

| Requirement | Status |
|---|---|
| Each page is at least one third lighter than the previous one, or under the chosen threshold | PASS, because every page is under the 14 KB threshold |
| The visitor always sees the session weight and the current page's weight | PASS, in a bar on every page. Without JavaScript, only the page weight is shown |
| The first page visited is not artificially inflated | PASS. Home weighs 6,711 B |

## Rule

`weight(N) <= max(14 KB, 2/3 × weight(N-1))`

14 KB is the team's chosen threshold, read as 14,000 bytes.

## Results

Measured on 2026-12-03 with Chrome 158, 5 cold loads per page.

| Transition | Weight | Reduction | One third lighter | Under 14 KB | Result |
|---|---:|---:|---|---|---|
| Home → Explore | 4,951 B | 26.23% | No | Yes | PASS |
| Explore → Lab | 4,588 B | 7.33% | No | Yes | PASS |
| Lab → Challenge | 4,636 B | -1.05% | No | Yes | PASS |
| Challenge → Impact | 3,424 B | 26.14% | No | Yes | PASS |
| Impact → Resources | 3,988 B | -16.47% | No | Yes | PASS |

The rule accepts either condition. Of the 30 possible transitions between the six pages, 2 are at least one third lighter (Home → Impact and Home → Resources). The other 28 pass only because the page is under 14 KB.

Reproduce with `npm run check`. Raw data is in `measurements/latest.json`.
