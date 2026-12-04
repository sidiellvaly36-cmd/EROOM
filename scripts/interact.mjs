// Uses the Lab, the Challenge and the achievements like a visitor would, on phone, tablet and desktop screens.
// Also presses Tab through every page, checks that motion can be paused and never hides content,
// and checks the pages with JavaScript turned off.
// Usage: npm run build && npm run interact [-- --screenshots=folder]
// Exits with code 1 if any check fails.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readContrast, showAll, sleep, start, withColdPage } from './browser.mjs'
import { stages } from '../src/stages.ts'

const screenshots = process.argv.find((arg) => arg.startsWith('--screenshots='))?.slice(14)
let checks = 0
const problems = []
const expect = (ok, name, detail = '') => {
  checks++
  if (!ok) problems.push(`${name} ${detail}`)
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${detail}`}`)
}

const { client, base, close } = await start()
try {
  for (const width of [320, 768, 1280]) {
    console.log(`\n${width} px wide`)
    await withColdPage(client, `${base}/lab`, async ({ evaluate, open, act, click, command }) => {
      await command('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: width < 600 })
      // Collects errors from every page opened from now on.
      await command('Page.addScriptToEvaluateOnNewDocument', { source: `addEventListener('error', (e) => { sessionStorage.errors = (sessionStorage.errors ?? '') + e.message })` })
      const press = async (key, windowsVirtualKeyCode, text) => {
        await command('Input.dispatchKeyEvent', { type: 'keyDown', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode, text })
        await command('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key === ' ' ? 'Space' : key, windowsVirtualKeyCode })
        await sleep(60)
      }
      const look = async (name) => {
        await sleep(400) // transitions
        const low = (await evaluate(readContrast)).filter(({ ratio }) => ratio < 4.5)
        expect(!low.length, `${name}: text contrast`, JSON.stringify(low[0]))
        const wide = await evaluate('document.documentElement.scrollWidth')
        expect(wide <= width, `${name}: no sideways scrolling`, `${wide}px`)
        if (screenshots) {
          await evaluate(showAll)
          const { data } = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true })
          mkdirSync(screenshots, { recursive: true })
          writeFileSync(join(screenshots, `${name.replace(/\W+/g, '-')}-${width}.png`), Buffer.from(data, 'base64'))
        }
      }

      // Lab. Choices are the option number in each of the five groups.
      await open(`${base}/lab`, 300)
      const total = () => evaluate(`document.querySelector('output').textContent`)
      const choose = async (...choices) => {
        for (const [i, choice] of choices.entries()) await evaluate(`document.querySelectorAll('fieldset')[${i}].querySelectorAll('label')[${choice}].click()`)
        return total()
      }
      const says = async (name, text, ...parts) => expect(parts.every((part) => text.includes(part)), name, text)
      await says('Lab starts at 2,500 KB', await total(), '2,500 KB')
      await says('Lab: a GIF makes the page heavier', await choose(0, 1), '2,900 KB', '16% heavier')
      await says('Lab: one good choice is not enough', await choose(1, 0), '1,390 KB', '44% lighter', '391 KB still to cut')
      await says('Lab: removing something useful is reported', await choose(2, 2, 2, 1, 2), '13 KB', 'visitors lose the photo and the address')
      expect(!await evaluate(`'lab' in sessionStorage`), 'Lab: that does not unlock Optimizer')
      await look('Lab with losses')
      const requests = await act(() => choose(1, 2, 2, 1, 1), 300)
      await says('Lab: the goal unlocks Optimizer', await total(), '103 KB', '96% lighter', 'Optimizer')
      expect(!requests.length, 'Lab: choices download nothing')
      await look('Lab solved')
      const heights = await evaluate(`[...document.querySelectorAll('.scene i')].slice(0, 6).map((i) => Number(i.style.getPropertyValue('--h')) * 200)`)
      const glass = await evaluate(`getComputedStyle(document.querySelector('.scene .off')).getPropertyValue('--c')`)
      expect(glass.includes('0.1'), 'Lab: what was removed is glass', glass)
      expect(heights.map(Math.round).join() === '90,1,0,12,0,2397', 'Lab: the tower is drawn to scale', heights)
      const share = await evaluate(`document.querySelector('.bar i').offsetWidth / document.querySelector('.bar').offsetWidth`)
      expect(Math.abs(share - 90 / 3000) < 0.01, 'Lab: the bar follows the choices', share)
      await evaluate(`document.querySelector('form button').click()`)
      await says('Lab: Start again resets the page', await total(), '2,500 KB')
      await evaluate(`document.querySelector('form input').focus()`)
      await press('ArrowDown', 40)
      await says('Lab works with the keyboard', await total(), '1,390 KB')

      // Challenge
      await click('Challenge', 300)
      const score = () => evaluate(`document.querySelector('output').textContent + ' ' + (document.querySelector('.now summary')?.textContent ?? '')`)
      const pick = async (selector) => { await evaluate(`document.querySelector('.now ${selector}').click()`); await sleep(60) }
      const next = async () => { await evaluate(`document.getElementById('next').click()`); await sleep(850) }
      const right = 'button[data-right]'
      const wrong = 'button:not([data-right])'
      // The question on screen, the progress bar, and where the card is.
      const shown = () => evaluate(`(() => {
        const cards = [...document.querySelectorAll('article')].filter((card) => card.checkVisibility({ visibilityProperty: true }))
        const { left, width, height } = cards[0].getBoundingClientRect()
        return { cards: cards.length, number: [...document.querySelectorAll('article')].indexOf(cards[0]) + 1, progress: document.querySelector('progress').value, box: [left, cards[0].offsetTop, width, height].map(Math.round).join() }
      })()`)
      const onlyQuestion = async (number, box) => {
        const now = await shown()
        expect(now.cards === 1 && now.number === number && now.progress === number && (!box || now.box === box), `Challenge: only question ${number} shows, in the same place`, JSON.stringify(now))
      }
      await sleep(900)
      const { box } = await shown()
      await onlyQuestion(1)
      await says('Challenge starts at 0', await score(), '0 right, 0 missed')
      expect(await evaluate(`document.getElementById('next').hidden`), 'Challenge: Continue waits for an answer')
      await evaluate(`document.querySelector('h2').focus()`)
      await press('Tab', 9)
      await press('Tab', 9)
      await press(' ', 32, ' ')
      await says('Challenge works with the keyboard', await score(), 'Correct.', '1 right, 0 missed')
      expect(await evaluate(`document.querySelector('.now details').open && document.activeElement.textContent`) === 'Continue', 'Challenge: the answer is explained, and Continue has focus')
      await onlyQuestion(1, box)
      await pick(wrong)
      await says('Challenge: a question counts once', await score(), '1 right, 0 missed')
      await press('Enter', 13, '\r')
      await sleep(850)
      await onlyQuestion(2, box)
      expect(await evaluate(`document.activeElement === document.querySelector('.now h2')`), 'Challenge: the next question has focus')
      await pick(wrong)
      await says('Challenge: a wrong answer scores nothing', await score(), 'Not this one.', '1 right, 1 missed')
      await look('Challenge in progress')
      await next()
      await onlyQuestion(3, box)
      await pick('summary')
      await says('Challenge: an opened answer scores nothing', await score(), 'Answer shown.', '1 right, 2 missed')
      const tower = await evaluate(`[...document.querySelectorAll('.scene i')].map((i) => i.className).join()`)
      expect(tower === 'right,wrong,wrong,off,off,off', 'Challenge: the tower shows each answer', tower)
      for (const i of [4, 5, 6]) {
        await next()
        await onlyQuestion(i, box)
        await pick(right)
      }
      const result = () => evaluate(`document.querySelector('#result.now')?.textContent ?? ''`)
      await says('Challenge: the score waits for the last explanation', await result() + await evaluate(`document.activeElement.textContent`), 'See your score')
      await next()
      await sleep(600) // the score counts up
      await says('Challenge shows the result', await result(), '4/6', '4 right, 2 missed', 'No guess. Right answer: A system font', 'Eco Thinker')
      expect(await evaluate(`document.querySelectorAll('#result li').length + ',' + document.querySelectorAll('#result .good').length`) === '6,4', 'Challenge: the summary lists every answer')
      await look('Challenge finished')
      await next()
      await onlyQuestion(1, box)
      await says('Challenge: Try again resets it', await score() + await evaluate(`document.querySelectorAll('[data-picked], [aria-disabled], details[open]').length`), '0 right, 0 missed Show the answer0')
      for (let i = 0; i < 6; i++) {
        await pick(right)
        await next()
      }
      await sleep(600)
      await says('Challenge: a perfect score', await result(), '6/6', 'Every answer was right')

      // Achievements
      const unlocked = () => evaluate(`[...document.querySelectorAll('ul li')].map((li) => +li.hasAttribute('data-unlocked')).join('')`)
      await click('Home', 300)
      expect(await unlocked() === '10110', 'Home: achievements match what was done', await unlocked())
      for (const stage of ['Explore', 'Impact', 'Resources', 'Home']) await click(stage, 300)
      expect(await unlocked() === '11111', 'Home: the whole mission unlocks all five', await unlocked())
      await look('Home completed')

      // Tab through every page. Each stop must be visible, not covered by the fixed bars, and outlined.
      for (const [label, path] of [...stages, ['Not found', '/unknown']]) {
        await open(base + path, 300)
        const stops = []
        for (let i = 0; i < 60; i++) {
          await press('Tab', 9)
          const stop = await evaluate(`(() => {
            const e = document.activeElement
            if (e === document.body) return null
            const b = e.getBoundingClientRect()
            const top = document.elementFromPoint(b.left + Math.min(b.width / 2, 20), b.top + b.height / 2)
            return { name: e.textContent || e.name, ok: !!top && (e.contains(top) || !top.closest('#journey, .total, .score')) && !e.closest('[data-wait]') && (() => { for (let p = e; p; p = p.parentElement) if (getComputedStyle(p).opacity < 1) return false; return true })() && getComputedStyle(e).outlineStyle !== 'none', small: b.height < 24 && e.matches('nav a, button') }
          })()`)
          if (!stop) break
          stops.push(stop)
        }
        const bad = stops.filter(({ ok, small }) => !ok || small)
        expect(stops.length > 7 && !bad.length, `${label}: ${stops.length} keyboard stops, all visible`, JSON.stringify(bad))
        await look(label)
      }

      // Motion
      for (const [label, path] of stages) {
        await open(base + path, 300)
        for (let y = 0; y < await evaluate('document.documentElement.scrollHeight'); y += 400) {
          await evaluate(`scrollTo({ top: ${y}, behavior: 'instant' })`)
          await sleep(60)
        }
        await sleep(1600)
        const hidden = await evaluate(`[...document.querySelectorAll('main *')].filter((e) => e.checkVisibility() && getComputedStyle(e).opacity < 1).length`)
        expect(!hidden, `${label}: everything has appeared after scrolling`, `${hidden} hidden`)
      }
      const moving = `document.getAnimations().length`
      await evaluate(`document.querySelector('#journey button').click()`)
      await click('Impact', 300)
      const paused = await evaluate(`({ moving: ${moving}, waiting: document.querySelectorAll('[data-wait]').length, figure: document.querySelector('.figure').textContent, button: document.querySelector('#journey button').textContent })`)
      expect(!paused.moving && !paused.waiting && parseFloat(paused.figure) > 80 && paused.button === 'Play motion', 'Pause motion works and is remembered on the next page', JSON.stringify(paused))
      await evaluate(`document.querySelector('#journey button').click()`)
      expect(await evaluate(moving) > 0, 'Play motion starts it again')
      await command('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
      for (const [label, path] of stages) {
        await open(base + path, 300)
        const still = await evaluate(`({ moving: ${moving}, waiting: document.querySelectorAll('[data-wait]').length, button: document.querySelector('#journey button').checkVisibility() })`)
        expect(!still.moving && !still.waiting && !still.button, `${label}: no motion when the system asks for less`, JSON.stringify(still))
      }
      await command('Emulation.setEmulatedMedia', { features: [] })
      const errors = await evaluate(`sessionStorage.errors ?? ''`)
      expect(!errors, 'No script errors', errors)
    })
  }

  console.log('\nJavaScript turned off')
  await withColdPage(client, `${base}/lab`, async ({ evaluate, open, command }) => {
    await command('Emulation.setScriptExecutionDisabled', { value: true })
    await open(`${base}/lab`, 300)
    expect(await evaluate(`document.querySelectorAll('label span').length`) === 15 && !await evaluate(`document.querySelectorAll('[data-wait]').length`), 'Lab lists every choice and its size')
    expect(await evaluate(`document.querySelector('form button').hidden`), 'Lab hides the button that needs JavaScript')
    expect(await evaluate(`document.querySelector('noscript p')?.offsetHeight > 0`), 'Lab explains what is missing')
    await open(`${base}/challenge`, 300)
    expect(await evaluate(`document.querySelector('article summary').click(), document.querySelector('article details').open`), 'Challenge answers can still be opened')
    const reach = await evaluate(`(() => { const quiz = document.querySelector('.quiz'); return [quiz.scrollWidth / quiz.clientWidth, document.documentElement.scrollWidth <= innerWidth].join() })()`)
    expect(reach === '6,true', 'Challenge questions scroll sideways, one at a time', reach)
    const low = (await evaluate(readContrast)).filter(({ ratio }) => ratio < 4.5)
    expect(!low.length, 'Challenge: text contrast', JSON.stringify(low[0]))
  })
  console.log(`\n${checks} checks. Problems: ${problems.length ? `\n${problems.join('\n')}` : 'none'}`)
  if (problems.length) process.exitCode = 1
} finally {
  await close()
}
