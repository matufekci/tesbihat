import test from 'node:test'
import assert from 'node:assert/strict'
import { counterVibration, counterAmplitude } from '../src/lib/counter-vibration.js'

test('every repeated tap grows from a gentle pulse to maximum intensity', () => {
  for (const target of [2, 3, 4, 20, 21, 33, 100, 200]) {
    const durations = Array.from({ length: target }, (_, count) => counterVibration(count, target))
    const amplitudes = Array.from({ length: target }, (_, count) => counterAmplitude(count, target))
    assert.equal(durations[0], 10)
    assert.equal(durations.at(-1), 90)
    assert.equal(amplitudes[0], 40)
    assert.equal(amplitudes.at(-1), 255)
    for (let i = 1; i < target; i++) {
      assert.ok(durations[i] >= durations[i - 1])
      assert.ok(amplitudes[i] >= amplitudes[i - 1])
    }
  }
  assert.deepEqual([0, 1, 2].map(count => counterVibration(count, 3)), [10, 50, 90])
  assert.deepEqual(counterVibration(0, 1), [25, 45, 25])
  assert.equal(counterAmplitude(0, 1), undefined)
})
