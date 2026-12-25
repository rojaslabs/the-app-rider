import { expect, it } from 'vitest'
import { breaking, createShortcuts, meet, slowed, type Gate } from './shortcuts'

const gate: Gate = { id: 'orchard', x: 0, z: 0, yaw: 0, half: 2.25 }
const all = [{ id: 'orchard' }, { id: 'mill' }]
function memory(text?: string) {
  let value = text ?? null
  return { getItem: () => value, setItem: (_: string, next: string) => { value = next } }
}

it('remembers what is open and gives its advice once', () => {
  const store = memory(), first = createShortcuts(all, store)
  expect(first.open.size).toBe(0)
  expect(first.advise()).toBe(true)
  expect(first.advise()).toBe(false)
  expect(first.unlock('orchard')).toBe(true)
  expect(first.unlock('orchard')).toBe(false)
  expect(first.unlock('atlantis')).toBe(false)
  const second = createShortcuts(all, store)
  expect([...second.open]).toEqual(['orchard'])
  expect(second.advise()).toBe(false)
})

it('asks for help once, and never when every way is open', () => {
  const store = memory(), first = createShortcuts(all, store)
  expect(first.letter).toBe(true)
  // Until it has been read it comes again.
  expect(createShortcuts(all, store).letter).toBe(true)
  first.ask()
  expect(first.letter).toBe(false)
  first.unlock('mill')
  expect(createShortcuts(all, store).letter).toBe(false)
  expect([...createShortcuts(all, store).open]).toEqual(['mill'])
  // Who had opened them all before there was a letter does not get one.
  expect(createShortcuts(all, memory('{"open":["orchard","mill"],"advised":true}')).letter).toBe(false)
})

it.each(['{oops', '7', '[]', '"orchard"', '{"open":"orchard"}', '{"open":[3,null,"atlantis"],"advised":"yes"}'])('starts again from a damaged record: %s', text => {
  const known = createShortcuts(all, memory(text))
  expect(known.open.size).toBe(0)
  expect(known.advise()).toBe(true)
})

it('does without storage', () => {
  const broken = { getItem() { throw new Error('no') }, setItem() { throw new Error('no') } }
  const known = createShortcuts(all, broken)
  expect(known.unlock('mill')).toBe(true)
  expect(known.open.has('mill')).toBe(true)
})

it('gives way at 5 m/s and holds at 4.5, from both sides', () => {
  for (const [z, yaw, way] of [[1, 0, 1], [-1, Math.PI, -1]] as const) {
    expect(meet([gate], { x: .4, z, yaw, speed: 5 }, 1 / 60)).toMatchObject({ breaks: true, way })
    expect(meet([gate], { x: .4, z, yaw, speed: 4.5 }, 1 / 60)).toMatchObject({ breaks: false, way })
    expect(meet([gate], { x: .4, z, yaw, speed: 5 }, 1 / 60)!.aside).toBeCloseTo(.4)
  }
})

it('notices the gate before the wheel is through, however long the frame', () => {
  for (const fps of [20, 60, 120]) for (const speed of [1, 5, 8, 12]) for (let start = 6; start < 6.6; start += .07) {
    let z = start, hit
    for (let i = 0; i < 3000 && !hit; i++) {
      hit = meet([gate], { x: 0, z, yaw: 0, speed }, 1 / fps)
      if (!hit) z -= speed / fps
    }
    expect(hit, `${speed} m/s, ${fps} fps`).toBeDefined()
    expect(z).toBeGreaterThan(breaking.nose - 1e-9)
    expect(z).toBeLessThan(breaking.nose + speed / fps + .03)
  }
})

it('leaves alone whoever passes by, rides along it or rides away', () => {
  expect(meet([gate], { x: 3, z: 1, yaw: 0, speed: 6 }, 1 / 60)).toBeUndefined()
  expect(meet([gate], { x: 0, z: .6, yaw: Math.PI / 2, speed: 6 }, 1 / 60)).toBeUndefined()
  expect(meet([gate], { x: 0, z: 1, yaw: Math.PI, speed: 6 }, 1 / 60)).toBeUndefined()
  expect(meet([gate], { x: 0, z: 9, yaw: 0, speed: 6 }, 1 / 60)).toBeUndefined()
  // Standing against it only matters while pushing.
  expect(meet([gate], { x: 0, z: .93, yaw: 0, speed: 0 }, 1 / 60)).toBeUndefined()
  expect(meet([gate], { x: 0, z: .93, yaw: 0, speed: 0 }, 1 / 60, 1)).toMatchObject({ breaks: false })
  // Backwards the rear wheel arrives first.
  expect(meet([gate], { x: 0, z: .94, yaw: Math.PI, speed: -1.5 }, 1 / 60)).toMatchObject({ breaks: false, way: 1 })
})

it('slows the world down for a moment and brings it back without a step', () => {
  expect(slowed(Infinity)).toBe(1)
  expect(slowed(0)).toBe(.35)
  expect(slowed(.149)).toBeCloseTo(.35)
  let before = slowed(0)
  for (let t = 0; t < 1; t += 1 / 120) {
    expect(slowed(t)).toBeGreaterThanOrEqual(before - 1e-9)
    expect(slowed(t) - before).toBeLessThan(.06)
    before = slowed(t)
  }
  expect(before).toBe(1)
})
