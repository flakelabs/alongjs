# Crossing into a submenu

A submenu opens to the right of File. To reach an item near the bottom, the shortest pointer path may cross Edit and View. If those rows open immediately, they replace the very menu the person was reaching for. A long delay protects that trip but makes an intentional switch feel slow.

**Experiment.** Can the app keep a short sibling delay and extend it only while the pointer makes progress toward the open panel? The [geometry](corridor.mjs) is independent of the package API. No dependencies, event listeners or timers are added to the runtime.

## One trip, one decision at a time

1. When a mouse exits the open parent row, take its last point in the row and the visible child panel bounds. Use viewport CSS pixels for both. Pass `{ x, y, t }` with a monotonic millisecond timestamp and a rectangle with `left`, `right`, `top` and `bottom` to `createCorridor`.
2. Forward each mouse position to `move`. The two lines from the origin to the top and bottom of the nearest panel edge define the travel area. The horizontal direction reverses for left-opening menus. A panel overlapping the origin horizontally disables protection.
3. Let the application own its usual sibling timer. At that deadline check whether the pointer still owns the same candidate and the original panel remains open. Call `holdMs(now)`. Zero lets the application proceed. A positive value suggests how long to wait before checking again.
4. Call `cancel()` on arrival, return to the parent, scroll, layout changes, dismissal, pointer cancellation, drag, keyboard use, window blur or teardown. Cancel the host timer as well. Never replay a stale visit. Use a fresh trip after returning to the parent.

A timer can run late. A fresh check must confirm the same row, panel, pointer and visit. A sibling change cancels its old opening timer while the same trip can continue across several rows. Cache geometry outside the movement handler and invalidate it when the panel moves. If the host cannot keep it current, use native behavior.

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

Run `node --test tests/submenu.test.mjs` from the repository root. Tests cover direction, translation, progress, pauses, cancellation and synthetic reporting rates. Compare the same trajectories with native behavior, a short fixed wait and a triangle with a fixed lifetime. Measure successful crossings and time to switch separately. A method that never closes can look perfect on the first measure.

## Prior work and limits

Reviewed 15 December 2026.

- [Tanvir, Bunt, Cockburn and Irani, Improving cascading menu selections with adaptive activation areas](https://hci.cs.umanitoba.ca/assets/publication_files/2011-journal-erum-menu.pdf), sections 10.1–10.3. Their findings motivate a local triangle and a test for unwanted retention. Their activation areas and participant tasks differ from this timer-only proposal.
- [Faster cascading menu selections with enlarged activation areas](https://graphicsinterface.org/proceedings/gi2006/gi2006-9/) describes the tradeoff between steering tolerance and posting delays. It does not establish a universal delay.
- [jQuery menu-aim](https://github.com/kamens/jQuery-menu-aim/blob/master/jquery.menu-aim.js) compares slopes and delays activation. [Radix Menu](https://github.com/radix-ui/primitives/blob/main/packages/react/menu/src/menu.tsx) considers pointer direction and a grace region. [Floating UI](https://floating-ui.com/docs/usehover#safepolygon) offers a safe polygon with optional intent checks. Geometry and direction have substantial prior art. Our question concerns progress and expiry. A simplified triangle control cannot establish superiority to these libraries.
- [VS Code menu scheduling](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/base/browser/ui/menu/menu.ts#L951-L966) separates opening and closing. Keep the close timer independent when comparing sibling delays.
- [WAI-ARIA menu and menubar patterns](https://www.w3.org/WAI/ARIA/apg/patterns/menubar/) describe keyboard operation. [WCAG hover and focus guidance](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) informs dismissal and movement into additional content. A geometry test cannot verify accessibility.
