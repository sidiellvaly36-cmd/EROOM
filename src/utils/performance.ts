import type { PageMeasurement } from '../types/performance'

// Browsers do not reveal exact header sizes. They report a fixed 300 bytes per response.
export const HEADERS = 300

// A cached file reports 0 bytes, or only its headers when the server confirms it is unchanged.
export function downloadedBytes({ transferSize }: PerformanceResourceTiming): number {
  return transferSize > HEADERS ? transferSize : 0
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
