import { count } from './motion.ts'

// The six questions, then the result. They share one place on the page, and only the card named "now" shows.
const cards = [...document.querySelectorAll<HTMLElement>('article')]
const result = cards.pop()!
const questions = cards
const progress = document.querySelector('progress')!
const status = document.querySelector('output')!
const quiz = document.querySelector('.quiz')!
const next = document.getElementById('next')!
const blocks = document.querySelectorAll('.scene i')
let current = questions[0]
// One entry for each answered question. It is empty when the visitor opened the answer instead of guessing.
let picks: (HTMLElement | undefined)[] = []

const isRight = (pick?: HTMLElement) => pick?.hasAttribute('data-right') ?? false
const score = () => picks.filter(isRight).length
const show = () => { status.textContent = `${score()} right, ${picks.length - score()} missed` }

// Moves focus, and scrolls only if part of the card is out of sight. The progress bar stays visible when the screen is tall enough.
function focus(element: HTMLElement) {
  element.focus({ preventScroll: true })
  const bar = progress.parentElement!
  const top = bar.getBoundingClientRect().top
  const bottom = quiz.getBoundingClientRect().bottom
  const room = document.getElementById('journey')!.getBoundingClientRect().top
  if (top >= 0 && bottom <= room) return
  const behavior = matchMedia('(prefers-reduced-motion)').matches || 'still' in document.documentElement.dataset ? 'auto' : 'smooth'
  if (element === next && bottom - top > room) next.scrollIntoView({ block: 'nearest', behavior })
  else bar.scrollIntoView({ behavior })
}

function slideTo(card: HTMLElement) {
  current.className = 'glass out'
  card.className = 'glass now'
  current = card
  next.hidden = card !== result
  focus(card.querySelector('h2')!)
}

function answer(question: HTMLElement, pick?: HTMLElement) {
  if (question !== current || questions.indexOf(question) < picks.length) return
  blocks[picks.length].className = isRight(pick) ? 'right' : 'wrong'
  picks.push(pick)
  for (const button of question.querySelectorAll('button')) button.ariaDisabled = 'true'
  pick?.setAttribute('data-picked', '')
  const details = question.querySelector('details')!
  details.open = true
  details.querySelector('summary')!.textContent = isRight(pick) ? 'Correct.' : pick ? 'Not this one.' : 'Answer shown.'
  // Screen readers read the explanation with the Continue button.
  document.getElementById('why')?.removeAttribute('id')
  details.id = 'why'
  show()
  const last = picks.length === questions.length
  if (last) sessionStorage.challenge = 1
  next.textContent = last ? 'See your score' : 'Continue'
  next.hidden = false
  focus(next)
}

function finish() {
  result.hidden = false
  result.querySelector('ol')!.replaceChildren(...questions.map((question, i) => {
    const row = document.createElement('li')
    const note = document.createElement('small')
    const right = question.querySelector('[data-right]')!.textContent
    row.className = isRight(picks[i]) ? 'good' : ''
    row.textContent = question.querySelector('h2')!.textContent
    note.textContent = isRight(picks[i]) ? `✓ ${right}` : `✗ ${picks[i]?.textContent ?? 'No guess'}. Right answer: ${right}`
    row.append(note)
    return row
  }))
  result.querySelector('p')!.textContent = score() === picks.length ? 'Every answer was right.' : `${score()} right, ${picks.length - score()} missed.`
  const figure = result.querySelector('b')!
  figure.classList.toggle('won', score() === picks.length)
  count(figure, `${score()}/${picks.length}`)
  next.textContent = 'Try again'
  slideTo(result)
}

function start() {
  picks = []
  for (const block of blocks) block.className = 'off'
  for (const question of questions) {
    const details = question.querySelector('details')!
    details.open = false
    details.querySelector('summary')!.textContent = 'Show the answer'
    for (const button of question.querySelectorAll('button')) {
      button.disabled = false
      button.removeAttribute('aria-disabled')
      button.removeAttribute('data-picked')
    }
  }
  progress.value = 1
  show()
}

next.addEventListener('click', () => {
  if (current === result) {
    start()
    slideTo(questions[0])
    // Once it has left the screen, the result no longer sets the height of the cards.
    setTimeout(() => { result.hidden = current !== result }, 500)
  } else if (picks.length === questions.length) finish()
  else {
    progress.value = picks.length + 1
    slideTo(questions[picks.length])
  }
})
// Holding Enter on an answer must not also press Continue.
addEventListener('keydown', (event) => { if (event.repeat && event.key === 'Enter') event.preventDefault() })
for (const question of questions) {
  for (const button of question.querySelectorAll('button')) button.addEventListener('click', () => answer(question, button))
  const details = question.querySelector('details')!
  details.addEventListener('toggle', () => { if (details.open) answer(question) })
}
start()
document.querySelector('.play')!.classList.add('on')
