import { afterEach, describe, expect, it, vi } from 'vitest'
import { calculateReduction, formatBytes, measurePageResources, weightLimit } from './performance'
import type { PageMeasurement } from '../types/performance'

function measurement(bytes: number, reliable = true): PageMeasurement {
  return {
    pageId: 'test',
    measuredAt: '2026-01-01T00:00:00.000Z',
    transferBytes: bytes,
    encodedBytes: bytes,
    decodedBytes: bytes,
    requests: 1,
    breakdown: { html: bytes, javascript: 0, css: 0, image: 0, font: 0, other: 0 },
    reliable,
    missingTransferSize: !reliable,
  }
}

describe('calculateReduction', () => {
  it('passes a reduction of at least one third', () => {
    expect(calculateReduction(measurement(300), measurement(200)).status).toBe('PASS')
  })

  it('fails a reduction below one third', () => {
    expect(calculateReduction(measurement(300), measurement(210)).status).toBe('FAIL')
  })

  it('reports insufficient data for missing reliable measurements', () => {
    expect(calculateReduction(measurement(300, false), measurement(200)).status).toBe('INSUFFICIENT DATA')
  })
})

describe('measurePageResources', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([
    ['a full download', 70300, true],
    ['a file revalidated from cache', 300, false],
    ['a file read from cache', 0, false],
  ])('reports whether %s is reliable', (_, transferSize, reliable) => {
    const entry = { name: '/app.js', initiatorType: 'script', transferSize, encodedBodySize: 70000, decodedBodySize: 220000 }
    vi.stubGlobal('performance', { getEntriesByType: (type: string) => (type === 'resource' ? [entry] : []) })
    expect(measurePageResources('home').reliable).toBe(reliable)
  })
})

describe('weightLimit', () => {
  it('allows two thirds of the previous page, with a 14 KB minimum', () => {
    expect(weightLimit(30_000)).toBe(20_000)
    expect(weightLimit(21_000)).toBe(14_000)
    expect(weightLimit(1_000)).toBe(14_000)
  })
})

describe('formatBytes', () => {
  it('formats byte values', () => {
    expect(formatBytes(1024)).toBe('1.0 KB')
  })
})
