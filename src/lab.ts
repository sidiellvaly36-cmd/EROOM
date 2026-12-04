import { count } from './motion.ts'

const BEFORE = 2500
const GOAL = 1000
const SCALE = 3000 // KB shown by the full width of the bar

const form = document.querySelector('form')!
const [total, said, message] = form.querySelectorAll('output > *')
const restart = form.querySelector('button')!
const blocks = document.querySelectorAll<HTMLElement>('.scene i')
const list = new Intl.ListFormat('en')

let shown = BEFORE

function update() {
  const choices = [...form.querySelectorAll<HTMLInputElement>(':checked')]
  const size = choices.reduce((sum, { value }) => sum + Number(value), 0)
  const lost = choices.flatMap(({ dataset }) => dataset.lost ?? [])
  const change = Math.round((1 - size / BEFORE) * 100)
  const done = size < GOAL && !lost.length
  if (done) sessionStorage.lab = 1

  form.querySelectorAll<HTMLElement>('.bar i').forEach((bar, i) => { bar.style.width = `${Number(choices[i].value) / SCALE * 100}%` })
  let below = 0
  const stack = (block: HTMLElement, kb: number) => {
    block.style.setProperty('--h', `${kb / 200}`)
    block.style.setProperty('--z', `${below / 200}rem`)
    below += kb
  }
  choices.forEach(({ value }, i) => stack(blocks[i], Number(value)))
  stack(blocks[choices.length], Math.max(0, BEFORE - size)) // what was removed

  said.textContent = `${size.toLocaleString('en')} KB.`
  if (size !== shown) count(total, `${size.toLocaleString('en')} KB`, shown)
  shown = size
  total.classList.toggle('won', done)
  message.textContent = size === BEFORE ? 'Your goal is the line at 1 MB.'
    : size > BEFORE ? `${-change}% heavier than before.`
    : size >= GOAL ? `${change}% lighter. ${(size - GOAL + 1).toLocaleString('en')} KB still to cut.`
    : done ? `${change}% lighter, and visitors lose nothing. Achievement unlocked: Optimizer.`
    : `${change}% lighter, but visitors lose ${list.format(lost)}.`
}

form.addEventListener('change', update)
restart.addEventListener('click', () => {
  form.reset()
  update()
})
restart.hidden = false
// Browsers can restore earlier choices when the visitor comes back.
addEventListener('pageshow', update)
