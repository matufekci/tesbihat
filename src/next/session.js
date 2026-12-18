import { CITIES } from '../data/cities.js'
import { getStepsFor } from '../data/vird.js'

export const STORAGE_KEY = 'ruhi.next.preview.v1'
export const PRAYERS = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']
export const THEMES = ['system', 'dark', 'light', 'amoled', 'rose', 'rose-dark']
const LANGUAGES = ['tr', 'ar', 'de', 'fr', 'en']
const TARGETS = [20, 100, 200]
const REMINDER_DELAYS = [5,10,15,20,30,45,60]
export function localDay(date = new Date()) { return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}` }

export function cleanProgress(prayer, value) {
  const steps = getStepsFor(prayer, 'tr')
  const target = TARGETS.includes(value?.target) ? value.target : 20
  const index = Number.isInteger(value?.index) ? Math.max(0, Math.min(steps.length - 1, value.index)) : 0
  const counts = {}
  for (const step of steps) {
    if (step.type !== 'counter') continue
    const raw = value?.counts?.[step.id]
    if (!Number.isInteger(raw) || raw < 0) continue
    counts[step.id] = Math.min(raw, step.id === 'la-ilahe' ? 200 : (step.target ?? 1))
  }
  const day = typeof value?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value.day) ? value.day : localDay()
  return { index, counts, target, day, done: value?.done === true }
}

export function progressForDay(prayer, value, day, preserve = false) {
  const progress = cleanProgress(prayer, value)
  return progress.day === day || preserve ? progress : { ...cleanProgress(prayer, null), day }
}

export function parseSession(value, day = localDay()) {
  const raw = value && typeof value === 'object' ? value : {}
  const prayer = PRAYERS.includes(raw.prayer) ? raw.prayer : 'sabah'
  const progress = {}
  const active = raw.screen === 'read' || raw.screen === 'complete'
  for (const id of PRAYERS) progress[id] = progressForDay(id, raw.progress?.[id], day, active && id === prayer)
  return {
    prayer, progress,
    lang: LANGUAGES.includes(raw.lang) ? raw.lang : 'tr',
    theme: THEMES.includes(raw.theme) ? raw.theme : 'dark',
    screen: ['home', 'read', 'complete'].includes(raw.screen) ? raw.screen : 'home',
    setupComplete: raw.setupComplete !== false,
    vibration: raw.vibration === true,
    sound: raw.sound !== false,
    cityId: CITIES.some(c=>c.id===raw.cityId) ? raw.cityId : '',
    gps: Number.isFinite(raw.gps?.lat) && Math.abs(raw.gps.lat)<=90 && Number.isFinite(raw.gps?.lng) && Math.abs(raw.gps.lng)<=180 ? {lat:raw.gps.lat,lng:raw.gps.lng} : null,
    onlineTimes: raw.onlineTimes === true,
    autoPrayer: raw.autoPrayer === true,
    remindersEnabled: raw.remindersEnabled === true,
    reminders: Object.fromEntries(PRAYERS.map(id => [id, {enabled:raw.reminders?.[id]?.enabled !== false, delay:REMINDER_DELAYS.includes(raw.reminders?.[id]?.delay) ? raw.reminders[id].delay : 15}])),
    fontScale: Number.isFinite(raw.fontScale) ? Math.max(.75, Math.min(1.6, raw.fontScale)) : 1,
  }
}

// Set a comfortable starting point once; saved user choices are never overwritten on resize.
export function initialFontScale(width) {
  if (!Number.isFinite(width) || width <= 0) return 1
  if (width <= 320) return .75
  if (width <= 360) return .8
  if (width <= 420) return .85
  if (width <= 480) return .9
  return 1
}

export function loadSession(storage) {
  try {
    const saved=(storage ?? globalThis.localStorage)?.getItem(STORAGE_KEY)
    // Preserve every existing preview preference; match the original defaults only on first install.
    const firstVisit=saved === null || saved === undefined
    return parseSession(firstVisit ? {cityId:'diyarbakir',autoPrayer:true,vibration:true,onlineTimes:true,setupComplete:false,fontScale:initialFontScale(globalThis.innerWidth)} : JSON.parse(saved))
  }
  catch { return parseSession(null) }
}

export function saveSession(value, storage) {
  try { (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(parseSession(value))); return true }
  catch { return false }
}
