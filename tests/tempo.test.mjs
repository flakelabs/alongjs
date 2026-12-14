import assert from 'node:assert/strict'
import test from 'node:test'
import { createTempo } from '../dist/tempo.js'
import { createAlong } from 'alongjs'

const replay = times => times.map(createTempo().observe)

test('a double activation alone cannot accelerate the next slow action', () => {
  assert.deepEqual(replay([0, 100, 700]), [0, 0, 0])
})

test('requires two consecutive intervals and uses the weaker one', () => {
  assert.deepEqual(replay([0, 325, 425, 525]), [0, 0, 0.5, 1])
})

test('a brief pause dampens a burst and a long pause clears it', () => {
  assert.deepEqual(replay([0, 100, 200, 1450, 3950, 4050]), [0, 0, 1, 0.5, 0, 0])
})

test('duplicate timestamps and near-duplicates do not add evidence', () => {
  assert.deepEqual(replay([0, 0, 12, 29, 100, 106, 200, 205]), [0, 0, 0, 0, 0, 0, 1, 1])
})

test('invalid or reversed clocks discard old evidence', () => {
  for (const bad of [NaN, Infinity, -1, 199]) {
    assert.deepEqual(replay([0, 100, 200, bad, 300, 400]), [0, 0, 1, 0, 0, 0])
  }
})

test('reset and separate histories isolate unrelated tasks', () => {
  const a = createTempo()
  const b = createTempo()
  assert.equal([0, 100, 200].map(a.observe).at(-1), 1)
  assert.equal(b.observe(250), 0)
  a.reset()
  assert.equal(a.observe(300), 0)
})

test('mixed sequences stay bounded and independent of clock origin', () => {
  let time = 0
  const times = Array.from({ length: 10000 }, (_, i) => time += (i * 37) % 801)
  const values = replay(times)
  assert.ok(values.every(value => value >= 0 && value <= 1))
  assert.deepEqual(replay(times.map(t => t + 100000)), values)
})

test('rejects invalid bounds at configuration time', () => {
  for (const [normalMs, fastMs] of [[100, 101], [0, -1], [NaN, 1], [10, Infinity], [undefined, 0]]) {
    assert.throws(() => createAlong({ normalMs, fastMs }), RangeError)
  }
})

test('no browser motion signal means no optional motion', () => {
  const along = createAlong({ normalMs: 180, fastMs: 90 })
  assert.equal(along.duration(), 0)
})
