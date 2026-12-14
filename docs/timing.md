# How a duration is chosen

Call `duration(event)` once per accepted action in the same task. Pass the original DOM event from the current window. With no event, `duration()` measures the time the app handled the action. A busy thread can distort those gaps. Use one clock consistently. Switching between the two starts a fresh sequence.

Keep separate instances for unrelated tasks. Call `reset()` when a task changes, the page is hidden or a user preference changes. Never sample during rendering or pass an input stream such as pointer moves. The library cannot decide which events represent completed actions.

## Walk through a burst

With a normal duration of 180 ms and a minimum of 90 ms, these simulated actions produce the following results. The times are relative to the first action.

| Action time | Gap | Duration | Reason |
| ---: | ---: | ---: | --- |
| 0 ms | — | 180 ms | First action |
| 100 ms | 100 ms | 180 ms | One short gap could be a double click |
| 200 ms | 100 ms | 90 ms | Two short gaps |
| 1450 ms | 1250 ms | 135 ms | Half of the previous acceleration remains |
| 3950 ms | 2500 ms | 180 ms | Back to the starting duration |

## Current rule

The numbers below are experimental choices. The [study proposal](research.md) describes how to challenge them.

- Treat adjacent reports less than 30 ms apart as possible duplicates. They age existing evidence without contributing new evidence. Measure the next usable gap from the last accepted sample.
- Score a gap of 150 ms or less as 1 and a gap of 500 ms or more as 0. Interpolate linearly in between. Take the lower of the last two scores.
- Subtract elapsed milliseconds divided by 2500 from the previous tempo, down to zero. Keep the larger of the remaining tempo and the new evidence. Without new evidence, a full burst expires after 2500 ms and a half-strength burst after 1250 ms.
- For event input, also score the time from event creation to this call. Up to 150 ms, use the observed tempo. From 150 to 500 ms, the maximum allowed tempo falls linearly to zero. This caps the current decision without rewriting the original gaps. At 500 ms or more, discard the event and reset.
- Interpolate from the normal duration to the minimum using the resulting tempo. No timer runs between calls.

## Inspect a decision

`inspect()` returns a copy of the last decision. Reading it does not record input or advance time. After a pause the last decision stays visible until the next action or reset.

| Reason | Meaning |
| --- | --- |
| `idle` | No decision yet, or the caller reset the task |
| `first`, `collecting`, `steady` | Starting a sequence, waiting for another short gap, or using the usual duration |
| `burst`, `decaying` | Two short gaps support the current tempo, or earlier evidence still dominates |
| `duplicate` | Adjacent reports were too close to count separately |
| `delayed` | Age limited the speedup, or the event was at least 500 ms old and cleared the sequence |
| `repeat`, `invalid` | Explicit key repeat or unusable timestamp. Clear evidence and use normal timing |
| `reduced-motion`, `unavailable` | The motion query did not match or could not run. Clear evidence and return zero |

`durationMs` is null until the first decision. `tempo` is a value between zero and one used for interpolation. `gapMs` reports the interval under consideration, or null if there was no comparison. For duplicate reports this is the gap to the preceding report.

Only `timeStamp` and the optional `repeat` flag are read. Use the same window as the library. Timestamps from another clock can look plausible and cannot always be detected. A click does not reliably indicate a held key. Pass the original keyboard event for app shortcuts or omit repeated commands from the sequence. Three rapid mistakes can look identical to three intended actions. See the [signal review](signals.md).

The browser wrapper returns zero and clears the history when the user requests reduced motion or the browser cannot confirm a motion preference. It checks at each action. The host owns any animation already playing and must stop it if the preference changes. The library never delays a command or changes what receives input.
