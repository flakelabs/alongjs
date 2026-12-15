# Reaching a filter option in T3 Code

The pointer starts on State and heads toward All in the open panel. It crosses Involvement along the way. In this component test, Along preserved more of those selections than the original hover behavior. A deliberate diagonal move to Involvement was still unreliable. **Keep the integration experimental.**

## Scope

Tested on Windows on 15 December 2026 with Playwright 1.66.0, Along.js at fa61f91 and Base UI 1.9.0. The local harness extracted the [issue filter](https://github.com/pingdotgg/t3code/blob/4d12415794c4b6f6ae32a65bd3d21ea136c8eb80/apps/web/src/components/issue/IssueListFilterPickers.tsx), [radio submenus](https://github.com/pingdotgg/t3code/blob/4d12415794c4b6f6ae32a65bd3d21ea136c8eb80/apps/web/src/components/pullRequest/PullRequestListFilters.tsx) and [menu components](https://github.com/pingdotgg/t3code/blob/4d12415794c4b6f6ae32a65bd3d21ea136c8eb80/apps/web/src/components/ui/menu.tsx) from one T3 Code revision. It used synthetic options, simplified translation and styling helpers, empty project data and inactive label and assignee panels. The full application and backend were outside the test. The harness stays local.

The baseline used the original submenu component. A prototype controlled wrapper deferred hover and sibling-open requests through the [packaged helper](../../src/submenu.ts) with a 100 ms base. Handling hover alone lost the panel when a sibling opened. The wrapper read panel bounds on departure and tracked one active trip globally. It needs instance isolation, cached geometry and lifecycle cleanup before use in an app. Results include the wrapper and Base UI behavior together.

## What counted

At 1050 by 650 CSS pixels, start 24 pixels into State at mid-height after its panel opens. Move in 12 steps to 20 pixels inside All at mid-height. Try 165 and 490 ms trips, then 440 ms trips with a 120 or 275 ms pause after step four. After 100 ms click the destination and require the State callback to receive All.

For switches, move down 28 pixels. Try a vertical move over 80 ms, an 88-pixel rightward drift over 160 ms and a 240 ms reversal ending 25 pixels right of the start. Check after another 450 ms that Involvement expanded and State collapsed. Measure opening from pointer exit to the first observed open attribute.

## Results

Each cell counts successful scripted attempts. Repeating the same paths across engines does not estimate a user's chance of success.

| Run | Original selections | Along selections | Original switches | Along switches |
| --- | ---: | ---: | ---: | ---: |
| Controlled clock, three engines | 3/12 | 9/12 | 7/9 | 7/9 |
| Wall clock, concurrent browser runs | 3/24 | 12/24 | 16/18 | 16/18 |
| Wall clock, Chromium alone with paced input | 2/8 | 6/8 | 4/6 | 4/6 |

Chromium, Firefox and WebKit each ran one controlled pass and two wall-clock passes with order reversed. Concurrent runs waited between steps, so automation overhead extended trips. Isolated Chromium targeted absolute step deadlines. Its two passes still took 202 to 212 ms for the nominal 165 ms crossing. The wall-clock runs varied substantially. They cannot isolate the cause of a miss.

In controlled Firefox the drift took 370 ms with Along versus 220 ms originally. In controlled Chromium and WebKit both versions missed that switch. Escape, click and keyboard reopening met the expected menu state in all controlled checks. A separate wall-clock sequence pressing Right then Down during pointer travel did not consistently open Involvement. That sequence does not establish the correct focus destination. Full keyboard and assistive technology behavior remains unverified.

## Would a simple delay work?

A separate controlled Chromium run substituted a fixed timer in the same wrapper. Each condition ran four crossings and three switches. All missed the drift.

| Timer | Successful selections | Vertical switch | Reversal |
| --- | ---: | ---: | ---: |
| 100 ms | 1/4 | 113 ms | 200 ms |
| 250 ms | 3/4 | 263 ms | 350 ms |
| 400 ms | 4/4 | 413 ms | 500 ms |
| Along | 3/4 | 113 ms | 200 ms |

The 400 ms timer was the only one to preserve the 275 ms pause. Along matched the 250 ms timer on selections while releasing the two successful switches sooner. The small path set leaves the best default open.

The adapter's measured synchronous movement work averaged approximately 0.05 to 0.09 ms per sample across the concurrent runs. This includes early returns and excludes delayed callbacks, rendering and most Base UI work. Timer precision limits the estimate. No frame-rate or user benefit claim follows from it.

## Follow-up on 15 December 2026

A pointer trace exposed a missed transition. During the diagonal move, the event target temporarily had no sibling trigger in its ancestor chain. Once State closed, Involvement was under the stationary pointer. Waiting for another hover event could leave both panels closed.

The [revised coordinator](bridge.js) watches one menu group, caches panel bounds after opening and checks the target at release. When no trigger is available, it checks once more after closing. The separate pause option lets the host allow longer pauses without delaying clear reversals.

We repeated the controlled paths above and added two crossings (575 ms continuous and 390 ms with a 155 ms pause) and two switches (39 pixels right in 205 ms and 135 pixels right in 260 ms). All three engines ran the same 14 cases once per condition. The original component ran in the preceding comparison batch. Each row below pools the three engines.

| Condition | Selections | Switches | Escape, click and keyboard reopening |
| --- | ---: | ---: | ---: |
| Original | 3/18 | 12/15 | 9/9 |
| Revised, 190 ms pause | 15/18 | 15/15 | 9/9 |
| Revised, 350 ms pause | 18/18 | 15/15 | 9/9 |

The base delay was 100 ms in both revised conditions. With a 350 ms pause limit the vertical switch took 113 ms and the reversal took 100 ms in each engine. A separate 400 ms base-delay trial also preserved the long pause but took 413 to 490 ms on the vertical switch. Extra patience has a cost. On the 39-pixel diagonal the original took 134 ms, while the 350 ms option took 452 to 552 ms.

A single additional Chromium pass used real timers, paced input and 4x CPU throttling. The original completed one of four selections and two of three switches. The revised 350 ms setting completed all seven. Drift took 696 ms from exit to observed opening. The protection limit bounds the scheduler's decision, not browser or component latency. This small stress check cannot establish tail latency.

These are component results with scripted input. The local T3 fixture is separate from the [public browser regressions](../../tests/submenu-browser.mjs), which simulate blocked hit testing and verify cancellation, disabled rows and overlays. The wrapper is still experimental. Before rolling it out, test real pointer use, keyboard focus, nested menus and repositioning in the complete application.
