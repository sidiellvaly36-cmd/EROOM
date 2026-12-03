import { weightLimit } from './utils/performance.ts'

export interface Step {
  id: string
  stage: number // 0 for the 404 page
  weight: number // everything the page needs, as if nothing were cached
  transferred: number // bytes downloaded during this visit
}

// Each visit has one record. Updating it replaces the old figures, so nothing is counted twice.
export function record(steps: Step[], step: Step): Step[] {
  return steps.some(({ id }) => id === step.id)
    ? steps.map((old) => (old.id === step.id ? step : old))
    : [...steps, step]
}

export function sessionTotal(steps: Step[]): number {
  return steps.reduce((sum, { transferred }) => sum + transferred, 0)
}

// Compares the current page with the last different stage visited. Reloads and 404 pages are skipped.
// The comparison uses page weight, so cached files cannot produce a PASS.
export function verdict(steps: Step[]): string {
  const current = steps[steps.length - 1]
  if (!current.stage) return 'Not a stage'
  const previous = steps.findLast(({ stage }) => stage && stage !== current.stage)
  if (!previous) return 'Starting page'
  if (current.weight > weightLimit(previous.weight)) return 'FAIL'
  return current.weight <= (previous.weight * 2) / 3 ? 'PASS, one third lighter' : 'PASS, under 14 KB'
}
