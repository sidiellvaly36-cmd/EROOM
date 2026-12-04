// Tests the journey-weight indicator in a real browser, against the bytes the browser received.
// Usage: npm run build && npm run measure && npm run journey
// Exits with code 1 if any check fails.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readPage, root, start, total, withColdPage } from './browser.mjs'
import { ORIGINAL_BYTES, stages } from '../src/stages.ts'
import { weightLimit } from '../src/utils/performance.ts'

// Browsers report a fixed 300 bytes of headers per response, so small differences are expected.
const TOLERANCE_PER_RESPONSE = 100
// Replies that only confirm a cached file is unchanged. The indicator does not count them.
const isCacheCheck = ({ bytes }) => bytes < 300
const measured = Object.fromEntries(
  JSON.parse(readFileSync(join(root, 'measurements/latest.json'), 'utf8')).cold.map(({ path, bytes }) => [path, bytes]),
)
const readBar = `(() => {
  const bar = document.getElementById('journey')
  const [stage, page, downloaded, session, rule] = [...bar.querySelectorAll('b')].map((item) => item.textContent)
  const box = bar.getBoundingClientRect()
  return { stage, page, downloaded, session, rule, visible: box.height > 0 && box.bottom <= innerHeight + 1 && box.top >= 0 }
})()`
const readSteps = `JSON.parse(sessionStorage.journey ?? '[]')`

const problems = []
const expect = (ok, message) => { if (!ok) problems.push(message); return ok ? 'PASS' : 'FAIL' }
const sum = (steps) => steps.reduce((bytes, step) => bytes + step.transferred, 0)
let largestGap = 0
const matches = (counted, received, responses) => {
  largestGap = Math.max(largestGap, Math.abs(counted - received))
  return Math.abs(counted - received) <= responses * TOLERANCE_PER_RESPONSE
}

const { client, base, close } = await start()
try {
  console.log('Every stage as the starting page, then every transition from it:')
  const rows = []
  for (const [i, [from, fromPath]] of stages.entries()) {
    const row = { 'starting page': from }
    for (const [to, toPath] of stages.filter(([label]) => label !== from)) {
      await withColdPage(client, base + fromPath, async ({ evaluate, click, first }) => {
        const opened = await evaluate(readBar)
        row.shows = expect(
          opened.rule === 'Starting page' && opened.stage === `${i + 1} of ${stages.length}` && opened.visible,
          `${from} as starting page shows ${JSON.stringify(opened)}`,
        ) === 'PASS' ? opened.rule : 'FAIL'
        const requests = [...first, ...await click(to, 500)]
        const bar = await evaluate(readBar)
        const steps = await evaluate(readSteps)
        const correct = measured[toPath] > weightLimit(measured[fromPath]) ? 'FAIL'
          : measured[toPath] <= (measured[fromPath] * 2) / 3 ? 'PASS, one third lighter' : 'PASS, under 14 KB'
        expect(bar.rule === correct, `${from} -> ${to} shows ${bar.rule}, but measurements say ${correct}`)
        expect(matches(sum(steps), total(requests.filter((request) => !isCacheCheck(request))), requests.length), `${from} -> ${to} counted ${sum(steps)} B, browser received ${total(requests)} B`)
        row[`to ${to}`] = bar.rule.replace('PASS, ', '')
        expect(correct !== 'FAIL', `${from} -> ${to} breaks the challenge rule`)
      })
    }
    rows.push(row)
  }
  console.table(rows)

  console.log('One visitor: reloads, Back, Forward, repeat visits, unknown URLs and late downloads:')
  const visits = []
  await withColdPage(client, `${base}/explore`, async ({ evaluate, act, open, click, first, command }) => {
    let received = 0
    let responses = 0
    let cacheChecks = 0
    const visit = async (action, requests, expected, late = 0) => {
      const downloads = requests.filter((request) => !isCacheCheck(request))
      received += total(downloads)
      cacheChecks += total(requests) - total(downloads)
      responses += downloads.length
      const bar = await evaluate(readBar)
      const steps = await evaluate(readSteps)
      const { path } = await evaluate(readPage)
      const weight = steps.at(-1).weight
      const weightIsRight = !measured[path] || Math.abs(weight - measured[path] - late) <= (late ? 100 : 10)
      const ok = weightIsRight && matches(sum(steps), received, responses) && (!expected || Object.entries(expected).every(([key, value]) => bar[key].startsWith(value)))
      visits.push({
        action, path, 'page weight': weight, downloaded: steps.at(-1).transferred, 'browser downloaded': total(downloads),
        'session total': sum(steps), 'browser total': received, 'cache checks': cacheChecks, rule: bar.rule, result: expect(ok, `${action}: ${JSON.stringify(bar)}, counted ${sum(steps)} B, received ${received} B`),
      })
    }
    await visit('open Explore', first, { rule: 'Starting page', stage: '2 of 6' })
    await visit('reload', await act(() => command('Page.reload')), { rule: 'Starting page' })
    await visit('click Lab', await click('Lab'), { rule: 'PASS' })
    await visit('Back', await act(() => evaluate('history.back()')), { stage: '2 of 6', rule: 'PASS' })
    await visit('Forward', await act(() => evaluate('history.forward()')), { stage: '3 of 6', rule: 'PASS' })
    await visit('click Explore again', await click('Explore'), { rule: 'PASS' })
    await visit('unknown URL', await open(`${base}/unknown`), { stage: 'none', rule: 'Not a stage' })
    await visit('click Impact', await click('Impact'), { stage: '5 of 6', rule: 'PASS' })
    await visit('click Home', await click('Home'))
    await visit('click Impact again', await click('Impact'), { rule: 'PASS' })
    // Home is now cached, so almost nothing is downloaded. The verdict must not change because of that.
    const cachedHome = measured['/'] <= weightLimit(measured['/impact']) ? 'PASS' : 'FAIL'
    await visit('click Home, now cached', await click('Home'), { rule: cachedHome })
    await visit('click Lab again', await click('Lab'), { rule: 'PASS' })
    const late = await act(() => evaluate(`fetch('/resources?late').then((response) => response.text())`))
    await visit('late download', late, { rule: 'PASS' }, total(late))
  })
  await withColdPage(client, `${base}/unknown`, async ({ evaluate, click }) => {
    const start404 = await evaluate(readBar)
    await click('Lab')
    const next = await evaluate(readBar)
    visits.push({ action: 'start on unknown URL, then Lab', path: '/lab', rule: next.rule, result: expect(start404.rule === 'Not a stage' && next.rule === 'Starting page', `Starting on 404: ${start404.rule}, then ${next.rule}`) })
  })
  console.table(visits)

  console.log('JavaScript turned off:')
  const plain = []
  for (const [label, path, heading] of [...stages, ['Not found', '/unknown', 'Page not found']]) {
    await withColdPage(client, base + path, async ({ evaluate, open, command }) => {
      await command('Emulation.setScriptExecutionDisabled', { value: true })
      await open(base + path, 300)
      const page = await evaluate(readPage)
      const links = await evaluate(`document.querySelectorAll('nav a').length`)
      const bar = await evaluate(readBar)
      const weight = measured[path] && `${(measured[path] / 1000).toFixed(1)} KB`
      const ok = page.heading === heading && links >= stages.length && bar.session === 'needs JavaScript' && bar.visible && (!weight || Math.abs(parseFloat(bar.page) - measured[path] / 1000) < 0.06)
      plain.push({ page: label, heading: page.heading, links, 'weight shown': bar.page, 'weight measured': weight, result: expect(ok, `${label} without JavaScript: heading ${page.heading}, ${links} links, ${JSON.stringify(bar)}`) })
    })
  }
  console.table(plain)

  console.log('Figures shown on Impact, against the measurements:')
  await withColdPage(client, `${base}/impact`, async ({ evaluate }) => {
    const shown = await evaluate(`[...document.querySelectorAll('tbody tr')].map((row) => [...row.cells].map((cell) => cell.textContent))`)
    const headline = await evaluate(`document.querySelector('.figure').textContent`)
    const near = (text, value) => Math.abs(parseFloat(text) - value) < 0.11
    const reduction = (path) => 100 - (measured[path] / ORIGINAL_BYTES[path]) * 100
    const figures = stages.map(([label, path], i) => {
      const [name, before, now, less] = shown[i] ?? []
      const original = ORIGINAL_BYTES[path]
      const ok = name === label && near(now, measured[path] / 1000)
        && (original ? near(before, original / 1000) && near(less, reduction(path)) : before === 'New page' && less === '–')
      return { page: label, before, now, less, measured: measured[path], result: expect(ok, `Impact shows ${JSON.stringify(shown[i])} for ${label}`) }
    })
    expect(near(headline, reduction('/')), `Impact headline shows ${headline}`)
    const weights = stages.map(([, path]) => measured[path])
    const thirds = weights.flatMap((from) => weights.filter((to) => to <= (from * 2) / 3)).length
    expect(await evaluate(`document.querySelector('main').textContent.includes('one third lighter in ${thirds} of them')`), `Impact does not say that ${thirds} transitions are one third lighter`)
    console.table(figures)
  })
  console.log(`Largest gap between counted and received bytes: ${largestGap} B`)
  console.log(`Problems: ${problems.length ? `\n${problems.join('\n')}` : 'none'}`)
  if (problems.length) process.exitCode = 1
} finally {
  await close()
}
