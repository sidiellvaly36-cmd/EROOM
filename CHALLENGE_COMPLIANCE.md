# Challenge compliance

## Status

**All transitions pass** in local measurements of the production build. The deployed site has not been measured.

| Requirement | Status |
|---|---|
| Each page is at least one third lighter than the previous one, or under the chosen threshold | PASS, because every page is under the 14 KB threshold |
| The visitor always sees the session weight and the current page's weight | PASS, in a bar on every page. Without JavaScript, only the page weight is shown |
| The first page visited is not artificially inflated | PASS. Home weighs 9,786 B |

## Rule

`weight(N) <= max(14 KB, 2/3 × weight(N-1))`

14 KB is the team's chosen threshold, read as 14,000 bytes.

## Results

Measured on 2026-12-03 with Chrome 158, 5 cold loads per page.

| Transition | Weight | Reduction | One third lighter | Under 14 KB | Result |
|---|---:|---:|---|---|---|
| Home → Explore | 8,592 B | 12.20% | No | Yes | PASS |
| Explore → Lab | 10,082 B | -17.34% | No | Yes | PASS |
| Lab → Challenge | 10,834 B | -7.46% | No | Yes | PASS |
| Challenge → Impact | 8,296 B | 23.43% | No | Yes | PASS |
| Impact → Resources | 8,351 B | -0.66% | No | Yes | PASS |

The rule accepts either condition. Of the 30 possible transitions between the six pages, none is one third lighter. All 30 pass only because the page is under 14 KB.

Reproduce with `npm run check`. Raw data is in `measurements/latest.json`.
