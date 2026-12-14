import { createTempo } from './tempo.js'

export interface AlongOptions {
  /** Duration for a new sequence, in milliseconds. */
  normalMs: number
  /** Shortest duration in a burst, from zero through normalMs. */
  fastMs: number
}

/** Create one local timing history for a group of related actions. */
export function createAlong({ normalMs, fastMs }: AlongOptions) {
  if (!Number.isFinite(normalMs) || !Number.isFinite(fastMs) ||
      fastMs < 0 || normalMs < fastMs) {
    throw new RangeError('Expected finite durations with 0 <= fastMs <= normalMs')
  }

  const tempo = createTempo()
  // Never assume motion is welcome when the platform cannot express a preference.
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)')

  /** Call once for each accepted action, just before starting optional motion. */
  function duration(): number {
    if (!motion?.matches) {
      tempo.reset()
      return 0
    }

    const speed = tempo.observe(performance.now())
    return normalMs - (normalMs - fastMs) * speed
  }

  return { duration, reset: tempo.reset }
}
