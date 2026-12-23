import type { Point } from '../core/contracts'

// Longitudinal section through the bakery hill, from the beach to the southern ridge.
const section = [
  [-29, .12], [-18, .72], [-11, .50], [13, 3.62],
  [33, 1.44], [55, 4.1], [68, 3.2], [135, 13],
] as const

function smooth(t: number) {
  const u = Math.min(1, Math.max(0, t))
  return u * u * (3 - 2 * u)
}

export function vertexHeight(x: number, z: number) {
  if (z < -29) {
    const cove = .17 * Math.sin(x * .24) + .08 * Math.sin(x * .69)
    return .12 + (z + 29) * (.18 + cove * .18)
  }
  let y = section[0][1] as number
  for (let i = 1; i < section.length; i++) {
    const [start, low] = section[i - 1]!
    const [end, high] = section[i]!
    y = low + (high - low) * smooth((z - start) / (end - start))
    if (z <= end) break
  }
  const east = smooth((x - 2) / 24)
  const meadow = Math.sin((x - 20) / 11) * .85
  const west = smooth((-x - 2) / 30)
  return y + smooth((z + 29) / 18) * (east * meadow + west * 1.55)
    + 12 * smooth((Math.abs(x - 22) - 52) / 78)
}

// Match the two triangles of each metre square, including their shared diagonal.
export function height({ x, z }: Point) {
  const i = Math.floor(x), j = Math.floor(z)
  const u = x - i, v = z - j
  const b = vertexHeight(i + 1, j), c = vertexHeight(i, j + 1)
  return u + v <= 1
    ? vertexHeight(i, j) * (1 - u - v) + b * u + c * v
    : vertexHeight(i + 1, j + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u)
}
