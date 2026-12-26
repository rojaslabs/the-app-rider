import type { Floor, Footing, Point, Surface } from '../core/contracts'
import { gardenBridgeHeight, woodland } from './country'
import { fieldsNear } from './fields'
import { trees } from './layout'
import { woods } from './outland'
import { onBridge, roadAt } from './roads'
import { overpass, pebbles } from './relief'
import { groundAt, type Ground } from './tracks'
import { waterAt } from './water'
import { zonesNear } from './zones'

const plain: Record<Ground, Floor> = {
  asphalt: 'asphalt', paving: 'paving', boards: 'wood', gravel: 'gravel', sand: 'sand', grass: 'grass', soil: 'crop', rock: 'gravel',
}

// Trunks that shed leaves and twigs, by squares of 8 m: the ones around the villa never change.
const cell = 8, reach = 5, square = (i: number, j: number) => (i + 500) * 1000 + j + 500
const planted = new Map<number, Point[]>()
for (const p of [...trees.map(([x, z]) => ({ x, z })), ...woods]) {
  const key = square(Math.floor(p.x / cell), Math.floor(p.z / cell)), list = planted.get(key)
  if (list) list.push(p)
  else planted.set(key, [p])
}
// Between at least two trees, or deep in the woods.
function shaded(p: Point) {
  if (woodland(p.x, p.z) > .85) return true
  let near = 0
  const close = (o: Point) => Math.hypot(o.x - p.x, o.z - p.z) < reach && ++near > 1
  const i = Math.floor(p.x / cell), j = Math.floor(p.z / cell)
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) if (planted.get(square(i + u, j + v))?.some(close)) return true
  return zonesNear(p, reach).some(o => o.trees.some(tree => tree.kind !== 'bush' && close(tree)))
}

// The path across the villa has deep, loose gravel; the others are trodden earth.
const loose = ({ x, z }: Point) => x >= -1 && x <= 25 && z <= 7 && z >= -25 && Math.abs(5 * x + 4 * z - 24) / Math.sqrt(41) < 2.6

// What a wheel is heard on at a spot.
export function footing(p: Point, surface: Surface): Footing {
  if (gardenBridgeHeight(p.x, p.z, -Infinity) !== undefined) return { floor: 'wood' }
  const water = waterAt(p)
  if (water) return { floor: 'water', depth: water.depth }
  if (surface === 'street') {
    if (overpass(p)) return { floor: 'stone' }
    if (onBridge(p.z) && roadAt(p, 0)?.route.name !== 'pier') return { floor: 'bridge' }
  }
  const ground = groundAt(p, surface)
  if (surface === 'trail') return { floor: loose(p) ? 'gravel' : 'trail' }
  if (ground === 'soil') {
    const field = fieldsNear(p.x, p.z).find(f => Math.abs(p.x - f.x) < f.w && Math.abs(p.z - f.z) < f.d)!
    return { floor: 'crop', crop: field.crop }
  }
  if (ground !== 'grass') return { floor: plain[ground] }
  return { floor: pebbles(p) > .5 ? 'gravel' : shaded(p) ? 'forest' : 'grass' }
}
