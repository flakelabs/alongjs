const explanations = {
  idle: 'Choose Next issue to start a sequence.',
  first: 'A new sequence starts at the usual duration.',
  collecting: 'One short gap. A second can shorten the highlight.',
  steady: 'No recent burst. Using the usual duration.',
  burst: 'Two short gaps shortened the highlight.',
  decaying: 'An earlier burst still affects this duration.',
  duplicate: 'Reports were too close together to count separately.',
  repeat: 'Key repeat cleared the sequence.',
  delayed: 'The event arrived late. Timing returned to normal.',
  invalid: 'The clock was inconsistent. Timing returned to normal.',
  'reduced-motion': 'Reduced motion is on. Highlights are off.',
  unavailable: 'Motion preference unavailable. Highlights are off.',
  fixed: 'Every highlight uses the same duration. Tempo is off.',
}

const duration = document.querySelector('#duration')
const gap = document.querySelector('#gap')
const tempo = document.querySelector('#tempo')
const reason = document.querySelector('#reason')
const bar = document.querySelector('#bar')

export function render(decision) {
  const { durationMs, gapMs } = decision
  duration.textContent = durationMs == null ? '—' : Math.round(durationMs) + ' ms'
  gap.textContent = gapMs == null ? '—' : Math.round(gapMs) + ' ms'
  tempo.textContent = decision.tempo == null ? '—' : decision.tempo.toFixed(2)
  bar.style.transform = 'scaleX(' + (durationMs ?? 0) / 180 + ')'
  const explanation = explanations[decision.reason]
  if (reason.textContent !== explanation) reason.textContent = explanation
}
