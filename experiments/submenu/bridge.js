import { createSubmenuTrip } from '../../dist/submenu.js'

// One coordinator per menu. Register only sibling triggers in the same document.
export function createMenuBridge({ delay = 100, pauseMs } = {}) {
  const rows = new Map()
  let visit

  function stop() {
    visit?.abort()
    visit = undefined
  }

  function watch(parent, initial) {
    stop()
    const controller = new AbortController()
    const { signal } = controller
    const doc = parent.ownerDocument
    const win = doc.defaultView
    let panel, bounds, trip, candidate, frame, pointer, x, y, observer
    let origin = initial
    const active = { abort: () => controller.abort(), holding: false }
    visit = active
    if (!rows.has(parent)) return stop()
    signal.addEventListener('abort', () => {
      trip?.cancel()
      observer?.disconnect()
      win.cancelAnimationFrame(frame)
    })

    function measure() {
      const id = parent.getAttribute('aria-controls')
      panel = id && doc.getElementById(id)
      if (!panel?.isConnected) return stop()
      bounds = panel.getBoundingClientRect()
      observer = new win.ResizeObserver(() => {
        const box = panel.getBoundingClientRect()
        if (box.width !== bounds.width || box.height !== bounds.height ||
            box.left !== bounds.left || box.top !== bounds.top) stop()
      })
      observer.observe(panel)
    }
    frame = win.requestAnimationFrame(measure)

    function release() {
      if (!active.holding) return
      active.holding = false
      if (!parent.isConnected || !panel.isConnected) return stop()
      const hit = () => doc.elementFromPoint(x, y)
      const open = row => {
        stop()
        if (row && row !== parent && row.isConnected && rows.has(row) &&
            !row.matches('[data-disabled],[aria-disabled="true"],:disabled')) rows.get(row)(true)
      }
      const target = hit()
      const row = target?.closest('[data-slot="menu-sub-trigger"]')
      if (row === parent || panel.contains(target)) return stop()
      // A new input must invalidate the pending hit test even within one frame.
      win.removeEventListener('pointermove', move, true)
      win.addEventListener('pointermove', stop, { capture: true, signal })
      rows.get(parent)?.(false)
      if (signal.aborted) return
      if (row) return open(row)
      // Base UI may block sibling hit testing until the old panel unmounts.
      frame = win.requestAnimationFrame(() => open(hit()?.closest('[data-slot="menu-sub-trigger"]')))
    }

    function move(e) {
      if (e.pointerType !== 'mouse' || e.buttons || (pointer != null && pointer !== e.pointerId)) return stop()
      if (!bounds) return
      pointer = e.pointerId
      x = e.clientX
      y = e.clientY
      if (panel.contains(e.target)) {
        trip?.cancel()
        trip = origin = undefined
        active.holding = false
        return
      }
      if (parent.contains(e.target)) {
        trip?.cancel()
        trip = undefined
        active.holding = false
        origin = { x, y, t: performance.now() }
        return
      }
      if (!origin) return
      const next = e.target.closest('[data-slot="menu-sub-trigger"]')
      if (!trip || candidate !== next) {
        trip ??= createSubmenuTrip(origin, bounds, delay, { pauseMs })
        candidate = next
        active.holding = true
        trip.schedule(release)
      }
      trip.move(x, y)
    }
    win.addEventListener('pointermove', move, { capture: true, signal })
    for (const type of ['pointerdown','keydown','pointercancel','scroll','resize','wheel','visibilitychange','pagehide']) {
      win.addEventListener(type, stop, { capture: true, signal })
    }
    win.addEventListener('blur', stop, { signal })
    doc.documentElement.addEventListener('pointerleave', stop, { signal })
  }

  return {
    register(row, setOpen) {
      rows.set(row, setOpen)
      return () => {
        rows.delete(row)
        stop()
      }
    },
    watch,
    defer(reason) {
      return visit?.holding && (reason === 'trigger-hover' || reason === 'sibling-open')
    },
    stop,
  }
}
