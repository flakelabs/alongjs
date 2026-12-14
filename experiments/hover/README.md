# Should this preview wait?

A mouse crosses a row of symbols, stops over one and moves on. The editor is about to show a preview. Would waiting another fraction of a second avoid an interruption?

**Research prototype.** This directory is outside the package exports and build. Run `node --test tests/hover.test.mjs` at the repository root. No installable hover API is promised.

## The ambiguity

Consider two visits with the same mouse positions at the same times. On the first visit the person leaves after 375 ms. On the second they stay to read the preview. At 300 ms the histories are identical. A rule using only that history must make the same decision for both. Suppressing the first preview by waiting can slow down the second.

Our hypothesis is narrower. A quick, straight arrival may justify a short extra wait more often than an arrival with a visible slowdown. We do not know the relative frequencies in real work. Count both unwanted reveals and delay on wanted previews. Never label an individual as hesitant.

## How the experiment works

1. A host observes one active mouse pointer inside a region. The [approach rule](approach.mjs) keeps the last accepted point, a direction and a few counters. It discards the run on a drag, another pointer type, an invalid clock or a gap over 100 ms.
2. Movement under one CSS pixel accumulates before speed is calculated. Two consecutive steps covering at least 24 CSS pixels must each reach 0.55 CSS pixels per millisecond and stay aligned with the first direction. A dot product below 0.85 starts a new run. These are trial values. Mouse acceleration, coordinate rounding and event delivery can all change the verdict.
3. For an optional preview normally due after 300 ms, ask once when the first content is ready. A qualifying approach can hold it until 450 ms after the last accepted movement, capped at 150 ms of extra requested delay. Slow arrivals keep the host deadline. The browser may run a timer late.
4. The [reveal gate](reveal.mjs) holds at most one callback. If a provider updates its answer for the same visit, keep the latest content without extending the deadline. Check that the visit still owns the preview before showing it.

The existing animation tempo and the local approach rule are independent. Rapid editing in one pane gives us no direct evidence that a hover in another pane is unwelcome.

## Integration boundaries

Use one gate per region. Forward movements to `move` with the browser event clock. Give `ready` a unique visit token, a validity check and a callback for the first reveal. The host must:

- Keep its normal data requests and loading schedule. Bypass the gate for explicit invocation, keyboard, focus, non-mouse input, existing previews and user-configured timing.
- Call `cancel()` on departure, target replacement, Escape, button press, pointer cancellation, scroll, window blur, document hiding and teardown. Invalidate pending provider results too. Never reuse a token when returning to the same element.
- Preserve access to a visible popup, existing dismissal controls and focus. Keep essential content accessible without hover. This gate does not implement tooltip semantics or menu navigation.

A timer alone cannot guarantee these behaviors. This is why the prototype requires host integration.

## Evidence and limits

Reviewed 15 December 2026.

- [Ruiz and colleagues, Analyzing Intended Use Effects in Target Acquisition](https://www.ruizlab.org/wp-content/uploads/2023/05/Analyzing-intended-use-effects-in-target-acquisition.pdf), abstract and discussion. Target use affected time spent over a target in their tasks. This motivates checking dwell behavior. It does not establish a real-time classifier for editors.
- [Cockburn et al., sections 7.4–8](https://www.alixgoguey.fr/publications/2024ijhcsa.pdf). Folder expansion during drag-and-drop produced mixed preferences and evidence that system timing affects user pace. Include a fixed alternative and avoid generalizing across tasks.
- [VS Code hover scheduling](https://github.com/microsoft/vscode/blob/c1c08d4bc39acf595a956a93846b9cd257d466af/src/vs/editor/contrib/hover/browser/hoverOperation.ts#L50-L57). The editor coordinates provider work, display and loading feedback. A global delay change would confound the comparison.
- [Floating UI rest and fallback](https://floating-ui.com/docs/usehover#restms) and [hoverIntent sensitivity](https://briancherne.github.io/jquery-hoverIntent/). Compare against waiting for rest. A strict stillness requirement can keep a moving pointer waiting, so use a cap.
- [React Spectrum tooltip warmup](https://react-spectrum.adobe.com/Tooltip) makes nearby follow-up previews immediate. Treat deliberate browsing of open previews separately from a first reveal.
- [Baymard’s navigation research](https://baymard.com/research-articles/dropdown-menu-flickering-issue) considers a 300–500 ms range for retail menus. That is a different task. Our test values are hypotheses, not recommendations for code editors.
- [W3C Pointer Events](https://www.w3.org/TR/pointerevents3/#coalesced-events) describes combined movement samples. Synthetic rate sweeps check the mathematics but do not reproduce hardware or motor differences.
- [WCAG 2.2 on hover and focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html) and [ARIA tooltip guidance](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) inform cancellation, persistence and keyboard handling. A delay rule alone cannot establish conformance.
