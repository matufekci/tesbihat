import test from 'node:test'
import assert from 'node:assert/strict'
import { COMMON_STEPS } from '../src/data/vird.js'
import { samples } from '../public/tasarim-atolyesi/sample-data.js'

test('design preview uses unchanged text from the existing application', () => {
  for (const [key, id] of [['short', 'tesbih'], ['long', 'euzu-besmele-kursi']]) {
    const actual = COMMON_STEPS.find(step => step.id === id)
    for (const field of ['title', 'arabic', 'latin', 'meaning']) assert.deepEqual(samples[key][field], actual[field])
  }
})
