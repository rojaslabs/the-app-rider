import { Color, Euler, Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { bodiesAt } from './bodies'
import { lagoon, lagoonAt, mysticLagoon, mysticLagoonAt } from './country'
import { generator } from './growth'
import { lakeLevel } from './relief'
import { animalMaterial, speciesGeometry, type CatCoat, type Species } from './species'
import { fold } from './stops/south'

type Habit = {
  size: number, walk: number, run: number, hop: number
  fear: number // metres at which it minds a rider standing still; speed and the bell stretch it
  shy: number // how long it keeps running, seconds
  graze: number // how low it hangs its head while it stands
  coats: readonly string[]
  sound?: string
}
const habits: Record<Species, Habit> = {
  sheep: { size: 1, walk: .75, run: 4.6, hop: .16, fear: 3.2, shy: 1.6, graze: .62, coats: ['#ffffff'], sound: 'bleat' },
  cow: { size: 1, walk: .55, run: 1.8, hop: 0, fear: 1.7, shy: 1.2, graze: .85, coats: ['#ffffff', '#f3dcc0', '#fff6e6'], sound: 'moo' },
  horse: { size: 1, walk: 1, run: 9, hop: .2, fear: 2.2, shy: 1.5, graze: 1, coats: ['#8a5a3a', '#c9a27a', '#5a4236', '#e6dfd4', '#a86a42'] },
  deer: { size: 1, walk: .8, run: 8.6, hop: .55, fear: 11, shy: 3.4, graze: 1.05, coats: ['#ffffff', '#f3e0c8', '#e8c8a4'] },
  rabbit: { size: 1, walk: .9, run: 6.4, hop: .3, fear: 5, shy: 1.7, graze: .25, coats: ['#b99a78', '#8f7a66', '#d9cbb8', '#f4efe6'] },
  hen: { size: 1, walk: .6, run: 3.2, hop: .09, fear: 2, shy: 1, graze: .9, coats: ['#ffffff', '#c98a4e', '#8a5a3c', '#e9d8b4'], sound: 'cluck' },
  duck: { size: 1, walk: .4, run: 1.9, hop: 0, fear: 4.5, shy: 2.4, graze: 0, coats: ['#d9cdb8', '#b9a88e', '#f4efe6'], sound: 'quack' },
  frog: { size: 1.2, walk: .5, run: 2.6, hop: .32, fear: 2.1, shy: .8, graze: 0, coats: ['#ffffff', '#d8f0b8', '#c8d89a'] },
  dog: { size: 1, walk: .7, run: 5.6, hop: .08, fear: 0, shy: 0, graze: .1, coats: ['#c98a4e', '#e9dcc4', '#4a4240'], sound: 'bark' },
  cat: { size: 1, walk: .55, run: 5, hop: .1, fear: 1.5, shy: 1.3, graze: .12, coats: ['#ffffff'], sound: 'meow' },
}
type Herd = { species: Species, x: number, z: number, range: number, count: number, coat?: CatCoat }
// Each cat has its own coat: in the villa, at the port and the fish market, by the barn, the winery,
// the fair, the hermitage and the lighthouse.
const cats = ([
  ['orange', -7.6, -1, 3], ['tortoise', -7.4, 17, 3], ['tabby', 26, 14, 6], ['calico', 32, 20, 5], ['black', 59, 14, 4],
  ['orange', 356, 9, 4], ['calico', 362, 10, 4], ['black', 424, 21, 4], ['tabby', 417, 22, 4], ['tortoise', 430, 17, 4],
  ['tabby', 133, 53, 4], ['orange', 136, 50, 4], ['tortoise', 273, 398, 4], ['black', 262, 276, 4], ['calico', 24, 440, 4], ['orange', 112, -20, 4],
] as const).map(([coat, x, z, range]): Herd => ({ species: 'cat', coat, x, z, range, count: 1 }))
export const herds: readonly Herd[] = [
  { species: 'sheep', x: fold.x + 4, z: fold.z + 3, range: 12, count: 16 },
  { species: 'cow', x: 160, z: 84, range: 15, count: 8 }, { species: 'cow', x: 452, z: 508, range: 14, count: 7 }, { species: 'cow', x: 112, z: 486, range: 11, count: 6 },
  { species: 'horse', x: 292, z: 0, range: 17, count: 6 }, { species: 'horse', x: 470, z: 280, range: 16, count: 5 }, { species: 'horse', x: -432, z: 222, range: 15, count: 4 },
  { species: 'deer', x: -334, z: 292, range: 20, count: 6 }, { species: 'deer', x: -196, z: 566, range: 16, count: 5 }, { species: 'deer', x: -112, z: 806, range: 18, count: 6 },
  { species: 'deer', x: 446, z: 672, range: 16, count: 5 }, { species: 'deer', x: -60, z: 330, range: 20, count: 5 }, { species: 'deer', x: -424, z: 452, range: 15, count: 4 },
  { species: 'deer', x: -242, z: 294, range: 16, count: 6 }, { species: 'deer', x: -120, z: 230, range: 15, count: 5 }, { species: 'deer', x: -154, z: 352, range: 16, count: 5 }, { species: 'deer', x: -222, z: 236, range: 14, count: 4 },
  { species: 'rabbit', x: 88, z: 206, range: 10, count: 7 }, { species: 'rabbit', x: 240, z: 350, range: 9, count: 6 }, { species: 'rabbit', x: 146, z: 806, range: 11, count: 7 },
  { species: 'rabbit', x: -30, z: 700, range: 11, count: 6 }, { species: 'rabbit', x: 214, z: 204, range: 9, count: 6 }, { species: 'rabbit', x: 30, z: 390, range: 10, count: 6 }, { species: 'rabbit', x: 50, z: 72, range: 7, count: 4 },
  { species: 'rabbit', x: -196, z: 222, range: 9, count: 6 }, { species: 'rabbit', x: -126, z: 298, range: 9, count: 6 }, { species: 'rabbit', x: -246, z: 336, range: 9, count: 5 }, { species: 'rabbit', x: -158, z: 228, range: 8, count: 5 },
  { species: 'hen', x: 134, z: 70, range: 5, count: 8 }, { species: 'hen', x: 276, z: 410, range: 5, count: 6 }, { species: 'hen', x: 20, z: 462, range: 5, count: 5 }, { species: 'hen', x: -10, z: 13.4, range: 3, count: 4 },
  { species: 'duck', x: lagoon.x - 14, z: lagoon.z + 4, range: 12, count: 7 }, { species: 'duck', x: lagoon.x + 22, z: lagoon.z - 6, range: 10, count: 5 }, { species: 'duck', x: 60, z: -43, range: 9, count: 6 },
  { species: 'duck', x: -52, z: -42, range: 8, count: 5 }, { species: 'duck', x: 240, z: -42, range: 9, count: 6 }, { species: 'duck', x: 345, z: -42, range: 8, count: 5 }, { species: 'duck', x: -296, z: -41, range: 8, count: 5 },
  { species: 'duck', x: mysticLagoon.x - 8, z: mysticLagoon.z - 4, range: 9, count: 5 }, { species: 'duck', x: mysticLagoon.x + 10, z: mysticLagoon.z + 6, range: 8, count: 5 },
  { species: 'frog', x: 44, z: 862, range: 3.4, count: 5 }, { species: 'frog', x: -36, z: 858, range: 3.4, count: 5 }, { species: 'frog', x: 4, z: 806, range: 3, count: 4 },
  { species: 'frog', x: -150, z: 258, range: 2.5, count: 4 }, { species: 'frog', x: -214, z: 294, range: 2.5, count: 4 },
  ...cats,
  { species: 'dog', x: 372, z: 31, range: 5, count: 1 }, { species: 'dog', x: -7, z: 30, range: 3, count: 1 }, { species: 'dog', x: 262, z: 291, range: 4, count: 1 }, { species: 'dog', x: 258, z: 412, range: 4, count: 1 },
]

type Animal = {
  x: number, z: number, yaw: number, speed: number, goal: Point, wait: number, step: number, size: number, scared: number, head: number, mood: number
}
const reach = 165
type Voice = Point & { sound: string }
const says = ({ sound }: Habit, { x, z }: Point): Voice | undefined => sound ? { sound, x, z } : undefined

// Herds that graze, peck and swim on their own, and mind whoever comes near. Horses like to run
// along with a rider and dogs to follow one for a while; everything else gets out of the way.
export function createAnimals(terrain: Pick<Terrain, 'height'>, luck = generator(12)) {
  const root = new Group(), material = animalMaterial()
  root.name = 'animals'
  const inWater = (p: Point) => p.z < -31.5 ? lakeLevel : lagoonAt(p.x, p.z) < .97 ? lagoon.level : mysticLagoonAt(p.x, p.z) < .97 ? mysticLagoon.level : undefined
  const groups = herds.map(herd => {
    const { species, count, range } = herd, habit = habits[species], mesh = new InstancedMesh(speciesGeometry(species, herd.coat), material, count)
    const stance = new InstancedBufferAttribute(new Float32Array(count * 3), 3)
    mesh.geometry.setAttribute('stance', stance)
    mesh.name = 'animals-' + species
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    mesh.visible = false
    root.add(mesh)
    const spot = (): Point => { const a = luck() * Math.PI * 2, r = range * Math.sqrt(luck()); return { x: herd.x + r * Math.sin(a), z: herd.z + r * Math.cos(a) } }
    const flock = Array.from({ length: count }, (_, i): Animal => {
      mesh.setColorAt(i, new Color(habit.coats[Math.floor(luck() * habit.coats.length)]!))
      return { ...spot(), goal: spot(), yaw: luck() * 6.3, speed: 0, wait: 6 * luck(), step: luck() * 6, size: habit.size * (count > 3 && i % 5 === 0 ? .66 : .92 + .18 * luck()), scared: 0, head: 0, mood: luck() }
    })
    return { herd, habit, mesh, stance, flock, spot }
  })
  type Pack = (typeof groups)[number]
  const matrix = new Matrix4(), at = new Vector3(), turn = new Quaternion(), euler = new Euler(0, 0, 0, 'YXZ'), scale = new Vector3()

  function place({ herd, habit, mesh, stance, flock }: Pack, seconds: number) {
    const swims = herd.species === 'duck'
    flock.forEach((o, i) => {
      const half = .32 * o.size * (herd.species === 'cow' || herd.species === 'horse' ? 2 : 1)
      let y: number, lean = 0
      const level = swims || herd.species === 'frog' ? inWater(o) : undefined
      if (level !== undefined) y = level - .05 + .012 * Math.sin(seconds * 2 + i * 1.7)
      else {
        const front = terrain.height({ x: o.x + Math.sin(o.yaw) * half, z: o.z + Math.cos(o.yaw) * half }), back = terrain.height({ x: o.x - Math.sin(o.yaw) * half, z: o.z - Math.cos(o.yaw) * half })
        y = (front + back) / 2
        lean = -Math.atan2(front - back, 2 * half)
      }
      const pace = Math.min(1, o.speed / habit.run), small = herd.species === 'rabbit' || herd.species === 'frog', bounce = small ? Math.min(1, o.speed * 1.4) : pace ** 1.5
      at.set(o.x, y + habit.hop * bounce * Math.abs(Math.sin(o.step * .5)), o.z)
      mesh.setMatrixAt(i, matrix.compose(at, turn.setFromEuler(euler.set(lean + .3 * habit.hop * bounce * Math.cos(o.step), o.yaw, 0, 'YXZ')), scale.setScalar(o.size)))
      stance.setXYZ(i, o.speed < .06 ? seconds * .8 + i : o.step, Math.min(.75, .28 * Math.min(1, o.speed * 3) + .5 * pace), o.head)
    })
    mesh.instanceMatrix.needsUpdate = stance.needsUpdate = true
  }

  // Moves whatever is near enough to be seen. Returns the voice of an animal that has something to say, and where it is.
  function update(dt: number, seconds: number, rider: Point & { yaw: number, speed: number }, bell: boolean): Voice | undefined {
    let voice: Voice | undefined
    const pace = Math.abs(rider.speed)
    for (const pack of groups) {
      const { herd, habit, mesh, flock, spot } = pack, gap = Math.hypot(rider.x - herd.x, rider.z - herd.z)
      mesh.visible = gap < reach
      if (!mesh.visible) continue
      const { species, range } = herd, swims = species === 'duck', friendly = species === 'dog', racer = species === 'horse'
      const alarm = habit.fear * (1 + Math.min(1.1, pace * .13)) + (bell && !friendly ? 12 : 0)
      for (const o of flock) {
        const dx = o.x - rider.x, dz = o.z - rider.z, away = Math.hypot(dx, dz) || 1e-3, strayed = Math.hypot(o.x - herd.x, o.z - herd.z)
        let want = 0, wx = o.goal.x - o.x, wz = o.goal.z - o.z
        // Someone rides past: horses run along the pasture; dogs only trot briefly near home.
        const along = (friendly && away < 12 && pace > 1.8 && strayed < 18) || (racer && away < 30 && away > 3 && pace > 3.4 && strayed < range + 20)
        if (along) {
          const side = Math.sign(dx * Math.cos(rider.yaw) + dz * Math.sin(rider.yaw)) || 1, off = friendly ? 2 : 4.6, ahead = friendly ? .6 : 1.2 + pace * .35
          wx = rider.x + Math.sin(rider.yaw) * ahead + Math.cos(rider.yaw) * side * off - o.x
          wz = rider.z - Math.cos(rider.yaw) * ahead + Math.sin(rider.yaw) * side * off - o.z
          // Never in a frenzy: a little faster than the wheels to catch up, and no more.
          want = Math.max(0, Math.min(habit.run, pace + (friendly ? .7 : 1.4), pace + (Math.hypot(wx, wz) - 1.2) * .8))
          o.wait = 1 + o.mood * 2
          if (friendly && !voice && luck() < dt * .2) voice = says(habit, o)
        } else if (species === 'cat' && !o.scared && pace < .7 && !bell && away < 8 && strayed < range + 7 && o.mood > .15) {
          // Curiosity: it comes to see whoever keeps still, and stops just short of the wheels.
          wx = -dx
          wz = -dz
          want = away > 1.5 ? habit.walk * 1.3 : 0
          o.wait = 1
          if (away < 2 && !voice && luck() < dt * .3) voice = says(habit, o)
        } else if (away < alarm && !friendly) {
          if (!o.scared && habit.sound && !voice && luck() < .5) voice = says(habit, o)
          o.scared = habit.shy * (.7 + .6 * luck())
        }
        const drawn = o.wait === 1 && species === 'cat' && !o.scared
        if (!along && !drawn && o.scared) {
          o.scared = Math.max(0, o.scared - dt)
          want = habit.run
          // Away from the wheels, but not for good: home pulls them back.
          const pull = Math.max(0, strayed - range) / (range + 6)
          wx = dx / away + 2.2 * pull * (herd.x - o.x) / range + .5 * Math.sin(o.mood * 40)
          wz = dz / away + 2.2 * pull * (herd.z - o.z) / range + .5 * Math.cos(o.mood * 40)
          if (!o.scared) { o.goal = spot(); o.wait = .6 + luck() }
        } else if (!along && !drawn && (o.wait -= dt) < 0) {
          want = strayed > range + 4 ? habit.walk * 1.9 : habit.walk
          if (Math.hypot(wx, wz) < .5) { o.goal = spot(); o.wait = (swims ? 1 : 3) + 8 * luck() }
        }
        // Room for each other, for the rider and for whatever is built.
        const own = species === 'cow' || racer ? 2.1 : species === 'deer' ? 1.7 : species === 'sheep' ? 1.25 : .55
        for (const q of flock) if (q !== o) {
          const ax = o.x - q.x, az = o.z - q.z, d = Math.hypot(ax, az)
          if (d < own && d > 0) { const push = (own - d) * 1.6 * dt; o.x += ax / d * push; o.z += az / d * push }
        }
        const berth = own * .3 + .35
        if (away < berth) { o.x = rider.x + dx / away * berth; o.z = rider.z + dz / away * berth }
        if (!swims && gap < 90) for (const b of bodiesAt(o)) {
          const bx = o.x - Math.max(b.x - b.w, Math.min(b.x + b.w, o.x)), bz = o.z - Math.max(b.z - b.d, Math.min(b.z + b.d, o.z)), d = Math.hypot(bx, bz), limit = b.r + .3
          if (d < limit && d > 1e-6) { o.x += bx / d * (limit - d); o.z += bz / d * (limit - d) }
        }
        if (swims) {
          // Ducks stay where they float.
          if (herd.z < 0) o.z = Math.min(-33.4, o.z)
          else if (mysticLagoonAt(herd.x, herd.z) < 1) {
            const out = mysticLagoonAt(o.x, o.z)
            if (out > .86) { o.x += (mysticLagoon.x - o.x) * (1 - .86 / out); o.z += (mysticLagoon.z - o.z) * (1 - .86 / out) }
          } else {
            const out = lagoonAt(o.x, o.z)
            if (out > .86) { o.x += (lagoon.x - o.x) * (1 - .86 / out); o.z += (lagoon.z - o.z) * (1 - .86 / out) }
          }
        } else if (species !== 'frog') {
          o.z = Math.max(-27, o.z)
          const out = mysticLagoonAt(o.x, o.z)
          if (out < .96) { const push = .96 / (out || .1); o.x = mysticLagoon.x + (o.x - mysticLagoon.x) * push; o.z = mysticLagoon.z + (o.z - mysticLagoon.z) * push }
        }
        o.speed += (want - o.speed) * Math.min(1, dt * (want > habit.walk * 2 ? 6 : 3))
        if (want) {
          const heading = Math.atan2(wx, wz)
          o.yaw += Math.atan2(Math.sin(heading - o.yaw), Math.cos(heading - o.yaw)) * Math.min(1, dt * (want > habit.walk * 2 ? 7 : 2))
        }
        o.x += Math.sin(o.yaw) * o.speed * dt
        o.z += Math.cos(o.yaw) * o.speed * dt
        // Long strides at speed; legs only turn over so fast.
        o.step += dt * Math.min(friendly ? 13 : 17, o.speed * (species === 'rabbit' || species === 'frog' || species === 'hen' || species === 'cat' ? 9 : friendly ? 4.4 : 3.1))
        // Heads down while there is grass; up as soon as somebody comes close.
        const low = o.speed < .2 && o.wait > 0 && away > alarm * 1.7 && Math.sin(seconds * .4 + o.mood * 20) > -.4 ? habit.graze : 0
        o.head += (low - o.head) * Math.min(1, dt * 2.4)
      }
      // Sheep have their own murmur, see soundscape.ts: only a fright adds to it.
      if (!voice && habit.sound && species !== 'sheep' && gap < 45 && luck() < dt * .05) voice = says(habit, flock[Math.floor(luck() * flock.length)]!)
      place(pack, seconds)
    }
    return voice
  }
  for (const pack of groups) place(pack, 0)
  return { root, groups, update }
}
