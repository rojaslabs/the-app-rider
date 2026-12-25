// The shoreline is shared by the relief, the bicycle and both maps.
export const island = { x: 22, z: -250, level: 2.2, landing: -148 }

function radius(a: number) {
  const u = Math.abs(Math.cos(a)) / 150, v = Math.abs(Math.sin(a)) / 120
  return (u ** 3 + v ** 3) ** (-1 / 3) + 5 * Math.sin(5 * a) + 3 * Math.sin(9 * a)
}

export function coast(a: number, inset = 0) {
  const r = radius(a) - inset
  return { x: island.x + r * Math.cos(a), z: island.z + r * Math.sin(a) }
}

// Signed distance along a ray from the centre. Positive on dry land.
export function inland(x: number, z: number) {
  const u = x - island.x, v = z - island.z
  return radius(Math.atan2(v, u)) - Math.hypot(u, v)
}

export const shoreline = Array.from({ length: 160 }, (_, i) => coast(i * Math.PI / 80))
