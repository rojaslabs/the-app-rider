import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial } from 'three'

const count = 16, ahead = -3.4, behind = 2.6, middle = 1.35, strongest = .5

// The wind that goes by on both sides of whoever rides in shelter: thin threads of air that part in
// front of the rider and stream backwards.
export function createStreaks() {
  const position = new BufferAttribute(new Float32Array(count * 12), 3), color = new BufferAttribute(new Float32Array(count * 16).fill(1), 4), geometry = new BufferGeometry()
  geometry.setAttribute('position', position)
  geometry.setAttribute('color', color)
  geometry.setIndex(Array.from({ length: count }, (_, i) => [0, 1, 2, 1, 3, 2].map(k => i * 4 + k)).flat())
  const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide }))
  mesh.frustumCulled = false
  mesh.visible = false
  mesh.name = 'streaks'
  // Around the rider like the ribs of an umbrella, none of them in front of the face.
  const threads = Array.from({ length: count }, (_, i) => {
    const side = i % 2 ? 1 : -1, k = (i >> 1) / (count / 2 - 1), angle = side * (.35 + 1.75 * k), wide = 1.05 + .5 * ((i * 7) % 5) / 4
    return { x: Math.sin(angle), y: Math.cos(angle), wide, long: .7 + .5 * ((i * 3) % 4) / 3, at: ((i * 5) % count) / count }
  })
  let blown = 0
  function update(dt: number, strength: number, speed: number) {
    mesh.visible = strength > .01
    if (!mesh.visible) return
    blown += speed * 1.15 * dt
    const reach = behind - ahead
    for (let i = 0; i < count; i++) {
      const { x, y, wide, long, at } = threads[i]!, far = (at + blown / reach) % 1, z = ahead + far * reach
      // Closer together where they leave the box, open by the time they pass the shoulders.
      for (let k = 0; k < 2; k++) {
        const end = z + (k - .5) * long, open = wide * (.72 + .28 * Math.min(1, Math.max(0, (end - ahead) / 3)))
        for (let j = 0; j < 2; j++) {
          const edge = (j - .5) * .03, v = i * 4 + k * 2 + j
          position.setXYZ(v, x * open + y * edge, middle + y * open * .8 - x * edge, end)
          color.setW(v, strongest * strength * Math.sin(Math.PI * far) * (k ? .25 : 1))
        }
      }
    }
    position.needsUpdate = color.needsUpdate = true
  }
  return { mesh, update }
}
