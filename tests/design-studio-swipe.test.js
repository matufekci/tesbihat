import test from 'node:test'
import assert from 'node:assert/strict'
import { dragFraction, commitsDrag } from '../public/tasarim-atolyesi/swipe.js'

test('pull follows leftward movement and is bounded on mobile and desktop', () => {
  for (const width of [200, 320, 700]) {
    assert.equal(dragFraction(25, width), 0)
    assert.ok(dragFraction(-15, width) > 0)
    assert.equal(dragFraction(-200, width), 1)
    assert.equal(commitsDrag(dragFraction(-15, width)), false)
    assert.equal(commitsDrag(dragFraction(-60, width)), true)
  }
})

test('drag needs its completion threshold and accepts exactly one step', () => {
  assert.equal(commitsDrag(.299), false)
  assert.equal(commitsDrag(.3), true)
  assert.equal(dragFraction(-999, 300), 1)
})
