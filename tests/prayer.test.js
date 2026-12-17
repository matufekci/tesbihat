import test from 'node:test'
import assert from 'node:assert/strict'
import { offlineTimes, fetchTimes, minutesOf, prayerState, timeUntilVakitEnds } from '../src/lib/prayer.js'

const timings = { Imsak: '05:00', Sunrise: '06:30', Dhuhr: '12:00', Asr: '15:30', Maghrib: '18:00', Isha: '19:30' }

test('offline prayer calculation returns parseable local times', () => {
  const result = offlineTimes(new Date(2026, 0, 15, 12), 37.91, 40.24)
  for (const key of ['Imsak', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
    assert.match(result[key], /^\d{2}:\d{2}$/)
    assert.ok(minutesOf(result[key]) >= 0 && minutesOf(result[key]) < 1440)
  }
})

test('next-prayer countdown crosses to next-day Fajr without becoming negative', () => {
  const afternoon = prayerState(timings, new Date(2026, 0, 15, 14, 0))
  assert.equal(afternoon.next.id, 'ikindi')
  assert.equal(afternoon.nextInMin, 90)
  const night = prayerState(timings, new Date(2026, 0, 15, 20, 0))
  assert.equal(night.next.tomorrow, true)
  assert.equal(night.nextInMin, 540)
})

test('failed prayer-time network request safely falls back to offline calculation', async () => {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async () => { throw new Error('offline') }
  try {
    const date = new Date(2026, 0, 15, 12)
    const result = await fetchTimes({ lat: 37.91, lng: 40.24, date, lang: 'tr' })
    assert.equal(result.source, 'offline')
    assert.match(result.timings.Imsak, /^\d{2}:\d{2}$/)
    assert.ok(result.hijri)
  } finally {
    globalThis.fetch = previousFetch
  }
})

test('invalid times are rejected instead of entering calculations', () => {
  for (const value of ['24:00', '12:60', 'noon', '', null, '10:30extra']) assert.equal(minutesOf(value), null)
  assert.equal(minutesOf('9:05'), 545)
})

test('malformed API prayer times fall back to offline calculations', async () => {
  const previousFetch = globalThis.fetch
  globalThis.fetch = async () => ({ ok: true, json: async () => ({ data: { timings: { ...timings, Fajr: '99:99' } } }) })
  try {
    const result = await fetchTimes({ lat: 37.91, lng: 40.24, date: new Date(2026, 0, 15, 12) })
    assert.equal(result.source, 'offline')
    assert.notEqual(result.timings.Imsak, '99:99')
  } finally { globalThis.fetch = previousFetch }
})


test('online calculation uses Fajr instead of the API pre-Fajr Imsak and explicitly requests standard Asr', async () => {
  const previousFetch = globalThis.fetch
  let requested
  globalThis.fetch = async (url) => {
    requested = url
    return { ok: true, json: async () => ({ data: { timings: { ...timings, Imsak: '04:50', Fajr: '05:00' } } }) }
  }
  try {
    const result = await fetchTimes({ lat: 37.91, lng: 40.24, date: new Date(2026, 10, 16, 12) })
    assert.equal(result.source, 'aladhan')
    assert.equal(result.timings.Imsak, '05:00')
    assert.equal(new URL(requested).searchParams.get('school'), '0')
  } finally { globalThis.fetch = previousFetch }
})

test('prayer countdown ends at sunrise, indicates the gap and uses tomorrow for night', () => {
  const tomorrow = { ...timings, Imsak: '05:10' }
  const at = (h, m) => new Date(2026, 10, 16, h, m)
  assert.equal(timeUntilVakitEnds(timings, tomorrow, at(6, 20)), '00:10')
  assert.equal(timeUntilVakitEnds(timings, tomorrow, at(6, 30)), 'afterSunrise')
  assert.equal(timeUntilVakitEnds(timings, tomorrow, at(11, 59)), 'afterSunrise')
  assert.equal(timeUntilVakitEnds(timings, tomorrow, at(12, 0)), '03:30')
  assert.equal(timeUntilVakitEnds(timings, tomorrow, at(23, 0)), '06:10')
  assert.equal(timeUntilVakitEnds({ ...timings, Sunrise: null }, tomorrow, at(8, 0)), null)
})

test('offline method approximates published reference timetables in Istanbul time', () => {
  // Sources and limits: tests/PRAYER_VALIDATION.md. These examples are not a universal accuracy guarantee.
  const prior = process.env.TZ
  process.env.TZ = 'Europe/Istanbul'
  try {
    const cases = [
      [2025, 12, 31, 41.01, 28.98, ['06:50', '08:22', '13:12', '15:31', '17:52', '19:19']],
      [2026, 1, 1, 41.01, 28.98, ['06:50', '08:22', '13:12', '15:32', '17:53', '19:19']],
      [2026, 11, 16, 37.91, 40.24, ['05:29', '06:53', '12:09', '14:51', '17:14', '18:33']],
      [2026, 11, 16, 41.01, 28.98, ['06:17', '07:45', '12:54', '15:28', '17:52', '19:15']],
      [2026, 11, 16, 39.93, 32.86, ['06:01', '07:27', '12:38', '15:16', '17:39', '19:01']],
      [2026, 3, 21, 37.91, 40.24, ['04:54', '06:15', '12:31', '15:57', '18:38', '19:54']],
      [2026, 6, 21, 41.01, 28.98, ['03:24', '05:25', '13:11', '17:11', '20:47', '22:38']],
    ]
    const keys = ['Imsak', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']
    for (const [y, month, day, lat, lng, expected] of cases) {
      const got = offlineTimes(new Date(y, month - 1, day, 12), lat, lng)
      keys.forEach((key, i) => assert.ok(Math.abs(minutesOf(got[key]) - minutesOf(expected[i])) <= 2, `${y}-${month}-${day} ${lat} ${key}: ${got[key]} vs ${expected[i]}`))
    }
  } finally { if (prior === undefined) delete process.env.TZ; else process.env.TZ = prior }
})

test('offline-only mode never requests online prayer data', async () => {
  const previousFetch = globalThis.fetch
  globalThis.fetch = () => { throw new Error('network should not be called') }
  try {
    const result = await fetchTimes({ lat: 37.91, lng: 40.24, date: new Date(2026, 0, 15, 12), offlineOnly: true })
    assert.equal(result.source, 'offline')
    assert.match(result.timings.Imsak, /^\d{2}:\d{2}$/)
  } finally { globalThis.fetch = previousFetch }
})

test('location time-zone lookup works offline and handles invalid coordinates', async () => {
  const { locationTimeZone } = await import('../src/lib/prayer.js')
  assert.equal(locationTimeZone(37.91, 40.24), 'Europe/Istanbul')
  assert.equal(locationTimeZone(52.52, 13.405), 'Europe/Berlin')
  assert.equal(locationTimeZone(1000, 0), null)
})

test('offline calculation uses the device date’s daylight-saving offset', () => {
  const prior = process.env.TZ
  try {
    for (const [month, day, expectedOffset] of [[0, 15, 60], [6, 15, 120]]) {
      process.env.TZ = 'UTC'
      const utc = offlineTimes(new Date(2026, month, day, 12), 52.52, 13.405)
      process.env.TZ = 'Europe/Berlin'
      const berlin = offlineTimes(new Date(2026, month, day, 12), 52.52, 13.405)
      for (const key of ['Imsak', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha']) {
        if (utc[key] == null) { assert.equal(berlin[key], null); continue }
        assert.equal((minutesOf(berlin[key]) - minutesOf(utc[key]) + 1440) % 1440, expectedOffset, `${month}/${key}`)
      }
    }
  } finally { if (prior === undefined) delete process.env.TZ; else process.env.TZ = prior }
})

test('polar dates return unavailable sunrise and sunset instead of fabricated times', () => {
  const prior = process.env.TZ
  process.env.TZ = 'Europe/Oslo'
  try {
    for (const date of [new Date(2026, 5, 21, 12), new Date(2026, 11, 21, 12)]) {
      const result = offlineTimes(date, 78.22, 15.65)
      assert.equal(result.Sunrise, null)
      assert.equal(result.Maghrib, null)
      assert.equal(result.Sunset, null)
    }
  } finally { if (prior === undefined) delete process.env.TZ; else process.env.TZ = prior }
})

test('next prayer uses tomorrow imsak only after the last prayer and refuses incomplete days', async () => {
  const {nextPrayer}=await import('../src/next/next-prayer.js')
  const today={Imsak:'05:10',Dhuhr:'12:10',Asr:'15:20',Maghrib:'18:10',Isha:'19:40'}
  const tomorrow={Imsak:'05:11'}
  assert.deepEqual(nextPrayer(today,tomorrow,new Date(2026,0,1,15,20)),{id:'aksam',time:'18:10',tomorrow:false})
  assert.deepEqual(nextPrayer(today,tomorrow,new Date(2026,0,1,23,0)),{id:'sabah',time:'05:11',tomorrow:true})
  assert.equal(nextPrayer({...today,Asr:null},tomorrow,new Date(2026,0,1,23,0)),null)
  assert.equal(nextPrayer(today,{Imsak:null},new Date(2026,0,1,23,0)),null)
})
