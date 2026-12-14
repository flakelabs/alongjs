import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

// Serve only the files the example uses. No network or local server required.
const files = new Map([
  ['/issues/', 'examples/issues/index.html'],
  ['/issues/issues.js', 'examples/issues/issues.js'],
  ['/issues/inspector.js', 'examples/issues/inspector.js'],
  ['/issues/inspector.css', 'examples/issues/inspector.css'],
  ['/dist/index.js', 'dist/index.js'],
  ['/dist/tempo.js', 'dist/tempo.js'],
])

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ reducedMotion: 'no-preference', hasTouch: true })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const file = files.get(new URL(route.request().url()).pathname)
      return file ? route.fulfill({ path: file }) : route.abort()
    })
    // First check an unmodified browser clock, including a real DOM keyboard event.
    await page.goto('https://example.test/issues/')
    const next = page.getByRole('button', { name: 'Next issue' })
    await next.click()
    assert.equal(await page.locator('#duration').textContent(), '180 ms')
    assert.match(await page.locator('#reason').textContent(), /new sequence|arrived late/)
    await page.getByRole('button', { name: 'Reset timing' }).click()
    await next.tap()
    assert.equal(await page.locator('#issue').textContent(), '3. Update the empty state')
    assert.match(await page.locator('#reason').textContent(), /new sequence|arrived late/)
    await page.evaluate(async () => {
      const { createAlong } = await import('/dist/index.js')
      const timing = createAlong({ normalMs: 180, fastMs: 90 })
      document.addEventListener('keydown', event => {
        timing.duration(event)
        window.decision = timing.inspect()
      })
    })
    await page.keyboard.down('ArrowRight')
    await page.keyboard.down('ArrowRight')
    await page.keyboard.up('ArrowRight')
    assert.equal(await page.evaluate(() => window.decision.reason), 'repeat')
    // Exercise genuine browser time on a late event without blocking the UI.
    const late = await page.evaluate(async () => {
      const { createAlong } = await import('/dist/index.js')
      const timing = createAlong({ normalMs: 180, fastMs: 90 })
      const event = new Event('command')
      await new Promise(resolve => setTimeout(resolve, 160))
      timing.duration(event)
      return timing.inspect()
    })
    assert.equal(late.reason, 'delayed')
    assert.equal(late.durationMs, 180)

    // Replay exact intervals by controlling both clocks on the next load.
    await page.addInitScript(() => {
      window.nowMs = 0
      performance.now = () => window.nowMs
      document.addEventListener('click', event => {
        Object.defineProperty(event, 'timeStamp', { value: window.nowMs - (window.delayMs ?? 0) })
      }, true)
    })
    await page.reload()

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
    assert.equal(await page.locator('#tempo').textContent(), '1.00')
    assert.equal(await page.locator('#gap').textContent(), '100 ms')
    assert.match(await page.locator('#reason').textContent(), /Two short gaps/)
    assert.equal(await page.locator('#issue').textContent(), '4. Fix duplicate notifications')
    assert.ok(await next.evaluate(element => element === document.activeElement))
    await advance(1450, 135)
    assert.equal(await page.locator('#tempo').textContent(), '0.50')
    await page.evaluate(() => { window.delayMs = 200 })
    await advance(2100, 180)
    assert.match(await page.locator('#reason').textContent(), /arrived late/)
    await page.evaluate(() => { window.delayMs = 0 })
    await advance(3000, 180)
    await advance(3100, 180)
    await advance(3200, 90)

    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.waitForFunction(() => document.querySelector('#reason').textContent.includes('Reduced motion'))
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await advance(3300, 0)
    assert.match(await page.locator('#reason').textContent(), /Reduced motion/)
    assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await page.check('#fixed')
    await advance(3400, 0)
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.waitForFunction(() => document.querySelector('#reason').textContent.includes('Tempo is off'))
    await advance(3500, 180)
    await advance(3600, 180)
    await advance(3700, 180)
    assert.equal(await page.locator('#tempo').textContent(), '—')
    await page.uncheck('#fixed')
    await advance(3800, 180)
    await page.getByRole('button', { name: 'Reset timing' }).click()
    assert.equal(await page.locator('#duration').textContent(), '—')
    for (const width of [320, 390, 720, 1024, 1440]) {
      await page.setViewportSize({ width, height: 820 })
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
      const tops = await page.evaluate(() => {
        const button = document.querySelector('#next')
        return Array.from({ length: 4 }, () => {
          button.click()
          return button.getBoundingClientRect().top
        })
      })
      assert.equal(new Set(tops).size, 1, 'Button moved as the title wrapped at ' + width)
    }
    assert.deepEqual(errors, [])
    console.log(engine.name(), browser.version(), 'passed')
  } finally {
    await browser.close()
  }
}
