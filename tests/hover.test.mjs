import assert from 'node:assert/strict'
import test from 'node:test'
import { createApproach } from '../experiments/hover/approach.mjs'
import { createReveal } from '../experiments/hover/reveal.mjs'

const point = (x, t, y = 0) => ({
  clientX: x, clientY: y, timeStamp: t, pointerType: 'mouse', buttons: 0,
})

function approach() {
  const a = createApproach()
  for (const t of [0, 30, 60]) a.move(point(t, t))
  return a
}

test('a short straight approach can postpone only the first reveal', () => {
  const a = approach()
  assert.equal(a.holdMs(360), 150)
  assert.equal(a.holdMs(400), 110)
  assert.equal(a.holdMs(510), 0)
  assert.equal(a.holdMs(1000), 0)
  assert.equal(a.holdMs(59), 0)
  assert.equal(a.holdMs(NaN), 0)
  a.reset()
  assert.equal(a.holdMs(360), 0)
})

test('one jump and small movements are weak evidence', () => {
  const a = createApproach()
  a.move(point(0, 0))
  a.move(point(200, 25))
  assert.equal(a.holdMs(325), 0)
  a.reset()
  for (const t of [0, 8, 16]) a.move(point(t, t))
  assert.equal(a.holdMs(316), 0)
})

test('braking, reversal, turning and long gaps drop earlier speed', () => {
  for (const p of [point(64, 90), point(25, 90), point(60, 90, 30), point(200, 190)]) {
    const a = approach()
    a.move(p)
    assert.equal(a.holdMs(p.timeStamp + 300), 0)
  }
})

test('a drag, touch, pen or invalid sample cannot carry mouse evidence', () => {
  for (const change of [{ buttons: 1 }, { pointerType: 'touch' }, { pointerType: 'pen' },
    { clientX: NaN }, { timeStamp: -1 }, { timeStamp: 12 }, { timeStamp: Infinity }]) {
    const a = approach()
    a.move({ ...point(90, 90), ...change })
    assert.equal(a.holdMs(390), 0)
  }
})

test('continuous straight motion does not lose evidence at arbitrary window boundaries', () => {
  for (const hz of [15, 30, 60, 90, 120, 240, 500, 1000]) {
    const a = createApproach()
    for (let i = 0; i <= hz; i++) {
      const t = i * 1000 / hz
      a.move(point(t * 0.8, t))
      if (t >= 200) assert.ok(a.holdMs(t + 300) >= 148, String(hz))
    }
  }
})

test('movement alone cannot separate a brief pause from an intended stop', () => {
  const passing = approach()
  const reading = approach()
  assert.equal(passing.holdMs(360), reading.holdMs(360))
  passing.reset()
  assert.equal(passing.holdMs(435), 0)
  assert.equal(reading.holdMs(435), 75)
})

function fixture() {
  const queue = []
  const seen = []
  const gate = createReveal({
    performance: { now: () => 360 },
    setTimeout(callback, ms) { queue.push({ callback, ms }); return queue.length },
    clearTimeout(id) { queue[id - 1].cleared = true },
  })
  for (const t of [0, 30, 60]) gate.move(point(t, t))
  const send = (token, content, valid = () => true) =>
    gate.ready(token, valid, () => seen.push(content))
  return { gate, queue, seen, send }
}

test('provider updates share a deadline and show only the latest result', () => {
  const { send, seen, queue } = fixture()
  send(1, 'first')
  send(1, 'latest')
  assert.equal(queue.length, 1)
  assert.equal(queue[0].ms, 150)
  assert.deepEqual(seen, [])
  queue[0].callback()
  assert.deepEqual(seen, ['latest'])
})

test('cancel, target replacement and host invalidation reject stale callbacks', () => {
  for (const action of ['cancel', 'replace', 'invalidate']) {
    const { gate, send, seen, queue } = fixture()
    let current = true
    send(1, 'old', () => current)
    if (action === 'cancel') gate.cancel()
    if (action === 'replace') send(2, 'new')
    if (action === 'invalidate') current = false
    else assert.ok(queue[0].cleared)
    queue[0].callback()
    assert.deepEqual(seen, action === 'replace' ? ['new'] : [])
  }
})
