import { describe, expect, it } from 'vitest'
import { record, sessionTotal, verdict, type Step } from './journey-log'

const visit = (stage: number, weight: number, transferred = weight): Step => ({ id: `${Math.random()}`, stage, weight, transferred })

describe('session total', () => {
  it('replaces the figures of a visit instead of adding them twice', () => {
    const first = visit(1, 5000)
    const steps = record(record([], first), { ...first, transferred: 6000 })
    expect(sessionTotal(steps)).toBe(6000)
    expect(sessionTotal(record(steps, visit(2, 4000, 300)))).toBe(6300)
  })
})

describe('challenge rule', () => {
  it('does not compare the first stage visited, whichever it is', () => {
    for (const stage of [1, 2, 3, 4, 5, 6]) expect(verdict([visit(stage, 90_000)])).toBe('Starting page')
  })

  it('compares with the previous stage, not with the menu order', () => {
    expect(verdict([visit(5, 60_000), visit(2, 40_000)])).toBe('PASS, one third lighter')
    expect(verdict([visit(5, 60_000), visit(2, 40_001)])).toBe('FAIL')
    expect(verdict([visit(5, 1_000), visit(2, 14_000)])).toBe('PASS, under 14 KB')
    expect(verdict([visit(5, 6_000), visit(2, 4_000)])).toBe('PASS, one third lighter')
  })

  it('cannot pass because files were cached', () => {
    expect(verdict([visit(2, 2_000), visit(1, 73_000, 300)])).toBe('FAIL')
  })

  it('ignores 404 pages and reloads', () => {
    expect(verdict([visit(0, 2_000)])).toBe('Not a stage')
    expect(verdict([visit(0, 2_000), visit(1, 73_000)])).toBe('Starting page')
    expect(verdict([visit(1, 60_000), visit(0, 2_000), visit(2, 40_000)])).toBe('PASS, one third lighter')
    expect(verdict([visit(1, 60_000), visit(2, 40_000), visit(2, 40_000, 300)])).toBe('PASS, one third lighter')
  })
})
