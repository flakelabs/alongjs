# What should Along.js measure?

**Engineering decision, 14 December 2026.** Measure intervals between accepted actions in a single task. Keep adaptation optional and limited to decorative motion. Whether this improves work is still a [research question](research.md).

## What counts as evidence?

| Observation | What the app knows | Current policy |
| --- | --- | --- |
| Next issue, next issue, next issue | Three accepted commands in one task | Compare two intervals |
| Hold a shortcut key | The key event can carry a repeat flag | Reset to the normal duration on explicit repeat |
| Move toward a button, wheel or drag | There may be many events without an accepted command | Leave out of tempo |
| Undo, pause or click several times | Either exploration, error recovery or intentional work could fit | Never label frustration, confidence or expertise |
| Switch projects or move to a different task | The host knows when the context changes | Reset or use another instance |

A single click handler on a native button can cover keyboard, touch and mouse activation. Counting both a pointer event and its resulting click risks double counting. A canvas editor should call the same API at its command boundary. Never feed raw movement, text or every render into the engine.

**Why no numeric confidence score?** We can verify that two gaps are short. We have no ground truth for the probability that a person wants shorter motion. A reason such as `collecting` or `delayed` tells a developer exactly what blocked adaptation. It cannot tell them what someone intended.

## Reproduce the failures

Run `npm test`. These are deterministic simulations with a 180 ms baseline and a 90 ms minimum. The earlier implementation is [454ab65](https://github.com/flakelabs/alongjs/tree/454ab65). No participant data was used.

| Synthetic input | Earlier behavior | Current behavior |
| --- | --- | --- |
| Seven reports every 10 ms | The seventh report reached 90 ms because each cluster eventually counted as another gap | All stay at 180 ms |
| Actions at 0, 100, 200 ms followed by five 500 ms gaps | About 151 ms at 2700 ms because each new gap multiplied the remaining tempo | Back to 180 ms at 2700 ms |
| Actions at 0, 500, 1000 ms handled at 800, 900, 1000 ms | Handler timing alone produced 90 ms on the third action | Passing the event gives 180 ms. The first event is stale and the next two are 500 ms apart |
| Three deliberate commands and three failed attempts at the same times | Indistinguishable | Still indistinguishable. Only the host can exclude failed attempts |

[Core tests](../tests/tempo.test.mjs) cover noise, boundaries and clock shifts. [API tests](../tests/decisions.test.mjs) compare both clocks, resets, motion preferences and data access. Browser automation can establish API behavior in specific engines. It cannot establish preferences or physical-device accuracy.

## Sensitivity to delivery time

In the [first guard](https://github.com/flakelabs/alongjs/blob/cb3c1f9/src/index.ts), an event over 100 ms old erased the sequence. Simulate 20 actions spaced 150 ms apart, with the third action and every fourth one thereafter delivered 101 ms late. The app still receives them in order. The old guard jumped between 90 and 180 ms. The revised rule stays at 90 ms after the first two actions.

The new guard uses the same experimental 150–500 ms interval as cadence scoring. At 325 ms of delay a full burst can shorten a 180 ms duration to 135 ms at most. At 500 ms the decision returns to 180 ms and resets. The API tests sweep all 501 integer delays from 0 through 500 ms on the third action. The change between adjacent delays stays below 0.26 ms for these duration bounds. This checks one decision. A reset can still affect later actions.

Separately, the tests simulate a clock rounded down to 100 ms, with 100 different starting offsets. For a 150 ms rhythm the reported gaps alternate between 100 and 200 ms. The weaker gap wins, resulting in 103 ms rounded instead of 90 ms. This is a limitation of the available evidence. Do not attempt to bypass browser privacy settings to recover missing precision.

## What could invalidate this approach?

The time of event creation can differ from physical input time. A busy app can discard useful signals. A device with coarse timing can merge distinct actions. The fallback may then make optional animation longer at a moment when the app already feels slow.

There is no evidence yet that the same thresholds are ideal for both delivery lag and human pace. Compare the guard against fixed timing and event timing without an age check. Test on physical touch, keyboard, mouse and assistive input. If the fallback disrupts more tasks than it protects, revise it. Never change focus, command execution, hit targets or reading time to compensate.

## Sources and limits

Reviewed 14 December 2026.

- [Cockburn et al., sections 7.4–8](https://www.alixgoguey.fr/publications/2024ijhcsa.pdf). Folder expansion preferences differed by user pace, and system timing influenced user behavior. This supports testing a fixed baseline. It does not validate per-action animation changes.
- [Bogon et al., Cognitive Integration of Delays](https://epub.uni-regensburg.de/77014/1/3706598.3713475.pdf), abstract and study design. Repeated response delays changed behavior during pointing tasks. Avoid treating app-constrained timing as an independent measure of the person. Their task differs from browsing issues.
- [W3C Event Timing, processingStart](https://www.w3.org/TR/event-timing/) and [web.dev on input delay](https://web.dev/articles/optimize-input-delay). Event creation and callback processing are separate. We use event age as a guard. It includes any work before the call and is not a measurement of rendering latency.
- [MDN on event timestamps](https://developer.mozilla.org/en-US/docs/Web/API/Event/timeStamp#reduced_time_precision) and [High Resolution Time, time origins](https://www.w3.org/TR/hr-time-3/). Clock precision and origin constrain comparisons. Use events from the same window.
- [MDN on click activation](https://developer.mozilla.org/en-US/docs/Web/API/Element/click_event) and [keyboard repeat](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/repeat). A click can come from several devices. Only use a repeat flag when the caller has one.
- [W3C Pointer Events, coalesced events](https://www.w3.org/TR/pointerevents3/#coalesced-events). A browser may combine motion updates. Counting reports would conflate hardware and scheduling with work pace.
- [W3C on interaction animation](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html). The library takes the conservative option of zero optional motion when permission to animate is unclear. The app must handle changes to active animations.

## Inspector design

The [issue navigator](../examples/issues/) shows the last decision beside the action that caused it. The number is the duration requested by the app. A screenshot or reading of that number cannot tell us whether frames arrived on time.

Two documentation references reviewed on 14 December 2026 shaped the display. [Firefox Profiler’s marker guide](https://firefox-source-docs.mozilla.org/tools/profiler/markers-guide.html) describes pairing numeric fields with explanatory labels. A full profiler keeps a timeline. Here a single observation and its explanation are enough. [Observable Plot’s tick reference](https://observablehq.com/plot/marks/tick) describes placing a reference mark on a quantitative scale. The inspector uses a single midpoint at 90 ms with a labeled scale that stays fixed across actions. Neither tool ships with Along.js.
