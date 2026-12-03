import { describe, expect, it } from 'vitest'
import explore from '../explore.html?raw'
import resources from '../resources.html?raw'
import impact from '../impact.html?raw'

describe.each([
  ['/explore', explore],
  ['/resources', resources],
  ['/impact', impact],
])('%s', (path, html) => {
  const page = new DOMParser().parseFromString(html, 'text/html')

  it('is standalone HTML without scripts or extra requests', () => {
    expect(page.querySelector('script, img, iframe, link[rel="stylesheet"]')).toBeNull()
    expect(page.querySelector('link[rel="icon"]')?.getAttribute('href')).toMatch(/^data:/)
  })

  it('links to all four pages and marks the current one', () => {
    const links = [...page.querySelectorAll('nav[aria-label="Primary navigation"] a:not(:has(b))')]
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/', '/explore', '/resources', '/impact'])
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
