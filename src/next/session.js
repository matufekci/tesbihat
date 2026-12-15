import { getStepsFor } from '../data/vird.js'

export const STORAGE_KEY = 'ruhi.next.preview.v1'
export const PRAYERS = ['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi']
export const THEMES = ['system', 'dark', 'light', 'amoled', 'rose', 'rose-dark']
const LANGUAGES = ['tr', 'ar', 'de', 'fr', 'en']
const TARGETS = [20, 100, 200]

export function cleanProgress(prayer, value) {
  const steps = getStepsFor(prayer, 'tr')
  const target = TARGETS.includes(value?.target) ? value.target : 20
  const index = Number.isInteger(value?.index) ? Math.max(0, Math.min(steps.length - 1, value.index)) : 0
  const counts = {}
  for (const step of steps) {
    if (step.type !== 'counter') continue
    const raw = value?.counts?.[step.id]
    if (!Number.isInteger(raw) || raw < 0) continue
    counts[step.id] = Math.min(raw, step.id === 'la-ilahe' ? target : (step.target ?? 1))
  }
  return { index, counts, target }
}

export function parseSession(value) {
  const raw = value && typeof value === 'object' ? value : {}
  const prayer = PRAYERS.includes(raw.prayer) ? raw.prayer : 'sabah'
  const progress = {}
  for (const id of PRAYERS) progress[id] = cleanProgress(id, raw.progress?.[id])
  return {
    prayer, progress,
    lang: LANGUAGES.includes(raw.lang) ? raw.lang : 'tr',
    theme: THEMES.includes(raw.theme) ? raw.theme : 'dark',
    screen: ['home', 'read', 'complete'].includes(raw.screen) ? raw.screen : 'home',
    vibration: raw.vibration === true,
    fontScale: Number.isFinite(raw.fontScale) ? Math.max(.75, Math.min(1.6, raw.fontScale)) : 1,
  }
}

export function loadSession(storage) {
  try { return parseSession(JSON.parse((storage ?? globalThis.localStorage)?.getItem(STORAGE_KEY) ?? 'null')) }
  catch { return parseSession(null) }
}

export function saveSession(value, storage) {
  try { (storage ?? globalThis.localStorage).setItem(STORAGE_KEY, JSON.stringify(parseSession(value))); return true }
  catch { return false }
}
