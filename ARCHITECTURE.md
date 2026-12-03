# Architecture

EROOM is a Vite multi-page site in plain HTML, CSS and TypeScript, with no runtime dependencies. Pages are connected by ordinary links and stay readable without JavaScript.

| URL | Source |
|---|---|
| `/` | `index.html`, `src/home.ts` |
| `/explore`, `/lab`, `/challenge`, `/impact`, `/resources` | the `.html` file with the same name |
| Any other URL | `404.html`, with a 404 status |

- `src/stages.ts` lists the six stages. When a page is added or renamed, also update the navigation in every HTML file.
- `src/mission.css` is the shared design system.
- `src/journey.ts` and `src/journey.css` are the journey-weight bar. A plugin in `vite.config.ts` adds it to every page.
- `scripts/` holds the browser measurements. `scripts/browser.mjs` is shared by all of them.

## Hosting

The host must serve `/explore` and `/explore/` from `explore.html`, likewise for the other pages, and `404.html` for unknown URLs. A plugin in `vite.config.ts` does this for `npm run dev` and `npm run preview` only. Do not enable a single-page-app fallback.
