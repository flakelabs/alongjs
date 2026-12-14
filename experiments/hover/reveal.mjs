import { createApproach } from './approach.mjs'

// One instance per hover region. No listeners or scheduled work until ready().
// The app supplies a stable token for one visit to one target.
export function createReveal(clock = globalThis) {
  const approach = createApproach()
  let pending

  function cancel() {
    if (pending) clock.clearTimeout(pending.timer)
    pending = undefined
    approach.reset()
  }

  function ready(token, current, show) {
    if (pending && pending.token !== token) cancel()
    if (!current()) {
      cancel()
      return
    }

    // A provider can update the result before the reveal. Keep only the latest
    // content and never restart the timer for the same visit.
    if (pending) {
      pending.current = current
      pending.show = show
      return
    }

    const delay = approach.holdMs(clock.performance.now())
    if (delay === 0) {
      show()
      return
    }

    const job = { token, current, show }
    pending = job
    job.timer = clock.setTimeout(() => {
      if (pending !== job) return
      pending = undefined
      approach.reset()
      if (job.current()) job.show()
    }, delay)
  }

  return { move: approach.move, ready, cancel }
}
