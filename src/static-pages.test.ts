import { describe, expect, it } from 'vitest'
import home from '../index.html?raw'
import explore from '../explore.html?raw'
import lab from '../lab.html?raw'
import challenge from '../challenge.html?raw'
import resources from '../resources.html?raw'
import impact from '../impact.html?raw'
import { stages } from './stages'

describe.each([
  ['/', home],
  ['/explore', explore],
  ['/lab', lab],
  ['/challenge', challenge],
  ['/resources', resources],
  ['/impact', impact],
])('%s', (path, html) => {
  const page = new DOMParser().parseFromString(html, 'text/html')

  it('is plain HTML that adds no media, and scripts only where a page is interactive', () => {
    expect(page.querySelector('img, iframe, video')).toBeNull()
    expect(page.querySelectorAll('script')).toHaveLength(['/', '/lab', '/challenge'].includes(path) ? 1 : 0)
    expect(page.querySelector('link[rel="icon"]')?.getAttribute('href')).toMatch(/^data:/)
  })

  it('links to all six stages and marks the current one', () => {
    const links = [...page.querySelectorAll('nav[aria-label="Primary navigation"] a:not(:has(b))')]
    expect(links.map((link) => link.getAttribute('href'))).toEqual(stages.map((stage) => stage[1]))
    expect(page.querySelector('[aria-current="page"]')?.getAttribute('href')).toBe(path)
  })

  it('keeps the accessibility basics', () => {
    expect(page.documentElement.lang).toBe('en')
    expect(page.title).toContain('EROOM')
    expect(page.querySelector('meta[name="viewport"]')).not.toBeNull()
    expect(page.querySelectorAll('h1')).toHaveLength(1)
    expect(page.querySelector('main')?.id).toBe('main')
    expect(page.querySelector('body a')?.getAttribute('href')).toBe('#main')
  })
})
