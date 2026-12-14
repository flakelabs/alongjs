import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

// Serve only the files the example uses. No network or local server required.
const files = new Map([
  ['/issues/', 'examples/issues/index.html'],
  ['/issues/issues.js', 'examples/issues/issues.js'],
  ['/dist/index.js', 'dist/index.js'],
  ['/dist/tempo.js', 'dist/tempo.js'],
])

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const file = files.get(new URL(route.request().url()).pathname)
      return file ? route.fulfill({ path: file }) : route.abort()
    })
    // Control elapsed time independently of browser startup and machine load.
    await page.addInitScript(() => {
      window.nowMs = 0
      performance.now = () => window.nowMs
    })
    await page.goto('https://example.test/issues/')
    const next = page.getByRole('button', { name: 'Next issue' })

    async function advance(time, expected, key) {
      await page.evaluate(ms => { window.nowMs = ms }, time)
      if (key) await next.press(key)
      else await next.click()
      assert.equal(await page.locator('#duration').textContent(), expected + ' ms')
      assert.ok(await page.evaluate(() => document.getAnimations().length <= 1))
    }

    await advance(0, 180)
    await advance(100, 180, 'Enter')
    await advance(200, 90, 'Space')
    assert.equal(await page.locator('#issue').textContent(), '4. Fix duplicate notifications')
    assert.ok(await next.evaluate(element => element === document.activeElement))
    await advance(3000, 180)
    await advance(3100, 180)
    await advance(3200, 90)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
    await advance(3300, 0)
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await page.check('#fixed')
    await advance(3400, 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)
    await advance(3500, 180)
    await advance(3600, 180)
    await advance(3700, 180)
    await page.uncheck('#fixed')
    await advance(3800, 180)
    assert.deepEqual(errors, [])
    console.log(engine.name(), browser.version(), 'passed')
  } finally {
    await browser.close()
  }
}
