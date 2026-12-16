// Serialize operations so an older slow configure cannot overwrite a later cancel.
let pending = Promise.resolve()
export function updateNativeReminders(planner, plan) {
  const operation = pending.then(() => plan ? planner.configure(plan) : planner.cancel())
  pending = operation.catch(() => {})
  return operation
}
