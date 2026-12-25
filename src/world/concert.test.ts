import { InstancedMesh, Matrix4, Vector3, type Object3D, type SkinnedMesh } from 'three'
import { expect, it } from 'vitest'
import { trio } from '../data/trio'
import { alongStairs, bandstand, deck, playing, spots, underfoot } from './bandstand'
import { createChanges } from './changes'
import { createPerson } from './folk'
import { looks } from './looks'
import { acts, bellows, doing, reach, type ActName } from './play'
import { movers, terrain } from './terrain'

const height = (p: { x: number, z: number }) => terrain.height(p), near = { x: 56, z: 334 }, done = ['rolls', 'flour', 'cake']
type Changes = ReturnType<typeof createChanges>
let clock = 0
function wait(changes: Changes, seconds: number, hour: number, { rider = near, out, dt = .1 }: { rider?: { x: number, z: number }, out?: string, dt?: number } = {}) {
  for (const end = clock + seconds; clock < end; clock += dt) changes.update(clock, rider, hour, out)
}
const crowd = (changes: Changes) => {
  const list: Object3D[] = []
  changes.root.traverseVisible(node => { if (node.name === 'person') list.push(node.parent!) })
  return list
}
const at = (changes: Changes, p: { x: number, z: number }) => crowd(changes).filter(one => Math.hypot(one.position.x - p.x, one.position.z - p.z) < .1)

it('has steps from the ground up to the boards', () => {
  const top = height(bandstand) + deck
  expect(underfoot(bandstand, height)).toBe(top)
  let before = top
  for (let r = 3; r < 6; r += .1) {
    const p = alongStairs(r), now = underfoot(p, height)
    expect(now).toBeLessThanOrEqual(before + 1e-9)
    expect(before - now).toBeLessThan(.3)
    expect(now).toBeGreaterThanOrEqual(height(p))
    before = now
  }
  expect(before).toBe(height(alongStairs(6)))
  expect(underfoot({ x: 38, z: 334 }, height)).toBe(height({ x: 38, z: 334 }))
})

it('keeps the instruments waiting until the cake arrives, and all day long', () => {
  const changes = createChanges(terrain)
  changes.show(['rolls', 'flour'])
  for (const hour of [12, 20]) {
    wait(changes, 2, hour)
    expect(crowd(changes)).toHaveLength(0)
    expect(changes.sounds).toHaveLength(0)
  }
  changes.show(done)
  wait(changes, 2, 12)
  expect(crowd(changes)).toHaveLength(0)
  expect(changes.later('music', 12)).toBe(true)
  expect(changes.later('music', 21)).toBe(false)
  expect(changes.later('bakery', 12)).toBe(false)
})

it('plays from sunset to midnight, with the three of them in place', () => {
  const changes = createChanges(terrain)
  changes.show(done)
  for (const hour of [18.05, 18.2, 20, 23.9]) {
    expect(playing(hour)).toBe(true)
    wait(changes, 3, hour)
    expect(crowd(changes), `${hour}`).toHaveLength(3)
    for (const spot of Object.values(spots)) expect(at(changes, spot)).toHaveLength(1)
    expect(changes.sounds.map(({ sound, x, z }) => ({ sound, x, z }))).toEqual([{ sound: 'bandstand', ...bandstand }])
  }
  // The last bar, a bow, and home along the lane.
  wait(changes, 3, 0.05)
  expect(changes.sounds).toHaveLength(0)
  expect(crowd(changes)).toHaveLength(3)
  wait(changes, 3, 3)
  expect(crowd(changes)).toHaveLength(0)
  for (const hour of [1.5, 5, 9, 17]) expect(playing(hour)).toBe(false)
})

it('walks up the steps before it begins, without jumps', () => {
  const changes = createChanges(terrain), before = new Map<Object3D, Vector3>()
  changes.show(done)
  let most = 0, fastest = 0
  for (let hour = 17; hour < 18.1; hour += .05 / 35) {
    clock += .05
    changes.update(clock, near, hour)
    for (const one of crowd(changes)) {
      const last = before.get(one), gone = last ? Math.hypot(one.position.x - last.x, one.position.z - last.z) : 0
      fastest = Math.max(fastest, gone / .05)
      expect(Math.abs(one.position.y - underfoot(one.position, height))).toBeLessThan(1e-6)
      before.set(one, one.position.clone())
    }
    most = Math.max(most, crowd(changes).length)
    if (hour < 18) expect(changes.sounds).toHaveLength(0)
  }
  expect(most).toBe(3)
  expect(fastest).toBeLessThan(2)
  expect(changes.sounds).toHaveLength(1)
}, 60_000)

it('begins as soon as the cake is handed over in the evening', () => {
  const changes = createChanges(terrain)
  changes.show(['rolls', 'flour'])
  // Nilo is down there waiting; the others get ready out of sight.
  wait(changes, 3, 19, { out: 'nilo' })
  expect(crowd(changes)).toHaveLength(0)
  changes.show(done, true)
  wait(changes, .3, 19, { out: 'nilo' })
  expect(crowd(changes)).toHaveLength(2)
  expect(changes.sounds).toHaveLength(0)
  wait(changes, .3, 19)
  expect(crowd(changes)).toHaveLength(3)
  expect(changes.sounds).toHaveLength(1)
  // And the garlands open little by little.
  const flags = () => {
    let open = 0
    const matrix = new Matrix4(), size = new Vector3()
    changes.root.traverseVisible(node => {
      if (node instanceof InstancedMesh && node.name === 'flags') for (let i = 0; i < node.count; i++) { node.getMatrixAt(i, matrix); if (size.setFromMatrixScale(matrix).x > .2) open++ }
    })
    return open
  }
  const some = flags()
  expect(some).toBeGreaterThan(0)
  wait(changes, 3, 19)
  expect(flags()).toBeGreaterThan(some)
  expect(flags()).toBe(72)
})

it('keeps nobody when the rider is far away', () => {
  const changes = createChanges(terrain), solid = movers.length
  changes.show(done)
  wait(changes, 2, 20)
  expect(crowd(changes)).toHaveLength(3)
  wait(changes, .2, 20, { rider: { x: 0, z: 0 } })
  expect(crowd(changes)).toHaveLength(0)
  expect(changes.sounds).toHaveLength(0)
  let people = 0
  changes.root.traverse(node => { if (node.name === 'person') people++ })
  expect(people).toBe(0)
  expect(movers).toHaveLength(solid)
})

it('takes the hands where the instruments are', () => {
  const person = createPerson(looks.nilo!), mesh = person.root.children.find(node => node.name === 'person') as SkinnedMesh, corner = new Vector3(), scale = person.tall / 1.74
  const closest = (x: number, y: number, z: number) => {
    let best = Infinity
    person.root.updateMatrixWorld(true)
    for (let i = 0; i < mesh.geometry.getAttribute('position').count; i++) best = Math.min(best, mesh.getVertexPosition(i, corner).applyMatrix4(mesh.matrixWorld).multiplyScalar(1 / scale).distanceTo(new Vector3(x, y, z)))
    return best
  }
  for (const [hand, x, y, z] of [[0, -.1, 1.15, .32], [1, .35, 1.2, .25], [1, .05, 1.6, .3], [0, -.4, 1.4, .2]] as const) {
    for (let i = 0; i < 40; i++) person.update(.05, i * .05, pose => { reach(pose, hand, x, y, z, hand ? 1 : -1, -.5, 0) })
    expect(closest(x, y, z), `${hand} ${x}`).toBeLessThan(.06)
  }
  person.dispose()
})

it('has gestures without a single wrong number, for the whole tune and the pause', () => {
  const person = createPerson(looks.ines!)
  for (const name of Object.keys(acts) as ActName[]) {
    const now = { beat: 0, open: 0 }, act = doing(name, now, name === 'guitar' ? { height: .7, scale: 1 } : undefined)
    for (let beat = 0; beat < trio.beats; beat += .37) {
      now.beat = beat
      now.open = bellows(beat)
      expect(now.open).toBeGreaterThanOrEqual(0)
      expect(now.open).toBeLessThanOrEqual(1)
      person.update(.05, beat * .7, act)
    }
    person.root.updateMatrixWorld(true)
    person.root.traverse(node => { expect(node.matrixWorld.elements.every(Number.isFinite), name).toBe(true) })
  }
  person.dispose()
})
