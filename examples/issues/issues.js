import { createAlong } from '../../dist/index.js'
import { render } from './inspector.js'

const issues = [
  'Restore keyboard focus',
  'Preserve scroll position',
  'Update the empty state',
  'Fix duplicate notifications',
]
const next = document.querySelector('#next')
const fixed = document.querySelector('#fixed')
const resetButton = document.querySelector('#reset')
const issue = document.querySelector('#issue')
const normalMs = 180
const timing = createAlong({ normalMs, fastMs: 90 })
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let index = 0
let highlight

function reset() {
  timing.reset()
  highlight?.cancel()
  const reason = !motion.matches ? 'reduced-motion' : fixed.checked ? 'fixed' : 'idle'
  render({ reason })
}

motion.addEventListener('change', reset)
fixed.addEventListener('change', reset)
document.addEventListener('visibilitychange', reset)
resetButton.addEventListener('click', reset)

next.addEventListener('click', event => {
  index = (index + 1) % issues.length
  issue.textContent = (index + 1) + '. ' + issues[index]

  highlight?.cancel()
  const ms = fixed.checked ? (motion.matches ? normalMs : 0) : timing.duration(event)
  if (ms > 0) {
    highlight = issue.animate(
      [{ opacity: 0.8 }, { opacity: 1 }],
      { duration: ms, easing: 'ease-out' },
    )
  }

  const decision = fixed.checked
    ? { reason: motion.matches ? 'fixed' : 'reduced-motion', durationMs: ms }
    : timing.inspect()
  render(decision)
})

reset()
next.disabled = fixed.disabled = resetButton.disabled = false
