# When does shorter motion help?

**Open question.** Does the same person benefit from different transition durations as their pace changes during a task? A preference difference between two people cannot answer that question.

## First study proposal

Use an existing issue tracker with keyboard and pointer navigation. Choose a detail panel where the next item is usable immediately. Keep the selection, focus, data loading and content identical. Vary only the duration of the decorative transition.

1. Ask participants to locate a specific issue, triage a batch and return to an unfamiliar issue. Include both experienced and first-time users.
2. Compare the app’s current timing, a fixed duration tuned in a separate pilot and adaptive timing. Counterbalance the order and use comparable issue sets. Include repeated sessions to check for learning effects.
3. Record task times, wrong selections, corrections and interrupted transitions separately. Ask which version felt predictable. Check for delayed input, missed frames and changes in rendering work on representative hardware.
4. Compare each participant with themselves. Report mixed results, including differences by input method. Test whether changes in app timing alter the very action intervals we use as evidence.

Decide what improvement would justify the added complexity before running the comparison. If a fixed duration works as well, recommend it. Keep reduced motion and explicit user settings in control throughout. Any participant data collection belongs in a separately consented study, never in the library.

## Evidence and limits

Sources reviewed 14 December 2026.

- [Cockburn et al., Automatically adapting system pace towards user pace](https://www.alixgoguey.fr/publications/2024ijhcsa.pdf), sections 7.4–8. The authors studied folder expansion during drag-and-drop. Faster participants often preferred shorter waits. The system also influenced participants’ pace. This motivates a fixed baseline and a check for feedback loops. The paper does not validate adaptive panel animations.
- [VS Code hover scheduling](https://github.com/microsoft/vscode/blob/main/src/vs/editor/contrib/hover/browser/hoverOperation.ts#L50-L57). One delay affects when work starts, when results appear and when a loading message appears. Keep data fetching and interaction deadlines outside the library.
- [React Spectrum tooltips](https://react-spectrum.adobe.com/Tooltip) and [Floating UI hover](https://floating-ui.com/docs/usehover). Warmup periods and pointer rest already solve specific hover problems. Any future hover study should compare against these approaches.

No user study has been run by Flake Labs. Passing software tests will only establish that the implementation follows its rules.
