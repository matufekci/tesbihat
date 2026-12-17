import { locationTimeZone } from '../lib/prayer.js'
export function matchingTimeZone(lat, lng, deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const zone = locationTimeZone(lat, lng)
  if (!zone || !deviceZone) return false
  try { const canonical = value => new Intl.DateTimeFormat('en', { timeZone: value }).resolvedOptions().timeZone; return canonical(zone) === canonical(deviceZone) }
  catch { return false }
}
