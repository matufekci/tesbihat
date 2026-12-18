// count is the value before this tap. Repeated counts use a steady pulse,
// then the last three use 20%, 60%, and 100% amplitude respectively.
// Browsers and Android motors without amplitude control use duration instead.
function stage(count, target) {
  const current = Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0
  const remaining = target - current
  if (remaining <= 1) return 3
  if (remaining === 2) return 2
  if (remaining === 3) return 1
  return 0
}

export function counterVibration(count, target) {
  if (!Number.isFinite(target) || target <= 1) return [25, 45, 25]
  return [25, 45, 90, 300][stage(count, target)]
}

// Android amplitude range is 1–255. Motors without control may ignore it.
export function counterAmplitude(count, target) {
  if (!Number.isFinite(target) || target <= 1) return undefined
  return [51, 51, 153, 255][stage(count, target)]
}
