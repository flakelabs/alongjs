import { createSubmenuTrip } from '../../dist/submenu.js'

// Example for a single open panel and plain DOM rows, including a portaled
// panel in the same document. Call the returned function before changing
// layout or closing the menu. Rebind with fresh bounds after repositioning.
export function bindSubmenu({ parent, panel, bounds, siblings, activate, isCurrent, delayMs = 100 }) {
  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  const rows = new Set(siblings)
  let origin, pointer, trip, candidate, lastX, lastY

  function dispose() {
    controller.abort()
    trip?.cancel()
  }

  function move(event) {
    if (event.pointerType !== 'mouse' || event.buttons ||
        (pointer !== undefined && event.pointerId !== pointer)) return dispose()
    const { clientX: x, clientY: y, target } = event
    lastX = x
    lastY = y
    if (panel.contains(target)) return dispose()
    if (parent.contains(target)) {
      trip?.cancel()
      trip = candidate = undefined
      pointer = event.pointerId
      origin = { x, y, t: performance.now() }
      return
    }
    const next = event.composedPath().find(node => rows.has(node))
    if (!origin && !next) return
    pointer ??= event.pointerId
    // Without an in-row sample, start on the panel edge to disable protection.
    trip ??= createSubmenuTrip(origin ?? { x: bounds.left, y, t: performance.now() }, bounds, delayMs)
    if (next !== candidate) {
      trip.clear()
      candidate = next
      if (next) trip.schedule(() => {
        dispose()
        if (parent.isConnected && panel.isConnected && next.isConnected &&
            next.contains(document.elementFromPoint(lastX, lastY)) && isCurrent(next)) activate(next)
      })
    }
    trip.move(x, y)
  }

  window.addEventListener('pointermove', move, options)
  for (const type of ['pointerdown', 'pointercancel', 'keydown', 'focusin', 'scroll',
    'resize', 'wheel', 'pagehide', 'visibilitychange', 'blur']) {
    window.addEventListener(type, dispose, type === 'blur' ? { signal: controller.signal } : options)
  }
  document.documentElement.addEventListener('pointerleave', dispose, { signal: controller.signal })
  return dispose
}
