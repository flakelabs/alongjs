import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'

const html = `<style>
  button { position: absolute; left: 300px; width: 220px; height: 30px }
  #panel { position: absolute; top: 40px; width: 200px; height: 360px }
</style>
<button style="top:40px" id="parentRow">File</button>
<button style="top:70px" id="edit">Edit</button>
<button style="top:100px" id="view">View</button>
<div id="panel"></div>
<script type="module">
  import { bindSubmenu } from '/experiments/submenu/bind.js'
  window.log = []
  window.bind = left => {
    window.stopTrip?.()
    panel.style.left = left + 'px'
    window.log = []
    window.current = true
    window.stopTrip = bindSubmenu({
      parent: parentRow, panel, bounds: panel.getBoundingClientRect(), siblings: [edit, view],
      activate: row => log.push(row.id), isCurrent: () => window.current,
    })
  }
  edit.onclick = () => { log.push('click'); edit.dataset.clicked = 'yes' }
  document.onkeydown = e => {
    if (e.key === 'Escape') parentRow.focus()
    if (e.key === 'ArrowDown') edit.focus()
  }
</script>`

for (const engine of [chromium, firefox, webkit]) {
  const browser = await engine.launch()
  try {
    const page = await browser.newPage({ hasTouch: true, reducedMotion: 'reduce' })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const path = new URL(route.request().url()).pathname
      if (path === '/') return route.fulfill({ contentType: 'text/html', body: html })
      if (['/experiments/submenu/bridge.js', '/experiments/submenu/bind.js', '/dist/submenu.js', '/dist/corridor.js'].includes(path)) {
        return route.fulfill({ path: path.slice(1) })
      }
      return route.abort()
    })
    await page.clock.install({ time: 100000 })
    await page.clock.pauseAt(101000)
    await page.goto('http://menu.test/')
    const tick = ms => page.clock.runFor(ms)
    const log = () => page.evaluate(() => window.log)
    const move = (x, y) => page.mouse.move(x, y)
    async function start(side = 1) {
      await page.evaluate(left => window.bind(left), side === 1 ? 530 : 90)
      await move(410, 55)
      await tick(30)
      await move(410 + 45 * side, 82)
      await tick(110)
      assert.deepEqual(await log(), [])
    }

    for (const side of [1, -1]) {
      await start(side)
      await move(410 + 80 * side, 110)
      await tick(110)
      await move(410 + 135 * side, 140)
      await tick(800)
      assert.deepEqual(await log(), [])
    }
    await start()
    await move(420, 83)
    await tick(5)
    assert.deepEqual(await log(), ['edit'])
    await start()
    await move(475, 108)
    await tick(800)
    assert.deepEqual(await log(), ['view'])
    await start()
    await page.mouse.click(455, 82)
    await tick(800)
    assert.deepEqual(await log(), ['click'])
    for (const key of ['ArrowDown', 'Escape']) {
      await start()
      await page.keyboard.press(key)
      await tick(800)
      assert.equal(await page.evaluate(() => document.activeElement.id), key === 'Escape' ? 'parentRow' : 'edit')
      assert.deepEqual(await log(), [])
    }
    for (const event of ['scroll', 'resize', 'blur', 'pointercancel', 'visibilitychange']) {
      await start()
      await page.evaluate(type => window.dispatchEvent(new Event(type)), event)
      await tick(800)
      assert.deepEqual(await log(), [], event)
    }
    for (const interrupt of [() => window.stopTrip(), () => { window.current = false }, () => panel.remove()]) {
      await start()
      await page.evaluate(interrupt)
      await tick(800)
      assert.deepEqual(await log(), [])
    }
    // Model a library that temporarily removes sibling rows from hit testing.
    await page.reload()
    await page.evaluate(async () => {
      const { createMenuBridge } = await import('/experiments/submenu/bridge.js')
      parentRow.setAttribute('aria-controls', 'panel')
      for (const row of [parentRow, edit]) row.dataset.slot = 'menu-sub-trigger'
      panel.style.left = '530px'
      window.setup = () => {
        window.bridge?.stop()
        window.log = []
        edit.style.pointerEvents = 'none'
        edit.disabled = false
        window.bridge = createMenuBridge({ pauseMs: 350 })
        bridge.register(parentRow, value => {
          if (!value) {
            log.push('close')
            edit.style.pointerEvents = 'auto'
          }
        })
        bridge.register(edit, value => { if (value) log.push('open') })
        bridge.watch(parentRow)
      }
    })
    async function depart() {
      await page.evaluate(() => window.setup())
      await tick(40)
      await move(410, 55)
      await tick(20)
      await move(455, 82)
      await tick(285)
      assert.equal(await page.evaluate(() => window.bridge.defer('trigger-hover')), true)
      assert.equal(await page.evaluate(() => window.bridge.defer('keyboard')), false)
      assert.deepEqual(await log(), [])
    }
    await depart()
    await tick(100)
    assert.deepEqual(await log(), ['close', 'open'])
    await depart()
    await move(550, 100)
    await tick(500)
    assert.deepEqual(await log(), [])
    await depart()
    await page.evaluate(() => { edit.disabled = true })
    await tick(100)
    assert.deepEqual(await log(), ['close'])
    await depart()
    await page.keyboard.press('Escape')
    await tick(500)
    assert.deepEqual(await log(), [])
    await depart()
    await page.evaluate(() => window.bridge.stop())
    await tick(500)
    assert.deepEqual(await log(), [])
    await depart()
    await page.evaluate(() => {
      const overlay = document.createElement('div')
      overlay.style.cssText = 'position:fixed;inset:0'
      document.body.append(overlay)
    })
    await tick(100)
    assert.deepEqual(await log(), ['close'])
    await page.reload()
    await start()
    await page.evaluate(() => {
      window.touches = []
      for (const type of ['touchstart', 'touchend']) {
        document.addEventListener(type, e => touches.push([type, e.target.id, e.defaultPrevented]), { passive: true })
      }
    })
    await page.touchscreen.tap(455, 82)
    await tick(800)
    await page.clock.resume()
    assert.deepEqual(await page.evaluate(() => touches), [['touchstart', 'edit', false], ['touchend', 'edit', false]])
    await page.locator('#edit[data-clicked="yes"]').waitFor({ state: 'attached', timeout: 3000 })
    assert.deepEqual(await log(), ['click'])
    assert.deepEqual(errors, [])
    console.log(engine.name(), 'submenu passed')
  } finally {
    await browser.close()
  }
}
