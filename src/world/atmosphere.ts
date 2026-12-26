import { Color, Group, IcosahedronGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { mysticWood } from './country'
import type { Sky } from './sky'

export type AmbienceBiome = 'volcano' | 'alpine' | 'mystic' | 'coast' | 'meadow'

const radius = 24, heightSpan = 9
const hidden = new Matrix4().makeScale(0, 0, 0)

// Classifies which ambient particles belong around the rider's current location.
export function ambienceBiome(p: Point, altitude: number): AmbienceBiome {
  if (Math.hypot(p.x + 190, p.z - 865) < 46) return 'volcano'
  if (altitude > 68) return 'alpine'
  if (mysticWood(p.x, p.z) > .18) return 'mystic'
  if (p.z < -12 || (p.x > 138 && p.z < -175)) return 'coast'
  return 'meadow'
}

type Mote = { x: number, y: number, z: number, seed: number, size: number, speed: number }

// Lightweight biome-aware ambient particles drifting in a bubble around the rider:
// sunlit pollen in meadows, sea-breeze shimmer on beaches, bioluminescent forest spores in
// Bosque Misterioso, alpine snowflakes on Pico del Águila, and glowing embers at Termas y Volcán.
export function createAtmosphere(terrain: Pick<Terrain, 'height'>, count = 160, random = Math.random) {
  const root = new Group()
  root.name = 'atmosphere-motes'
  const material = new MeshBasicMaterial({
    color: 0xffffff, transparent: true, opacity: .78, depthWrite: false, fog: true,
  })
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 0), material, count)
  mesh.frustumCulled = false
  for (let i = 0; i < count; i++) mesh.setMatrixAt(i, hidden)
  root.add(mesh)

  const motes: Mote[] = Array.from({ length: count }, () => ({
    x: 1e6, y: 0, z: 1e6,
    seed: random() * 100,
    size: .028 + random() * .038,
    speed: .6 + random() * .9,
  }))

  const matrix = new Matrix4(), pos = new Vector3(), spin = new Quaternion(), scale = new Vector3(), color = new Color()
  let currentBiome: AmbienceBiome = 'meadow'
  let lastStyle = ''

  function paintPalette(biome: AmbienceBiome, night: number) {
    const key = `${biome}:${Math.round(night * 10)}`
    if (key === lastStyle) return
    lastStyle = key
    for (let i = 0; i < count; i++) {
      const alt = i % 3
      if (biome === 'volcano') {
        // HDR warm glowing volcanic embers so soft bloom adds a subtle fiery halo.
        color.setRGB(alt === 0 ? 1.85 : 1.55, alt === 0 ? .72 : alt === 1 ? 1.1 : .42, .16)
      } else if (biome === 'alpine') {
        color.setRGB(.95, .98, 1.05)
      } else if (biome === 'mystic') {
        if (night > .32) {
          // Bioluminescent forest spores glowing turquoise & soft chartreuse at twilight/night.
          const glow = 1.0 + .85 * night
          color.setRGB((alt === 0 ? .48 : .78) * glow, (alt === 0 ? 1.0 : .98) * glow, (alt === 0 ? .95 : .42) * glow)
        } else {
          // Sunlit golden & emerald forest motes by day.
          color.setRGB(alt === 0 ? 1.05 : .82, alt === 0 ? .96 : .98, alt === 0 ? .58 : .64)
        }
      } else if (biome === 'coast') {
        color.setRGB(1.02, .98, .88)
      } else {
        // Warm golden pollen and pale dandelion seeds.
        color.setRGB(alt === 0 ? 1.05 : .98, alt === 0 ? .95 : .96, alt === 0 ? .62 : .84)
      }
      mesh.setColorAt(i, color)
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }

  function respawn(m: Mote, rider: Point, baseY: number) {
    const a = random() * Math.PI * 2, r = Math.sqrt(random()) * radius
    m.x = rider.x + Math.sin(a) * r
    m.z = rider.z + Math.cos(a) * r
    m.y = baseY + .35 + random() * heightSpan
  }

  function update(dt: number, seconds: number, rider: Point & { y?: number }, sky: Pick<Sky, 'night' | 'rain' | 'cover'>) {
    const groundY = rider.y ?? terrain.height(rider)
    currentBiome = ambienceBiome(rider, groundY)

    // Visibility depends on biome & weather: snow/embers/mystic spores persist nicely, daytime pollen fades in heavy rain or night.
    const visibility = currentBiome === 'volcano'
      ? .92
      : currentBiome === 'alpine'
        ? .88
        : currentBiome === 'mystic'
          ? (1 - .55 * sky.rain) * (.68 + .32 * sky.night)
          : (1 - .8 * sky.rain) * (1 - .88 * sky.night)

    mesh.visible = visibility > .05
    if (!mesh.visible) return
    material.opacity = Math.min(.9, visibility * (currentBiome === 'alpine' ? .9 : .72))
    paintPalette(currentBiome, sky.night)

    const windX = currentBiome === 'coast' ? -1.4 : currentBiome === 'alpine' ? 1.2 : .55
    const windZ = currentBiome === 'coast' ? .35 : .2
    const driftY = currentBiome === 'volcano' ? 1.15 : currentBiome === 'alpine' ? -1.1 : currentBiome === 'mystic' ? .14 : .08

    for (let i = 0; i < count; i++) {
      const m = motes[i]!
      const dist = Math.hypot(m.x - rider.x, m.z - rider.z)
      if (dist > radius + 3 || m.y < groundY - 2 || m.y > groundY + heightSpan + 3) {
        respawn(m, rider, groundY)
      }
      const t = seconds * m.speed + m.seed
      m.x += (windX + .45 * Math.sin(t * 1.1)) * dt
      m.z += (windZ + .45 * Math.cos(t * .9)) * dt
      m.y += (driftY + .28 * Math.sin(t * 1.4)) * dt
      const edgeFade = Math.max(0, 1 - Math.max(0, dist - radius * .72) / (radius * .28))
      const twinkle = currentBiome === 'mystic' && sky.night > .32
        ? .45 + .55 * Math.sin(seconds * 2.2 + m.seed) ** 2
        : .7 + .3 * Math.sin(t * 1.8)
      const s = m.size * edgeFade * twinkle * (currentBiome === 'alpine' ? 1.25 : 1)
      if (s < .004) {
        mesh.setMatrixAt(i, hidden)
      } else {
        mesh.setMatrixAt(i, matrix.compose(pos.set(m.x, m.y, m.z), spin.identity(), scale.setScalar(s)))
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }

  return {
    root,
    update,
    get biome() { return currentBiome },
    get visible() { return mesh.visible },
    dispose() {
      mesh.geometry.dispose()
      material.dispose()
    },
  }
}
