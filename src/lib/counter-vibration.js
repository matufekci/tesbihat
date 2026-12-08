// The count is the value before this tap. Scale every tap over the chosen target.
// Browsers and motors without amplitude control distinguish taps by duration.
function progress(count, target) {
  if (!Number.isFinite(target) || target <= 1) return 1
  const current = Number.isFinite(count) ? Math.max(0, count) : 0
  return Math.min(1, current / (target - 1))
}

export function counterVibration(count, target) {
  if (target <= 1) return [25, 45, 25]
  return Math.round(10 + 80 * progress(count, target))
}

// Android supports amplitudes 1–255 when the device motor provides control.
export function counterAmplitude(count, target) {
  if (target <= 1) return undefined
  return Math.round(40 + 215 * progress(count, target))
}
