// Tileable, seeded resin maps. No network, image decoding, or runtime randomness.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const smooth = value => value * value * (3 - 2 * value)
function hash(x, y, seed) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 144269)
  n = Math.imul(n ^ (n >>> 13), 1274126177)
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295
}
function noise(u, v, frequency, seed) {
  const x = u * frequency, y = v * frequency
  const ix = Math.floor(x), iy = Math.floor(y), fx = smooth(x - ix), fy = smooth(y - iy)
  const h = (dx, dy) => hash(((ix + dx) % frequency + frequency) % frequency, iy + dy, seed)
  const a = h(0, 0) * (1 - fx) + h(1, 0) * fx
  const b = h(0, 1) * (1 - fx) + h(1, 1) * fx
  return a * (1 - fy) + b * fy
}
export function resinMaps(size = 256, variant = 0) {
  const color = new Uint8ClampedArray(size * size * 4), surface = new Uint8ClampedArray(size * size * 4)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / (size - 1), v = y / (size - 1), seed = 23 + variant * 41
    const broad = noise(u, v, 3, seed), mid = noise(u, v, 7, seed + 5), fine = noise(u, v, 19, seed + 11)
    // Soft depth variations, rather than a flat sine-wave stripe on every bead.
    const cloud = clamp(.53 + (broad - .5) * .65 + (mid - .5) * .24 + (fine - .5) * .08, .12, .88)
    const inclusion = Math.max(0, noise(u, v, 31, seed + 17) - .7) * .22
    const depth = clamp(cloud - inclusion, 0, 1), p = (y * size + x) * 4
    color[p] = 58 + depth * 130; color[p + 1] = 27 + depth * 82; color[p + 2] = 9 + depth * 37; color[p + 3] = 255
    const micro = clamp(156 + (fine - .5) * 30 + (noise(u, v, 47, seed + 29) - .5) * 15, 125, 185)
    surface[p] = micro; surface[p + 1] = micro; surface[p + 2] = micro; surface[p + 3] = 255
  }
  return { color, surface }
}
