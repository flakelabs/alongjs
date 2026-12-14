# Contributing to Along.js

Start with a concrete interaction. What did you do, what did the app do, and how would you know a change helped? The [research plan](docs/research.md) explains the first question we are testing.

## Report a problem

[Open an issue](https://github.com/flakelabs/alongjs/issues/new/choose) with the smallest reproduction you can share. Use invented timestamps and sample content. Remove personal data, credentials and private application details. For vulnerabilities, follow the [private reporting instructions](SECURITY.md).

## Propose a change

Discuss new public APIs or dependencies in an issue first. Small fixes can go straight to a pull request.

1. Fork the repository and create a branch from main.
2. Keep the change focused. Add a test that reproduces the issue and update the example if behavior changes.
3. Explain what you checked and what you could not verify. For timing changes, include the fixed alternative and describe what happens when actions stop or overlap.

## Local checks

Use Node.js 24 or 26. Run these commands from the repository root.

```sh
npm ci
npm test
npx playwright install chromium firefox webkit
npm run test:browser
npm pack --dry-run
```

The build runs TypeScript in strict mode. The browser tests load the [issue navigator](examples/issues/) directly through Playwright and control the action clock. They also exercise a [submenu integration](experiments/submenu/bind.js) with mouse, touch and keyboard input. The [library comparison](experiments/submenu/compare/) has its own optional install. These checks cover behavior, not real frame rates. See [the README](README.md#try-it-locally) to try it at your own pace. On Linux, Playwright may require [additional system dependencies](https://playwright.dev/docs/ci).

Keep the runtime free of unnecessary dependencies. The package is marked private to prevent accidental publication during research.

Please follow the [code of conduct](CODE_OF_CONDUCT.md).
