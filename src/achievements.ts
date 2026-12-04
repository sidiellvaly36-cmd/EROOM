// Which of the five achievements on Home are unlocked, in the order they are listed.
// Stages are numbered from 1 (Home) to 6 (Resources).
export function achievements(visited: Set<number>, lab: boolean, challenge: boolean): boolean[] {
  return [visited.size > 0, visited.has(2), lab, challenge, visited.size === 6 && lab && challenge]
}
