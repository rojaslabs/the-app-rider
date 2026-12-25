import { Group, type Object3D } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { createPerson, type Gesture, type Person } from './folk'
import { neighbours as looks } from './looks'
import type { Tailor } from './tailor'
import { movers } from './terrain'

// Who lives where, by their place in `looks`. With more than one point they stroll from one to the
// other; `face` is where they look otherwise, from the south towards the east.
type Spot = { look: number, at: readonly (readonly [x: number, z: number])[], face?: number, pace?: number, hours?: readonly [from: number, to: number] }
const day = [7.5, 20.5] as const, east = Math.PI / 2
export const spots: readonly Spot[] = [
  // The villa: two children in the park, a chat at the door, a walk by the houses and another by the shore.
  { look: 2, at: [[11.5, 11], [14.8, 6.4], [10.6, 4.6]], pace: 2, hours: day },
  { look: 7, at: [[14, 9.4]], face: -2, hours: day },
  { look: 5, at: [[-5.7, 23.8]], face: east, hours: day },
  { look: 8, at: [[5.3, 3], [5.3, 23]], pace: .9 },
  { look: 4, at: [[14, -18.2], [31, -18.2]], hours: day },
  // Around it: the farm, the mill, the campsite and the petrol station.
  { look: 0, at: [[116, 58]], face: -2.2, hours: day },
  { look: 14, at: [[68, 86]], face: .6, hours: day },
  { look: 3, at: [[-42, 6]], face: -1.9 },
  { look: 13, at: [[71.4, 121]], face: -2.6 },
  { look: 9, at: [[53.2, 121.4]], face: 2.4 },
  // Further away.
  { look: 10, at: [[378, -15.5], [397, -15.5]], pace: 1 },
  { look: 6, at: [[200, -22.5], [226, -22.5]], pace: 2.3, hours: day },
  { look: 1, at: [[250, 291], [257.6, 283]], pace: .9 },
  { look: 11, at: [[257, 406]], face: -2, hours: day },
  { look: 12, at: [[380, 470]], face: .6, hours: day },
  { look: 15, at: [[44, 455]], face: 1.9, hours: day },
]
const ordered = 150, drawn = 78, forgotten = 300 // metres to the rider
const girth = .22
type Rider = Point & { yaw: number, speed: number }
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export function createNeighbours(terrain: Pick<Terrain, 'height' | 'resolve'>, tailor: Pick<Tailor, 'order'>, added: (person: Object3D) => void = () => { /* Nothing else to do. */ }) {
  const root = new Group()
  root.name = 'neighbours'
  const folk = spots.map((spot, i) => {
    const [[x, z]] = spot.at as [readonly [number, number]]
    return { spot, x, z, yaw: spot.face ?? 0, leg: 0, rest: 1 + i % 4, wave: 0, calm: 0, aside: 0, home: true, body: { x, z, r: girth }, person: undefined as Person | undefined, asked: false }
  })
  type Neighbour = typeof folk[number]
  const awake = ({ spot: { hours } }: Neighbour, hour: number) => !hours || (hour > hours[0] && hour < hours[1])

  function show(o: Neighbour, on: boolean) {
    if (o.person!.root.visible === on) return
    o.person!.root.visible = on
    if (on) movers.push(o.body)
    else movers.splice(movers.indexOf(o.body), 1)
  }
  function forget(o: Neighbour) {
    if (!o.person) return
    show(o, false)
    o.person.root.removeFromParent()
    o.person.dispose()
    o.person = undefined
    o.asked = false
  }
  // Takes a step, unless something is in the way. Returns the pace.
  function step(o: Neighbour, ux: number, uz: number, pace: number, dt: number) {
    const { position } = terrain.resolve(o, { x: o.x + ux * pace * dt, z: o.z + uz * pace * dt }, girth), gone = Math.hypot(position.x - o.x, position.z - o.z)
    o.x = position.x
    o.z = position.z
    return gone / dt
  }

  function live(o: Neighbour, dt: number, seconds: number, rider: Rider, away: number, bell: boolean) {
    const { spot } = o, dx = o.x - rider.x, dz = o.z - rider.z, vx = Math.sin(rider.yaw) * rider.speed, vz = -Math.cos(rider.yaw) * rider.speed, fast = Math.abs(rider.speed)
    o.calm -= dt
    o.wave -= dt
    if ((bell && away < 28 && o.calm < 18) || (away < 13 && o.calm <= 0)) { o.wave = 2.3; o.calm = 22 }
    // Whoever is about to be run over steps aside, to the side where they already are.
    const soon = fast > 1 ? (dx * vx + dz * vz) / fast ** 2 : -1, miss = fast > 1 ? (dx * -vz + dz * vx) / fast : 9
    if ((soon > 0 && soon < 1.4 && Math.abs(miss) < 1.05) || away < .95) o.aside = .3
    let pace = 0, gesture: Gesture = 'idle', face = spot.face ?? o.yaw
    if (o.aside > 0) {
      o.aside -= dt
      o.home = false
      const side = Math.sign(miss) || 1, [ux, uz] = fast > 1 ? [-vz / fast * side * Math.sign(rider.speed), vx / fast * side * Math.sign(rider.speed)] : [dx / (away || 1), dz / (away || 1)]
      pace = step(o, ux, uz, 2.6, dt)
      face = Math.atan2(-dx, -dz)
    } else if (o.wave > 0 || (away < 5.5 && fast < 1.5)) face = Math.atan2(-dx, -dz)
    else {
      const [x, z] = spot.at[o.leg]!, left = Math.hypot(x - o.x, z - o.z), strolls = spot.at.length > 1
      if (left > .12 && (strolls || !o.home) && (o.rest -= dt) <= 0) {
        pace = step(o, (x - o.x) / left, (z - o.z) / left, Math.min(spot.pace ?? 1.2, left / dt), dt)
        face = Math.atan2(x - o.x, z - o.z)
      } else if (left <= .12) {
        o.home = true
        o.rest = 1.5 + 3.5 * Math.abs(Math.sin(seconds * 7 + x))
        if (strolls) o.leg = (o.leg + 1) % spot.at.length
      }
    }
    if (o.wave > 0) gesture = 'wave'
    o.yaw += angle(face - o.yaw) * (1 - Math.exp(-7 * dt))
    o.body.x = o.x
    o.body.z = o.z
    const { root } = o.person!
    root.position.set(o.x, terrain.height(o), o.z)
    root.rotation.y = o.yaw
    o.person!.update(dt, seconds + spot.look * 3.7, gesture, pace)
  }

  return {
    root,
    update(dt: number, seconds: number, rider: Rider, hour: number, bell = false) {
      for (const o of folk) {
        const away = Math.hypot(o.x - rider.x, o.z - rider.z), look = looks[o.spot.look]!
        if (away > forgotten) forget(o)
        if (away > ordered && !o.person) continue
        if (!o.person) {
          // One at a time is enough, and long before anybody could see them.
          if (o.asked) continue
          o.asked = true
          void tailor.order(look).then(figure => {
            o.person = createPerson(look, figure)
            o.person.root.visible = false
            root.add(o.person.root)
            added(o.person.root)
          })
          continue
        }
        const seen = o.person.root.visible
        // Nobody comes or goes in front of the rider.
        if (away > drawn) show(o, false)
        else if (!seen ? awake(o, hour) : away < 45 || awake(o, hour)) show(o, true)
        else show(o, false)
        if (o.person.root.visible && dt) live(o, dt, seconds, rider, away, bell)
      }
    },
    // Where they are, for the tests.
    get folk(): readonly { x: number, z: number, yaw: number, here: boolean, waving: boolean, look: number }[] {
      return folk.map(o => ({ x: o.x, z: o.z, yaw: o.yaw, here: !!o.person?.root.visible, waving: o.wave > 0, look: o.spot.look }))
    },
    dispose() { folk.forEach(forget) },
  }
}
