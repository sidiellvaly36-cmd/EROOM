import { existsSync, readFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import type { Connect, Plugin } from 'vite'
import { defineConfig } from 'vitest/config'
import { ORIGINAL_HOME_BYTES, stages } from './src/stages.ts'
import { kilobytes } from './src/kilobytes.ts'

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
        const weights: Record<string, number> = existsSync('measurements/weights.json')
          ? JSON.parse(readFileSync('measurements/weights.json', 'utf8'))
          : {}
        const weight = weights[path] ? kilobytes(weights[path]) : 'not measured'
        const bar = `<aside id="journey" data-stage="${stage}" data-weight="${weights[path]}" aria-label="Journey weight">
<span>Stage <b>${stage ? `${stage} of ${stages.length}` : 'none'}</b></span>
<span>Page weight <b>${weight}</b></span>
<span hidden>Downloaded now <b></b></span>
<span>Session total <b>needs JavaScript</b></span>
<span hidden>Challenge rule <b></b></span>
</aside>
`
        return html
          .replace('{{weight}}', weight)
          .replace('{{scale}}', `${(weights[path] / ORIGINAL_HOME_BYTES) * 100}`.slice(0, 4))
          .replace('{{original}}', kilobytes(ORIGINAL_HOME_BYTES))
          .replace('{{originalBytes}}', ORIGINAL_HOME_BYTES.toLocaleString('en'))
          .replace('</title>', '</title>\n<link rel="stylesheet" href="/src/journey.css">\n<script type="module" src="/src/journey.ts"></script>')
          .replace(/<\/body>|$/, (end) => bar + end)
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
