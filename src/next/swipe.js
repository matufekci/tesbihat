// A complete bead-length movement stays reachable on phones and large screens.
export function dragFraction(deltaX, width) {
  const distance = Math.max(90, Math.min(150, width * .35))
  return Math.max(0, Math.min(1, -deltaX / distance))
}

export function commitsDrag(fraction) {
  return fraction >= .3
}
