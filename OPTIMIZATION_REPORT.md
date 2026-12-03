# Optimization report

## Cold-load bytes

| Page | Original React app | Current site |
|---|---:|---:|
| Home | 77,139 | 6,711 |
| Explore | 76,898 | 4,951 |
| Resources | 77,069 | 3,988 |
| Impact | 77,164 | 3,424 |
| Lab | none | 4,588 |
| Challenge | none | 4,636 |

Measured with `npm run measure` on 2026-12-03. The original version is Git commit `e11048a`.

## Changes

- Removed React from every page. It was about 70 KB of each page load.
- Pages share one small stylesheet and one small script, so the browser can reuse them.
- Fonts come from the visitor's device. There are no images.

## Content changes

Page content has changed since the original version, so the figures compare pages with the same purpose, not identical pages.

## Remaining

- The deployed site has not been measured.
- `public/icons.svg` and `src/assets/` are unused starter files. They are never downloaded by visitors.
