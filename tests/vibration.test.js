import test from 'node:test'
import assert from 'node:assert/strict'
import { vibrate } from '../src/lib/vibration.js'
import { counterAmplitude } from '../src/lib/counter-vibration.js'

test('Android uses the native vibration bridge and passes intensity', () => {
  const calls = []
  const env = { Capacitor: { getPlatform: () => 'android', Plugins: { DeviceVibration: { vibrate: args => { calls.push(args); return Promise.resolve() } } } }, navigator: { vibrate: () => { throw Error('web fallback should not run') } } }
  vibrate(20, true, 80, env)
  vibrate([40, 80, 40], true, undefined, env)
  vibrate(90, false, 255, env)
  assert.deepEqual(calls, [{ pattern: [20], amplitude: 80 }, { pattern: [40, 80, 40], amplitude: undefined }])
})

test('web vibration fallback respects the setting and unsupported environments', () => {
  const calls = []
  const env = { navigator: { vibrate: pattern => calls.push(pattern) } }
  vibrate(45, true, 160, env)
  vibrate(90, false, 255, env)
  vibrate(20, true, 80, {})
  assert.deepEqual(calls, [45])
})

test('final three taps request progressively stronger native amplitude', () => {
  assert.deepEqual([29, 30, 31, 32].map(count => counterAmplitude(count, 33)), [undefined, 80, 160, 255])
  assert.deepEqual([0, 1].map(count => counterAmplitude(count, 2)), [160, 255])
  assert.equal(counterAmplitude(0, 1), undefined)
})
