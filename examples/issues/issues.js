import { createAlong } from '../../dist/index.js'

const issues = [
  'Restore keyboard focus',
  'Preserve scroll position',
  'Update the empty state',
  'Fix duplicate notifications',
]
const next = document.querySelector('#next')
const fixed = document.querySelector('#fixed')
const issue = document.querySelector('#issue')
const duration = document.querySelector('#duration')
const normalMs = 180
const timing = createAlong({ normalMs, fastMs: 90 })
const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let index = 0
let highlight

function reset() {
  timing.reset()
  highlight?.cancel()
}

motion.addEventListener('change', reset)
fixed.addEventListener('change', reset)
document.addEventListener('visibilitychange', reset)

next.addEventListener('click', () => {
  index = (index + 1) % issues.length
  issue.textContent = (index + 1) + '. ' + issues[index]

  highlight?.cancel()
  const ms = fixed.checked ? (motion.matches ? normalMs : 0) : timing.duration()
  duration.textContent = Math.round(ms) + ' ms'
  if (ms > 0) {
    highlight = issue.animate(
      [{ opacity: 0.8 }, { opacity: 1 }],
      { duration: ms, easing: 'ease-out' },
    )
  }
})
