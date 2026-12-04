# Optimization report

## Cold-load bytes

| Page | Original React app | Current site |
|---|---:|---:|
| Home | 77,139 | 9,786 |
| Explore | 76,898 | 8,592 |
| Resources | 77,069 | 8,351 |
| Impact | 77,164 | 8,296 |
| Lab | none | 10,082 |
| Challenge | none | 10,834 |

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
