import type { PageMeasurement, ResourceBreakdown } from '../types/performance'

function categoryFor(entry: PerformanceResourceTiming): keyof ResourceBreakdown {
  const name = entry.name.toLowerCase()
  const initiator = entry.initiatorType
  if (initiator === 'img' || /\.(avif|webp|png|jpe?g|svg|gif)(\?|$)/.test(name)) return 'image'
  if (initiator === 'css' || /\.css(\?|$)/.test(name)) return 'css'
  if (initiator === 'script' || /\.m?js(\?|$)/.test(name)) return 'javascript'
  if (/\.(woff2?|ttf|otf)(\?|$)/.test(name)) return 'font'
  if (entry.entryType === 'navigation') return 'html'
  return 'other'
}

// Browsers do not reveal exact header sizes. They report a fixed 300 bytes per response.
export const HEADERS = 300

// A cached file reports 0 bytes, or only its headers when the server confirms it is unchanged.
export function downloadedBytes({ transferSize }: PerformanceResourceTiming): number {
  return transferSize > HEADERS ? transferSize : 0
}

export function measurePageResources(pageId: string): PageMeasurement {
  const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[]
  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
  const breakdown: ResourceBreakdown = { html: 0, javascript: 0, css: 0, image: 0, font: 0, other: 0 }
  let transferBytes = 0
  let encodedBytes = 0
  let decodedBytes = 0
  let missingTransferSize = false

  if (navigation) {
    const navigationTransfer = downloadedBytes(navigation)
    const navigationEncoded = navigation.encodedBodySize
    const navigationDecoded = navigation.decodedBodySize
    if (!navigationTransfer) missingTransferSize = true
    transferBytes += navigationTransfer
    encodedBytes += navigationEncoded
    decodedBytes += navigationDecoded
    breakdown.html += navigationTransfer
  }

  for (const entry of entries) {
    const transfer = downloadedBytes(entry)
    if (!transfer) missingTransferSize = true
    transferBytes += transfer
    encodedBytes += entry.encodedBodySize
    decodedBytes += entry.decodedBodySize
    breakdown[categoryFor(entry)] += transfer
  }

  return {
    pageId,
    measuredAt: new Date().toISOString(),
    transferBytes,
    encodedBytes,
    decodedBytes,
    requests: entries.length + (navigation ? 1 : 0),
    breakdown,
    reliable: !missingTransferSize && transferBytes > 0,
    missingTransferSize,
  }
}

export function calculateReduction(previous?: PageMeasurement, current?: PageMeasurement) {
  if (!previous || !current || !previous.reliable || !current.reliable) {
    return { status: 'INSUFFICIENT DATA' as const, percentage: null }
  }
  if (previous.transferBytes <= 0) {
    return { status: 'INSUFFICIENT DATA' as const, percentage: null }
  }
  const percentage =
    ((previous.transferBytes - current.transferBytes) / previous.transferBytes) * 100
  return {
    status: percentage >= 33.333333 ? ('PASS' as const) : ('FAIL' as const),
    percentage,
  }
}

// Challenge rule: weight(N) <= max(14 KB, 2/3 * weight(N-1)).
// 14 KB is read as 14,000 bytes, the stricter interpretation.
export function weightLimit(previousBytes: number): number {
  return Math.max(14_000, (previousBytes * 2) / 3)
}
