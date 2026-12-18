import test from 'node:test'
import assert from 'node:assert/strict'
import { counterVibration, counterAmplitude } from '../src/lib/counter-vibration.js'

test('repeated counters keep a steady pulse and signal the last three taps', () => {
  for (const target of [3, 4, 20, 21, 33, 100, 200]) {
    const durations = Array.from({ length: target }, (_, count) => counterVibration(count, target))
    const amplitudes = Array.from({ length: target }, (_, count) => counterAmplitude(count, target))
    assert.deepEqual(durations.slice(-3), [45, 90, 300])
    assert.deepEqual(amplitudes.slice(-3), [51, 153, 255])
    assert.ok(durations.slice(0, -3).every(value => value === 25))
    assert.ok(amplitudes.slice(0, -3).every(value => value === 51))
  }
  // A two-count zikr starts at the penultimate stage; it cannot have three taps.
  assert.deepEqual([0, 1].map(count => counterVibration(count, 2)), [90, 300])
  assert.deepEqual([0, 1].map(count => counterAmplitude(count, 2)), [153, 255])
  assert.deepEqual(counterVibration(0, 1), [25, 45, 25])
  assert.equal(counterAmplitude(0, 1), undefined)
})
