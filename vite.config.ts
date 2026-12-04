import { existsSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { ORIGINAL_BYTES, ORIGINAL_HOME_BYTES, stages } from './src/stages.ts'
import { kilobytes } from './src/kilobytes.ts'

// GitHub Pages serves the site from /EROOM/. Everywhere else it is served from the root.
const base = process.env.GITHUB_ACTIONS ? '/EROOM/' : '/'

// Impact's table: each page's original and current weight, from the recorded measurements.
function report(weights: Record<string, number>): string {
  return stages.map(([label, path]) => {
    const now = weights[path]
    const before = ORIGINAL_BYTES[path]
    const cells = [before ? kilobytes(before) : 'New page', now ? kilobytes(now) : 'not measured', before && now ? less(now, before) : '–']
    return `<tr style="--now:${((now / ORIGINAL_HOME_BYTES) * 100).toFixed(1)}%"><th scope="row">${label}</th>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`
  }).join('\n')
}

// Impact's chart: what each page weighs now, and above it, in glass, what was removed.
function columns(weights: Record<string, number>): string {
  const height = (bytes: number) => (bytes / 6000).toFixed(2)
  return stages.map(([, path], n) => {
    const now = weights[path]
    const removed = (ORIGINAL_BYTES[path] ?? now) - now
    return `<i style="--n:${n};--h:${height(now)}"></i>${removed ? `<i class="off" style="--n:${n};--h:${height(removed)};--z:${height(now)}rem"></i>` : ''}`
  }).join('')
}

const less = (now: number, before: number) => `${(100 - (now / before) * 100).toFixed(1)}%`

// Adds the journey-weight indicator to every page, including the 404 page.
// Without JavaScript it shows the page weight last recorded by `npm run weigh`.
function journey(): Plugin {
  return {
    name: 'eroom-journey',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { filename }) {
        const name = basename(filename, '.html')
        const path = name === 'index' ? '/' : `/${name}`
        const stage = stages.findIndex((item) => item[1] === path) + 1
        const measured: Record<string, { bytes: number; files: number; scripts: number; styles: number }> = existsSync('measurements/weights.json')
          ? JSON.parse(readFileSync('measurements/weights.json', 'utf8'))
          : {}
        const weights = Object.fromEntries(Object.entries(measured).map(([page, { bytes }]) => [page, bytes]))
        const weight = weights[path] ? kilobytes(weights[path]) : 'not measured'
        const all = stages.map((item) => weights[item[1]])
        const thirds = all.flatMap((from) => all.filter((to) => to <= (from * 2) / 3)).length
        const times = Math.round(ORIGINAL_HOME_BYTES / weights['/']) || 1
        const tower = Array.from({ length: times }, (_, i) => `<i${i ? ' class="off"' : ''} style="--n:${i}"></i>`).join('')
        const bar = `<aside id="journey" data-stage="${stage}" data-weight="${weights[path]}" aria-label="Journey weight">
<span>Stage <b>${stage ? `${stage} of ${stages.length}` : 'none'}</b></span>
<span>Page weight <b>${weight}</b></span>
<span hidden>Downloaded now <b></b></span>
<span>Session total <b>needs JavaScript</b></span>
<span hidden>Challenge rule <b></b></span>
<button type="button" hidden></button>
</aside>
`
        const next = stages[stage % stages.length]
        const link = stage > 1 ? `<p class="next"><a class="start" href="${next[1]}">${stage < stages.length ? `Next stage: ${next[0]}` : 'Back to Home'}</a></p>\n` : ''
        return html
          .replace('</main>', `${link}</main>`)
          .replace('<body>', '<body>\n<div class="sky" aria-hidden="true"><b></b><i></i><i></i><i></i><i></i></div>')
          .replace('{{weight}}', weight)
          .replace('{{moves}}', `${stages.length * (stages.length - 1)}`)
          .replace('{{thirds}}', `${thirds}`)
          .replace('{{times}}', `${times}`)
          .replace('{{tower}}', tower)
          .replace('{{columns}}', () => columns(weights))
          .replace('{{report}}', () => report(weights))
          .replace('{{home}}', weights['/'] ? kilobytes(weights['/']) : 'not measured')
          .replace('{{scripts}}', kilobytes(measured['/']?.scripts))
          .replace('{{styles}}', kilobytes(measured['/']?.styles))
          .replace('{{files}}', `${measured['/']?.files ?? 'unmeasured'} files`)
          .replace('{{less}}', weights['/'] ? less(weights['/'], ORIGINAL_HOME_BYTES) : 'Not measured')
          .replace('{{scale}}', `${(weights[path] / ORIGINAL_HOME_BYTES) * 100}`.slice(0, 4))
          .replace('{{original}}', kilobytes(ORIGINAL_HOME_BYTES))
          .replace('{{originalBytes}}', ORIGINAL_HOME_BYTES.toLocaleString('en'))
          .replace('</title>', '</title>\n<script>if (localStorage.still || matchMedia("(prefers-reduced-motion: reduce)").matches) document.documentElement.dataset.still = ""</script>\n<link rel="stylesheet" href="/src/mission.css">\n<script type="module" src="/src/journey.ts"></script>')
          .replace(/<\/body>|$/, (end) => bar + end)
          // Vite adds the base to files, but not to links between pages.
          .replace(/(<a [^>]*?href=")\//g, `$1${base}`)
      },
    },
  }
}

// Serves /explore/ like /explore, and 404.html with a 404 status for unknown URLs.
function routes(): Plugin {
  const removeTrailingSlash: Connect.NextHandleFunction = (req, _res, next) => {
    req.url = req.url?.replace(/^(\/[^?]+)\/(?=\?|$)/, '$1')
    next()
  }
  // Runs after Vite has mapped known pages to their .html file.
  const notFound = (folder: string, render = async (html: string) => html): Connect.NextHandleFunction => async (req, res, next) => {
    const path = req.url?.split('?')[0] ?? ''
    if (path.endsWith('.html') && existsSync(join(folder, path))) return next()
    const html = await render(readFileSync(join(folder, '404.html'), 'utf8'))
    res.statusCode = 404
    res.setHeader('Content-Type', 'text/html')
    res.end(html)
  }
  return {
    name: 'eroom-routes',
    configureServer(server) {
      server.middlewares.use(removeTrailingSlash)
      return () => void server.middlewares.use(notFound(server.config.root, (html) => server.transformIndexHtml('/404.html', html)))
    },
    configurePreviewServer({ middlewares, config }) {
      middlewares.use(removeTrailingSlash)
      return () => void middlewares.use(notFound(resolve(config.root, config.build.outDir)))
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base,
  appType: 'mpa',
  plugins: [journey(), routes()],
  build: {
    modulePreload: { polyfill: false },
    rolldownOptions: {
      input: ['index.html', 'explore.html', 'lab.html', 'challenge.html', 'impact.html', 'resources.html', '404.html'],
    },
  },
  test: {
    environment: 'jsdom',
  },
})
