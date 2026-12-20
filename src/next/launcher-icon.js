// Serialize native updates and discard choices superseded before they start.
let queue = Promise.resolve()
let revision = 0
export function updateLauncherIcon(plugin, theme) {
  const current = ++revision
  const result = queue.then(() => current === revision ? plugin.setTheme({ theme }) : undefined)
  queue = result.catch(() => {})
  return result
}
