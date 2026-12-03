// Reproducible cold-cache measurement of the production build in dist/.
// Usage: npm run build && npm run measure [-- --runs=5]
// Set CHROME_PATH if Chrome or Edge is not in a standard location.
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

const root = fileURLToPath(new URL('..', import.meta.url))
const runs = Number(process.argv.find((arg) => arg.startsWith('--runs='))?.slice(7) ?? 5)
if (!Number.isInteger(runs) || runs < 1) throw new Error('--runs must be a positive integer')

const THRESHOLD = 100 / 3
const SETTLE_MS = 1500 // the dashboard measures 900 ms after a route change
const pages = [
  ['Home', '/'],
  ['Explore', '/explore'],
  ['Resources', '/resources'],
  ['Impact', '/impact'],
]

const browserPath = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].find((path) => path && existsSync(path))
if (!browserPath) throw new Error('Chrome or Edge not found. Set CHROME_PATH.')
if (!existsSync(join(root, 'dist/index.html'))) throw new Error('dist/ not found. Run npm run build first.')

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function connect(profile) {
  const portFile = join(profile, 'DevToolsActivePort')
  let lines = []
  for (let i = 0; i < 100 && lines.length < 2; i++) {
    await sleep(100)
    if (existsSync(portFile)) lines = readFileSync(portFile, 'utf8').trim().split('\n')
  }
  if (lines.length < 2) throw new Error('Browser did not start')
  const socket = new WebSocket(`ws://127.0.0.1:${lines[0].trim()}${lines[1].trim()}`)
  await new Promise((resolve, reject) => {
    socket.onopen = resolve
    socket.onerror = () => reject(new Error('Cannot connect to the browser'))
  })
  let nextId = 0
  const pending = new Map()
  const listeners = new Set()
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (!message.id) return listeners.forEach((listener) => listener(message))
    const { resolve, reject } = pending.get(message.id)
    pending.delete(message.id)
    if (message.error) reject(new Error(message.error.message))
    else resolve(message.result)
  }
  const send = (method, params = {}, sessionId) =>
    new Promise((resolve, reject) => {
      const id = ++nextId
      pending.set(id, { resolve, reject })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })
  return { send, listeners }
}

// Opens a page in a new incognito-like context, so nothing is cached.
async function withColdPage({ send, listeners }, url, callback) {
  const { browserContextId } = await send('Target.createBrowserContext')
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const requests = new Map()
  let loaded
  const load = new Promise((resolve) => (loaded = resolve))
  const listener = (message) => {
    if (message.sessionId !== sessionId) return
    const { method, params } = message
    if (method === 'Network.responseReceived') {
      requests.set(params.requestId, {
        path: new URL(params.response.url).pathname,
        type: params.type,
        status: params.response.status,
        encoding: params.response.headers['content-encoding'] ?? params.response.headers['Content-Encoding'] ?? 'none',
        bytes: 0,
      })
    }
    if (method === 'Network.loadingFinished' && requests.has(params.requestId)) {
      requests.get(params.requestId).bytes = params.encodedDataLength
    }
    if (method === 'Page.loadEventFired') loaded()
  }
  listeners.add(listener)
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true }, sessionId)
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
    return result.value
  }
  try {
    await send('Network.enable', {}, sessionId)
    await send('Page.enable', {}, sessionId)
    await send('Page.navigate', { url }, sessionId)
    await load
    await sleep(SETTLE_MS)
    return await callback({ evaluate, requests })
  } finally {
    listeners.delete(listener)
    await send('Target.disposeBrowserContext', { browserContextId })
  }
}

const readDashboard = `(() => {
  const metric = (name) => [...document.querySelectorAll('.metric')]
    .find((node) => node.querySelector('span').textContent === name)?.querySelector('strong').textContent
  return {
    heading: document.querySelector('h1')?.textContent,
    page: metric('Current page'),
    status: document.querySelector('.status')?.textContent,
    transferred: metric('Transferred'),
    reduction: metric('Reduction'),
  }
})()`

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = sorted.length >> 1
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const server = await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 4179 } })
const base = server.resolvedUrls.local[0].replace(/\/$/, '')
const profile = mkdtempSync(join(tmpdir(), 'eroom-measure-'))
const browser = spawn(
  browserPath,
  ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', 'about:blank'],
  { stdio: 'ignore' },
)

try {
  const client = await connect(profile)
  const { product } = await client.send('Browser.getVersion')

  const cold = []
  for (const [label, path] of pages) {
    const samples = []
    let last
    for (let run = 0; run < runs; run++) {
      last = await withColdPage(client, base + path, async ({ evaluate, requests }) => ({
        requests: [...requests.values()],
        dashboard: await evaluate(readDashboard),
      }))
      const failed = last.requests.filter((request) => request.status !== 200 || request.bytes === 0)
      if (failed.length) throw new Error(`Invalid run for ${path}: ${JSON.stringify(failed)}`)
      samples.push(last.requests.reduce((sum, request) => sum + request.bytes, 0))
    }
    cold.push({ label, path, medianBytes: median(samples), samples, ...last })
  }

  const pairs = cold.slice(1).map((page, i) => {
    const reduction = ((cold[i].medianBytes - page.medianBytes) / cold[i].medianBytes) * 100
    return { pair: `${cold[i].label} -> ${page.label}`, reduction, pass: reduction >= THRESHOLD }
  })

  // What a visitor sees when using the navigation buttons in a single session.
  const session = await withColdPage(client, `${base}/`, async ({ evaluate }) => {
    const steps = [await evaluate(readDashboard)]
    for (const [label] of pages.slice(1)) {
      await evaluate(`[...document.querySelectorAll('.nav-links > *')].find((node) => node.textContent === '${label}').click()`)
      await sleep(SETTLE_MS)
      steps.push(await evaluate(readDashboard))
    }
    return steps
  })

  const result = { measuredAt: new Date().toISOString(), browser: product, node: process.version, runs, thresholdPercent: THRESHOLD, cold, pairs, session }
  mkdirSync(join(root, 'measurements'), { recursive: true })
  writeFileSync(join(root, 'measurements/latest.json'), `${JSON.stringify(result, null, 2)}\n`)

  console.log(`${product}, ${runs} cold runs per page`)
  console.table(cold.map(({ label, medianBytes, samples, requests }) => ({
    page: label, medianBytes, min: Math.min(...samples), max: Math.max(...samples), requests: requests.length,
  })))
  console.table(pairs.map(({ pair, reduction, pass }) => ({ pair, reduction: `${reduction.toFixed(2)}%`, status: pass ? 'PASS' : 'FAIL' })))
  console.log('Dashboard during in-app navigation:')
  console.table(session)
} finally {
  const exited = new Promise((resolve) => browser.once('exit', resolve))
  browser.kill()
  await exited
  await server.close()
  try {
    rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 })
  } catch {
    console.warn(`Could not remove temporary profile ${profile}`)
  }
}
