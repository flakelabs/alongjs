// Research only. The host owns the candidate, its deadline and cancellation.
// Coordinates are CSS pixels. Use one monotonic millisecond clock throughout.
export function createApproach() {
  let last
  let heading
  let distance = 0
  let segments = 0

  function reset() {
    last = heading = undefined
    distance = segments = 0
  }

  function move({ clientX: x, clientY: y, timeStamp: t, pointerType, buttons }) {
    if (pointerType !== 'mouse' || buttons !== 0 ||
        ![x, y, t].every(Number.isFinite) || t < 0) {
      reset()
      return
    }
    const dt = last ? t - last.t : 0
    if (!last || dt < 0 || dt > 100) {
      reset()
      last = { x, y, t }
      return
    }
    if (dt === 0) return

    const dx = x - last.x
    const dy = y - last.y
    const step = Math.hypot(dx, dy)
    // Combine tiny high-rate steps before estimating velocity.
    if (step < 1) return
    if (step / dt < 0.55) {
      reset()
      last = { x, y, t }
      return
    }

    // Compare each step to the original heading of this straight run.
    if (!heading || (dx * heading.x + dy * heading.y) / step < 0.85) {
      heading = { x: dx / step, y: dy / step }
      distance = segments = 0
    }
    segments++
    distance += step
    last = { x, y, t }
  }

  // Ask once at the native reveal deadline. No timer runs in this module.
  function holdMs(now) {
    if (!last || !Number.isFinite(now) || now < last.t ||
        segments < 2 || distance < 24) return 0
    return Math.max(0, Math.min(150, last.t + 450 - now))
  }

  return { move, holdMs, reset }
}
