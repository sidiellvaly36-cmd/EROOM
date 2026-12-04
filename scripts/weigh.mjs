// Records the cold-load weight and number of files of each page. The next build shows it to visitors without JavaScript.
// Usage: npm run build && npm run weigh && npm run build
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { root, start, total, withColdPage } from './browser.mjs'
import { stages } from '../src/stages.ts'

const { client, base, close } = await start()
try {
  const weights = {}
  for (const path of [...stages.map((stage) => stage[1]), '/404']) {
    weights[path] = await withColdPage(client, base + path, async ({ first }) => ({
      bytes: total(first),
      files: first.length,
      scripts: total(first.filter(({ type }) => type === 'Script')),
      styles: total(first.filter(({ type }) => type === 'Stylesheet')),
    }))
  }
  writeFileSync(join(root, 'measurements/weights.json'), `${JSON.stringify(weights, null, 2)}\n`)
  console.table(weights)
} finally {
  await close()
}
