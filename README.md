# Along.js

**Adaptive timing for web apps.** Along.js is a small JavaScript library that shortens optional transitions during a burst of related actions and returns to your usual timing after a pause.

[![Checks](https://github.com/flakelabs/alongjs/actions/workflows/checks.yml/badge.svg)](https://github.com/flakelabs/alongjs/actions/workflows/checks.yml)
[![License MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

[Try it locally](#try-it-locally) · [How timing works](docs/timing.md) · [Research plan](docs/research.md) · [Contribute](CONTRIBUTING.md)

The separate [submenu helper](experiments/submenu/) gives a pointer time to cross neighboring rows on its way to an open panel. See the [comparison with Radix and Floating UI](experiments/submenu/compare/).

## What changes?

Imagine stepping through issues in a tracker. A short highlight helps you see the first change. As you work through a batch, you may already be on the next issue before the highlight finishes.

Along.js gives your app a duration in milliseconds. Your app updates the selection immediately and uses that duration for the highlight. Here is one simulated sequence with a 180 ms starting duration and a 90 ms minimum.

| Action | Time since previous action | Fixed | Along.js |
| --- | ---: | ---: | ---: |
| Open an issue | — | 180 ms | 180 ms |
| Next issue | 100 ms | 180 ms | 180 ms |
| Next issue | 100 ms | 180 ms | 90 ms |
| Resume after a short pause | 1,250 ms | 180 ms | 135 ms |
| Resume after a longer pause | 2,500 ms | 180 ms | 180 ms |

One quick pair could be a double click. It takes two short gaps in a row to shorten the animation.

**Experimental.** We have tested the timing rule. Whether it helps people work better than a carefully chosen fixed duration is an [open question](docs/research.md). There is no npm release yet.

## Try it locally

Use Node.js 24 or 26 with npm. The last command uses Python 3 to serve the example on your computer. You can also use an existing local static server at the repository root.

```sh
git clone https://github.com/flakelabs/alongjs.git
cd alongjs
npm ci
npm test
python -m http.server 8000 --bind 127.0.0.1
```

Open the [Along.js Inspector](http://127.0.0.1:8000/examples/issues/). Activate **Next issue** three times quickly, wait three seconds and try again. The inspector shows the gap, tempo and reason for the last decision. Try **Reset timing** to start fresh without changing the selected issue.

Compare with **Use a fixed duration**. With reduced motion enabled, both modes return zero. This small example demonstrates the rule. It cannot tell us whether shorter highlights make real issue triage easier.

## Use it in a browser

This example imports the local build from the repository root. Create one instance per task and call `duration()` once when the app accepts an action.

```js
import { createAlong } from './dist/index.js'

const timing = createAlong({ normalMs: 180, fastMs: 90 })
let highlight

function showIssue(heading, title, event) {
  heading.textContent = title
  highlight?.cancel()

  const ms = timing.duration(event)
  if (ms > 0) {
    highlight = heading.animate(
      [{ opacity: 0.8 }, { opacity: 1 }],
      { duration: ms, easing: 'ease-out' },
    )
  }
}
```

Pass the original event from this window to avoid measuring delayed handlers as fast input. With no event, `duration()` uses the time the app accepts the command. Use `timing.inspect()` to read the [last decision](docs/timing.md#inspect-a-decision) without sampling again. Call `timing.reset()` when the task changes. The [complete example](examples/issues/issues.js) also cancels active motion when the user changes their motion preference.

- **App control.** You decide which actions belong together. Keep rendering, focus, pointer targets and command execution independent of the duration.
- **Reduced motion.** Each call returns zero if the browser requests reduced motion or cannot confirm that optional motion is welcome.
- **Local state.** Each instance keeps a fixed amount of timing state. No input listeners, telemetry, background timers or runtime dependencies.

## Find your way around

| Start here | What you’ll find |
| --- | --- |
| [Browser API](src/index.ts) | Options, motion preferences and duration bounds |
| [Timing rule](src/tempo.ts) | The calculation, independent of browser APIs |
| [Signal review](docs/signals.md) | What input timing can tell us, failure cases and reproducible checks |
| [Tests](tests/) | Replayable action sequences and browser integration checks |
| [Issue navigator](examples/issues/) | A working comparison against a fixed duration |
| [Research](docs/research.md) | Prior work, limitations and the proposed study |
| [Hover experiment](experiments/hover/) | Can a short wait prevent unwanted previews? Research only, outside the package |
| [Submenu experiment](experiments/submenu/) | Opt-in `alongjs/submenu` entry point and browser integration |

Created by [wolfie2007](https://github.com/wolfie2007) at [Flake Labs](https://github.com/flakelabs). [MIT license](LICENSE) · [Report a bug](https://github.com/flakelabs/alongjs/issues/new/choose) · [Security](SECURITY.md)
