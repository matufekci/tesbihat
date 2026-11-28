// Android WebView does not reliably expose the browser vibration API. Use the
// native bridge there and retain the web API for supported browsers.
export function vibrate(pattern, enabled = true, amplitude, environment = globalThis) {
  if (!enabled) return
  try {
    const capacitor = environment.Capacitor
    if (capacitor?.getPlatform?.() === 'android') {
      const plugin = capacitor.Plugins?.DeviceVibration
      if (plugin?.vibrate) {
        Promise.resolve(plugin.vibrate({ pattern: Array.isArray(pattern) ? pattern : [pattern], amplitude })).catch(() => {})
        return
      }
    }
    environment.navigator?.vibrate?.(pattern)
  } catch { /* Unsupported or unavailable on this device. */ }
}
