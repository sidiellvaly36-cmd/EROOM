import { achievements } from './achievements.ts'
import type { Step } from './journey-log.ts'
import { kilobytes } from './kilobytes.ts'
import { watch } from './motion.ts'
import { measurePageResources } from './utils/page-resources.ts'

// Runs after journey.ts has recorded this visit.
addEventListener('pageshow', () => {
  const visited = new Set((JSON.parse(sessionStorage.journey) as Step[]).map(({ stage }) => stage))
  visited.delete(0) // the 404 page
  document.querySelectorAll('ol li').forEach((item, i) => item.toggleAttribute('data-visited', visited.has(i + 1)))
  const progress = document.getElementById('progress')!
  progress.querySelector('progress')!.value = visited.size
  progress.querySelector('b')!.textContent = `${visited.size} of 6`
  progress.hidden = false

  const unlocked = achievements(visited, 'lab' in sessionStorage, 'challenge' in sessionStorage)
  document.querySelectorAll('ul li').forEach((item, i) => item.toggleAttribute('data-unlocked', unlocked[i]))
  document.getElementById('achievements')!.hidden = false

  const { breakdown, requests } = measurePageResources('home')
  const live = document.getElementById('live')!
  const figures = [...[breakdown.html, breakdown.javascript, breakdown.css, breakdown.image].map(kilobytes), requests]
  live.querySelectorAll('b').forEach((item, i) => { item.textContent = `${figures[i]}` })
  live.hidden = false
  watch()
})
