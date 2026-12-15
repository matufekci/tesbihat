import test from 'node:test'
import assert from 'node:assert/strict'
import { cordDeflection, cordSlope, beadVariant } from '../public/prototip-3d/motion.js'

test('illustrative cord bends smoothly and settles without tension', () => {
  assert.ok(cordDeflection(0, 0) === 0)
  assert.ok(cordDeflection(0, 1) < 0)
  assert.equal(cordDeflection(-1, 1), cordDeflection(1, 1))
  assert.ok(Math.abs(cordDeflection(4, 1)) < Math.abs(cordDeflection(1, 1)))
  assert.equal(cordSlope(1, 1), -cordSlope(-1, 1))
})

test('bead material stays consistent when the visible strand wraps', () => {
  for (let i = -6; i <= 6; i++) for (let step = 0; step < 33; step++) {
    assert.equal(beadVariant(i, step), beadVariant(i - 1, step + 1))
    assert.ok(beadVariant(i, step) >= 0 && beadVariant(i, step) < 3)
  }
})
