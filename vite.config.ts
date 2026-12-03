import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Connect, Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

// Serves /explore/ like /explore, and 404.html with a 404 status for unknown URLs.
function routes(): Plugin {
  const removeTrailingSlash: Connect.NextHandleFunction = (req, _res, next) => {
    req.url = req.url?.replace(/^(\/[^?]+)\/(?=\?|$)/, '$1')
    next()
  }
  // Runs after Vite has mapped known pages to their .html file.
  const notFound = (folder: string): Connect.NextHandleFunction => (req, res, next) => {
    const path = req.url?.split('?')[0] ?? ''
    if (path.endsWith('.html') && existsSync(join(folder, path))) return next()
    res.statusCode = 404
    res.setHeader('Content-Type', 'text/html')
    res.end(readFileSync(join(folder, '404.html')))
  }
  return {
    name: 'eroom-routes',
    configureServer({ middlewares, config }) {
      middlewares.use(removeTrailingSlash)
      return () => void middlewares.use(notFound(config.root))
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
  plugins: [react(), routes()],
  build: {
    rolldownOptions: {
      // Home is the React page. The others are standalone HTML.
      input: ['index.html', 'explore.html', 'resources.html', 'impact.html', '404.html'],
    },
  },
  test: {
    environment: 'jsdom',
  },
})
