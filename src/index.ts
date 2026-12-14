import { createTempo, speedFor } from './tempo.js'

export interface AlongOptions {
  /** Duration for a new sequence, in milliseconds. */
  normalMs: number
  /** Shortest duration in a burst, from zero through normalMs. */
  fastMs: number
}

/** A DOM event or equivalent data from the same window. Never retained. */
export interface ActionTiming {
  readonly timeStamp: number
  readonly repeat?: boolean
}

type Fallback = 'reduced-motion' | 'unavailable' | 'invalid' | 'delayed' | 'repeat'

/** Create one local timing history for a group of related actions. */
export function createAlong({ normalMs, fastMs }: AlongOptions) {
  if (!Number.isFinite(normalMs) || !Number.isFinite(fastMs) ||
      fastMs < 0 || normalMs < fastMs) {
    throw new RangeError('Expected finite durations with 0 <= fastMs <= normalMs')
  }

  const tempo = createTempo()
  const motion = globalThis.matchMedia?.('(prefers-reduced-motion: no-preference)')
  let usesEvent: boolean | undefined
  let fallback: Fallback | undefined
  let speed = 0
  let ms: number | null = null

  function reset() {
    tempo.reset()
    usesEvent = fallback = undefined
    speed = 0
    ms = null
  }

  function skip(reason: Fallback, value: number) {
    reset()
    fallback = reason
    ms = value
    return value
  }

  /** Call once per accepted action. Pass the original event when available. */
  function duration(action?: ActionTiming): number {
    if (!motion) return skip('unavailable', 0)
    if (!motion.matches) return skip('reduced-motion', 0)
    if (action?.repeat) return skip('repeat', normalMs)

    const now = performance.now()
    const at = action === undefined ? now : action?.timeStamp
    if (!Number.isFinite(at) || at < 0 || at > now) return skip('invalid', normalMs)
    // Cap the current decision gradually. A backlog older than a steady gap
    // starts over, but a small scheduling delay must not erase a whole burst.
    const limit = speedFor(now - at)
    if (limit === 0) return skip('delayed', normalMs)

    const fromEvent = action !== undefined
    if (usesEvent !== fromEvent) tempo.reset()
    usesEvent = fromEvent
    const observed = tempo.observe(at)
    speed = Math.min(observed, limit)
    fallback = observed > limit ? 'delayed' : undefined
    ms = speed === 1 ? fastMs : normalMs - (normalMs - fastMs) * speed
    return ms
  }

  /** Copy the last decision. Reading it cannot advance the sequence. */
  function inspect() {
    return {
      durationMs: ms,
      tempo: speed,
      gapMs: tempo.gapMs,
      reason: ms === null ? 'idle' as const : fallback ?? tempo.reason,
    }
  }

  return { duration, reset, inspect }
}
