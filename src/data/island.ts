// The shoreline is shared by the relief, the bicycle and both maps.
export const island = { x: 22, z: -250, level: 2.2, landing: -148 }

// Smooth eastern lobe for Playa Brisa (a = 0 points east).
export const beachArc = (a: number) => Math.max(0, Math.cos(a)) ** 2.2

function radius(a: number) {
  const u = Math.abs(Math.cos(a)) / 150, v = Math.abs(Math.sin(a)) / 120
  return (u ** 3 + v ** 3) ** (-1 / 3) + 5 * Math.sin(5 * a) + 3 * Math.sin(9 * a) + 56 * beachArc(a)
}

// Vertical rise per metre inland from the waterline: steep coves elsewhere, wide gentle sand to the east.
export const beachSlope = (a: number) => .22 - .183 * beachArc(a)

// 0..1 coverage of Playa Brisa's golden sand, beginning right before the PLAYA BRISA archway (x ≈ 142).
export function beachSand(x: number, z: number) {
  const clamp = (t: number) => Math.max(0, Math.min(1, t))
  const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c) }
  const east = smooth((x - 135) / 6)
  const span = 1 - smooth((Math.abs(z - island.z) - 56) / 22)
  return east * span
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
