# Architecture

EROOM is a Vite multi-page site. Home is a React application. The other pages are standalone HTML with inline CSS, no JavaScript and no extra requests.

| URL | Source | Technology |
|---|---|---|
| `/` | `index.html`, `src/` | React |
| `/explore` | `explore.html` | HTML and CSS |
| `/resources` | `resources.html` | HTML and CSS |
| `/impact` | `impact.html` | HTML and CSS |
| Any other URL | `404.html` | HTML and CSS, with a 404 status |

Pages are connected by ordinary links, so each navigation loads a full document. When a link changes, update it in all four HTML files and in `src/components/Navigation.tsx`.

The host must serve `/explore` and `/explore/` from `explore.html`, likewise for the other two pages, and `404.html` for unknown URLs. The small plugin in `vite.config.ts` does this for `npm run dev` and `npm run preview` only. Configure the production host separately, and do not enable a single-page-app fallback.

The Home dashboard reads browser timing entries for Home only. Page comparisons come from `scripts/measure.mjs`.
