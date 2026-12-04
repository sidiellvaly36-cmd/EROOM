// Serves dist/ and drives a real browser. Shared by the measurement scripts.
// Requires Node.js 22.18 or later. Set CHROME_PATH if Chrome or Edge is not in a standard location.
import { spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { preview } from 'vite'

export const root = fileURLToPath(new URL('..', import.meta.url))
const SETTLE_MS = 1500 // time for late requests to appear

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

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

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
      const timer = setTimeout(() => reject(new Error(`The browser did not answer ${method} within 30 seconds`)), 30000)
      pending.set(id, { resolve: (value) => { clearTimeout(timer); resolve(value) }, reject: (error) => { clearTimeout(timer); reject(error) } })
      socket.send(JSON.stringify({ id, method, params, sessionId }))
    })
  return { send, listeners }
}

// Opens a page in a new incognito-like context, so nothing is cached.
export async function withColdPage({ send, listeners }, url, callback) {
  const { browserContextId } = await send('Target.createBrowserContext')
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId })
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true })
  const requests = new Map()
  let loaded = () => {}
  const listener = (message) => {
    if (message.sessionId !== sessionId) return
    const { method, params } = message
    if (method === 'Network.responseReceived' && params.response.url.startsWith('http')) {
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
    // Runs an action that loads a document, and returns only the requests it caused.
    const load = async (action, settle = SETTLE_MS) => {
      requests.clear()
      const done = new Promise((resolve) => (loaded = resolve))
      await action()
      await Promise.race([done, sleep(10000).then(() => Promise.reject(new Error('Page load timed out')))])
      await sleep(settle)
      return [...requests.values()]
    }
    // Like load, for actions that may not load a document, such as going Back.
    const act = async (action, settle = SETTLE_MS) => {
      requests.clear()
      await action()
      await sleep(settle)
      return [...requests.values()]
    }
    const open = (target, settle) => load(() => send('Page.navigate', { url: target }, sessionId), settle)
    const click = (label, settle) =>
      load(() => evaluate(`[...document.querySelectorAll('nav a')].find((a) => a.textContent === '${label}').click()`), settle)
    const first = await open(url)
    return await callback({ evaluate, load, act, open, click, first, command: (method, params) => send(method, params, sessionId) })
  } finally {
    listeners.delete(listener)
    // Chrome sometimes never confirms this, and nothing depends on it.
    send('Target.disposeBrowserContext', { browserContextId }).catch(() => {})
  }
}

// Runs in the page. Contrast (WCAG) of all visible text against the colours rendered behind it.
function contrast() {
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
export const readContrast = `(${contrast})()`
// Screenshots of a whole page need the parts that appear on scroll.
export const showAll = `document.querySelectorAll('[data-wait]').forEach((part) => part.removeAttribute('data-wait'))`
export const readPage = `({ path: location.pathname, heading: document.querySelector('h1')?.textContent })`
export const total = (requests) => requests.reduce((sum, request) => sum + request.bytes, 0)

export async function start() {
  const server = await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 4179 } })
  const base = server.resolvedUrls.local[0].replace(/\/$/, '')
  const profile = mkdtempSync(join(tmpdir(), 'eroom-measure-'))
  const browser = spawn(
    browserPath,
    ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', 'about:blank'],
    { stdio: 'ignore' },
  )
  const close = async () => {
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
  try {
    const client = await connect(profile)
    return { client, base, close }
  } catch (error) {
    await close()
    throw error
  }
}
