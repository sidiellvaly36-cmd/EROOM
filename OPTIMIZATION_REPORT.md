# Optimization report

## Cold-load bytes

| Page | Original React app | Current site |
|---|---:|---:|
| Home | 77,139 | 8,757 |
| Explore | 76,898 | 7,720 |
| Resources | 77,069 | 7,518 |
| Impact | 77,164 | 7,399 |
| Lab | none | 9,185 |
| Challenge | none | 8,666 |

Measured with `npm run measure` on 2026-12-03. The original version is Git commit `e11048a`.

## Changes

- Removed React from every page. It was about 70 KB of each page load.
- Pages share one small stylesheet and one small script, so the browser can reuse them.
- Code used only by Home, the Lab or the Challenge is loaded only there.
- Fonts come from the visitor's device. There are no images.

## Content changes

Page content has changed since the original version, so the figures compare pages with the same purpose, not identical pages.

## Remaining

- The deployed site has not been measured.
