# Optimization report

- Removed the starter UI. Some starter assets remain (see the audit below).
- Uses React route-level lazy loading and native browser history.
- Uses system fonts and no external font requests.
- Uses CSS instead of image-heavy decoration and animation libraries.
- Uses semantic HTML and native controls.
- Keeps JavaScript dependencies limited to React, React DOM and build/test tooling.
- Uses responsive CSS and reduced-motion support.

Illustrations are CSS-native and do not download image files.

## Audit, 2026-12-03

Cold-load bytes per page, from `npm run measure`:

| Resource | Home | Explore | Resources | Impact |
|---|---:|---:|---:|---:|
| Shared JavaScript (mostly React) | 70,846 | 70,846 | 70,846 | 70,846 |
| Shared CSS | 2,297 | 2,297 | 2,297 | 2,297 |
| Favicon | 1,806 | 1,806 | 1,806 | 1,806 |
| HTML | 898 | 898 | 898 | 898 |
| Page-specific JavaScript | 1,292 | 1,051 | 1,222 | 1,317 |
| **Total** | **77,139** | **76,898** | **77,069** | **77,164** |

### Findings

1. **The shared files prevent compliance.** 75,847 bytes are identical on every page, about 98% of each load. Editing page content cannot produce a 33% reduction.
2. **Lazy loading has little effect.** Page-specific code is only 1.0 to 1.3 KB, and each page needs an extra request to fetch it.
3. **Static HTML for pages 2 to 4 would fix only the first pair.** Estimated totals are about 5.3, 5.1 and 5.1 KB, excluding navigation and the dashboard. The shared CSS and favicon would then dominate, so those also need to shrink from page to page.
4. **Unused starter files remain.** `public/icons.svg` is copied into the build but never requested. `src/assets/` is not imported. Removing them tidies the project but does not change page weight.
5. **The dashboard cannot compare pages correctly.** See `PERFORMANCE.md`.

No application code was changed during this audit.
