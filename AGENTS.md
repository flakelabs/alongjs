# Working on Along.js

Along.js is a Flake Labs experiment in adaptive timing for web applications. Keep the library small enough to understand and the decisions easy to inspect.

## How to handle a request

- Treat the founder’s rough thoughts as a starting point. A short prompt can describe a hard problem. Find the real outcome, fill in missing reasoning and anticipate details the person asking may not know to request.
- Start with the person, the task and the difficulty. Explain what becomes easier. Challenge your own approach and the original idea fairly. Identify the weakest assumption and what evidence would change your recommendation.
- Preserve explicit constraints. Discuss meaningful changes in direction before adopting them. When asked to discuss or plan, wait for implementation approval. Otherwise take the next useful step without waiting for routine direction.
- Use plain English. Lead with the recommendation and why it matters. Answer simple questions directly, keep progress updates short and explain tradeoffs without talking down to anyone.
- Separate observations, hypotheses and decisions. Check primary sources for unfamiliar or changing claims. Record the date, links, limitations and what the evidence informed in the relevant notes. Never invent results.
- Review your work in context, including problems nobody mentioned. Fix related issues within scope. Preserve unrelated work and describe remaining weaknesses honestly.

## Boundaries

- Target browsers and web-based applications. Keep the timing math independent of browser APIs and frameworks. Prefer small modules with explicit inputs over global listeners and hidden state.
- Adapt only where the host opts in. Keep the normal timing when evidence is weak. Respect user preferences and preserve focus, target positions, cancellation and immediate feedback. Never infer ability or mental state from input.
- Keep observations local and temporary. Do not collect key contents, raw interaction histories, identifiers or telemetry. Never publish private workspace material, credentials or personal information.
- Consider stale events, invalid values, pauses, interruption, cleanup and failure recovery before implementation. Avoid idle work, synchronous layout reads on input and unnecessary renders.

## Before sharing work

- Follow the current contributor guide. Add regression tests for changed behavior and exercise both normal and failure paths. Run the applicable checks, type checks, build and package verification. For browser changes, verify real input, keyboard use, motion preferences and representative browsers.
- Verify documentation links and examples. Keep the README focused on what works today. Compare adaptive behavior with a well-tuned fixed alternative before claiming a benefit.
- Review the staged diff and authorship. Commit coherent, tested milestones and push them to the agreed remote during authorized development. Contributors should use their own branch or fork. Never force-push shared history.
- Publishing to npm, cutting a release or changing permissions needs explicit authorization. Say what you ran, what passed and what remains unverified.
