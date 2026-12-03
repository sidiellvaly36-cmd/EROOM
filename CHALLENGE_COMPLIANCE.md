# Challenge compliance

## Status

**All three transitions pass** in local measurements of the production build. The deployed site has not been measured.

## Rule

`weight(N) <= max(14 KB, 2/3 × weight(N-1))`

14 KB is read as 14,000 bytes, the stricter interpretation.

## Results

Measured on 2026-12-03 with Chrome 158, 5 cold loads per page. Home is the baseline, at 73,255 B.

| Transition | Weight | Limit | Result | Reduction |
|---|---:|---:|---|---:|
| Home → Explore | 2,435 B | 48,836 B | PASS | 96.68% |
| Explore → Resources | 1,453 B | 14,000 B | PASS | 40.33% |
| Resources → Impact | 1,188 B | 14,000 B | PASS | 18.24% |

Reproduce with `npm run build`, then `npm run measure`. Raw data is in `measurements/latest.json`.

## How to read these results

- Resources and Impact pass because they are under the 14 KB minimum. Impact would not pass a rule requiring a one-third reduction at every step.
- The passes do not depend on the content added to Explore and Resources. Both pages, and Impact, were already under 14 KB without it.
