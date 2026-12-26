import test from 'node:test'
import assert from 'node:assert/strict'
import { resinMaps } from '../src/next/bead-texture.js'

test('resin maps are deterministic, distinct and horizontally seamless', () => {
  const size = 64
  const first = resinMaps(size, 0), repeated = resinMaps(size, 0), variant = resinMaps(size, 1)
  assert.deepEqual(first, repeated)
  assert.notDeepEqual(first.color, variant.color)
  assert.equal(first.color.length, size * size * 4)
  for (let y = 0; y < size; y++) {
    const left = y * size * 4, right = (y * size + size - 1) * 4
    assert.deepEqual(first.color.slice(left, left + 4), first.color.slice(right, right + 4))
    assert.deepEqual(first.surface.slice(left, left + 4), first.surface.slice(right, right + 4))
  }
})

test('resin maps have subtle bounded relief and opaque color', () => {
  const {color, surface} = resinMaps(64, 2)
  let min = 255, max = 0
  for (let i = 0; i < surface.length; i += 4) {
    assert.equal(color[i + 3], 255)
    assert.equal(surface[i + 3], 255)
    assert.equal(surface[i], surface[i + 1])
    assert.equal(surface[i], surface[i + 2])
    min = Math.min(min, surface[i]); max = Math.max(max, surface[i])
  }
  assert.ok(min >= 125 && max <= 185)
  assert.ok(max > min)
})
