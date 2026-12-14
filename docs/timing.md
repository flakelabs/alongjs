# How a duration is chosen

Call `duration()` once per accepted action in the same task. It records the current time, so calling it during rendering would feed unrelated work into the calculation. Keep separate instances for unrelated actions. Call `reset()` when switching contexts.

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

- Ignore gaps below 30 ms as possible duplicate reports. Keep the previous duration.
- Score a gap of 150 ms or less as 1 and a gap of 500 ms or more as 0. Interpolate linearly in between. Take the lower of the last two scores.
- Multiply the previous tempo by the fraction of 2500 ms left after the gap, clamped at zero. Use the higher of that result and the new score. This lets the next action shorten a transition quickly while easing back after pauses.
- Interpolate from the normal duration to the minimum using that tempo. No timer runs between calls.

A single accidental burst of three clicks can still trigger the fast duration. Slow rendering can also distort the gaps because the clock is sampled when the app accepts each action. This rule measures recent cadence only.

The browser wrapper returns zero and clears the history when the user requests reduced motion or the browser cannot confirm a motion preference. It checks at each action. The host owns any animation already playing and must stop it if the preference changes. The library never delays a command or changes what receives input.
