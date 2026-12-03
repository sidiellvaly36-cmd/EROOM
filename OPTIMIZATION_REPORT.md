# Optimization report

## Cold-load bytes before and after the hybrid restructure

| Page | React single-page app | Hybrid site | Requests |
|---|---:|---:|---:|
| Home | 77,139 | 73,255 | 5 → 3 |
| Explore | 76,898 | 2,435 | 5 → 1 |
| Resources | 77,069 | 1,453 | 5 → 1 |
| Impact | 77,164 | 1,188 | 5 → 1 |

Measured with `npm run measure` on 2026-12-03. The earlier version is Git commit `e11048a`.

## Changes

- Explore, Resources and Impact no longer load React or any other JavaScript.
- Each of those pages carries only its own CSS, inline.
- Home no longer loads CSS for other pages, or a separate file for its own content.
- The starter favicon was replaced by a small inline icon on Home and Explore. Resources and Impact have no icon.

## Content changes that affect the figures

- Explore gained short explanations and a Chrome DevTools measuring guide. The guide added 270 bytes.
- Resources gained four references on eco-design and accessibility, which added 283 bytes.
- These additions make the earlier page heavier in each comparison, so they raise the reduction percentages. They do not change any PASS result.
- Explore's percentage bars were removed because they were not based on measurements.
- Impact's decorative bar chart was removed.

## Remaining

- The deployed site has not been measured.
- `public/icons.svg` and `src/assets/` are unused starter files. They are never downloaded by visitors.
