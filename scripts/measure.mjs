// Reproducible cold-cache measurement of the production build in dist/.
// Also checks routes, navigation links, text contrast and layout in a real browser.
// Usage: npm run build && npm run measure [-- --runs=5] [--screenshots=folder]
// Requires Node.js 22.18 or later. Exits with code 1 if any check fails.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readPage, root, start, total, withColdPage } from './browser.mjs'
import { stages as pages } from '../src/stages.ts'
import { calculateReduction, weightLimit } from '../src/utils/performance.ts'

const runs = Number(process.argv.find((arg) => arg.startsWith('--runs='))?.slice(7) ?? 5)
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs must be a positive integer')

const screenshots = process.argv.find((arg) => arg.startsWith('--screenshots='))?.slice(14)

// Runs in the page. Contrast (WCAG) of all visible text against the colours rendered behind it.
function readContrast() {
  const parse = (color) => { const [r, g, b, a = 1] = color.match(/[\d.]+/g).map(Number); return [r, g, b, a] }
  const blend = (top, under) => [0, 1, 2].map((i) => top[i] * top[3] + under[i] * (1 - top[3]))
  const luminance = (rgb) => rgb
    .map((value) => value / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0)
  const backgroundOf = (element) => {
    const color = parse(getComputedStyle(element).backgroundColor)
    if (color[3] === 1) return color.slice(0, 3)
    return blend(color, element.parentElement ? backgroundOf(element.parentElement) : [255, 255, 255])
  }
  return [...document.querySelectorAll('body, body *')]
    .filter((element) => !element.closest('script, style, [aria-hidden=true]'))
    .filter((element) => [...element.childNodes].some((node) => node.nodeType === 3 && node.data.trim()))
    .map((element) => {
      const background = backgroundOf(element)
      const color = blend(parse(getComputedStyle(element).color), background)
      const [light, dark] = [luminance(color), luminance(background)].sort((a, b) => b - a)
      return {
        text: element.textContent.trim().slice(0, 40),
        heading: element.matches('.eyebrow, h1, h1 *, h2, h3'),
        color: `rgb(${color.map(Math.round)})`,
        background: `rgb(${background.map(Math.round)})`,
        ratio: (light + 0.05) / (dark + 0.05),
      }
    })
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const { client, base, close } = await start()

try {
  const { product } = await client.send('Browser.getVersion')

  const problems = []
  const comparePairs = (steps) => steps.slice(1).map((step, i) => {
    const measured = (bytes) => ({ transferBytes: bytes, reliable: true })
    const { percentage } = calculateReduction(measured(steps[i].bytes), measured(step.bytes))
    const limit = Math.floor(weightLimit(steps[i].bytes))
    return { pair: `${steps[i].label} -> ${step.label}`, bytes: step.bytes, limit, status: step.bytes <= limit ? 'PASS' : 'FAIL', reduction: percentage }
  })

  // 1. Every page opened directly, with an empty cache.
  const cold = []
  for (const [label, path, heading] of pages) {
    const samples = []
    let requests
    for (let run = 0; run < runs; run++) {
      requests = await withColdPage(client, base + path, async ({ evaluate, first }) => {
        const page = await evaluate(readPage)
        if (page.path !== path || page.heading !== heading) throw new Error(`Wrong page at ${path}: ${JSON.stringify(page)}`)
        return first
      })
      const failed = requests.filter((request) => request.status !== 200 || request.bytes === 0)
      if (!requests.length || failed.length) throw new Error(`Invalid run for ${path}: ${JSON.stringify(failed)}`)
      samples.push(total(requests))
    }
    cold.push({ label, path, bytes: median(samples), samples, requests })
  }

  // 2. One visitor following the links from Home to Impact, with a normal cache.
  const session = await withColdPage(client, `${base}/`, async ({ click, first }) => {
    const steps = [{ label: 'Home', bytes: total(first) }]
    for (const [label] of pages.slice(1)) steps.push({ label, bytes: total(await click(label)) })
    return steps
  })

  // 3. Routes: direct, with a trailing slash, after a refresh, and unknown addresses.
  const routes = []
  await withColdPage(client, `${base}/`, async ({ evaluate, load, open, command }) => {
    const check = async (url, status, heading) => {
      const response = await fetch(base + url)
      await open(base + url, 200)
      const shown = await evaluate(readPage)
      await load(() => command('Page.reload'), 200)
      const refreshed = await evaluate(readPage)
      const ok = response.status === status && shown.heading === heading && refreshed.heading === heading
      routes.push({ url, status: response.status, page: shown.heading, afterRefresh: refreshed.heading, result: ok ? 'PASS' : 'FAIL' })
      if (!ok) problems.push(`Route ${url} returned ${response.status} and showed "${shown.heading}"`)
    }
    for (const [, path, heading] of pages) {
      await check(path, 200, heading)
      if (path !== '/') await check(`${path}/`, 200, heading)
    }
    for (const url of ['/unknown', '/unknown/', '/explore/unknown', '/unknown.html', '/unknown.png']) await check(url, 404, 'Page not found')
  })

  // 4. Every navigation link from every page, then contrast, and layout at 320 and 1280 px.
  let links = 0
  const contrast = []
  await withColdPage(client, `${base}/`, async ({ evaluate, open, click, command }) => {
    for (const [from, fromPath] of pages) {
      for (const [to, path, heading] of pages) {
        await open(base + fromPath, 200)
        await click(to, 200)
        const page = await evaluate(readPage)
        links++
        if (page.path !== path || page.heading !== heading) problems.push(`Link ${from} -> ${to} opened ${JSON.stringify(page)}`)
      }
    }
    for (const [label, path] of [...pages, ['Not found', '/unknown']]) {
      await open(base + path)
      for (const item of await evaluate(`(${readContrast})()`)) {
        contrast.push({ page: label, ...item })
        if (item.ratio < 4.5) problems.push(`${label}: contrast ${item.ratio.toFixed(2)}:1 for "${item.text}"`)
      }
    }
    for (const width of [320, 1280]) {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 600 })
      for (const [label, path] of pages) {
        await open(base + path)
        const contentWidth = await evaluate('document.documentElement.scrollWidth')
        if (contentWidth > width) problems.push(`${label} is ${contentWidth}px wide on a ${width}px screen`)
        if (screenshots) {
          const { data } = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
          mkdirSync(screenshots, { recursive: true })
          writeFileSync(join(screenshots, `${label}-${width}.png`), Buffer.from(data, 'base64'))
        }
      }
    }
  })

  const coldPairs = comparePairs(cold)
  const sessionPairs = comparePairs(session)
  const result = { measuredAt: new Date().toISOString(), browser: product, node: process.version, runs, cold, coldPairs, session, sessionPairs, routes, contrast, linksChecked: links, problems }
  mkdirSync(join(root, 'measurements'), { recursive: true })
  writeFileSync(join(root, 'measurements/latest.json'), `${JSON.stringify(result, null, 2)}\n`)

  const printable = (pairs) => pairs.map((pair) => ({ ...pair, reduction: `${pair.reduction.toFixed(2)}%` }))
  console.log(`${product}, ${runs} cold runs per page`)
  console.table(cold.map(({ label, bytes, samples, requests }) => ({
    page: label, medianBytes: bytes, min: Math.min(...samples), max: Math.max(...samples), requests: requests.length,
  })))
  console.table(printable(coldPairs))
  console.log('One session following the links:')
  console.table(session)
  console.table(printable(sessionPairs))
  console.table(routes)
  console.log('Home headings, contrast (minimum 4.5:1):')
  console.table(contrast.filter((item) => item.page === 'Home' && item.heading)
    .map(({ text, color, background, ratio }) => ({ text, color, background, ratio: ratio.toFixed(2) })))
  console.log(`Lowest contrast on any page: ${Math.min(...contrast.map((item) => item.ratio)).toFixed(2)}:1`)
  console.log(`${links} navigation links checked. Problems: ${problems.length ? `\n${problems.join('\n')}` : 'none'}`)
  if (problems.length || [...coldPairs, ...sessionPairs].some((pair) => pair.status !== 'PASS')) process.exitCode = 1
} finally {
  await close()
}
