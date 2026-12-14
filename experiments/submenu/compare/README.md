# Can the pointer reach the open panel?

The short pause was the interesting case. In this fixture Along kept File open when the pointer paused for 115 ms over Edit. Floating UI with its default intent check dismissed it. On a deliberate drift toward Edit, Floating UI dismissed File much sooner. A longer pause of 265 ms defeated Along too.

## Reproduce

From the repository root, run the following commands with Node.js 24 or 26. Only this private fixture needs React, the menu libraries and esbuild. Its lockfile pins the versions. The main package has no runtime dependencies.

```sh
npm ci
npm run build
npx playwright install chromium firefox webkit
npm ci --ignore-scripts --prefix experiments/submenu/compare
node experiments/submenu/compare/run.mjs
```

Append `chromium`, `firefox` or `webkit` to run one engine. Each line prints the nominal step interval in milliseconds, the mode and the result for each named path. A number is the time from leaving File to the first request to dismiss its panel. `open` means it remained available through the final 800 ms wait. The script checks menu bounds and verifies that the panel was still under the destination on successful crossings.

## Results on 15 December 2026

Chromium 160.0.8195.19, Firefox 162.0 and WebKit 27.2 produced the same virtual-clock results on Windows. Each row below covers **one engine** at both step intervals. There were 468 replays in all. These are repeated scripts, not independent observations from people.

| Approach | Panel retained on crossings, out of 16 | Panel dismissed on switches, out of 10 | Median dismissal on switches |
| --- | ---: | ---: | ---: |
| Fixed 100 ms | 4 | 10 | 100 ms |
| Fixed 250 ms | 8 | 10 | 250 ms |
| Radix Dropdown Menu 2.2.4 | 6 | 4 | Beyond observation |
| Floating UI React 0.27.20, defaults | 12 | 10 | 103 ms |
| Floating UI, intent check off | 16 | 4 | Beyond observation |
| Along.js with 100 ms base | 14 | 10 | 130.5 ms |

For Radix and Floating UI without the intent check, File remained open on the drift, late turn and diagonal switch at both intervals. Computing a median only from the four dismissals would hide that behavior. Remaining open until another movement can be a reasonable choice for a menu.

Along's slowest switch took 366 ms from leaving File. The pointer crossed another row before stopping, which restarted the base delay. On the drift alone, Along took 222 and 237 ms against Floating UI's 72 and 87 ms. A product where people often switch rows may prefer the faster dismissal.

## What this measures

The [fixture](fixture.jsx) renders a 230 × 24 CSS pixel File row, seven siblings and a right-opening 332 × 495 panel across a four-pixel gap. The [runner](run.mjs) uses Playwright mouse input, a controlled page clock, eight crossing paths and five intended switches. It rounds each segment to roughly 16 or 28 ms per step. Each path starts with the menu already open. A pause sends no movement. A switch ends on a sibling without clicking.

- Radix uses the actual dropdown, subtrigger, submenu and ordinary sibling items. Its [pointer grace logic](https://github.com/radix-ui/primitives/blob/main/packages/react/menu/src/menu.tsx#L1050-L1095) informed the long and interrupted paths.
- Floating UI uses [useHover and safePolygon](https://floating-ui.com/docs/usehover#safepolygon) with and without the documented intent check. It controls one floating panel. It has no sibling timer in this fixture.
- Along and both fixed controls use the same React rows and start a fresh timer when entering a different sibling. The comparison uses each implementation's own dismissal policy. It cannot isolate geometry from timing or focus behavior.

The comparison ends at the request to dismiss the original panel. It does not measure the time to open a replacement, select a command, render a frame or complete a task. The scripts use one menu size, one direction and known paths. Several paths informed earlier development. Left-opening panels and interruptions have [separate regression tests](../../../tests/submenu-browser.mjs). Real trackpad and mouse use, more layouts, motor variability and full app accessibility still need evaluation before recommending a default.
