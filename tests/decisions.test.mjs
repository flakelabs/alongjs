import assert from 'node:assert/strict'
import test from 'node:test'
import { createAlong } from 'alongjs'

// Node runs this file in its own process. The clock models handler time.
function fixture(t) {
  let now = 0
  const media = { matches: true }
  globalThis.matchMedia = () => media
  t.after(() => { delete globalThis.matchMedia })
  t.mock.method(performance, 'now', () => now)
  const timing = createAlong({ normalMs: 180, fastMs: 90 })
  function advance(at, delay = 0) {
    now = at + delay
    return timing.duration({ timeStamp: at })
  }
  return { timing, media, advance, setClock(at) { now = at } }
}

test('event intervals survive uneven delivery and inspection is independent', t => {
  const { timing, advance } = fixture(t)
  assert.deepEqual(timing.inspect(), { durationMs: null, tempo: 0, gapMs: null, reason: 'idle' })
  assert.equal(advance(0, 80), 180)
  assert.equal(advance(100), 180)
  assert.equal(timing.inspect().reason, 'collecting')
  assert.equal(advance(200, 100), 90)
  const copy = timing.inspect()
  copy.tempo = -1
  assert.deepEqual(timing.inspect(), { durationMs: 90, tempo: 1, gapMs: 100, reason: 'burst' })
  assert.equal(advance(1450), 135)
  assert.equal(timing.inspect().reason, 'decaying')
  timing.reset()
  assert.equal(timing.inspect().reason, 'idle')
})

test('an input backlog cannot accelerate a sequence of slow actions', t => {
  const { advance, timing, setClock } = fixture(t)
  // The same handlers arrive 100 ms apart. Their events were 500 ms apart.
  const baseline = createAlong({ normalMs: 180, fastMs: 90 })
  for (const [at, delivered, reason] of [
    [0, 800, 'delayed'], [500, 900, 'first'], [1000, 1000, 'steady'],
  ]) {
    setClock(delivered)
    baseline.duration()
    assert.equal(advance(at, delivered - at), 180)
    assert.equal(timing.inspect().reason, reason)
  }
  assert.equal(baseline.inspect().durationMs, 90)
})

test('bad samples clear evidence without retaining the event', t => {
  const { advance, timing, setClock } = fixture(t)
  for (const [sample, reason] of [
    [{ timeStamp: 200, repeat: true }, 'repeat'],
    [{ timeStamp: 301 }, 'invalid'],
    [{ timeStamp: 199 }, 'invalid'],
    [{ timeStamp: -1 }, 'invalid'],
    [{ timeStamp: Infinity }, 'invalid'],
    [{ timeStamp: NaN }, 'invalid'],
  ]) {
    timing.reset()
    advance(0)
    advance(100)
    assert.equal(advance(200), 90)
    setClock(250)
    assert.equal(timing.duration(sample), 180)
    assert.equal(timing.inspect().reason, reason)
    assert.equal(advance(400), 180)
    assert.equal(timing.inspect().reason, 'first')
  }
})

test('motion preferences override every input path and clear history', t => {
  const { timing, media, advance } = fixture(t)
  advance(0)
  advance(100)
  assert.equal(advance(200), 90)
  media.matches = false
  assert.equal(timing.duration({ timeStamp: -1, repeat: true }), 0)
  assert.equal(timing.inspect().reason, 'reduced-motion')
  media.matches = true
  assert.equal(advance(300), 180)
})

test('one periodically late handler no longer wipes out a steady burst', t => {
  const { advance, timing } = fixture(t)
  for (let i = 0; i < 20; i++) {
    const ms = advance(i * 150, i % 4 === 2 ? 101 : 0)
    assert.equal(ms, i < 2 ? 180 : 90)
  }
  assert.equal(timing.inspect().reason, 'burst')
})

test('aging input gradually limits acceleration, then clears stale evidence', t => {
  const { advance, timing } = fixture(t)
  let previous = 90
  for (let age = 0; age <= 500; age++) {
    timing.reset()
    advance(0)
    advance(100)
    const ms = advance(200, age)
    assert.ok(ms >= previous && ms - previous < 0.26)
    if (age <= 150) assert.equal(ms, 90)
    if (age === 325) assert.equal(ms, 135)
    if (age > 150) assert.equal(timing.inspect().reason, 'delayed')
    previous = ms
  }
  assert.equal(previous, 180)
  assert.equal(advance(705), 180)
  assert.equal(timing.inspect().reason, 'first')
})

test('switching between application and event clocks starts fresh', t => {
  const { advance, timing, setClock } = fixture(t)
  advance(0)
  advance(100)
  setClock(200)
  assert.equal(timing.duration(), 180)
  assert.equal(timing.inspect().reason, 'first')
  assert.equal(advance(300), 180)
  assert.equal(timing.inspect().reason, 'first')
})

test('a 100 ms clock can understate a 150 ms rhythm, across clock offsets', t => {
  const { advance, timing } = fixture(t)
  for (let phase = 0; phase < 100; phase++) {
    timing.reset()
    for (let i = 0; i < 20; i++) {
      const at = Math.floor((phase + i * 150) / 100) * 100
      const ms = advance(at)
      assert.equal(Math.round(ms), i < 2 ? 180 : 103)
    }
  }
})

test('equal cadence cannot distinguish intent or the device', t => {
  const { setClock, timing } = fixture(t)
  for (const pointerType of ['mouse', 'touch', 'pen', '']) {
    timing.reset()
    for (const timeStamp of [0, 100, 200]) {
      const event = { timeStamp, pointerType, get key() { throw Error('read key') } }
      setClock(timeStamp)
      assert.equal(timing.duration(event), timeStamp === 200 ? 90 : 180)
    }
    assert.deepEqual(Object.keys(timing.inspect()).sort(), ['durationMs', 'gapMs', 'reason', 'tempo'])
  }
})
