import { describe, expect, it } from 'vitest'
import { calculateReduction, formatBytes } from './performance'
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

describe('formatBytes', () => {
  it('formats byte values', () => {
    expect(formatBytes(1024)).toBe('1.0 KB')
  })
})
