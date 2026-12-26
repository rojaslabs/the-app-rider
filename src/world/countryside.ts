import { Group, InstancedMesh, Mesh, MeshLambertMaterial, type BufferGeometry, type Object3D } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Point } from '../core/contracts'
import { centre } from './country'
import { aspen, bush, giant, pine } from './flora'
import { createCrowd } from './distance'
import { finish, paint, patch } from './ground'
import { generator, patches } from './growth'
import { natural } from './landform'
import { clearGround, junctions, offAsphalt } from './junctions'
import { plot } from './plot'
import { painter, type Brush, type createKit } from './palette'
import { junctionMesh, roadMesh, type Stretch } from './roadmesh'
import { groundHeight } from './relief'
import { onBridge } from './roads'
import { autumn, leaves, needles, sketch, sketchTree, type Sketch } from './sketch'
import { halts } from './stops/bus'
import { undergrowth, stretchesIn } from './undergrowth'
import { allZones, extent, zone, type Body, type Zone } from './zones'

// Draws the open country as the rider gets to it. Every zone is first a coarse square with simple
// trees; close by it is swapped for the full one. Work is cut into slices of a few milliseconds.
type Options = {
  kit: ReturnType<typeof createKit>
  light?: boolean // no graphics card: less of everything
  // Last touches to a full zone before it appears, and farewell when it goes.
  dress?(group: Object3D, bodies: readonly Body[]): Generator<void>
  dropped?(group: Object3D): void
}
type Job = Generator<void, Object3D>
type Layer = { group?: Object3D | undefined, job?: Job | undefined }
type Piece = { show(visible: boolean): void }
type State = { zone: Zone, x: number, z: number, roads: readonly Stretch[], bare: Piece, pieces: Piece[], far: Layer, near: Layer, low: Layer }

export function createCountryside({ kit, light = false, dress, dropped }: Options) {
  const root = new Group(), plain = new MeshLambertMaterial({ vertexColors: true, flatShading: true })
  root.name = 'countryside'
  still(root)
  const { size } = plot
  const reach = light ? { near: 34, low: 0, keep: 70 } : { near: 112, low: 78, keep: 36 }
  // Everything far away in two draws: the land, and what stands on it.
  const land = createCrowd(paint(), 520, 102_000, 540_000), things = createCrowd(plain, 340, 450_000, 1_560_000)
  land.mesh.receiveShadow = true
  root.add(land.mesh, things.mesh)
  // Bare hills stand in for whatever has not been drawn yet, so there is never a hole in the view.
  const states: State[] = allZones().map(([i, j]) => {
    const west = extent.west + i * size, north = extent.north + j * size
    // Decided only when needed: placing every tree of the country at once would take a while.
    let known: Zone | undefined
    return { get zone() { return known ??= zone(i, j)! }, x: west + size / 2, z: north + size / 2, roads: stretchesIn({ west, north }), bare: land.add(finish(patch(west, north, size, 16, bareLevel)).geometry), pieces: [], far: {}, near: {}, low: {} }
  })

  // Junctions belong to several zones at once, so they come and go on their own.
  const crossings = junctions.map(spot => ({ spot, layer: {} as Layer }))

  function* far({ zone: { west, north, trees, sites }, roads, pieces }: State): Job {
    const draw = sketch(), ground = yield* patch(west, north, size, 4)
    for (const { route, first, last } of roads) {
      const trail = route.surface === 'trail', color = trail ? '#b58a5a' : '#59626f', half = route.width / 2, points: number[] = [], faces: number[] = []
      for (let i = first, k = 0; i <= last; i = i === last ? i + 1 : Math.min(last, i + 2), k++) {
        // Trails stay off the asphalt here too.
        if (trail && offAsphalt(route.points[i]!) < 0) { k = -1; continue }
        const p = route.points[i]!, a = route.points[Math.max(0, i - 1)]!, b = route.points[Math.min(route.points.length - 1, i + 1)]!, l = Math.hypot(b.x - a.x, b.z - a.z)
        for (const side of [-half, half]) points.push(p.x - (b.z - a.z) / l * side, p.y + .1, p.z + (b.x - a.x) / l * side)
        const n = points.length / 3
        if (k) faces.push(n - 4, n - 3, n - 2, n - 3, n - 1, n - 2)
      }
      draw.add(points, faces, color)
    }
    yield
    let n = 0
    for (const tree of trees) {
      sketchTree(draw, tree)
      if (++n % 12 === 0) yield
    }
    for (const site of sites) site.far?.(draw, groundHeight)
    yield
    for (const [crowd, geometry] of [[land, ground.geometry], [things, draw.geometry()]] as const) if (geometry.getAttribute('position').count) {
      const piece = crowd.add(geometry)
      piece.show(false)
      pieces.push(piece)
    }
    return new Group()
  }

  function* near({ zone: { trees, sites }, zone: own, roads }: State): Job {
    const group = new Group(), { brush, finish: close } = painter(group, kit)
    group.add(yield* patch(own.west, own.north, size, 1))
    for (const road of roads) {
      group.add(roadMesh(road))
      yield
    }
    let n = 0
    for (const { x, z, h, kind } of trees) {
      const tree = brush(x, z, x + z)
      if (kind === 'pine') pine(tree, h, 1 + Math.floor(h * 13) % 13)
      else if (kind === 'giant') giant(tree, h, Math.floor(h * 19))
      else if (kind === 'aspen') aspen(tree, h, Math.floor(h * 17), Math.floor(h * 31) % 5 < 2)
      else bush(tree, h, Math.floor(h * 97))
      if (++n % 4 === 0) yield
    }
    for (const { route, first, last } of roads) if (route.surface === 'street' && route.name !== 'port' && route.name !== 'market') posts(brush, route, first, last)
    for (const site of sites) {
      site.near(brush)
      yield
    }
    close()
    yield
    if (dress) yield* dress(group, own.bodies)
    return group
  }

  function* low(state: State): Job {
    const group = new Group(), { brush, finish: close } = painter(group, kit)
    yield* undergrowth(state.zone, state.roads, brush)
    close()
    return group
  }

  function drop(layer: Layer) {
    layer.job = undefined
    const { group } = layer
    if (!group) return
    layer.group = undefined
    root.remove(group)
    dropped?.(group)
    group.traverse(node => {
      // Shapes of the kit are shared; only what was made for this zone goes away.
      if (node instanceof InstancedMesh) node.dispose()
      else if (node instanceof Mesh) (node.geometry as BufferGeometry).dispose()
    })
  }
  const gap = ({ x, z }: State, p: Point) => Math.hypot(Math.max(0, Math.abs(p.x - x) - size / 2), Math.max(0, Math.abs(p.z - z) - size / 2))

  const layers = [['near', near], ['far', far], ['low', low]] as const
  let sight = 520
  // The most urgent thing to build, if any: full zones underfoot, then the view, then the grass.
  function next(p: Point) {
    let best: { state?: State, layer: Layer, make: () => Job } | undefined, rank = Infinity
    for (const { spot, layer } of crossings) {
      const away = Math.hypot(spot.x - p.x, spot.z - p.z)
      if (layer.group || away > reach.near + 70 || away * 1.2 >= rank) continue
      rank = away * 1.2
      best = { layer, make: () => junctionMesh(spot) }
    }
    for (const state of states) {
      const away = gap(state, p)
      for (const [name, make] of layers) {
        const layer = state[name]
        if (layer.group) continue
        const wanted = name === 'near' ? away < reach.near : name === 'low' ? away < reach.low : away < sight
        if (!wanted) continue
        const order = (layer.job ? -20 : 0) + (name === 'near' ? away * 1.5 : name === 'low' ? 60 + away * 2 : away)
        if (order < rank) { rank = order; best = { state, layer, make: () => make(state) } }
      }
    }
    return best
  }
  function show(state: State, away: number) {
    for (const piece of state.pieces) piece.show(!state.near.group && away < sight)
    state.bare.show(!state.near.group && !(state.pieces.length && away < sight))
  }

  // Builds for at most `budget` milliseconds. Returns false when there was nothing left to do.
  function update(p: Point, budget = 4, view = sight) {
    sight = view
    for (const state of states) {
      const away = gap(state, p)
      if (away > reach.near + reach.keep) drop(state.near)
      if (away > reach.low + reach.keep) drop(state.low)
      show(state, away)
    }
    for (const { spot, layer } of crossings) if (Math.hypot(spot.x - p.x, spot.z - p.z) > reach.near + 130) drop(layer)
    const until = performance.now() + budget
    for (;;) {
      const task = next(p)
      if (!task) return false
      const { state, layer, make } = task
      layer.job ??= make()
      for (;;) {
        const step = layer.job.next()
        if (step.done) {
          layer.job = undefined
          layer.group = step.value
          if (layer !== state?.far) root.add(step.value)
          if (state) show(state, gap(state, p))
          break
        }
        if (performance.now() >= until) return true
      }
      if (performance.now() >= until) return true
    }
  }
  root.add(horizon(), new Mesh(rim(), plain))
  return {
    root, update,
    // Something of the villa as it looks from afar.
    distant(paint: (draw: Sketch) => void) {
      const draw = sketch()
      paint(draw)
      const geometry = draw.geometry()
      return geometry.getAttribute('position').count ? things.add(geometry) : undefined
    },
  }
}

// Scenery is placed in world coordinates and never moves: spare the renderer from checking every piece.
export function still(root: Object3D) {
  root.updateMatrixWorld = () => { /* Already where it belongs. */ }
}

// White posts with reflectors along the streets.
function posts(brush: Brush, route: Stretch['route'], first: number, last: number) {
  for (let i = first + 1; i <= last; i++) {
    if (i % 4 || i < 3 || i > route.points.length - 4) continue
    const a = route.points[i - 1]!, b = route.points[i]!, l = Math.hypot(b.x - a.x, b.z - a.z)
    for (const side of [-1, 1]) {
      const off = route.width / 2 + .55, p = { x: a.x - (b.z - a.z) / l * side * off, z: a.z + (b.x - a.x) / l * side * off }
      if (onBridge(p.z) || !clearGround(p, .2) || halts.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 5)) continue
      const post = brush(p.x, p.z, Math.atan2(b.x - a.x, b.z - a.z), false)
      post('box', '#eef0ea', 0, .42, 0, .11, 1, .08)
      post('box', '#23282b', 0, .76, 0, .115, .16, .085)
      post('glow', side > 0 ? '#ff8a3a' : '#fff3d0', 0, .76, 0, .07, .1, .1)
    }
  }
}

const bareLevel = (x: number, z: number) => z < -29 ? -3 : natural(x, z)

// Land nobody can reach, up to the feet of the mountains, in squares of 128 m.
function horizon() {
  const blocks: BufferGeometry[] = [], block = 128, step = 16
  for (let west = extent.west - 4 * block; west < extent.east + 4 * block; west += block) for (let north = extent.north; north < extent.south + 4 * block; north += block) {
    const inside = west >= extent.west && west < extent.east && north < extent.south
    if (inside || Math.hypot(west + block / 2 - centre.x, north + block / 2 - centre.z) > 1040) continue
    blocks.push(finish(patch(west, north, block, step, bareLevel)).geometry)
  }
  return new Mesh(mergeGeometries(blocks), paint())
}

// Forests on those hills, in as few triangles as a tree can have.
function rim() {
  const draw = sketch(), luck = generator(97), wide = 4 * 128
  for (let n = 0; n < 15_000; n++) {
    const x = extent.west - wide + (extent.east - extent.west + 2 * wide) * luck(), z = -22 + (extent.south + wide + 22) * luck(), pick = luck(), h = 9 + 9 * luck()
    const out = Math.max(extent.west - x, x - extent.east, z - extent.south)
    if (out < 2 || Math.hypot(x - centre.x, z - centre.z) > 930 || patches(x, z, 60, 1) < .36 + .2 * luck()) continue
    const y = natural(x, z) - .9, turn = h * 9
    if (pick < .72) {
      const color = needles[Math.floor(pick * 40) % 3]!
      draw.cone(x, y, z, h * .2, h * .62, turn, color, 5)
      draw.cone(x, y + h * .4, z, h * .14, h * .6, turn + 1, color, 5)
    } else draw.crown(x, y, z, h * .3, h * .8, turn, (pick < .86 ? leaves : autumn)[Math.floor(pick * 40) % 3]!)
  }
  return draw.geometry()
}
