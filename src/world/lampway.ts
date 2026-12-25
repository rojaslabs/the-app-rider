import { AdditiveBlending, BufferGeometry, Color, DynamicDrawUsage, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, Quaternion, Vector3 } from 'three'
import type { Point, Sounding } from '../core/contracts'
import { lantern } from '../core/shapes/lantern'
import { sketch } from '../core/shapes/sketch'
import { trio } from '../data/trio'
import { audience } from './audience'
import { bandstand, evening, playing, sinceNoon, underfoot } from './bandstand'
import type { Change } from './changes'
import { climate } from './climate'
import { clock } from './concert'
import { createGathering } from './gathering'
import { lampGlow } from './materials'
import type { Clock } from './play'
import { routes } from './roads'
import { movers } from './terrain'

// What the lanterns from the harbour change: the way to the bandstand is lit, and people come to listen.
const lane = routes.find(({ name }) => name === 'bandstand')!
const beside = (s: number, side: number): Point => {
  const i = Math.max(1, lane.points.findIndex(p => p.s >= s)), a = lane.points[i - 1]!, b = lane.points[i]!, t = (s - a.s) / (b.s - a.s), l = Math.hypot(b.x - a.x, b.z - a.z)
  return { x: a.x + (b.x - a.x) * t - (b.z - a.z) / l * side, z: a.z + (b.z - a.z) * t + (b.x - a.x) / l * side }
}
// From the front of the stage down to the road, on one side and then on the other.
export const lanterns: readonly Point[] = [{ x: 49.2, z: 329.4 }, { x: 48.9, z: 339 }, ...[32, 27, 22, 17, 12, 7].map((s, i) => beside(s, i % 2 ? -2.3 : 2.3))]
const tall = 2.2, wide = 3.6 // metres of the pool of light around each one
const matrix = new Matrix4(), still = new Quaternion(), at = new Vector3(), size = new Vector3(), upright = new Vector3(0, 1, 0)
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

// The light is so close that the iron around it would turn white.
function painted() {
  const paint = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  paint.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight = min(outgoingLight, diffuseColor.rgb * 1.7);\n#include <opaque_fragment>')
  }
  return paint
}

// Only a few lamps give real light at once. The rest of them still brighten the grass around.
function pools(height: (p: Point) => number) {
  const rings = 6, sides = 16, each = 1 + rings * sides, points: number[] = [], faces: number[] = [], shine: number[] = []
  lanterns.forEach((p, n) => {
    const from = n * each
    points.push(p.x, height(p) + .06, p.z)
    shine.push(1)
    for (let k = 1; k <= rings; k++) for (let i = 0; i < sides; i++) {
      const r = k / rings, a = i / sides * Math.PI * 2, spot = { x: p.x + wide * r * Math.sin(a), z: p.z + wide * r * Math.cos(a) }, j = (i + 1) % sides, row = from + 1 + (k - 1) * sides
      points.push(spot.x, height(spot) + .06, spot.z)
      shine.push((1 - r * r) ** 2 * (1 - .35 * r))
      if (k === 1) faces.push(from, row + i, row + j)
      else faces.push(row - sides + i, row + i, row - sides + j, row - sides + j, row + i, row + j)
    }
  })
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(points, 3)), color = new Float32BufferAttribute(new Float32Array(points.length), 3), levels = lanterns.map(() => -1)
  color.setUsage(DynamicDrawUsage)
  geometry.setAttribute('color', color).setIndex(faces)
  const material = new MeshBasicMaterial({ vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, fog: false }), warm = new Color('#ffb765')
  const mesh = new Mesh(geometry, material)
  mesh.renderOrder = 1
  return {
    mesh,
    set(n: number, level: number) {
      if (Math.abs(level - levels[n]!) < .004) return
      levels[n] = level
      for (let i = n * each; i < (n + 1) * each; i++) { const k = shine[i]! * level; color.setXYZ(i, warm.r * k, warm.g * k, warm.b * k) }
      color.needsUpdate = true
    },
  }
}

export const lamps: Change = {
  ...bandstand, range: 320, always: true, later: hour => !playing(hour) || sinceNoon(hour) < 7.2,
  // Over the benches, with people coming up from the road.
  view: { from: { x: 48.6, y: 4.2, z: 330.9 }, at: { x: 63, y: -.5, z: 336 } },
  draw(height, order) {
    const root = new Group(), frame = sketch(), panes = sketch()
    lantern(frame, panes, [0, 0, 0], [0, 1, 0], tall, 1.5)
    frame.cone(0, -.1, 0, .17, .3, 0, '#8f897f', 7)
    const iron = new InstancedMesh(frame.geometry(), painted(), lanterns.length), glow = lampGlow(), glass = new InstancedMesh(panes.geometry(), glow, lanterns.length)
    glow.vertexColors = true
    iron.castShadow = true
    iron.name = 'lanterns'
    // They grow from nothing, and what cannot be seen at first would never be drawn.
    iron.frustumCulled = glass.frustumCulled = false
    const floor = lanterns.map(height), pool = pools(height)
    // The stage and the lamp by the road come first when there are not enough lights.
    const spots = lanterns.map(({ x, z }, i) => ({ x, y: floor[i]! + tall - .15, z, power: .42, aside: 22 })), lit: typeof spots = [], posts = lanterns.map(p => ({ ...p, r: .1 }))
    const hearing: Clock = { beat: 0, open: 0 }, people = createGathering(audience, hearing, p => underfoot(p, height), order)
    root.add(iron, glass, pool.mesh, people.root)
    const claps: Sounding[] = [{ id: 'applause', sound: 'applause', x: 52, z: 335 }], silence: Sounding[] = []
    let grown = -1, clapping = false, ended = -Infinity, standing = false
    const hide = () => {
      people.clear()
      clapping = false
      if (standing) for (const post of posts) movers.splice(movers.indexOf(post), 1)
      standing = false
    }
    return {
      root, lamps: lit, hide,
      get sounds() { return clapping ? claps : silence },
      update(moment) {
        const { seconds, age, hour, rider } = moment, done = Math.min(3, age)
        iron.visible = glass.visible = age >= 0
        if (!standing && age >= 0) { standing = true; movers.push(...posts) }
        if (done !== grown) {
          grown = done
          lit.length = 0
          spots.forEach((spot, i) => {
            const t = (done - .3 - .13 * i) * 2.6, k = Math.max(1e-3, ease(t) + .12 * Math.sin(Math.PI * Math.min(1, Math.max(0, t - .5))))
            matrix.compose(at.set(spot.x, floor[i]!, spot.z), still.setFromAxisAngle(upright, i * 1.3), size.set(k, k, k))
            iron.setMatrixAt(i, matrix)
            glass.setMatrixAt(i, matrix)
            if (t > .8) lit.push(spot)
          })
          iron.instanceMatrix.needsUpdate = glass.instanceMatrix.needsUpdate = true
        }
        const { night } = climate
        pool.mesh.visible = night.value > .02
        // Close to the rider the light is real.
        if (pool.mesh.visible) spots.forEach((spot, i) => { pool.set(i, lit.includes(spot) ? .42 * night.value * ease((Math.hypot(spot.x - rider.x, spot.z - rider.z) - 3) / 5.5) : 0) })
        // They clap between one tune and the next, and for a while after the last one.
        const now = sinceNoon(hour), music = !!clock.on
        if (music) ended = seconds
        const last = now >= evening.to && seconds - ended < 6
        hearing.quiet = !music && !last
        hearing.beat = music ? clock.beat : last ? trio.end + 1 : -1
        people.update(moment)
        clapping = !hearing.quiet && hearing.beat > trio.end + .4 && people.there(1)
      },
    }
  },
}
