// Local to one trip from an open parent row to its visible child.
// Use CSS pixels and a single monotonic millisecond clock.
const slack = 6
const progressStep = 3
const lifetime = 650

export type Sample = { x: number; y: number; t: number }
export type Bounds = { left: number; right: number; top: number; bottom: number }

export function createCorridor(origin: Sample, child: Bounds, rest = 190) {
  if (!Number.isFinite(rest) || rest < 0 || rest > lifetime) {
    throw new RangeError('Expected pauseMs between 0 and 650 milliseconds')
  }
  const { x, y, t } = origin
  const { left, right, top, bottom } = child
  const sign = x < left ? 1 : x > right ? -1 : 0
  const width = sign === 1 ? left - x : x - right
  let active = [x, y, t, left, right, top, bottom].every(Number.isFinite) &&
    t >= 0 && left < right && top < bottom && sign !== 0
  let last = t
  let furthest = 0
  let checkpoint = 0
  let progressed = t

  function cancel() {
    active = false
  }

  function move(point: Sample) {
    if (!active) return
    const { x: px, y: py, t: now } = point
    if (![px, py, now].every(Number.isFinite) || now < last ||
        now - t >= lifetime || now - progressed >= rest) return cancel()
    last = now

    // Mirror left-opening menus. Arrival, overshoot and a clear reversal end
    // protection. The actual menu still owns pointer targeting and focus.
    const dx = (px - x) * sign
    if (dx >= width || dx < furthest - slack || dx < 0) return cancel()
    const ratio = dx / width
    if (py < y + ratio * (top - y) - slack ||
        py > y + ratio * (bottom - y) + slack) return cancel()

    furthest = Math.max(furthest, dx)
    if (dx - checkpoint >= progressStep) {
      checkpoint = dx
      progressed = now
    }
  }

  // Ask only when a sibling's normal opening timer fires. Return the extra
  // wait until the next check, never a command to open or close a menu.
  function holdMs(now: number) {
    if (!active || !Number.isFinite(now) || now < last) {
      cancel()
      return 0
    }
    last = now
    const leftMs = Math.min(t + lifetime, progressed + rest) - now
    if (leftMs <= 0 || checkpoint === 0) {
      cancel()
      return 0
    }
    return leftMs
  }

  return { move, holdMs, cancel }
}
