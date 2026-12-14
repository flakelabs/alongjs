import { build } from 'esbuild'
import { chromium, firefox, webkit } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

const bundle = await build({
  absWorkingDir: fileURLToPath(new URL('.', import.meta.url)),
  entryPoints: ['fixture.jsx'], bundle: true, write: false,
  alias: { 'alongjs/submenu': '../../../dist/submenu.js' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
// Endpoints relative to the starting point, with each segment's duration.
const crossings = {
  quick: [[230, 28, 165]], glide: [[230, 28, 440]], slow: [[230, 28, 590]],
  steep: [[230, 126, 510]], pause: [[130, 21, 210], [130, 21, 115], [230, 28, 175]],
  stall: [[130, 21, 210], [130, 21, 265], [230, 28, 175]],
  deep: [[230, 174, 615]], creep: [[230, 55, 920]],
}
const switches = {
  vertical: [[0, 24, 65]], drift: [[55, 24, 95]],
  turn: [[95, 20, 130], [25, 24, 90]], late: [[115, 23, 220], [82, 24, 70]],
  diagonal: [[118, 48, 235]],
}
const html = `<style>
  body { margin: 46px 0 0 51px }
  .row { width: 230px; height: 24px }
  #child { width: 332px; height: 495px }
  .placed { position: fixed; left: 285px; top: 42px }
</style><div id="root"></div>`

async function run(page, mode, path, interval) {
  await page.goto('http://menu.test/')
  await page.mouse.move(5, 5)
  await page.evaluate(value => { window.mode = value }, mode)
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const tick = ms => page.clock.runFor(ms)
  await tick(100)
  await page.mouse.move(81, 58)
  await tick(180)
  await page.mouse.move(86, 58)
  const rect = id => page.locator(id).boundingBox({ timeout: 1500 })
  assert.deepEqual(await rect('#file'), { x: 51, y: 46, width: 230, height: 24 })
  assert.deepEqual(await rect('#child'), { x: 285, y: 42, width: 332, height: 495 })
  await page.evaluate(() => {
    if (window.closedAt != null) throw Error('early dismissal')
    document.querySelector('#file').addEventListener('pointerleave', () => { window.exitAt = performance.now() })
  })
  let x = 0, y = 0
  for (const [dx, dy, ms] of path) {
    if (dx === x && dy === y) {
      await tick(ms)
      continue
    }
    const steps = Math.max(1, Math.round(ms / interval))
    for (let i = 1; i <= steps; i++) {
      await tick(Math.round(ms * i / steps) - Math.round(ms * (i - 1) / steps))
      await page.mouse.move(86 + Math.round(x + (dx - x) * i / steps), 58 + Math.round(y + (dy - y) * i / steps))
    }
    x = dx
    y = dy
  }
  await tick(800)
  const result = await page.evaluate(([x, y]) => ({
    exit: window.exitAt, close: window.closedAt, visible: !!document.querySelector('#child'),
    landed: !!document.elementFromPoint(x, y)?.closest('#child'),
  }), [86 + x, 58 + y])
  if (x === 230) assert.equal(result.landed, result.visible)
  assert.ok(Number.isFinite(result.exit))
  assert.equal(result.visible, result.close == null)
  return result.visible ? 'open' : result.close - result.exit
}

for (const engine of [chromium, firefox, webkit]) {
  if (process.argv[2] && engine.name() !== process.argv[2]) continue
  const browser = await engine.launch()
  try {
    const page = await browser.newPage()
    await page.route('**/*', route => route.fulfill({ contentType: 'text/html', body: html }))
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    await page.clock.install({ time: 100000 })
    await page.clock.pauseAt(101000)
    console.log(engine.name(), browser.version(), Object.keys({ ...crossings, ...switches }).join(' '))
    for (const interval of [28, 16]) {
      for (const mode of ['along', '100', '250', 'radix', 'floating', 'floating-no-intent']) {
        const results = []
        for (const path of Object.values({ ...crossings, ...switches })) {
          results.push(await run(page, mode, path, interval))
          assert.deepEqual(errors, [])
        }
        if (mode === 'along') {
          assert.deepEqual(results.slice(0, 8).map(r => r === 'open'),
            [true, true, true, true, true, false, true, true])
          assert.ok(results.slice(8).every(ms => ms >= 100 && ms <= 650))
        }
        console.log(interval, mode, results.join(' '))
      }
    }
  } finally {
    await browser.close()
  }
}
