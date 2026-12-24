import type { Loft, Page, Point } from '../../core/shapes/loft'
import { shade } from './cloth'

// What makes one face different from the next. Every number is 1 on average.
export type Face = {
  jaw?: number, chin?: number, nose?: number, wide?: number, cheeks?: number
  long?: number // from the eyes to the chin
  eyes?: string, size?: number, open?: number, brows?: number // thickness of the eyebrows
  tilt?: number // of the eyebrows: worried below 0, stern above
  smile?: number, lips?: string, age?: number, freckles?: boolean, blush?: number, stubble?: number
}
export const skull = 2

// Faces are carved: a few solids melted together, seen from the middle of the head.
const ball = (x: number, y: number, z: number, a: number, b: number, c: number) => {
  const near = Math.hypot(x / a, y / b, z / c), slope = Math.hypot(x / a ** 2, y / b ** 2, z / c ** 2)
  return slope ? near * (near - 1) / slope : -Math.min(a, b, c)
}
const rod = (x: number, y: number, z: number, from: Point, to: Point, r0: number, r1: number) => {
  const dx = to[0] - from[0], dy = to[1] - from[1], dz = to[2] - from[2], px = x - from[0], py = y - from[1], pz = z - from[2]
  const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)))
  return Math.hypot(px - dx * t, py - dy * t, pz - dz * t) - r0 - (r1 - r0) * t
}
const melt = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k / 4 }

// Rows from the crown to the throat, in degrees, closer together over the eyes, the nose and the mouth.
const rows = [90, 74, 60, 48, 38, 30, 23, 17, 12, 8, 4, 1, -2, -5, -8, -12, -16, -20, -23, -26, -30, -34, -38, -42, -47, -53, -60, -69, -80]
const cols = 34, rad = Math.PI / 180
const turn = (u: number) => Math.PI * (.36 * u + .64 * u ** 3) // more columns on the face than behind

export function createHead(face: Face, k: number, pivot: Point) {
  const { jaw = 1, chin = 1, nose = 1, wide = 1, cheeks = 1, long = 1 } = face
  const solid = (x: number, height: number, z: number) => {
    const ax = Math.abs(x), y = height < 0 ? height / long : height
    let d = ball(x, y - .034, z + .016, .076 * wide, .083, .095)
    d = melt(d, ball(x, y + .038, z - .016, .058 * jaw * wide, .068, .066), .04)
    d = melt(d, rod(ax, y, z, [.05 * jaw * wide, -.05, .004], [.02 * jaw, -.1, .058], .013, .013), .034)
    d = melt(d, ball(ax, y + .1, z - .064, .021 * jaw, .017 * chin, .018), .026)
    d = melt(d, ball(ax - .044 * wide, y + .027, z - .056, .021, .017, .021 * cheeks), .026)
    d = melt(d, ball(ax - .03 * wide, y + .054, z - .05, .025 * cheeks, .027, .027 * cheeks), .03)
    d = melt(d, rod(ax, y, z, [.012, .02, .084], [.047 * wide, .024, .062], .008, .007), .02)
    const socket = -ball(ax - .033, y + .003, z - .111, .023, .015, .02)
    d = -melt(-d, -socket, .02)
    d = melt(d, ball(ax - .0325, y + .004, z - .0735, .0165, .0155, .0155), .005)
    d = melt(d, rod(x, y, z, [0, .014, .089], [0, -.033, .106 + .006 * nose], .006 * nose, .0112 * nose), .014)
    d = melt(d, ball(ax - .0115 * nose, y + .037, z - .1, .0078 * nose, .0072, .0095), .008)
    d = melt(d, ball(x, y + .0625, z - .0805, .029, .005, .0115), .01)
    return melt(d, ball(x, y + .0725, z - .079, .022, .0055, .0115), .01)
  }
  // Distance from the middle of the head to the skin, looking `yaw` to the side and `pitch` up.
  const radius = (yaw: number, pitch: number) => {
    const c = Math.cos(pitch), dx = Math.sin(yaw) * c, dy = Math.sin(pitch), dz = Math.cos(yaw) * c
    let r = .135
    for (let i = 0; i < 20; i++) {
      const d = solid(dx * r, dy * r, dz * r)
      r -= d * .95
      if (Math.abs(d) < 3e-4) break
    }
    return Math.max(.02, r)
  }
  const place = (x: number, y: number, z: number): Point => [pivot[0] + x * k, pivot[1] + (y + .122) * k, pivot[2] + (z + .004) * k]
  // A point over the skin, by direction in degrees and how far it stands out.
  const over = (yaw: number, pitch: number, lift = 0): Point => {
    const a = yaw * rad, b = pitch * rad, r = radius(a, b) + lift, c = Math.cos(b) * r
    return place(Math.sin(a) * c, Math.sin(b) * r, Math.cos(a) * c)
  }
  return { k, radius, place, over, solid }
}
export type Head = ReturnType<typeof createHead>

export function drawHead(body: Loft, head: Head, skin: string, face: Face, hair: string | undefined, scalp: (yaw: number, y: number) => number) {
  const wide = 288, tall = 256
  const { eyes = '#4a3626', size = 1, open = 1, brows = 1, tilt = 0, smile = 1, age = 0, blush = 1, stubble = 0 } = face
  const lips = face.lips ?? shade(skin, .84, '#b8453f', .34)
  // From the front of the face to the page.
  const at = (x: number, height: number): readonly [number, number] => {
    const y = height < 0 ? height * (face.long ?? 1) : height
    let z = .13
    for (let i = 0; i < 16; i++) { const d = head.solid(x, y, z); if (d < 4e-4) break; z -= d * .95; if (z < 0) break }
    const yaw = Math.atan2(x, z), pitch = Math.atan2(y, Math.hypot(x, z)) / rad
    let u = 0
    for (let i = 0; i < 12; i++) u -= (turn(u) - yaw) / (Math.PI * (.36 + 1.92 * u * u))
    let row = 1
    while (row < rows.length - 1 && rows[row]! > pitch) row++
    const v = (row - 1 + (rows[row - 1]! - pitch) / (rows[row - 1]! - rows[row]!)) / (rows.length - 1)
    return [1 + (u + 1) / 2 * (wide - 2), 1 + v * (tall - 2)]
  }
  const page = body.page(wide, tall, brush => {
    const trace = (points: readonly (readonly [number, number])[]) => { brush.beginPath(); points.forEach(([x, y], i) => brush[i ? 'lineTo' : 'moveTo'](...at(x, y))) }
    const area = (points: readonly (readonly [number, number])[], color: string, alpha = 1) => { trace(points); brush.closePath(); brush.globalAlpha = alpha; brush.fillStyle = color; brush.fill(); brush.globalAlpha = 1 }
    const line = (points: readonly (readonly [number, number])[], color: string, width: number, alpha = 1) => { trace(points); brush.globalAlpha = alpha; brush.strokeStyle = color; brush.lineWidth = width; brush.stroke(); brush.globalAlpha = 1 }
    const cloud = (x: number, y: number, r: number, color: string, alpha: number, squash = 1) => {
      const [px, py] = at(x, y)
      brush.save()
      brush.translate(px, py)
      brush.scale(1, squash)
      const g = brush.createRadialGradient(0, 0, 0, 0, 0, r)
      g.addColorStop(0, color); g.addColorStop(1, `${color}00`)
      brush.globalAlpha = alpha
      brush.fillStyle = g
      brush.fillRect(-r, -r, 2 * r, 2 * r)
      brush.restore()
    }
    const oval = (x: number, y: number, w: number, h: number, n = 14) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * w, y + Math.sin(i / n * Math.PI * 2) * h] as const)
    const dark = shade(skin, .62, '#8a3a34'), warm = shade(skin, .92, '#e2553f')
    brush.fillStyle = skin
    brush.fillRect(0, 0, wide, tall)
    // Light from above, warmer cheeks, nose and ears, and a cooler chin.
    const fall = brush.createLinearGradient(0, tall * .35, 0, tall)
    fall.addColorStop(0, `${dark}00`); fall.addColorStop(.62, `${dark}10`); fall.addColorStop(.86, `${dark}66`); fall.addColorStop(1, `${dark}aa`)
    brush.fillStyle = fall
    brush.fillRect(0, 0, wide, tall)
    for (const side of [-1, 1]) {
      cloud(side * .047, -.036, 24, warm, .42 * blush, .8)
      cloud(side * .032, .004, 21, dark, .36, .72)
      cloud(side * .012, -.043, 7, dark, .4, .7)
    }
    cloud(0, -.034, 13, warm, .34 * blush)
    cloud(0, -.0835, 13, dark, .22, .4)
    if (stubble && hair) for (let i = 0; i < 3; i++) cloud((i - 1) * .034, -.082 + Math.abs(i - 1) * .018, 34, shade(hair, .9), .34 * stubble, .8)
    if (age) for (const side of [-1, 1]) {
      line([[side * .019, -.037], [side * .027, -.049], [side * .031, -.062]], dark, 1.6, .5 * age)
      line([[side * .05, -.001], [side * .058, .003]], dark, 1.2, .45 * age)
      line([[side * .05, -.007], [side * .058, -.009]], dark, 1.2, .45 * age)
      line([[side * .02, -.018], [side * .033, -.022], [side * .044, -.018]], dark, 1.3, .4 * age)
    }
    if (age) for (const y of [.046, .056]) line([[-.028, y], [0, y + .002], [.028, y]], dark, 1.2, .28 * age)
    if (face.freckles) for (let i = 0; i < 26; i++) { const x = ((i * 37) % 27 - 13) / 13 * .056, y = -.018 - ((i * 17) % 11) / 11 * .024; area(oval(x, y, .0011, .0011, 6), '#a85a34', .55) }
    for (const side of [-1, 1]) {
      const X = (x: number) => side * (.0325 + x * size), lift = .0105 * open
      const upper = [[-.0155, -.0072], [-.011, .0004 * open], [-.004, lift - .0045], [.004, lift - .004], [.011, lift - .0068], [.0172, -.0035]].map(([x, y]) => [x!, -.0035 + (y! + .0035) * size] as const)
      const lower = [[.0125, -.0098], [.004, -.0125], [-.005, -.0122], [-.012, -.0098]].map(([x, y]) => [x!, -.0035 + (y! + .0035) * size] as const)
      const almond = [...upper, ...lower].map(([x, y]) => [X(x), y] as const)
      area(almond, '#f7f0e6')
      brush.save()
      trace(almond); brush.closePath(); brush.clip()
      area(oval(X(.0004), -.0035, .0084 * size, .0088 * size, 18), shade(eyes, .55))
      area(oval(X(.0004), -.0038, .0072 * size, .0076 * size, 18), eyes)
      area(oval(X(.0004), -.0062, .0052, .0042, 12), shade(eyes, 1.5), .5)
      area(oval(X(.0004), -.0035, .0038 * size, .0041 * size, 12), '#17110f')
      line(upper.map(([x, y]) => [X(x), y - .001] as const), '#2a1a18', 5, .3)
      brush.restore()
      area(oval(.0325 * side + .0032, -.0004 * size, .0019 * size, .002 * size, 9), '#ffffff')
      line(upper.map(([x, y]) => [X(x), y] as const), '#241614', 2.6)
      line([[X(.0165), -.0035], [X(.0205), -.0012]], '#241614', 1.8)
      line(lower.map(([x, y]) => [X(x), y] as const), dark, 1.1, .7)
      line([[-.013, .0045], [-.004, .0098 * open], [.006, .0098 * open], [.0175, .0035]].map(([x, y]) => [X(x!), y!] as const), dark, 1.4, .6)
      if (brows) {
        const t = tilt * .006, b = .0052 * brows
        area([[-.0175, .0195 - t], [-.006, .0232 - t * .3], [.008, .0246 + t * .4], [.0245, .0178 + t * .6], [.008, .0246 - b + t * .4], [-.006, .0232 - b * 1.2 - t * .3], [-.0175, .0195 - b * 1.1 - t]].map(([x, y]) => [X(x!), y!] as const), hair ? shade(hair, .72) : '#6a5a4e', .92)
      }
      area(oval(side * .0072, -.0455, .0034, .0018, 8), dark, .85)
    }
    const up = .0036 * smile, full = face.lips ? 1.15 : .8, m = -.0665, mouth = [[-.027, m + up], [-.016, m - .0002], [-.005, m + .0004], [0, m - .0008], [.005, m + .0004], [.016, m - .0002], [.027, m + up]] as const
    area([...mouth, [.014, m + .0052 * full], [.0045, m + .0075 * full], [0, m + .0062 * full], [-.0045, m + .0075 * full], [-.014, m + .0052 * full]], shade(lips, .88))
    area([...mouth, [.016, m - .0066 * full], [.006, m - .0105 * full], [-.006, m - .0105 * full], [-.016, m - .0066 * full]], lips)
    line([[-.007, m - .006 * full], [.007, m - .006 * full]], '#ffffff', 2, .2)
    line(mouth, shade(lips, .45), 1.7)
    for (const side of [-1, 1]) line([[side * .027, m + up], [side * .0295, m + .002 + up * 1.5]], dark, 1.4, .7)
    // The scalp under the hair takes its colour, so nothing shows between locks.
    if (hair) {
      brush.fillStyle = shade(hair, .8)
      for (let i = 0; i < wide; i += 2) {
        const yaw = turn(i / wide * 2 - 1)
        for (let j = 0; j < tall; j += 2) {
          const row = j / tall * (rows.length - 1), n = Math.floor(row), pitch = rows[n]! + (rows[Math.min(rows.length - 1, n + 1)]! - rows[n]!) * (row - n), above = scalp(yaw, Math.sin(pitch * rad) * .1)
          if (above > .002) { brush.globalAlpha = Math.min(1, (above - .002) / .012); brush.fillRect(i, j, 2, 2) }
        }
      }
      brush.globalAlpha = 1
    }
  })
  body.skin(rows.map((pitch, i) => ({
    points: Array.from({ length: cols }, (_, j) => { const yaw = turn(j / cols * 2 - 1), r = head.radius(yaw, pitch * rad), c = Math.cos(pitch * rad) * r; return head.place(Math.sin(yaw) * c, Math.sin(pitch * rad) * r, Math.cos(yaw) * c) }),
    grip: skull, v: i / (rows.length - 1),
  })), { page })
  // Ears.
  body.pair(mirror => {
    const how = { mirror, grip: skull, color: shade(skin, .97, '#e2553f'), sides: 8 }, { k } = head
    const ear = (y: number, z: number, out: number, w: number, d: number) => ({ at: head.place(.068 * (face.wide ?? 1) + out, y, z), w: w * k, d: d * k, axis: [.12, 1, -.1] as Point })
    body.rings([ear(-.03, .004, 0, .002, .003), ear(-.026, .004, .003, .007, .008), ear(-.012, 0, .006, .0075, .013), ear(.004, -.004, .01, .008, .017), ear(.014, -.006, .011, .007, .014), ear(.019, -.007, .009, .002, .004)], how)
  })
}
export type { Page }
