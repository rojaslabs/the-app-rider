import * as T from 'three'
import { createAudio } from './audio'
import { createCamera } from './camera'
import { Bus } from './core/bus'
import type { GameState } from './core/contracts'
import { dialogues, neighbors, orders } from './data'
import { es } from './data/es'
import { createGameplay, createStorage } from './gameplay'
import { createInput } from './input'
import { createHUD } from './ui'
import { createDriver } from './vehicles'
import { createWaypoint, destination } from './waypoint'
import { createWorld, roads } from './world'
import { createVista } from './world/vista'
import { parkingPose } from './parking'
import { riderSightline } from './sightline'
import './style.css'

const canvas = document.querySelector('canvas')!
document.title = es.title
canvas.setAttribute('aria-label', es.scene)
const renderer = new T.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene()
const world = createWorld(scene)
const vista = createVista(scene)
renderer.localClippingEnabled = true
const clearSight = riderSightline(world.root)
const marker = createWaypoint(world)
scene.add(world.root, vista.root, marker.root)
const rig = createCamera()
const bus = new Bus()
const storage = createStorage()
const game = createGameplay(bus, world.places, storage)
const audio = createAudio(bus)
const hud = createHUD(document.querySelector('#hud')!, bus, {
  orders, neighbors, dialogues, places: world.places, roads, terrain: world,
  replay() {
    const fresh = createGameplay(new Bus(), world.places, { load: () => null, save() {} })
    storage.save({ version: 1, state: fresh.state })
    location.reload()
  },
})
const input = createInput(document.querySelector('#controls')!)
let vehicle = game.state.vehicle
game.updatePose(parkingPose(world, vehicle, game.state.pose))
function mountVehicle(state: GameState) {
  const mounted = createDriver(state.vehicle, state.pose, bus)
  // Align the wheels even if the phone or a saved conversation pauses the first frame.
  mounted.step(0, { throttle: 0, steer: 0, brake: false }, world)
  scene.add(mounted.model)
  return mounted
}
let driver = mountVehicle(game.state)

function sync(state: GameState) {
  if (state.vehicle !== vehicle) {
    scene.remove(driver.model)
    driver.model.traverse(part => {
      if (part instanceof T.Mesh) {
        part.geometry.dispose()
        part.material.dispose()
      }
    })
    vehicle = state.vehicle
    driver = mountVehicle(state)
  }
  marker.target(destination(state.mission, orders, world.places))
  const daylight = state.completed.length / 3
  world.setDaylight(daylight)
  vista.setDaylight(daylight)
}
bus.on('action', action => {
  if (action.type === 'vehicle' && action.vehicle !== vehicle && game.state.mission.phase === 'idle') {
    game.updatePose(parkingPose(world, action.vehicle, game.state.pose))
  }
  game.dispatch(action)
  if (!hud.paused) canvas.focus({ preventScroll: true })
})
bus.on('changed', sync)
sync(game.state)

function unlock() {
  window.removeEventListener('keydown', unlock)
  window.removeEventListener('pointerdown', unlock)
  void audio.unlock().catch(() => { /* La partida puede continuar sin audio. */ })
}
window.addEventListener('keydown', unlock)
window.addEventListener('pointerdown', unlock)

function resize() {
  rig.camera.aspect = innerWidth / innerHeight
  rig.camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
  renderer.setSize(innerWidth, innerHeight)
}
window.addEventListener('resize', resize)
resize()

let previous = performance.now()
renderer.setAnimationLoop(now => {
  const dt = Math.min(.05, Math.max(0, (now - previous) / 1000))
  previous = now
  if (!hud.paused && game.state.mission.phase !== 'conversation') {
    const controls = input.sample()
    // Return focus to the road when driving after a phone or map click.
    if ((controls.throttle || controls.steer) && document.activeElement !== canvas) {
      canvas.focus({ preventScroll: true })
    }
    game.updatePose(driver.step(dt, controls, world))
  }
  const feedback = hud.paused ? undefined : driver.feedback
  hud.render(game.state, feedback)
  const { pose } = game.state
  audio.update(hud.paused ? { ...game.state, pose: { ...pose, speed: 0 } } : game.state, feedback)
  rig.follow(dt, pose, world)
  clearSight(rig.camera, driver.model.position)
  marker.face(rig.camera, now / 1000)
  vista.update(now / 1000)
  renderer.render(scene, rig.camera)
  if (import.meta.env.DEV) {
    canvas.dataset.pose = JSON.stringify(pose)
  }
})
