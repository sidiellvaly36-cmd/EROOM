import './motion.ts'
import { record, sessionTotal, verdict } from './journey-log.ts'
import { kilobytes } from './kilobytes.ts'
import { downloadedBytes, HEADERS } from './utils/performance.ts'

const bar = document.getElementById('journey')!
const [, page, downloaded, session, rule] = bar.querySelectorAll('b')

let id = `${performance.timeOrigin}`
let countedBefore = 0

function measure() {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  // Browsers report no size for some cached files, so the page's weight comes from `npm run weigh`.
  let weight = Number(bar.dataset.weight)
  let transferred = 0
  for (const entry of [navigation, ...performance.getEntriesByType('resource') as PerformanceResourceTiming[]]) {
    transferred += downloadedBytes(entry)
    // Files loaded later, by interactive features, are added to the weight.
    if (navigation.loadEventEnd && entry.startTime > navigation.loadEventEnd) weight += entry.encodedBodySize + HEADERS
  }
  return { weight, transferred }
}

function update() {
  const { weight, transferred } = measure()
  const steps = record(JSON.parse(sessionStorage.journey ?? '[]'), {
    id, stage: Number(bar.dataset.stage), weight, transferred: transferred - countedBefore,
  })
  sessionStorage.journey = JSON.stringify(steps)
  page.textContent = kilobytes(weight)
  downloaded.textContent = kilobytes(transferred - countedBefore)
  session.textContent = kilobytes(sessionTotal(steps))
  rule.textContent = bar.dataset.rule = verdict(steps)
}

// Runs for files already loaded and for any file an interactive feature loads later.
new PerformanceObserver(update).observe({ type: 'resource', buffered: true })
addEventListener('pagehide', update)
// Back and Forward can restore a page from memory. That is a new visit, but downloads nothing.
addEventListener('pageshow', ({ persisted }) => {
  if (persisted) {
    countedBefore = measure().transferred
    id = `${performance.timeOrigin}-${Date.now()}`
  }
  update()
})
for (const item of bar.querySelectorAll('[hidden]')) item.removeAttribute('hidden')
