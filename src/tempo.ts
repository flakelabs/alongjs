// Experimental thresholds in milliseconds. See docs/timing.md.
const duplicate = 30
const fast = 150
const steady = 500
const idle = 2500

/** One clock and one series of comparable actions per instance. */
export function createTempo() {
  let last: number | undefined
  let previous = 0
  let tempo = 0

  function reset() {
    last = undefined
    previous = 0
    tempo = 0
  }

  function observe(now: number): number {
    if (!Number.isFinite(now) || now < 0 || (last !== undefined && now < last)) {
      reset()
      return 0
    }

    const gap = last === undefined ? idle : now - last
    if (gap < duplicate) return tempo
    last = now

    // Require two consecutive short gaps. One double activation is weak evidence.
    const speed = Math.max(0, Math.min(1, (steady - gap) / (steady - fast)))
    const evidence = Math.min(previous, speed)
    previous = speed

    // Decay only on demand. A long pause clears the old pace completely.
    const carry = Math.max(0, 1 - gap / idle)
    tempo = Math.max(evidence, tempo * carry)
    return tempo
  }

  return { observe, reset }
}
