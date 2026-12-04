import { expect, it } from 'vitest'
import { achievements } from './achievements'

it('unlocks each achievement for its own task', () => {
  expect(achievements(new Set([1]), false, false)).toEqual([true, false, false, false, false])
  expect(achievements(new Set([1, 2]), true, false)).toEqual([true, true, true, false, false])
})

it('completes the mission only after all stages, the Lab and the Challenge', () => {
  const all = new Set([1, 2, 3, 4, 5, 6])
  expect(achievements(all, true, false)[4]).toBe(false)
  expect(achievements(new Set([1, 2, 3, 4, 5]), true, true)[4]).toBe(false)
  expect(achievements(all, true, true)).toEqual([true, true, true, true, true])
})
