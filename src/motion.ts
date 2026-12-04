// The site's motion: sections rise into place, numbers count, and blocks and buttons follow the mouse.
// Nothing is hidden or moved without JavaScript, when motion is paused, or when the system asks for less motion.
const root = document.documentElement
const PARTS = 'main :is(li, fieldset, tr, dl > div, .cause, section > *)'

const still = () => 'still' in root.dataset

const seen = new IntersectionObserver((entries) => {
  entries.filter((entry) => entry.isIntersecting).forEach(({ target }, i) => {
    seen.unobserve(target)
    target.removeAttribute('data-wait')
    // A part reached with the keyboard must not move while it has focus.
    if (!still() && !target.matches(':focus-within')) {
      target.animate(
        { opacity: [0, 1], transform: ['perspective(50rem) translateY(3rem) rotateX(-25deg)', 'none'] },
        { duration: 900, delay: Math.min(i, 6) * 80, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' },
      )
    }
  })
})

// Parts below the screen wait, and their own animations with them, until the visitor scrolls to them.
export function watch() {
  if (still()) return
  for (const part of document.querySelectorAll(PARTS)) {
    if (part.querySelector(PARTS) || part.getBoundingClientRect().top < innerHeight) continue
    part.setAttribute('data-wait', '')
    seen.observe(part)
  }
}

const counting = new WeakMap<Element, number>()

// Counts to the number in the text. The last frame is always the exact text.
export function count(element: Element, text: string, from = 0) {
  const [digits] = text.match(/[\d,.]*\d/)!
  const to = Number(digits.replace(',', ''))
  const decimals = digits.split('.')[1]?.length ?? 0
  const start = performance.now()
  counting.set(element, start)
  const frame = (now: number) => {
    if (counting.get(element) !== start) return
    const left = still() ? 0 : Math.max(0, 1 - (now - start) / 1000) ** 4
    const value = (to + (from - to) * left).toLocaleString('en', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
    element.textContent = left ? text.replace(digits, value) : text
    if (left) requestAnimationFrame(frame)
  }
  frame(start)
}

addEventListener('focusin', ({ target }) => {
  const part = (target as Element).closest(PARTS)
  part?.removeAttribute('data-wait')
  part?.getAnimations().forEach((animation) => animation.finish())
})

let held: HTMLElement | null = null
addEventListener('pointermove', ({ target, clientX, clientY, pointerType }) => {
  if (still() || pointerType !== 'mouse') return
  const place = (element: HTMLElement | null, x?: number, y?: number) => {
    element?.style.setProperty('--x', `${x ?? 0}`)
    element?.style.setProperty('--y', `${y ?? 0}`)
  }
  place(document.querySelector<HTMLElement>('.scene'), clientX / innerWidth - 0.5, clientY / innerHeight - 0.5)
  const over = (target as Element).closest<HTMLElement>('.card, button, .start')
  if (held !== over) place(held)
  held = over
  if (over) {
    const box = over.getBoundingClientRect()
    place(over, (clientX - box.x) / box.width - 0.5, (clientY - box.y) / box.height - 0.5)
  }
})

const pause = document.querySelector<HTMLElement>('#journey button')!
const label = () => { pause.textContent = still() ? 'Play motion' : 'Pause motion' }
pause.addEventListener('click', () => {
  root.toggleAttribute('data-still')
  localStorage.still = still() ? 1 : ''
  document.querySelectorAll('[data-wait]').forEach((part) => part.removeAttribute('data-wait'))
  label()
})
label()
watch()
document.querySelectorAll<HTMLElement>('[data-count]').forEach((item) => count(item, item.textContent, Number(item.dataset.count)))
