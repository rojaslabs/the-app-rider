import * as T from 'three'
import { es } from './data/es'
import { movement } from './motion'
import './style.css'

document.title = document.querySelector('h1')!.textContent = es.title
document.querySelector('span')!.textContent = es.controls
const canvas = document.querySelector('canvas')!
canvas.setAttribute('aria-label', es.scene)
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
scene.background = new T.Color(0xffe4bb)
scene.fog = new T.FogExp2(0xffe4bb, .029)
const camera = new T.PerspectiveCamera(48, 1, .1, 100)
const sun = new T.DirectionalLight(0xffd69b, 2.3)
sun.castShadow = true
sun.shadow.mapSize.set(1024, 1024)
scene.add(sun, sun.target, new T.HemisphereLight(0xfff7e2, 0x85909e, 1.6))
const ground = new T.Mesh(new T.PlaneGeometry(90, 90),
  new T.MeshStandardMaterial({ color: 0x91bf87 }))
ground.rotation.x = -Math.PI / 2
ground.receiveShadow = true
const grid = new T.GridHelper(90, 90, 0xa5c794, 0xa5c794)
grid.position.y = .005
const cube = new T.Mesh(new T.BoxGeometry(),
  new T.MeshStandardMaterial({ color: 0xe65532 }))
cube.position.y = .5
cube.castShadow = true
scene.add(ground, grid, cube)

function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.setSize(innerWidth, innerHeight)
}
resize()
window.addEventListener('resize', resize)
const keys = new Set<string>()
window.addEventListener('keydown', e => keys.add(e.code))
window.addEventListener('keyup', e => keys.delete(e.code))
window.addEventListener('blur', () => keys.clear())

let previous = performance.now()
renderer.setAnimationLoop(now => {
  const delta = movement(keys, (now - previous) / 1000)
  previous = now
  const p = cube.position
  p.x = T.MathUtils.clamp(p.x + delta.x, -40, 40)
  p.z = T.MathUtils.clamp(p.z + delta.z, -40, 40)
  camera.position.set(p.x * .93, 6, p.z * .93 + 10)
  camera.lookAt(camera.position.x, 0, camera.position.z - 10)
  sun.position.set(p.x - 5, 8, p.z + 4)
  sun.target.position.copy(p)
  renderer.render(scene, camera)
  canvas.dataset.x = String(p.x)
  canvas.dataset.z = String(p.z)
})
