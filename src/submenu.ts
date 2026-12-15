import { createCorridor, type Bounds, type Sample } from './corridor.js'

export type { Bounds, Sample }

/**
 * One mouse trip from a parent row to an open panel. Use performance.now()
 * for the last in-row sample. Cache the visible panel bounds before travel.
 * The host owns pointer identity, hit testing, focus and cancellation.
 */
export function createSubmenuTrip(
  origin: Sample,
  panel: Bounds,
  delayMs: number,
  options: {
    /** Maximum gap between progress samples, in ms. Defaults to 190. */
    pauseMs?: number
  } = {},
) {
  if (!Number.isFinite(delayMs) || delayMs < 0 || delayMs > 2_147_483_647) {
    throw new RangeError('Expected a nonnegative browser timer delay in milliseconds')
  }
  const corridor = createCorridor(origin, panel, options.pauseMs)
  let finished = false
  let releasing = false
  let timer: number | undefined
  let pending: { due: number; activate: () => void } | undefined

  /** Leave a sibling without ending travel across the other rows. */
  function clear() {
    clearTimeout(timer)
    timer = undefined
    pending = undefined
    releasing = false
  }

  /** End the visit permanently, including any pending activation. */
  function cancel() {
    finished = true
    clear()
    corridor.cancel()
  }

  function check() {
    if (!pending) return
    const now = performance.now()
    const wait = now < pending.due ? pending.due - now : corridor.holdMs(now)
    if (wait > 0) {
      timer = setTimeout(check, Math.ceil(wait))
      return
    }
    const { activate } = pending
    cancel()
    activate()
  }

  /** Call once on entering a new sibling. Revalidate the visit in activate. */
  function schedule(activate: () => void) {
    if (finished) return
    clear()
    pending = { due: performance.now() + delayMs, activate }
    timer = setTimeout(check, Math.ceil(delayMs))
  }

  /** Forward mouse movement in viewport CSS pixels, including in gaps. */
  function move(x: number, y: number) {
    if (finished) return
    const t = performance.now()
    corridor.move({ x, y, t })
    // Release a deferred switch on reversal without postponing the timer
    // on every forward sample. Allow boundary handlers to cancel first.
    if (pending && !releasing && t >= pending.due && corridor.holdMs(t) === 0) {
      releasing = true
      clearTimeout(timer)
      timer = setTimeout(check, 0)
    }
  }

  return { move, schedule, clear, cancel }
}
