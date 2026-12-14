// Experimental thresholds in milliseconds. See docs/timing.md.
const duplicate = 30
const fast = 150
const steady = 500
const idle = 2500

/** Strength of a short interval, also used to bound aging input. */
export function speedFor(intervalMs: number) {
  return Math.max(0, Math.min(1, (steady - intervalMs) / (steady - fast)))
}

type Evidence = 'first' | 'duplicate' | 'collecting' | 'burst' | 'decaying' | 'steady' | 'invalid'

/** One monotonic clock and one series of comparable actions per instance. */
export function createTempo() {
  let lastReport: number | undefined
  let lastAction: number | undefined
  let previous = 0
  let remainingMs = 0
  let reason: Evidence = 'first'
  let gapMs: number | null = null

  function reset() {
    lastReport = lastAction = undefined
    previous = remainingMs = 0
    reason = 'first'
    gapMs = null
  }

  function observe(now: number): number {
    if (!Number.isFinite(now) || now < 0 || (lastReport !== undefined && now < lastReport)) {
      reset()
      reason = 'invalid'
      return 0
    }

    // Compare adjacent reports so a stream of noise never adds up to a valid gap.
    const reportGap = lastReport === undefined ? null : now - lastReport
    lastReport = now
    gapMs = lastAction === undefined ? null : now - lastAction
    remainingMs = Math.max(0, remainingMs - (reportGap ?? 0))
    const carry = remainingMs / idle
    if (reportGap !== null && reportGap < duplicate) {
      gapMs = reportGap
      reason = 'duplicate'
      return carry
    }
    lastAction = now

    if (gapMs === null || gapMs >= idle) {
      previous = remainingMs = 0
      reason = 'first'
      return 0
    }

    const speed = speedFor(gapMs)
    const evidence = Math.min(previous, speed)
    previous = speed

    // A fixed deadline prevents slow actions from extending a burst indefinitely.
    if (evidence > 0 && evidence >= carry) {
      remainingMs = idle * evidence
      reason = 'burst'
      return evidence
    }

    reason = carry > 0 ? 'decaying' : speed > 0 ? 'collecting' : 'steady'
    return carry
  }

  return {
    observe,
    reset,
    get reason() { return reason },
    get gapMs() { return gapMs },
  }
}
