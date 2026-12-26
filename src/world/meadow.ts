import { DoubleSide, DynamicDrawUsage, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshLambertMaterial, Vector2 } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { generator, patches } from './growth'
import { groundAt } from './tracks'

// A rolling square of 2 m cells shifted ahead of the rider so grass fades far away.
const cell = 2, radius = 16, width = radius * 2 + 1, perCell = 4, ahead = 6
const wrap = (n: number) => (n % width + width) % width
const offsets = Array.from({ length: width ** 2 }, (_, i) => ({ x: i % width - radius, z: Math.floor(i / width) - radius }))
  .sort((a, b) => a.x ** 2 + a.z ** 2 - b.x ** 2 - b.z ** 2)

export function createMeadow(terrain: Pick<Terrain, 'height' | 'surface' | 'wade'>) {
  const geometry = new InstancedBufferGeometry()
  const vertices: number[] = [], colors: number[] = []
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, x = Math.cos(a), z = Math.sin(a), r = .052 * i
    vertices.push(x * r - z * .062, 0, z * r + x * .062, x * r + z * .062, 0, z * r - x * .062, x * r * 1.9, 1 - i * .065, z * r * 1.9)
    colors.push(.24, .34, .09, .24, .34, .09, .62, .74, .24)
  }
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  const count = width ** 2 * perCell
  const roots = new InstancedBufferAttribute(new Float32Array(count * 4), 4).setUsage(DynamicDrawUsage)
  const tracks = new InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(DynamicDrawUsage)
  geometry.setAttribute('rootHeight', roots)
  geometry.setAttribute('wheelMark', tracks)
  geometry.instanceCount = count
  const material = new MeshLambertMaterial({ side: DoubleSide, vertexColors: true, flatShading: true })
  const center = new Vector2(), clock = { value: 5 }
  material.onBeforeCompile = shader => {
    shader.uniforms.grassTime = clock
    shader.uniforms.grassCenter = { value: center }
    shader.vertexShader = `
      attribute vec4 rootHeight;
      attribute vec3 wheelMark;
      uniform vec2 grassCenter;
      uniform float grassTime;
    ` + shader.vertexShader.replace('#include <begin_vertex>', `
      vec2 p = rootHeight.xz;
      float size = rootHeight.w * (1. - smoothstep(20., 31., distance(p, grassCenter)));
      float age = grassTime - wheelMark.z;
      vec2 lean = wheelMark.xy * (1. - smoothstep(.1, 3.5, age));
      float gust = sin(dot(p,vec2(.86,.53)) - grassTime*1.8);
      vec3 transformed = position;
      transformed.xz *= .75 + rootHeight.w;
      transformed.xz += position.y * (lean * .45 + vec2(.13,.06)*gust);
      transformed.y *= 1. - min(.85, length(lean));
      transformed = rootHeight.xyz + transformed * (size * vec3(3.4,1.,3.4));
      vColor.rgb *= mix(vec3(.74,.86,.78),vec3(1.08,.99,.84),smoothstep(.10,.34,rootHeight.w));
    `)
  }
  const mesh = new Mesh(geometry, material)
  mesh.name = 'meadow'
  mesh.frustumCulled = false
  mesh.receiveShadow = true
  const cells: (Point | undefined)[] = []
  function fill(gx: number, gz: number, slot: number) {
    cells[slot] = { x: gx, z: gz }
    const wx = gx * cell, wz = gz * cell
    const random = generator(Math.imul(gx, 73856093) ^ Math.imul(gz, 19349663))
    const lush = patches(wx, wz, 5, 15)
    for (let i = 0; i < perCell; i++) {
      const p = { x: wx + (i % 2 + random()) * (cell / 2), z: wz + (Math.floor(i / 2) + random()) * (cell / 2) }
      const h = (.09 + lush * .24) * (.6 + random() * .6)
      const grass = terrain.surface(p) === 'offroad' && groundAt(p, 'offroad') === 'grass' && !terrain.wade?.(p)
      const k = slot * perCell + i
      roots.setXYZW(k, p.x, grass ? terrain.height(p) - .025 : 0, p.z, grass ? h : 0)
      tracks.setXYZ(k, 0, 0, 0)
    }
  }
  let pending = 0, lastX = Infinity, lastZ = Infinity
  function update(p: Point, yaw: number, dt: number, grounded: boolean, scale = 1) {
    // Keep the same roots and wheel marks under load. Drop only the shortest outer blades.
    geometry.setDrawRange(0, scale < .7 ? 12 : 21)
    clock.value += dt
    const sin = Math.sin(yaw), cos = Math.cos(yaw)
    const fx = p.x + sin * ahead, fz = p.z - cos * ahead
    center.set(fx, fz)
    const cx = Math.floor(fx / cell), cz = Math.floor(fz / cell)
    if (cx !== lastX || cz !== lastZ) {
      lastX = cx
      lastZ = cz
      pending = 0
    }
    let built = 0
    while (pending < offsets.length && built < 48) {
      const offset = offsets[pending++]!, x = cx + offset.x, z = cz + offset.z
      const slot = wrap(x) + width * wrap(z)
      if (cells[slot]?.x === x && cells[slot]?.z === z) continue
      fill(x, z, slot)
      built++
    }
    if (built) roots.needsUpdate = tracks.needsUpdate = true
    if (!grounded) return
    // Only touch the cells around the tyres. The GPU handles recovery.
    const bx = Math.floor(p.x / cell), bz = Math.floor(p.z / cell)
    for (let x = bx - 1; x <= bx + 1; x++) for (let z = bz - 1; z <= bz + 1; z++) {
      const slot = wrap(x) + width * wrap(z)
      if (cells[slot]?.x !== x || cells[slot]?.z !== z) continue
      const start = slot * perCell
      for (let i = start; i < start + perCell; i++) {
        if (!roots.getW(i)) continue
        const dx = roots.getX(i) - p.x, dz = roots.getZ(i) - p.z
        const side = dx * cos + dz * sin, beyond = Math.max(0, Math.abs(dx * sin - dz * cos) - .59)
        const force = 1 - (side * side + beyond * beyond) / .16
        if (force <= 0) continue
        const out = side < 0 ? -.78 : .78
        tracks.setXYZ(i, (cos * out + sin * .39) * force, (sin * out - cos * .39) * force, clock.value)
        tracks.needsUpdate = true
      }
    }
  }
  return { mesh, update }
}
