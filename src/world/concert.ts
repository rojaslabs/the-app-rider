import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3, type Object3D } from 'three'
import type { Point, Sounding } from '../core/contracts'
import { sketch, type Sketch } from '../core/shapes/sketch'
import { beatAt, strikeUp, trio } from '../data/trio'
import { aisle, bandstand, climb, deck, evening, onDeck, playing, sinceNoon, spots, table, underfoot } from './bandstand'
import type { Change } from './changes'
import { joints, type Look } from './folk'
import { createGathering, type Guest } from './gathering'
import { accordion, doubleBass, guitar, leaning, stand } from './instruments'
import { looks } from './looks'
import { bellows, type Clock } from './play'

// What the second half of "Vuelve la música" leaves at the bandstand.
const east = Math.PI / 2
const ada: Look = { height: 1.67, build: 1.12, shape: 'curvy', skin: '#e2ab86', face: { eyes: '#3f6a5a', smile: 1.7, lips: '#b8433f', cheeks: 1.2, blush: 1.3, jaw: .94 }, hair: ['bun', '#2a1c1a'], top: ['tee', '#2f6f7d', '#f3ead6'], pattern: 'dots', bottom: ['dress', '#2f6f7d'], length: .4, pleats: .07, shoes: '#3a2219', tights: '#4a3a42' }
const bruno: Look = { height: 1.71, shape: 'broad', skin: '#f0c3a0', face: { eyes: '#5a7f9a', age: .85, smile: 1.3, nose: 1.2, blush: 1.4, brows: 1.2 }, hair: ['short', '#cfc6ba'], beard: ['full', '#d8d0c4'], top: ['shirt', '#c9803a', '#f3ead6'], pattern: 'checks', rolled: true, bottom: ['trousers', '#3a4658'], shoes: '#4a2f22', boots: true, hat: ['beret', '#6d2f35'], belt: '#4a2f22' }

// From the road to the stage.
const up: readonly Point[] = [{ x: 88, z: 334.6 }, { x: 80, z: 336 }, { x: 72, z: 337 }, { x: 62, z: 336 }, { x: 57.6, z: 334.7 }, { x: 55.6, z: 334 }, aisle, ...climb]
const cast: readonly (Guest & { act: keyof typeof spots })[] = [
  { look: looks.nilo!, name: 'nilo', act: 'bass', way: [...up, spots.bass], yaw: spots.bass.yaw, come: 5.8, go: 12.4, roofed: true },
  { look: ada, act: 'accordion', way: [...up, spots.accordion], yaw: spots.accordion.yaw, come: 5.88, go: 12.48, roofed: true },
  { look: bruno, act: 'guitar', way: [...up, onDeck(1.8, -.7), onDeck(1.2, 1.1), spots.guitar], yaw: spots.guitar.yaw, seat: .7, come: 5.75, go: 12.44, roofed: true },
]

// Where the tune is, for whoever plays it or listens to it.
export const clock: Clock = { beat: trio.end + 1, open: 0 }

const matrix = new Matrix4(), turn = new Quaternion(), upright = new Vector3(0, 1, 0), at = new Vector3(), size = new Vector3()
const ease = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * (3 - 2 * t) }
const paint = new MeshLambertMaterial({ vertexColors: true, flatShading: true })

function solid(draw: Sketch) {
  const mesh = new Mesh(draw.geometry(), paint)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

// Garlands of little flags between the posts, which drop open one after another.
function bunting(from: number, sag: number) {
  const flag = new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, -1, 0], 3))
  flag.setAttribute('normal', new Float32BufferAttribute([0, .4, .9, 0, .4, .9, 0, .4, .9], 3))
  const each = 9, flags: { x: number, y: number, z: number, yaw: number }[] = [], cord = sketch(), colours = ['#d8433a', '#f3ead6', '#e8b23c', '#2f7f8a', '#f3ead6']
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = a + Math.PI / 4, spotAt = (t: number) => { const x = 3.82 * (Math.sin(a) * (1 - t) + Math.sin(b) * t), z = 3.82 * (Math.cos(a) * (1 - t) + Math.cos(b) * t); return [x, from - sag * 4 * t * (1 - t), z] as const }
    for (let k = 0; k < 8; k++) cord.rod(spotAt(k / 8), spotAt((k + 1) / 8), .018, '#e9dcc0')
    for (let k = 0; k < each; k++) { const [x, y, z] = spotAt((k + .5) / each); flags.push({ x, y, z, yaw: a + Math.PI / 8 }) }
  }
  const mesh = new InstancedMesh(flag, new MeshLambertMaterial({ side: DoubleSide }), flags.length), root = new Group()
  mesh.name = 'flags'
  flags.forEach((_, i) => mesh.setColorAt(i, new Color(colours[i % colours.length]!)))
  root.add(new Mesh(cord.geometry(), paint), mesh)
  return {
    root,
    update(seconds: number, age: number) {
      flags.forEach(({ x, y, z, yaw }, i) => {
        const k = Math.max(1e-3, ease((age - .012 * i) * 2.4)), breeze = .16 * Math.sin(seconds * 1.7 + x * 1.3 + z)
        mesh.setMatrixAt(i, matrix.compose(at.set(x, y, z), turn.setFromAxisAngle(upright, yaw + breeze), size.set(.27 * k, .32 * k, 1)))
      })
      mesh.instanceMatrix.needsUpdate = true
    },
  }
}
// A round table with a cloth and plates; the last piece of cake once nobody is looking.
function supper() {
  const draw = sketch(), cake = sketch(), root = new Group()
  const disc = (to: typeof draw, x: number, y: number, z: number, r: number, h: number, color: string, wide = r, sides = 14) => {
    const points: number[] = [], faces: number[] = []
    for (const [up, reach] of [[y, wide], [y + h, r]] as const) for (let i = 0; i < sides; i++) { const a = i / sides * Math.PI * 2; points.push(x + reach * Math.sin(a), up, z + reach * Math.cos(a)) }
    for (let i = 0; i < sides; i++) { const j = (i + 1) % sides; faces.push(i, j, sides + i, j, sides + j, sides + i); if (i > 1) faces.push(sides, sides + i - 1, sides + i) }
    to.add(points, faces, color)
  }
  draw.box(0, .36, 0, .07, .72, .07, 0, '#5b4632')
  draw.box(0, .03, 0, .5, .05, .08, .5, '#5b4632')
  draw.box(0, .03, 0, .08, .05, .5, .5, '#5b4632')
  disc(draw, 0, .5, 0, .47, .25, '#f7efdc', .52)
  disc(draw, 0, .56, 0, .474, .045, '#d8574a', .482)
  for (const [i, [x, z]] of ([[.32, .12], [-.08, .34], [-.33, -.06], [.1, -.33]] as const).entries()) {
    disc(draw, x, .752, z, .1, .012, '#e4eef0', .07, 10)
    if (i % 3) draw.box(x, .79, z, .07, .055, .05, i, i % 2 ? '#fdf3ec' : '#f6c3cf')
  }
  disc(cake, 0, .752, 0, .19, .02, '#e8c25a', .15)
  for (const [y, h, color] of [[.775, .055, '#fdf3ec'], [.83, .015, '#d8574a'], [.845, .055, '#fdf3ec'], [.9, .02, '#f6c3cf']] as const) {
    const points = [0, y, 0, 0, y + h, 0], faces: number[] = [], n = 7
    for (let i = 0; i <= n; i++) { const a = .4 + i / n * 2.6; for (const up of [y, y + h]) points.push(.155 * Math.sin(a), up, .155 * Math.cos(a)) }
    for (let i = 0; i < n; i++) { const p = 2 + i * 2; faces.push(p, p + 2, p + 1, p + 1, p + 2, p + 3, 1, p + 1, p + 3) }
    faces.push(0, 2, 1, 1, 2, 3, 0, 1, 2 + n * 2, 1, 3 + n * 2, 2 + n * 2)
    cake.add(points, faces, color)
  }
  const set = solid(draw), rest = solid(cake)
  root.add(set, rest)
  return { root, set, rest }
}
// What there was from the start, ready for tonight: somewhere to sit, to lean and to leave things.
const crate = { x: -.85, z: .3, yaw: 1.2 }
function furniture() {
  const draw = sketch(), stool = spots.guitar
  const place = (p: Point) => [p.x - bandstand.x, p.z - bandstand.z] as const, [sx, sz] = place(stool)
  draw.box(sx, .68, sz, .34, .05, .34, .3, '#a86a3a')
  for (const x of [-.13, .13]) for (const z of [-.13, .13]) draw.rod([sx + x * 1.25, 0, sz + z * 1.25], [sx + x, .66, sz + z], .035, '#6d4a34')
  draw.box(sx + .16, .26, sz, .03, .03, .34, 0, '#6d4a34')
  draw.box(sx, .26, sz + .16, .34, .03, .03, 0, '#6d4a34')
  // A crate for the accordion.
  draw.box(crate.x, .2, crate.z, .56, .4, .42, crate.yaw, '#a87c50')
  for (const y of [.1, .3]) draw.box(crate.x, y, crate.z, .575, .05, .435, crate.yaw, '#7a5638')
  return solid(draw)
}

export const music: Change = {
  ...bandstand, range: 160, always: true, later: hour => !playing(hour),
  view: { from: { x: 51.1, y: 2.4, z: 330.7 }, at: { ...bandstand, y: 2 } },
  draw(height, order) {
    const root = new Group(), stage = new Group(), floor = height(bandstand) + deck
    stage.position.set(bandstand.x, floor, bandstand.z)
    const flags = bunting(3.1, .3), { root: laid, set, rest } = supper()
    laid.position.set(table.x - bandstand.x, 0, table.z - bandstand.z)
    const trioOf = createGathering(cast, clock, p => underfoot(p, height), order)
    // Each instrument has a place to wait in, and one in the hands of whoever plays it.
    const squeeze = accordion(), bass = doubleBass(), hung = [new Group(), new Group(), new Group()] as const
    bass.applyMatrix4(leaning)
    hung[0].add(bass)
    hung[1].add(squeeze.root)
    hung[2].add(guitar())
    const waiting = cast.map(({ yaw, look, act }) => {
      const spot = new Group(), p = spots[act], scale = (look.height ?? 1.7) / 1.74
      spot.position.set(p.x - bandstand.x, 0, p.z - bandstand.z)
      spot.rotation.y = yaw
      if (act === 'bass') spot.scale.setScalar(scale)
      // Flat on the crate, or upright on its stand.
      if (act === 'accordion') { spot.position.set(crate.x, .4, crate.z); spot.rotation.set(-east, crate.yaw, 0, 'YXZ') }
      if (act === 'guitar') { spot.position.set(-1.05, .06, 2.35); spot.rotation.set(0, east + .5, 0) }
      stage.add(spot)
      return spot
    })
    const prop = stand(1.05, .26), low = stand(.42, .16)
    prop.position.set(-.45, 0, -1.5)
    prop.rotation.y = -.35
    low.position.copy(waiting[2]!.position).setY(0)
    low.rotation.y = waiting[2]!.rotation.y
    stage.add(furniture(), prop, low, flags.root, laid)
    root.add(stage, trioOf.root)
    const held: (Object3D | undefined)[] = []
    function give(i: number, hands: boolean) {
      const person = trioOf.person(i), to = hands && person ? i ? person.chest : person.root : waiting[i]!
      if (held[i] === to) return
      held[i] = to
      const it = hung[i]!, rests = to === waiting[i]
      to.add(it)
      it.rotation.set(0, 0, 0)
      if (!i) it.position.set(0, 0, 0)
      else if (!rests) { const [x, y, z] = joints[1]!; it.position.set(-x, -y, -z) }
      else if (i === 1) it.position.set(0, -1.13, -.12)
      else it.position.set(0, 0, 0)
      // On its stand the guitar is upright, and lies across the lap in somebody's hands.
      if (i === 2) { const [body] = it.children[0]!.children; body!.rotation.set(rests ? -.16 : 0, rests ? 0 : .16, rests ? 0 : -1.4); body!.position.set(rests ? 0 : -.33, rests ? .1 : 1.045, rests ? .06 : .165) }
    }
    const heard: Sounding[] = [{ id: 'bandstand', sound: 'bandstand', ...bandstand }], silence: Sounding[] = []
    let on = false, before = 0, since = 0, tasted = false
    return {
      root,
      get sounds() { return on ? heard : silence },
      update(moment) {
        const { seconds, age, hour, rider } = moment, bar = Math.floor(beatAt(seconds) / 3), turned = bar !== before
        before = bar
        trioOf.update(moment)
        // They wait for each other to begin, and finish the bar.
        const all = cast.every((_, i) => trioOf.there(i)), ready = all && playing(hour)
        if (ready && !on) strikeUp(seconds)
        if (ready ? !on : on && (turned || !all)) { on = ready; since = seconds }
        clock.on = on
        clock.beat = on ? beatAt(seconds) : trio.end + (sinceNoon(hour) >= evening.to ? 1.2 + Math.min(6, (seconds - since) * 1.2) : 1)
        clock.open += (bellows(clock.beat) - clock.open) * .2
        cast.forEach((_, i) => { give(i, trioOf.there(i) && !!trioOf.person(i)?.root.visible) })
        prop.visible = held[0] === waiting[0]
        squeeze.open(held[1] === waiting[1] ? 0 : clock.open)
        laid.visible = flags.root.visible = age >= 0
        if (age < 0) return
        flags.update(seconds, age)
        set.scale.setScalar(Math.max(.01, ease(age * 1.6 - .3)))
        // The whole cake is on its way up; later on there is only a piece left.
        tasted ||= age === Infinity || Math.hypot(rider.x - bandstand.x, rider.z - bandstand.z) > 95
        rest.visible = tasted
      },
      hide() { trioOf.clear(); clock.on = on = false; tasted = true },
    }
  },
}
