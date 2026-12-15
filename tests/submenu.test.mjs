import assert from 'node:assert/strict'
import test from 'node:test'
import { createSubmenuTrip } from 'alongjs/submenu'
import { createCorridor } from '../dist/corridor.js'

const origin = { x: 0, y: 100, t: 0 }
const child = { left: 200, right: 350, top: 80, bottom: 400 }
const point = (x, y, t) => ({ x, y, t })

test('slow diagonal travel stays protected while making progress', () => {
  const trip = createCorridor(origin, child)
  for (let t = 50; t <= 550; t += 50) {
    trip.move(point(t / 3, 100 + t / 4, t))
    assert.equal(trip.holdMs(t), Math.min(190, 650 - t))
  }
  trip.move(point(201, 250, 600))
  assert.equal(trip.holdMs(600), 0)
})

test('a vertical switch does not have to wait inside a large triangle', () => {
  for (const x of [0, 1, 2]) {
    const trip = createCorridor(origin, { ...child, bottom: 3000 })
    trip.move(point(x, 120, 60))
    assert.equal(trip.holdMs(100), 0)
  }
})

test('backtracking or leaving the wedge ends protection for the whole visit', () => {
  for (const p of [point(82, 160, 120), point(105, 45, 120), point(105, 350, 120)]) {
    const trip = createCorridor(origin, child)
    trip.move(point(100, 150, 80))
    trip.move(p)
    trip.move(point(130, 170, 130))
    assert.equal(trip.holdMs(140), 0)
  }
})

test('small corrections and stationary reports cannot keep extending a wait', () => {
  const trip = createCorridor(origin, child)
  trip.move(point(70, 125, 80))
  trip.move(point(65, 125, 100))
  trip.move(point(72, 125, 180))
  assert.equal(trip.holdMs(200), 70)
  assert.equal(trip.holdMs(270), 0)
  trip.move(point(90, 130, 280))
  assert.equal(trip.holdMs(280), 0)
})

test('a brief pause permits continued travel, but a stalled one cannot restart', () => {
  for (const gap of [115, 189, 190, 265]) {
    const trip = createCorridor(origin, child)
    trip.move(point(60, 120, 50))
    trip.move(point(110, 130, 50 + gap))
    assert.equal(trip.holdMs(50 + gap), gap < 190 ? 190 : 0)
  }
})

test('the hard deadline wins despite continuous progress', () => {
  const trip = createCorridor(origin, child)
  for (let t = 60; t <= 600; t += 60) trip.move(point(t / 5, 100, t))
  assert.equal(trip.holdMs(649), 1)
  assert.equal(trip.holdMs(650), 0)
})

test('mirrored and translated paths make equivalent decisions', () => {
  for (const side of [1, -1]) {
    for (const offset of [-340, 0, 17.5, 800]) {
      const start = point(offset, 400, 10)
      const bounds = [offset + side * 200, offset + side * 320]
      const trip = createCorridor(start, {
        left: Math.min(...bounds), right: Math.max(...bounds), top: 100, bottom: 400,
      })
      trip.move(point(offset + side * 50, 340, 110))
      assert.equal(trip.holdMs(200), 100)
      trip.move(point(offset + side * 210, 220, 240))
      assert.equal(trip.holdMs(240), 0)
    }
  }
})

test('invalid, overlapping and empty panels cannot trap a switch', () => {
  for (const patch of [{ top: NaN }, { bottom: 80 }, { left: -10 }, { left: 0 },
    { right: 190 }, { right: Infinity }]) {
    const trip = createCorridor(origin, { ...child, ...patch })
    trip.move(point(20, 100, 50))
    assert.equal(trip.holdMs(100), 0)
  }
})

test('an invalid clock, invalid sample or cancellation is terminal', () => {
  for (const invalidate of [trip => trip.cancel(), trip => trip.move(point(NaN, 100, 90)),
    trip => trip.move(point(50, 100, 30)), trip => trip.holdMs(40), trip => trip.holdMs(NaN)]) {
    const trip = createCorridor(origin, child)
    trip.move(point(40, 100, 50))
    invalidate(trip)
    trip.move(point(80, 100, 100))
    assert.equal(trip.holdMs(100), 0)
  }
})

test('subpixel progress adds up at different reporting rates', () => {
  for (const hz of [15, 30, 60, 120, 240, 500, 1000]) {
    const trip = createCorridor(origin, child)
    for (let i = 1; i <= hz / 2; i++) {
      const t = i * 1000 / hz
      trip.move(point(t * 0.35, 100 + t * 0.2, t))
      if (t >= 100) assert.ok(trip.holdMs(t) > 0)
    }
  }
})

test('invalid delays cannot wrap into immediate activation', () => {
  for (const delay of [-1, NaN, Infinity, 2 ** 31]) {
    assert.throws(() => createSubmenuTrip(origin, child, delay), RangeError)
  }
})

test('an out-of-order sample after a timer check ends protection', () => {
  const trip = createCorridor(origin, child)
  trip.move(point(40, 100, 50))
  assert.ok(trip.holdMs(100) > 0)
  trip.move(point(50, 100, 90))
  assert.equal(trip.holdMs(110), 0)
})

test('cancelled visits never reactivate and a callback can only run once', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  let calls = 0
  const trip = createSubmenuTrip(origin, child, 0)
  trip.schedule(() => calls++)
  trip.clear()
  t.mock.timers.tick(1)
  assert.equal(calls, 0)
  trip.schedule(() => {
    calls++
    trip.schedule(() => calls++)
  })
  t.mock.timers.tick(1)
  trip.cancel()
  trip.schedule(() => calls++)
  t.mock.timers.tick(1)
  assert.equal(calls, 1)
})

test('pause preference preserves a slow trip without extending reversals or the hard cap', () => {
  const trip = createCorridor(origin, child, 350)
  trip.move(point(40, 120, 60))
  trip.move(point(80, 130, 360))
  assert.equal(trip.holdMs(370), 280)
  trip.move(point(60, 130, 380))
  assert.equal(trip.holdMs(380), 0)
  const off = createCorridor(origin, child, 0)
  off.move(point(40, 120, 60))
  assert.equal(off.holdMs(100), 0)
  for (const pauseMs of [-1, NaN, Infinity, 651, '300', null]) {
    assert.throws(() => createSubmenuTrip(origin, child, 100, { pauseMs }), RangeError)
  }
})
