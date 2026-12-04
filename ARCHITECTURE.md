# Architecture

EROOM is a Vite multi-page site in plain HTML, CSS and TypeScript, with no runtime dependencies. Pages are connected by ordinary links and stay readable without JavaScript.

| URL | Source |
|---|---|
| `/` | `index.html`, `src/home.ts` |
| `/lab` | `lab.html`, `src/lab.ts` |
| `/challenge` | `challenge.html`, `src/challenge.ts` |
| `/explore`, `/impact`, `/resources` | the `.html` file with the same name |
| Any other URL | `404.html`, with a 404 status |

- `src/stages.ts` lists the six stages. When a page is added or renamed, also update the navigation in every HTML file.
- `src/mission.css` is the shared design system.
- `src/journey.ts` and `src/journey.css` are the journey-weight bar. A plugin in `vite.config.ts` adds it to every page, along with the link to the next stage and the measured figures.
- `src/motion.ts` and the last part of `src/mission.css` are the site's motion. Weight is drawn as 3D blocks: solid for what is there, glass for what was removed. Each page sets its own blocks in a `.scene`. Motion stops with the Pause motion button or the system's reduced-motion setting, and no content depends on it.
- `src/achievements.ts` decides which achievements Home shows as unlocked. Progress is kept in `sessionStorage`, so it lasts until the tab is closed.
- `scripts/` holds the browser measurements. `scripts/browser.mjs` is shared by all of them.

## Hosting

The host must serve `/explore` and `/explore/` from `explore.html`, likewise for the other pages, and `404.html` for unknown URLs. A plugin in `vite.config.ts` does this for `npm run dev` and `npm run preview` only. Do not enable a single-page-app fallback.
