import { Group, Vector3, type Object3D } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { elvira } from './audience'
import { aisle, beside, climb, playing, spots, table, underfoot } from './bandstand'
import { createPerson, type Person } from './folk'
import { looks } from './looks'
import { movers } from './terrain'

// Where each place's people wait. With a door they stay inside until the rider comes near.
const posts: Readonly<Record<string, { wait: Point, door?: Point }>> = {
  bakery: { wait: { x: -5.1, z: 6.2 }, door: { x: -7.1, z: 6 } },
  pier: { wait: { x: 27.2, z: -25.4 } },
  bandstand: { wait: { x: 49.6, z: 334.2 } },
}
// Where they go afterwards, to stay. The load may be left on a table on the way.
type Errand = { way: readonly Point[], yaw: number, table?: { step: number } & Point & { up: number } }
const errands: Readonly<Record<string, Errand>> = {
  nilo: { way: [aisle, ...climb, beside, spots.bass], yaw: spots.bass.yaw, table: { step: 3, ...table } },
  elvira,
}
const drawn = 90 // metres from which people are drawn at all
const steps = { reach: .45, hold: .5, end: 4.4, view: 3.1, swap: 3.5, last: 5 } // seconds of the scene; five at most
type Shot = { from: Vector3, at: Vector3 }
type Rider = Point & { yaw: number, speed: number }
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// Whoever asked for the order: waits at the destination, waves, and takes the load in a short scene.
export function createEncounter(terrain: Pick<Terrain, 'height' | 'resolve'>) {
  const root = new Group(), mouth = new Vector3()
  root.name = 'encounter'
  // `step`: how much of the errand is behind; `gone` when somebody else already draws them.
  let host: { id: string, person: Person, post: (typeof posts)[string], x: number, z: number, yaw: number, inside: boolean, done: boolean, step: number, gone: boolean } | undefined
  let wanted: { person: string, place: string } | undefined
  // Modelled as soon as the order is taken, since it takes longer than a frame.
  let ready: { id: string, person: Person } | undefined
  let scene: { t: number, meet: Point, load: Object3D, from: Vector3, spin: number, taken: boolean, shot: Shot, view: Shot | undefined } | undefined
  let held: Object3D | undefined, served: Object3D | undefined, after = 0
  // The rider brakes for whoever waits; during the scene nobody rides.
  const body = { x: 0, z: 0, r: .22, alive: true }
  function stand(there: boolean) {
    if (host) Object.assign(body, { x: host.x, z: host.z })
    const i = movers.indexOf(body)
    if (there && i < 0) movers.push(body)
    else if (!there && i >= 0) movers.splice(i, 1)
  }
  const floor = (p: Point) => underfoot(p, p => terrain.height(p))

  function leave() {
    if (!host) return
    stand(false)
    held?.removeFromParent()
    held = undefined
    host.person.root.removeFromParent()
    // Whoever has the load by now is not waiting for it any more.
    if (host.done && host.id === wanted?.person) wanted = undefined
    if (host.id === wanted?.person) ready = { id: host.id, person: host.person }
    else host.person.dispose()
    host = undefined
  }
  function arrive() {
    const post = wanted && posts[wanted.place], look = wanted && looks[wanted.person]
    if (!wanted || !post || !look) return
    const person = ready?.person ?? createPerson(look), { x, z } = post.door ?? post.wait
    ready = undefined
    root.add(person.root)
    host = { id: wanted.person, person, post, x, z, yaw: 0, inside: !!post.door, done: false, step: 0, gone: false }
  }

  // Who should be waiting, and where; nobody when no delivery is under way.
  function expect(person?: string, place?: string) {
    wanted = person && place ? { person, place } : undefined
    if (ready && ready.id !== wanted?.person) { ready.person.dispose(); ready = undefined }
    const look = wanted && looks[wanted.person]
    if (wanted && look && !ready && !host) ready = { id: wanted.person, person: createPerson(look) }
    if (host && !scene && !host.done && host.id !== wanted?.person) leave()
  }

  // Walks towards a point without ever stepping on the bicycle. Returns the pace.
  function walk(dt: number, to: Point, pace: number, rider: Point, gap = 1) {
    if (!host || !dt) return 0
    const dx = to.x - host.x, dz = to.z - host.z, left = Math.hypot(dx, dz), step = Math.min(left, pace * dt), from = { x: host.x, z: host.z }
    if (left > .02) { host.x += dx / left * step; host.z += dz / left * step }
    const away = Math.hypot(host.x - rider.x, host.z - rider.z)
    if (away < gap) {
      const push = Math.min(gap - away, 3 * dt), ux = away > .01 ? (host.x - rider.x) / away : 1, uz = away > .01 ? (host.z - rider.z) / away : 0
      host.x += ux * push
      host.z += uz * push
    }
    return Math.hypot(host.x - from.x, host.z - from.z) / dt
  }

  // Seen from the side, a little behind the rider, so that the face of whoever takes the load is in view.
  function compose(rider: Rider, meet: Point, camera: Point, aspect: number): Shot {
    const mx = (rider.x + meet.x) / 2, mz = (rider.z + meet.z) / 2, ux = rider.x - meet.x, uz = rider.z - meet.z, l = Math.hypot(ux, uz) || 1
    const back = Math.atan2(ux / l, uz / l), now = Math.atan2(camera.x - mx, camera.z - mz), reach = 3.5 * Math.max(1, 1.15 / aspect)
    let best: Shot | undefined, least = Infinity
    for (const turn of [.95, -.95, .6, -.6, 1.3, -1.3, 0]) for (const far of [1, .8]) {
      const a = back + turn, d = reach * far, from = { x: mx + Math.sin(a) * d, z: mz + Math.cos(a) * d }
      const cost = (terrain.resolve({ x: mx, z: mz }, from, .25).blocked ? 20 : 0) + Math.abs(angle(a - now)) + 1.6 * Math.abs(Math.abs(turn) - .95) + 3 * (1 - far)
      if (cost >= least) continue
      least = cost
      const floor = terrain.height({ x: mx, z: mz })
      best = { from: new Vector3(from.x, Math.max(terrain.height(from) + .9, floor + 1.72), from.z), at: new Vector3(mx + (meet.x - mx) * .55, floor + 1.32, mz + (meet.z - mz) * .55) }
    }
    return best!
  }

  // Hands `load` over. `view` is where to look afterwards, when something changes in the valley.
  function begin(load: Object3D, rider: Rider, camera: Point, aspect: number, view?: { from: { x: number, y: number, z: number }, at: { x: number, y: number, z: number } }) {
    if (!host) arrive()
    if (!host) return false
    stand(false)
    // Beside the rear wheel, on whichever side is closer.
    const right = { x: Math.cos(rider.yaw), z: Math.sin(rider.yaw) }, back = { x: -Math.sin(rider.yaw), z: Math.cos(rider.yaw) }
    const sides = [1, -1].map(side => ({ x: rider.x + right.x * side * .98 + back.x * .5, z: rider.z + right.z * side * .98 + back.z * .5 }))
      .map(p => ({ p, cost: Math.hypot(p.x - host!.x, p.z - host!.z) + (terrain.resolve(p, p, .3).blocked ? 50 : 0) })).sort((a, b) => a.cost - b.cost)
    const meet = sides[0]!.p
    if (host.inside) { Object.assign(host, { ...host.post.wait, inside: false }) }
    root.add(load)
    scene = {
      t: 0, meet, load, from: load.position.clone(), spin: 0, taken: false, shot: compose(rider, meet, camera, aspect),
      view: view && { from: new Vector3(view.from.x, view.from.y, view.from.z), at: new Vector3(view.at.x, view.at.y, view.at.z) },
    }
    return true
  }

  // The load stays on the table, and is cleared away once nobody is looking.
  function serve(load: Object3D | undefined) {
    const spread = host && errands[host.id]?.table
    held = undefined
    load?.removeFromParent()
    if (!load || !spread) return
    served = load
    load.position.set(spread.x, floor(spread) + spread.up, spread.z)
    load.rotation.set(0, .5, 0)
    root.add(load)
  }
  // While the camera turns there is time to get to the stage.
  function vanish() {
    if (!host || !scene) return
    serve(scene.load)
    host.gone = true
    Object.assign(host, errands[host.id]!.way.at(-1))
  }

  function finish() {
    if (!scene || !host) return
    host.done = true
    after = 0
    if (host.gone) { scene = undefined; return }
    held = scene.load
    host.person.hands.add(held)
    settle(held)
    scene = undefined
    // By now it stands along the way.
    if (errands[host.id] && !errands[host.id]!.table) serve(held)
  }
  // In both arms; what is too tall to see over is held lower.
  function settle(load: Object3D) {
    load.position.set(0, -.1, .02)
    load.rotation.set(0, 0, 0)
  }

  // `events` of this frame: the load changes hands, and the moment to show what changes.
  function update(dt: number, seconds: number, rider: Rider, hour = 12): { taken?: boolean, reveal?: boolean, ended?: boolean } {
    const post = host?.post ?? (wanted && posts[wanted.place]), away = post ? Math.hypot(rider.x - post.wait.x, rider.z - post.wait.z) : Infinity
    if (!scene && host && (away > drawn || (host.done && (host.inside || host.gone)))) leave()
    if (away > drawn) { served?.removeFromParent(); served = undefined }
    if (!host && wanted && away < drawn) arrive()
    if (!host) return {}
    const { person } = host, events: ReturnType<typeof update> = {}
    let gesture: Parameters<Person['update']>[2] = 'idle', pace = 0, face = Math.atan2(rider.x - host.x, rider.z - host.z)

    if (scene) {
      const before = scene.t
      scene.t += dt
      const left = Math.hypot(scene.meet.x - host.x, scene.meet.z - host.z)
      if (!scene.taken) {
        // Quick steps: whatever the distance, the load is in hand two seconds later.
        pace = walk(dt, scene.meet, Math.max(2.4, Math.min(5, left / Math.max(.15, 1.25 - scene.t))), rider, .75)
        gesture = left < 1.6 ? 'reach' : 'idle'
        if (left > .5) face = Math.atan2(scene.meet.x - host.x, scene.meet.z - host.z)
        else face = Math.atan2(scene.from.x - host.x, scene.from.z - host.z)
        if (left < .12 || scene.t > 1.7) {
          scene.taken = true
          scene.spin = scene.t
          events.taken = true
        }
      } else if (!host.gone) {
        const k = Math.min(1, (scene.t - scene.spin) / steps.hold), e = k * k * (3 - 2 * k)
        gesture = 'hold'
        person.root.updateWorldMatrix(true, true)
        const hands = person.hands.getWorldPosition(new Vector3())
        hands.y -= .1
        scene.load.position.lerpVectors(scene.from, hands, e)
        scene.load.position.y += .22 * Math.sin(Math.PI * k)
        // Half turned to the camera, to be read by whoever is watching.
        const seen = Math.atan2(scene.shot.from.x - host.x, scene.shot.from.z - host.z)
        face = face + .45 * angle(seen - face) * e
      }
      const { t, view } = scene
      if (view && before < steps.view && t >= steps.view) events.reveal = true
      // Halfway through the turn of the camera.
      if (view && before < steps.swap && t >= steps.swap && errands[host.id] && playing(hour)) vanish()
      if (t >= (view ? steps.last : steps.end)) { finish(); events.ended = true }
    } else if (host.done) {
      // A moment to enjoy it, and back inside or to whatever comes next.
      after += dt
      gesture = held ? 'hold' : 'idle'
      const { door, wait } = host.post, errand = errands[host.id], aim = errand?.way[host.step]
      if (errand && !aim) {
        face = errand.yaw
        if (playing(hour)) host.gone = true
      } else if (aim && after > 1.6) {
        // They let a bicycle pass, and walk around one that stands there.
        const passing = Math.abs(rider.speed) > .5 && Math.hypot(rider.x - host.x, rider.z - host.z) < 1.8
        pace = passing ? 0 : walk(dt, aim, 1.5, rider)
        face = Math.atan2(aim.x - host.x, aim.z - host.z)
        if (Math.hypot(host.x - aim.x, host.z - aim.z) < .15) {
          if (errand?.table?.step === host.step) serve(held)
          host.step++
        }
      }
      if (door && after > 1.6) {
        const out = Math.hypot(host.x - door.x, host.z - door.z), aim = out > 2.3 && Math.abs(host.z - wait.z) > .5 ? wait : door
        pace = walk(dt, aim, 1.5, rider)
        face = Math.atan2(aim.x - host.x, aim.z - host.z)
        if (out < .15) host.inside = true
      }
    } else {
      const { door, wait } = host.post
      if (door && host.inside && away < 15) host.inside = false
      if (!host.inside) {
        // On the way to their place they let a bicycle pass, and once there nobody moves them.
        const left = Math.hypot(wait.x - host.x, wait.z - host.z), near = Math.hypot(rider.x - host.x, rider.z - host.z) < 1.8
        pace = left > .15 && !near ? walk(dt, wait, 1.5, rider, 0) : 0
        if (left > .3) face = Math.atan2(wait.x - host.x, wait.z - host.z)
        else if (away > 34) face = host.yaw
        else if (away > 4.5 && away < 26 && Math.sin(seconds * .9) > -.2) gesture = 'wave'
      }
    }
    host.yaw += angle(face - host.yaw) * (1 - Math.exp(-9 * dt))
    person.root.visible = !host.inside && !host.gone
    stand(person.root.visible && !scene)
    person.root.position.set(host.x, floor(host), host.z)
    person.root.rotation.y = host.yaw
    person.update(dt, seconds, gesture, pace)
    mouth.set(host.x, person.root.position.y + person.tall + .1, host.z)
    return events
  }

  return {
    root, expect, begin, update, finish,
    // Where words come from.
    mouth: mouth as Readonly<Vector3>,
    get playing() { return !!scene },
    // The camera looks at both, and in the last seconds at what has changed.
    get shot(): Shot | undefined { return scene && (scene.view && scene.t >= steps.view ? scene.view : scene.shot) },
    get person(): string | undefined { return host?.gone ? undefined : host?.id },
  }
}
