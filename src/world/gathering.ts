import { Group, type Object3D } from 'three'
import type { Point } from '../core/contracts'
import { trio } from '../data/trio'
import { sinceNoon } from './bandstand'
import type { Figure } from '../core/people/figure'
import { createPerson, type Act, type Look, type Person } from './folk'
import { doing, type ActName, type Clock } from './play'
import { dayMinutes } from './sky'
import { movers } from './terrain'

// People who come to a place in the evening and go home at night. Where each one is depends only on the
// hour, so nothing has to be remembered when the clock jumps or a game is loaded.
export type Guest = {
  look: Look
  name?: string // somebody from the orders, who cannot be in two places
  way: readonly Point[] // from out of sight to where they stay
  yaw: number // which way they face there
  act: ActName
  come: number, go: number // hours since noon
  seat?: number // metres over the ground
  lead?: number // metres from their place, at least, when somebody sees this happen
  // Dancing goes around the end of the way: metres from the middle, and where in the turn.
  round?: { reach: number, start: number }
  roofed?: boolean // in the shade: no need for a shadow of their own
}
// What a drawing gets to know on every frame.
export type Moment = { seconds: number, age: number, hour: number, rider: Point, out?: string | undefined }

const drawn = 90 // metres from which people are drawn at all
const shaded = 32 // and from which they cast a shadow
const built = 135 // from where they are modelled
const pace = 1.45 // m/s
const gap = .95 // metres they keep from a bicycle that stands in the way
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
// Real seconds in an hour of the evening, and after dark.
const slow = dayMinutes * 60 / 24, fast = slow / 2
const between = (from: number, to: number) => { const dusk = 8.5; return Math.max(0, Math.min(to, dusk) - Math.min(from, dusk)) * slow + Math.max(0, Math.max(to, dusk) - Math.max(from, dusk)) * fast }

// Models somebody elsewhere, without stopping the game.
export type Order = (look: Look) => Promise<Figure>

// With a `quiet` clock nobody dances. Without an `order` people are modelled on the spot.
export function createGathering(guests: readonly Guest[], clock: Clock, stand: (p: Point) => number, order?: Order) {
  const root = new Group()
  const everyone = guests.map(guest => {
    const { way, look, act, seat } = guest, legs = way.slice(1).map((p, i) => Math.hypot(p.x - way[i]!.x, p.z - way[i]!.z))
    const does: Act = doing(act, clock, seat === undefined ? undefined : { height: seat, scale: (look.height ?? 1.7) / 1.74 })
    return { guest, legs, long: legs.reduce((sum, leg) => sum + leg, 0), does, person: undefined as Person | undefined, figure: undefined as Object3D | undefined, x: 0, z: 0, yaw: 0, shown: false, there: false, body: { x: 0, z: 0, r: .24, alive: true }, solid: false, asked: false, late: 0, aside: 0 }
  })
  type One = typeof everyone[number]
  const spot = { x: 0, z: 0, yaw: 0 }
  // The point some metres before the end of the way.
  function before({ guest: { way }, legs }: One, left: number) {
    let i = legs.length - 1
    while (i > 0 && left > legs[i]!) left -= legs[i--]!
    const a = way[i]!, b = way[i + 1]!, t = legs[i] ? left / legs[i]! : 0
    spot.x = b.x + (a.x - b.x) * t
    spot.z = b.z + (a.z - b.z) * t
    spot.yaw = Math.atan2(b.x - a.x, b.z - a.z)
  }
  function block(one: One, solid: boolean) {
    one.body.x = one.x
    one.body.z = one.z
    if (solid === one.solid) return
    one.solid = solid
    if (solid) movers.push(one.body)
    else movers.splice(movers.indexOf(one.body), 1)
  }
  function hide(one: One) {
    one.shown = one.there = false
    one.late = one.aside = 0
    if (one.person) one.person.root.visible = false
    block(one, false)
  }
  let last = 0, next = 0, visit = 0
  const was = { x: 0, z: 0 }
  // One at a time, and before they are needed: each takes longer than a frame. Everybody is made here.
  function make(one: One, seconds: number) {
    if (one.asked || seconds < next) return
    const { look } = one.guest, now = visit
    const enter = (figure?: Figure) => {
      one.person = createPerson(look, figure)
      one.person.root.visible = false
      one.figure = one.person.root.getObjectByName('person')
      root.add(one.person.root)
    }
    next = seconds + .3
    if (!order) { enter(); return }
    one.asked = true
    // Meanwhile the rider may have left.
    void order(look).then(figure => { if (now === visit) enter(figure); else figure.geometry.dispose() })
  }
  return {
    root,
    // Whoever is in place, by the order of the list.
    there: (i: number) => everyone[i]!.there,
    person: (i: number) => everyone[i]!.person,
    update({ seconds, age, hour, rider, out }: Moment) {
      const dt = Math.min(.1, Math.max(0, seconds - last)), now = sinceNoon(hour), waited = guests.some(({ name }) => name && name === out)
      // Riding by, or standing there.
      const riding = dt > 0 && Math.hypot(rider.x - was.x, rider.z - was.z) > .5 * dt
      last = seconds
      was.x = rider.x
      was.z = rider.z
      for (const one of everyone) {
        const { guest, long } = one, { come, go, round, seat, lead = 0 } = guest, end = guest.way.at(-1)!
        // Metres still to walk, or already walked on the way back.
        const left = Math.max(between(now, come) * pace, age < 0 ? 0 : lead - age * pace), gone = between(go, now) * pace, away = gone > 0 ? Math.max(0, gone - one.late) : left + one.late
        // They get ready as soon as one of them is waiting for the order that brings them all.
        if (age < 0 && !waited || away >= long || Math.hypot(rider.x - end.x, rider.z - end.z) > built) { hide(one); continue }
        if (!one.person) make(one, seconds)
        const { person } = one
        if (age < 0 || !person || guest.name && guest.name === out) { hide(one); continue }
        one.there = away <= 0
        before(one, away)
        if (gone > 0) spot.yaw += Math.PI
        if (one.there) spot.yaw = guest.yaw
        if (round) {
          // A turn every two bars and, in the meantime, a wider one. The tune ends where it began.
          const beat = Math.max(0, Math.min(trio.end, clock.beat)), turn = round.start + Math.PI / 3 * beat, slow = Math.PI * 10 * beat / trio.end, near = Math.max(0, 1 - away / 3)
          spot.x += near * (round.reach * Math.sin(turn) + .9 * Math.sin(slow))
          spot.z += near * (round.reach * Math.cos(turn) + .9 * Math.cos(slow))
          if (one.there) spot.yaw = turn + Math.PI
        }
        // Whoever is walking waits while a bicycle passes and makes up for it later; one that stands in the
        // way they walk around. Those in their place stay there: it is the rider who brakes.
        const near = one.shown && Math.hypot(one.x - rider.x, one.z - rider.z) < 2.4
        if (!one.there && riding && near) one.late += pace * dt
        else one.late = Math.max(0, one.late - .4 * pace * dt)
        let aside = 0
        const dx = spot.x - rider.x, dz = spot.z - rider.z, ux = Math.sin(spot.yaw), uz = Math.cos(spot.yaw)
        if (!one.there && !riding && Math.hypot(dx, dz) < 2.1) {
          const side = dx * uz - dz * ux, out = gap * Math.max(0, 1 - ((dx * ux + dz * uz) / 1.8) ** 2) ** 2 - Math.abs(side)
          if (out > 0) aside = side < 0 ? -out : out
        }
        one.aside += Math.max(-1.6 * dt, Math.min(1.6 * dt, aside - one.aside))
        spot.x += uz * one.aside
        spot.z -= ux * one.aside
        if (!one.shown) {
          one.shown = true
          one.x = spot.x
          one.z = spot.z
          one.yaw = spot.yaw
        }
        const follow = 1 - Math.exp(-12 * dt), { x, z } = one
        one.x += (spot.x - x) * follow
        one.z += (spot.z - z) * follow
        one.yaw += angle(spot.yaw - one.yaw) * (1 - Math.exp(-(one.there && round ? 14 : 7) * dt))
        const far = Math.hypot(rider.x - one.x, rider.z - one.z)
        person.root.visible = far < drawn
        one.figure!.castShadow = far < shaded && !(guest.roofed && one.there)
        // The stage itself keeps a rider away.
        block(one, person.root.visible && !(guest.roofed && one.there))
        if (!person.root.visible) continue
        person.root.position.set(one.x, stand(one), one.z)
        person.root.rotation.y = one.yaw
        const speed = dt && !one.there ? Math.min(1.8, Math.hypot(one.x - x, one.z - z) / dt) : 0
        person.update(dt, seconds, one.there && (!clock.quiet || seat !== undefined) ? one.does : 'idle', speed)
      }
    },
    // Out of sight nobody is kept.
    clear() {
      visit++
      for (const one of everyone) {
        hide(one)
        one.asked = false
        one.person?.root.removeFromParent()
        one.person?.dispose()
        one.person = undefined
      }
    },
  }
}
