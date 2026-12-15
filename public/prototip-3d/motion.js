// Small artistic approximation of cord tension; not a mechanical rope solver.
export function cordDeflection(x, tension) {
  return -.12 * tension * Math.exp(-x * x * .6)
}

export function cordSlope(x, tension) {
  return .144 * tension * x * Math.exp(-x * x * .6)
}

// Stable across a bead wrapping from one side of the preview to the other.
export function beadVariant(index, whole, variants = 3) {
  return (((index + whole) % variants) + variants) % variants
}
