import {
  Color, DodecahedronGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, Group, IcosahedronGeometry, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial,
  PlaneGeometry, Quaternion, Vector3, type Object3D,
} from 'three'
import type { Point, Sounding, Terrain } from '../core/contracts'
import { orders } from '../data'
import { music } from './concert'
import type { Moment, Order } from './gathering'
import { lamps } from './lampway'
import { homes } from './layout'
import type { Lamp } from './lighting'

type Spot = Lamp
// From where a change is best seen as it happens, and what to look at. Heights above the ground.
export type View = { from: Spot, at: Spot }
type Drawing = {
  root: Object3D
  lamps?: readonly Spot[] // real light at night
  sounds?: readonly Sounding[]
  update(moment: Moment): void
  hide?(): void // out of range
}
export type Change = Point & {
  range: number, view: View, draw(ground: (p: Point) => number, order?: Order): Drawing
  always?: boolean // part of it is there before the order, with a negative age
  later?(hour: number): boolean // the best of it is not to be seen at this hour
}

const matrix = new Matrix4(), turn = new Quaternion(), upright = new Vector3(0, 1, 0), size = new Vector3(), at = new Vector3()
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }

// Smoke from a chimney: round puffs that swell, drift with the breeze and thin out.
function smoke(from: Spot, life = 7, count = 22) {
  const puffs = new InstancedMesh(new IcosahedronGeometry(1, 1), new MeshLambertMaterial({ color: '#f3ece2', emissive: '#4a4744', flatShading: true }), count)
  puffs.instanceMatrix.setUsage(DynamicDrawUsage)
  puffs.frustumCulled = false
  puffs.name = 'smoke'
  return {
    mesh: puffs,
    update(seconds: number, age: number) {
      for (let i = 0; i < count; i++) {
        const t = (seconds / life + i / count) % 1, old = t * life
        // The first puffs climb one after another: none was there before the fire.
        const wide = old > age ? 0 : (.24 + 1.05 * t ** .8) * ease(t * 9) * ease((1 - t) * 2.6) * (.8 + .35 * Math.abs(Math.sin(i * 2.4)))
        at.set(from.x + 1.9 * t ** 1.6 + .32 * Math.sin(i * 1.9 + t * 4) * t, from.y + 9.5 * t ** .82, from.z - .9 * t ** 1.4 + .3 * Math.cos(i * 2.7 + t * 3) * t)
        puffs.setMatrixAt(i, matrix.compose(at, turn.setFromAxisAngle(upright, i * 1.3 + t * 1.2), size.set(wide, wide * .86, wide)))
      }
      puffs.instanceMatrix.needsUpdate = true
    },
  }
}

// Light behind a shop window, warmer around the lamp that hangs in the middle.
function glow(w: number, h: number) {
  const pane = new PlaneGeometry(w, h, 6, 6), point = pane.getAttribute('position'), colors: number[] = [], hot = new Color('#fff0b8'), warm = new Color('#f08a2c'), tint = new Color()
  for (let i = 0; i < point.count; i++) {
    tint.lerpColors(hot, warm, Math.min(1, Math.hypot(point.getX(i), point.getY(i) - h * .25) / (h * .75)))
    colors.push(tint.r, tint.g, tint.b)
  }
  pane.setAttribute('color', new Float32BufferAttribute(colors, 3))
  return pane.rotateY(Math.PI / 2)
}

const [shopX, shopZ] = homes[0]
const changes: Record<string, Change> = {
  // Panadería Miga: the oven is on, the window is lit and there is bread on every shelf.
  music, lamps,
  bakery: {
    x: shopX, z: shopZ, range: 420,
    view: { from: { x: 3.6, y: 3.1, z: 18.6 }, at: { x: -9, y: 7.1, z: 6.4 } },
    draw(ground) {
      const root = new Group(), y = ground({ x: shopX, z: shopZ })
      root.position.set(shopX, y, shopZ)
      const light = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, side: DoubleSide })
      for (const [x, up, z, w, h] of [[3.136, 1.58, 1.98, 2.1, 1.98], [3.136, 1.58, -1.98, 2.1, 1.98], [3.195, 1.62, 0, .82, 1.36]] as const) {
        const pane = new Mesh(glow(w, h), light)
        pane.position.set(x, up, z)
        root.add(pane)
      }
      // Loaves on the two shelves of each window, and the best ones on the counter in front.
      const loaves: { at: Vector3, size: Vector3, yaw: number, color: string }[] = []
      const crusts = ['#c98a3c', '#b8742c', '#dfa04a', '#e8b45c']
      for (const side of [-1, 1]) {
        for (let row = 0; row < 2; row++) for (let j = -4; j <= 4; j++) loaves.push({ at: new Vector3(3.23, .835 + row * .42, side * 1.98 + j * .207), size: new Vector3(.085, .09, .094), yaw: j, color: crusts[Math.abs(j + row) % 4]! })
        for (let j = -2; j <= 2; j++) loaves.push({ at: new Vector3(3.36, .9, side * 2 + j * .35), size: new Vector3(.15, .13, .16), yaw: j * 2, color: j % 2 ? '#d38f3a' : '#efb75e' })
        for (let j = 0; j < 4; j++) loaves.push({ at: new Vector3(3.36 + .035 * (j % 2), 1.05 + .02 * j, side * 2 - .3 + j * .2), size: new Vector3(.05, .05, .27), yaw: .5 - j * .3, color: crusts[j]! })
      }
      const bread = new InstancedMesh(new DodecahedronGeometry(1), new MeshLambertMaterial({ flatShading: true, emissive: '#5a2f0c', emissiveIntensity: .55 }), loaves.length)
      bread.name = 'bread'
      bread.castShadow = bread.receiveShadow = true
      loaves.forEach((loaf, i) => bread.setColorAt(i, new Color(loaf.color)))
      const chimney = smoke({ x: -1.47, y: 11.3, z: 1.71 })
      root.add(bread, chimney.mesh)
      let baked = -1
      return {
        root, lamps: [{ x: shopX + 4.9, y: y + 1.8, z: shopZ }],
        update({ seconds, age }) {
          light.opacity = .92 * ease(age / 1.4) * (.97 + .03 * Math.sin(seconds * 7))
          chimney.update(seconds, age)
          const done = Math.min(loaves.length, age * 34)
          if (done === baked) return
          baked = done
          loaves.forEach(({ at: spot, size: full, yaw }, i) => {
            const grown = Math.max(1e-4, ease((done - i) / 6 + (done === loaves.length ? 1 : 0)))
            bread.setMatrixAt(i, matrix.compose(spot, turn.setFromAxisAngle(upright, yaw), size.copy(full).multiplyScalar(grown)))
          })
          bread.instanceMatrix.needsUpdate = true
        },
      }
    },
  },
}

// What the deliveries have changed in the valley. It is worked out from the completed orders, never
// saved, and each change is only built once the rider comes near enough to see it.
export function createChanges(terrain: Pick<Terrain, 'height'>, order?: Order) {
  const root = new Group(), made = new Map<string, { since: number, drawing?: Drawing }>()
  root.name = 'changes'
  for (const [id, { always }] of Object.entries(changes)) if (always) made.set(id, { since: Infinity })
  let clock = 0, lamps: Spot[] = [], sounds: Sounding[] = []
  return {
    root,
    // Where the real light of the changes in sight comes from.
    get lamps(): readonly Spot[] { return lamps },
    // What can be heard from them, each from its place.
    get sounds(): readonly Sounding[] { return sounds },
    // `fresh` when it has to be seen happening; otherwise it has always been like that.
    show(completed: readonly string[], fresh = false) {
      const wanted = new Set(orders.flatMap(({ id, change }) => change && completed.includes(id) && changes[change] ? [change] : []))
      for (const id of wanted) {
        const one = made.get(id)
        if (!one) made.set(id, { since: fresh ? clock : -Infinity })
        else if (one.since === Infinity) one.since = fresh ? clock : -Infinity
      }
      for (const [id, one] of made) if (!wanted.has(id)) {
        one.since = Infinity
        if (changes[id]!.always) continue
        one.drawing?.hide?.()
        one.drawing?.root.removeFromParent()
        made.delete(id)
      }
    },
    // `out` is whoever is taking a delivery, and so cannot be anywhere else.
    update(seconds: number, rider: Point, hour = 12, out?: string) {
      clock = seconds
      lamps = []
      sounds = []
      for (const [id, one] of made) {
        const { x, z, range, draw } = changes[id]!, near = Math.hypot(rider.x - x, rider.z - z) < range
        if (near && !one.drawing) root.add((one.drawing = draw(p => terrain.height(p), order)).root)
        if (!one.drawing) continue
        if (!near && one.drawing.root.visible) one.drawing.hide?.()
        one.drawing.root.visible = near
        if (!near) continue
        one.drawing.update({ seconds, age: seconds - one.since, hour, rider, out })
        lamps.push(...one.drawing.lamps ?? [])
        sounds.push(...one.drawing.sounds ?? [])
      }
    },
    // Undefined when the order leaves nothing to look at.
    distance(id: string | undefined, p: Point) {
      const change = id === undefined ? undefined : changes[id]
      return change && Math.hypot(p.x - change.x, p.z - change.z)
    },
    // Whether there is more to see at another hour.
    later: (id: string | undefined, hour: number) => id !== undefined && !!changes[id]?.later?.(hour),
    view(id: string | undefined): View | undefined {
      const change = id === undefined ? undefined : changes[id]
      if (!change) return
      const { from, at } = change.view
      return { from: { ...from, y: from.y + terrain.height(from) }, at: { ...at, y: at.y + terrain.height(change) } }
    },
  }
}
