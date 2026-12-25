import { DoubleSide, Group, Mesh, MeshStandardMaterial, Shape, ShapeGeometry, SphereGeometry } from 'three'

// Middle of the circle they fly over the lake.
export const haunt = { x: 18, z: -41 }
export function lakeGulls() {
  const flock = new Group()
  const feathers = new MeshStandardMaterial({ flatShading: true, color: '#f4efe2', side: DoubleSide })
  const body = new SphereGeometry(1, 8, 6)
  const outline = new Shape()
  outline.moveTo(0, -.08)
  outline.lineTo(.41, -.15)
  outline.lineTo(.86, .14)
  outline.lineTo(.44, .04)
  outline.lineTo(0, .12)
  const wing = new ShapeGeometry(outline)
  wing.rotateX(Math.PI / 2)
  for (let i = 0; i < 7; i++) {
    const bird = new Group()
    const breast = new Mesh(body, feathers)
    breast.scale.set(.075, .08, .26)
    bird.add(breast)
    for (const side of [-1, 1]) {
      const arm = new Mesh(wing, feathers)
      arm.scale.x = side
      bird.add(arm)
    }
    flock.add(bird)
  }
  function fly(seconds: number) {
    flock.children.forEach((bird, i) => {
      const t = seconds * (.21 + i * .007) + i * .53
      const bank = .26 * Math.cos(t)
      bird.position.set(haunt.x + 28 * Math.sin(t), 8 + i * .44 + Math.sin(t * 3), haunt.z + 14 * Math.cos(t))
      bird.rotation.set(0, Math.atan2(-28 * Math.cos(t), 14 * Math.sin(t)), bank, 'YXZ')
      const flap = .13 + .54 * Math.sin(13 * seconds + i) * Math.max(0, Math.cos(t * 4))
      bird.children[1]!.rotation.z = -flap
      bird.children[2]!.rotation.z = flap
    })
  }
  fly(0)
  return { flock, fly }
}
