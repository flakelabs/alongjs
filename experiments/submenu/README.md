# Crossing into a submenu

A submenu opens to the right of File. To reach an item near the bottom, the shortest pointer path may cross Edit and View. If those rows open immediately, they replace the very menu the person was reaching for. A long delay protects that trip but makes an intentional switch feel slow.

**Experimental API.** Give the pointer extra time while it makes progress toward the open panel. Use this only if you own the sibling hover timer. Stacking it on top of a component library's own logic can compound delays.

## One trip from the parent row

Run `npm run build` first. In this checkout the package exposes a separate entry point. No npm release is available.

```js
import { createSubmenuTrip } from 'alongjs/submenu'

// Take the last sample inside the parent with performance.now().
// Save the visible panel bounds after positioning, in viewport CSS pixels.
function beginVisit(lastSample, bounds, menu) {
  const trip = createSubmenuTrip(lastSample, bounds, 100)
  return {
    enterSibling(row) {
      trip.schedule(() => {
        if (menu.stillHoveringThisVisit(row)) menu.switchTo(row)
      })
    },
    leaveSibling: trip.clear,
    move(event) { trip.move(event.clientX, event.clientY) },
    dispose: trip.cancel,
  }
}
```

The menu methods stand for your application's checks and actions. See the [tested DOM example](bind.js) for a complete binding. It assumes one document, plain DOM rows and one visible panel. The host supplies the rows, cached geometry, a check that the menu and candidate are still eligible, and the action to take.

1. Pass `{ x, y, t }` from the parent and `{ left, right, top, bottom }` from the visible child. Use the same window's `performance.now()` for `t`. The third argument is your normal sibling delay in milliseconds. Invalid delays throw. Missing evidence or unusable geometry should leave the ordinary delay in place.
2. Call `schedule` once on entering a sibling. Each new call replaces the candidate and restarts the normal delay. Call `clear` in the gaps. Forward movement for the same unpressed mouse, including the first sample over a sibling. The [geometry](../../src/corridor.ts) mirrors left-opening panels. Horizontal overlap with the starting point disables extra time.
3. The [scheduler](../../src/submenu.ts) owns one timer. Once the normal delay has elapsed, a clear turn away can release a pending switch on the next timer task. Check the current visit, menu, target and eligibility again in the callback. A busy browser can deliver timers late. Only one callback can run per trip.
4. Call `cancel` on arrival, return to the parent, layout changes, scrolling, drag, pointer cancellation, other input, loss of focus, dismissal and teardown. It is safe to cancel twice. Start a fresh trip on the next departure. Leave keyboard operation, focus, clicks, touch and all menu semantics with the host. The helper never changes animation, captures input or installs listeners.

Use the host's ordinary behavior when the panel moves unpredictably or the app cannot reliably observe cancellation. Do not use the geometry to block clicks or infer what someone intended.

## Choosing a pause limit

Keep the usual sibling delay short. When people need more time to pause during a crossing, try a longer progress timeout separately.

```js
const trip = createSubmenuTrip(lastSample, bounds, 100, { pauseMs: 350 })
```

The optional fourth argument changes how long protection survives without forward progress. The default is 190 ms. A value of zero disables extra protection. Values outside 0 to 650 ms or nonfinite values throw. The normal delay still applies after a reversal. The absolute protection limit remains 650 ms, including time before the pause. A longer setting can slow an intentional diagonal switch. Test both directions of that tradeoff before adopting it.

## Controlled menu integration

Some libraries temporarily disable hit testing on nearby rows. The [controlled menu example](bridge.js) handles the case where the pointer stops before the row becomes available again. It checks the actual target at release and, if no trigger is visible, once more on the next frame after closing. A fresh movement or cancellation invalidates that check.

Use a separate coordinator for each group of siblings. The example expects a trigger with `data-slot="menu-sub-trigger"` and an `aria-controls` link to a panel in the same document. The React host in the [filter trial](t3-code.md) shared one coordinator through context. These are the relevant calls inside a controlled submenu component.

```js
// In the parent, create one instance per mounted menu and stop it on teardown.
const [bridge] = useState(() => createMenuBridge({ delay: 100, pauseMs: 350 }))
useLayoutEffect(() => () => bridge.stop(), [bridge])

// In each child, use the shared bridge and attach triggerRef to the row.
useLayoutEffect(() => bridge.register(triggerRef.current, setOpen), [bridge])
useLayoutEffect(() => {
  if (open) bridge.watch(triggerRef.current)
}, [bridge, open])

function onOpenChange(next, details) {
  if (bridge.defer(details.reason)) details.cancel()
  else setOpen(next)
}
```

This example assumes the host supports cancelable `trigger-hover` and `sibling-open` events. Call `stop()` on external dismissal, focus leaving the menu, repositioning or replacement. Rebind after layout settles. Resize observation alone cannot detect every position change. The coordinator only observes mouse travel while watching an open panel. It leaves the library responsible for keyboard input, touch, focus management and accessibility. It is an integration example outside the package.

## Trial values

| Parameter | Value | Why test it |
| --- | ---: | --- |
| Vertical slack and reversal tolerance | 6 CSS px | Tolerate a small correction |
| Progress checkpoint | 3 CSS px | Repeated stationary samples cannot keep a menu open |
| Maximum time without progress | 190 ms | Allow a short pause without making an aimed switch wait indefinitely |
| Total trip limit | 650 ms | Bound protection even if the pointer keeps creeping forward |

These are hypotheses. The total limit starts at the last sample inside the parent. The extra wait is bounded by both clocks. The host can still have its own minimum delay. A large diagonal detour, a long pause or irregular event delivery can lose protection. A diagonal switch can look like travel toward the panel and incur an extra wait.

**Only defer competing hover activation.** Keep hit testing, clicks, focus, Escape, keyboard navigation and touch behavior under host control. The geometry cannot identify a person's destination. It should never capture a pointer or make a sibling unclickable.

## Verification

Run `npm test` and `npm run test:browser` from the repository root. Tests cover direction, translation, progress, pauses, cancellation and synthetic reporting rates. The [comparison fixture](compare/) measures retention and dismissal separately. A method that never closes can look perfect on the first measure.

The [T3 Code component study](t3-code.md) checks whether a crossing ends with the intended filter selection.

## Prior work and limits

Reviewed 15 December 2026.

- [Tanvir, Bunt, Cockburn and Irani, Improving cascading menu selections with adaptive activation areas](https://hci.cs.umanitoba.ca/assets/publication_files/2011-journal-erum-menu.pdf), sections 10.1–10.3. Their findings motivate a local triangle and a test for unwanted retention. Their activation areas and participant tasks differ from this timer-only proposal.
- [Faster cascading menu selections with enlarged activation areas](https://graphicsinterface.org/proceedings/gi2006/gi2006-9/) describes the tradeoff between steering tolerance and posting delays. It does not establish a universal delay.
- [jQuery menu-aim](https://github.com/kamens/jQuery-menu-aim/blob/master/jquery.menu-aim.js) compares slopes and delays activation. [Radix Menu](https://github.com/radix-ui/primitives/blob/main/packages/react/menu/src/menu.tsx) considers pointer direction and a grace region. [Floating UI](https://floating-ui.com/docs/usehover#safepolygon) offers a safe polygon with optional intent checks. Geometry and direction have substantial prior art. Our question concerns progress and expiry. A simplified triangle control cannot establish superiority to these libraries.
- [VS Code menu scheduling](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/base/browser/ui/menu/menu.ts#L951-L966) separates opening and closing. Keep the close timer independent when comparing sibling delays.
- [WAI-ARIA menu and menubar patterns](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) describe keyboard operation. [WCAG hover and focus guidance](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) informs dismissal and movement into additional content. A geometry test cannot verify accessibility.
