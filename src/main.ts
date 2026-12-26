import * as T from 'three'
import { createAudio, type Cue } from './audio'
import { createCamera } from './camera'
import { Bus } from './core/bus'
import type { CargoKind, DriveFeedback, GameState, Order, Outcome } from './core/contracts'
import { isOpen, standing } from './core/orders'
import { createSteady } from './core/steady'
import { orders } from './data'
import { cargoList } from './data/cargo'
import { es } from './data/es'
import { people } from './data/people'
import { bikePaints, keepsakes, photoTexts, postcards, stamps } from './data/postcards'
import { arrival, createGameplay, createStorage } from './gameplay'
import { createTravelBook, matchPostcard } from './gameplay/postcards'
import { createRouter } from './gameplay/routing'
import { createInput } from './input'
import { rumble } from './input/rumble'
import { createHUD } from './ui'
import { createPhotoUI } from './ui/photo'
import { createDriver } from './vehicles'
import { createWaypoint, destination } from './waypoint'
import { createWorld, roads, type Road } from './world'
import { routes } from './world/roads'
import { beds } from './world/pools'
import { forestBrookLines } from './world/mysticBrooks'
import { buildings, land, ponds } from './world/chart'
import { sweepView } from './world/blockers'
import { FoliageMaterial, GrassMaterial, StreetMaterial } from './world/materials'
import { createPigeons } from './world/pigeons'
import { createProps } from './world/props'
import { gateways } from './world/gateways'
import { createGates } from './world/shortcuts'
import { createRides } from './world/rides'
import { createAnimals } from './world/animals'
import { createNeighbours } from './world/neighbours'
import { createTailor } from './world/tailor'
import { createChanges } from './world/changes'
import { createEncounter } from './world/encounter'
import { createCritters } from './world/critters'
import { createLitter } from './world/litter'
import { stopLights } from './world/stops'
import { groundHeight } from './world/relief'
import { createWake } from './world/wake'
import { createLivingWorld } from './world/living'
import { createMeadow } from './world/meadow'
import { lakeGulls } from './world/gulls'
import { createVista } from './world/vista'
import { lakeLayer, pondLayer, puddleLayer, reflected } from './world/vista/mirror'
import { createPuddles } from './world/puddles'
import { createGravel } from './world/gravel'
import { createAttractions } from './world/attractions'
import { clockFront, createIslandLife } from './world/islandLife'
import { climate } from './world/climate'
import { closed } from './world/terrain'
import { createLighting } from './world/lighting'
import { lanterns } from './world/outskirts'
import { createRainfall } from './world/rainfall'
import { createAlmanac, skyAt } from './world/sky'
import { createTraffic } from './world/traffic'
import { createSoundscape } from './world/soundscape'
import { createSplash } from './world/splash'
import { createWaterfalls } from './world/waterfalls'
import { discoveries } from './data/discoveries'
import { regions } from './data/regions'
import { teleportTexts } from './data/teleports'
import { shortcuts as passages, shortcutTexts, workshop } from './data/shortcuts'
import { createDiscoveries } from './gameplay/discoveries'
import { breaking, createShortcuts, meet, slowed } from './gameplay/shortcuts'
import { createPost, installAtmosphericFog } from './post'
import { createAtmosphere } from './world/atmosphere'
import { parkingPose } from './parking'
import { riderSightline } from './sightline'
import './style.css'

const canvas = document.querySelector('canvas')!
document.title = es.title
canvas.setAttribute('aria-label', es.scene)
// Without a graphics card every pixel is worked out on the CPU: ask before choosing the quality.
function softwareOnly() {
  const gl = document.createElement('canvas').getContext('webgl2')
  const info = gl?.getExtension('WEBGL_debug_renderer_info')
  const name: unknown = info && gl?.getParameter(info.UNMASKED_RENDERER_WEBGL)
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return typeof name === 'string' && /swiftshader|llvmpipe|software/i.test(name)
}
const software = softwareOnly()
// The scene already gets MSAA in the HDR target. The canvas only receives a fullscreen pass.
const renderer = new T.WebGLRenderer({ canvas, antialias: false })
renderer.shadowMap.enabled = true
// Asking about errors makes the page wait for each shader the first time that it is used.
renderer.debug.checkShaderErrors = import.meta.env.DEV
renderer.shadowMap.type = T.PCFShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.02
installAtmosphericFog()
const scene = new T.Scene()
// The country around the villa comes and goes with the rider: every new piece gets what the rest has.
const sight: { clear?: ReturnType<typeof riderSightline> } = {}
const world = createWorld(scene, {
  light: software,
  *dress(part, bodies) {
    mirrored(part)
    if (sight.clear) yield* sight.clear.add(part, bodies)
  },
  dropped: part => sight.clear?.remove(part),
})
const fine = new Set(['tuft', 'bud', 'litter', 'leaf'])
// Shadow texels cost the same as the ones on screen, and every blade of grass counts.
if (software) {
  renderer.shadowMap.autoUpdate = false
  world.root.traverse(node => {
    if (node instanceof T.DirectionalLight) node.shadow.mapSize.set(1024, 1024)
    if (node instanceof T.InstancedMesh && node.name !== 'leaf' && fine.has(node.name)) node.visible = false
  })
}
const streets = new Set<StreetMaterial>()
world.root.traverse(node => {
  if (node instanceof T.Mesh && node.material instanceof StreetMaterial) streets.add(node.material)
})
const meadow: GrassMaterial[] = []
const foliage: FoliageMaterial[] = []
world.root.traverse(node => {
  if (node instanceof T.Mesh && node.material instanceof GrassMaterial) meadow.push(node.material)
  if (node instanceof T.Mesh && node.material instanceof FoliageMaterial) foliage.push(node.material)
})
const wake = createWake(world.root, world)
const closeGrass = software ? undefined : createMeadow(world)
if (closeGrass) scene.add(closeGrass.mesh)
const pigeons = createPigeons(world)
const props = createProps(world)
const vista = createVista(scene, { mirror: !software })
const clearSight = sight.clear = riderSightline(world.root)
const marker = createWaypoint(world)
const gulls = lakeGulls()
const attractions = createAttractions()
const islandLife = createIslandLife(world, software)
const waterfalls = createWaterfalls()
const splash = createSplash()
// Two of them are special: they do something for the rider. Yellow taxis cruise Isla Brisa.
const traffic = createTraffic(software ? 1 : 6, software ? 0 : 5, Math.random, software ? 1 : 2, software ? 2 : 6)
const rainfall = createRainfall(software ? 500 : 2600)
const atmosphere = createAtmosphere(world, software ? 40 : 160)
const rides = createRides(), animals = createAnimals(world), soundscape = createSoundscape(traffic, animals)
// Loose leaves, cones and flowers around the rider; fewer without a graphics card.
const fallen = createLitter(world, software ? .25 : 1), critters = createCritters(world, software ? 6 : 22, software ? 10 : 46)
const lighting = createLighting([...lanterns, ...stopLights.map(({ x, z, up, level }) => ({ x, y: (level ?? groundHeight({ x, z })) + up, z }))], attractions.fire)
if (!software) scene.add(lighting.root)
// What the deliveries have changed, and whoever is waiting for the next one.
const tailor = createTailor(), changes = createChanges(world, look => tailor.order(look)), encounter = createEncounter({ ...world, resolve: sweepView })
const almanac = createAlmanac()
const travelBook = createTravelBook(postcards, stamps, undefined, keepsakes, bikePaints)
const living = createLivingWorld(stamps, keepsakes)
let customTarget: { x: number, z: number } | undefined
let customPath: readonly { x: number, z: number }[] = []
let lastRoutedFrom: { x: number, z: number } | undefined
const customBeacon = new T.Group()
{
  const beam = new T.Mesh(
    new T.CylinderGeometry(.22, .65, 22, 12, 1, true),
    new T.MeshBasicMaterial({ color: '#2bc4cf', transparent: true, opacity: .24, side: T.DoubleSide, depthWrite: false }),
  )
  beam.position.y = 11
  const gem = new T.Mesh(
    new T.OctahedronGeometry(.75),
    new T.MeshBasicMaterial({ color: '#7ef3ee' }),
  )
  gem.position.y = 3.2
  gem.name = 'gem'
  customBeacon.add(beam, gem)
  customBeacon.visible = false
}
living.sync(travelBook.stamped, travelBook.foundKeepsakes)
scene.add(customBeacon, living.root, changes.root, encounter.root, attractions.root, islandLife.root, waterfalls.root, splash.root, traffic.root, rainfall.mesh, atmosphere.root, wake.root, props.root, rides.root, animals.root, fallen.root, critters.root, pigeons.root, gulls.flock, world.root, vista.root, marker.root)
// The lake mirrors the north shore, the bridge and whatever moves near them. The lagoon, its own shores.
const extent = new T.Box3()
function mirrored(part: T.Object3D) {
  const standing = (node: T.Object3D): node is T.Mesh => node instanceof T.Mesh && !fine.has(node.name) && !node.name.startsWith('road-')
  const batched = (node: T.Object3D) => node instanceof T.BatchedMesh
  reflected(part, node => node instanceof T.Light || (standing(node) && !batched(node) && extent.setFromObject(node).min.z < -12))
  reflected(part, node => node instanceof T.Light || (standing(node) && (batched(node) || (extent.setFromObject(node).max.z > 780 && extent.min.x < 90 && extent.max.x > -70))), pondLayer)
  // Puddles show everything that stands on the ground, but not the ground itself.
  reflected(part, node => node instanceof T.Light || (standing(node) && !(node.material instanceof StreetMaterial)), puddleLayer)
}
mirrored(world.root)
for (const { root } of [attractions, traffic, lighting]) for (const layer of [lakeLayer, pondLayer, puddleLayer]) reflected(root, undefined, layer)
for (const layer of [lakeLayer, puddleLayer]) reflected(islandLife.root, undefined, layer)
for (const root of [props.root, pigeons.root, rides.root, animals.root, changes.root, encounter.root]) reflected(root, undefined, puddleLayer)
const gravel = software ? undefined : createGravel(world)
if (gravel) scene.add(gravel.mesh)
const puddles = software ? undefined : createPuddles()
const rig = createCamera()
const bloomEnabled = !software || new URLSearchParams(location.search).has('bloom')
const post = createPost(renderer, scene, rig.camera, bloomEnabled)
const view = { ...world, resolve: sweepView }
const bus = new Bus()
const storage = createStorage()
const game = createGameplay(bus, world.places, storage, () => arrival(driver.feedback?.cargo))
const audio = createAudio(bus)
// Every floor at the press of a button, only while developing.
let lab: { hear(dt: number): { state: GameState, feedback: DriveFeedback, wet: number } | undefined } | undefined
if (import.meta.env.DEV) void import('./audio/lab').then(({ createLab }) => { lab = createLab(document.body) })
// Where people dance.
const parties = discoveries.filter(({ id }) => id === 'fair' || id === 'bandstand')
const journal = createDiscoveries(discoveries)
// Before parking the bicycle, which must not stand in a closed gate.
const shortcuts = createShortcuts(gateways), gates = createGates(world, shortcuts.open)
scene.add(gates.root)
reflected(gates.root, undefined, puddleLayer)
// Everybody else in the valley. They are modelled away from the game, as the rider comes near.
const neighbours = software ? undefined : createNeighbours(world, tailor, person => reflected(person, undefined, puddleLayer))
if (neighbours) scene.add(neighbours.root)
// The rack holds what the order says. While developing, any other load can be tried out and is remembered.
const trying = import.meta.env.DEV, cargoKey = 'app-rider-carga'
const ordered = ({ mission }: GameState) => mission.phase === 'delivery' ? orders.find(({ id }) => id === mission.orderId)!.cargo : undefined
let strapped = ordered(game.state), carried = strapped
if (trying && !carried) try { carried = cargoList.find(o => o.id === localStorage.getItem(cargoKey))?.id } catch { /* Sin almacenamiento se parte sin nada. */ }
// The load of the order as it is by now, but nothing else that is being tried out.
function how({ mission }: GameState) {
  const order = mission.phase === 'delivery' ? orders.find(({ id }) => id === mission.orderId)! : undefined
  return order && order.cargo === carried ? { broken: 'rough' in mission, look: order.look } : {}
}
function carry(kind?: CargoKind) {
  carried = kind
  driver.carry(kind, how(game.state))
}
function tryOut(kind: CargoKind) {
  carry(kind)
  try { localStorage.setItem(cargoKey, kind) } catch { /* Sin espacio: vale solo para esta sesión. */ }
}
// The map must not give away the ways that are still closed.
const lanesOf = new Map(gateways.map(({ id }) => [routes.find(r => r.name === id)! as Road, id]))
const router = createRouter(roads.filter(r => !lanesOf.has(r)))
const hud = createHUD(document.querySelector('#hud')!, bus, {
  orders, places: world.places, roads: roads.filter(road => !lanesOf.has(road)), land, buildings, ponds, regions, brooks: [...beds.map(bed => bed.line), ...forestBrookLines], almanac, journal,
  volumes: audio.volumes,
  shortcuts: { all: [...lanesOf].map(([road, id]) => ({ id, road })), open: shortcuts.open },
  cargo: { get kind() { return carried ?? 'normal' }, carry: trying ? tryOut : undefined },
  teleport(spot) {
    const safe = parkingPose(world, { x: spot.x, z: spot.z, yaw: spot.yaw, speed: 0 })
    const landed = driver.teleport ? driver.teleport(safe, world) : safe
    game.updatePose(landed)
    world.explore(driver.focus, software ? 120 : 280)
    rig.follow(0, landed, view)
    hud.hint(`${teleportTexts.arrived} ${spot.name}`)
  },
  camera() { photo.toggle() },
  photoOpen() { return photo.open },
  route: {
    get target() { return customTarget },
    get path() { return customPath },
    set(at) {
      customTarget = at
      lastRoutedFrom = { x: driver.focus.x, z: driver.focus.z }
      customPath = router.route(lastRoutedFrom, at)
      const by = world.height(at)
      customBeacon.position.set(at.x, by, at.z)
      customBeacon.visible = true
      audio.cue('found')
      hud.hint(`Trayectoria marcada (${Math.round(Math.hypot(at.x - driver.focus.x, at.z - driver.focus.z))} m)`)
    },
    clear() {
      customTarget = undefined
      customPath = []
      customBeacon.visible = false
    },
  },
  replay() {
    const fresh = createGameplay(new Bus(), world.places, { load: () => null, save() {} })
    storage.save({ version: 2, state: fresh.state })
    location.reload()
  },
})
const controlsHost = document.querySelector<HTMLElement>('#controls')!
const input = createInput(controlsHost)
game.updatePose(parkingPose(world, game.state.pose))
const driver = createDriver(game.state.pose, bus)
if (travelBook.paint) driver.paint?.(travelBook.paint.color)
driver.carry(carried, how(game.state))
let wantPhoto = false
let jumpStart: { x: number, z: number } | undefined
const photoFov = rig.camera.fov
const hudHost = document.querySelector<HTMLElement>('#hud')!
const photo = createPhotoUI(hudHost, travelBook, {
  onShoot() { wantPhoto = true },
  onPaint(p) {
    driver.paint?.(p.color)
    audio.cue('found')
    hud.hint(`Bicicleta pintada: ${p.name}`)
  },
  onToggle(open) {
    hudHost.querySelector('.junco')?.classList.toggle('watching', open)
    if (!open) {
      rig.camera.fov = photoFov
      rig.camera.updateProjectionMatrix()
      canvas.focus({ preventScroll: true })
    }
  },
})
// Align the wheels even if the phone pauses the first frame.
driver.step(0, { throttle: 0, steer: 0, brake: false }, world)
scene.add(driver.model)
for (const layer of [lakeLayer, pondLayer, puddleLayer]) reflected(driver.model, undefined, layer)

function sync(state: GameState) {
  marker.target(destination(state.mission, orders, world.places))
}
bus.on('action', action => {
  game.dispatch(action)
  if (!hud.paused) canvas.focus({ preventScroll: true })
})
bus.on('collision', at => {
  const trunk = wake.knock(at)
  if (!trunk) return
  audio.cue('rustle', 7)
  for (const leaves of foliage) leaves.shake.set(trunk.x, trunk.z, 1)
})
bus.on('changed', sync)
sync(game.state)

changes.show(game.state.completed)
// Letters on their way to the phone, by the riding time left until each one arrives.
let letters: { wait: number, name: string, text: string, read?: () => void }[] = []
const letter = (wait: number, person: string, text: string) => letters.push({ wait, name: people[person]!.name, text })
// Riding seconds until the workshop asks for the old ways.
let request = shortcuts.letter ? 50 : Infinity
// The delivery being watched. Whatever it still has to do happens at once when it is skipped.
let handover: { order: Order, outcome: Outcome, since: number, taken: boolean, shown: boolean, linger: number } | undefined
let holding = true
bus.on('delivered', ({ order, outcome }) => {
  handover = { order, outcome, since: performance.now(), taken: false, shown: false, linger: 1.4 }
  holding = true
  // From afar there is nothing to see: a letter will tell.
  const { focus } = driver, away = changes.distance(order.change, focus) ?? 0, near = away < 60
  encounter.expect(order.person, order.destinationId)
  if (!encounter.begin(driver.unload(), { ...game.state.pose, x: focus.x, z: focus.z }, rig.camera.position, rig.camera.aspect, near ? changes.view(order.change) : undefined)) close()
  letters = []
  if (order.after && (!near || changes.later(order.change, almanac.now.hour))) letter(near ? 3 : 5, order.person, order.after)
  for (const next of orders) if (next.requires.includes(order.id) && isOpen(next, game.state.completed)) letter(letters.length ? 13 : 4, next.person, next.message)
})
function take() {
  if (!handover || handover.taken) return
  handover.taken = true
  carry(strapped = undefined)
}
function reveal() {
  if (!handover || handover.shown) return
  handover.shown = true
  changes.show(game.state.completed, true)
}
function close() {
  if (encounter.playing) encounter.finish()
  take()
  reveal()
}
// Any control goes back to riding, but not the press that made the delivery.
function skip() {
  if (encounter.playing && handover && performance.now() - handover.since > 300) close()
}
window.addEventListener('keydown', event => { if (!event.repeat) skip() })
window.addEventListener('pointerdown', skip)

function unlock() {
  window.removeEventListener('keydown', unlock)
  window.removeEventListener('pointerdown', unlock)
  void audio.unlock().catch(() => { /* La partida puede continuar sin audio. */ })
}
window.addEventListener('keydown', unlock)
window.addEventListener('pointerdown', unlock)

const sharpness = createSteady()
function resize() {
  const ratio = Math.min(devicePixelRatio, software ? 1 : 2)
  rig.camera.aspect = innerWidth / innerHeight
  rig.camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio)
  renderer.setSize(innerWidth, innerHeight)
  soften()
}
// Fewer pixels without a new canvas, which would stop everything for some frames: the picture takes
// only a corner of it, and the page stretches that corner over the whole window.
function soften() {
  const { scale } = sharpness, ratio = Math.min(devicePixelRatio, software ? 1 : 2)
  if (post.enabled) {
    renderer.setViewport(0, 0, innerWidth, innerHeight)
    canvas.style.transform = ''
    post.resize(innerWidth, innerHeight, ratio, scale)
    return
  }
  renderer.setViewport(0, 0, innerWidth * scale, innerHeight * scale)
  canvas.style.transformOrigin = '0 100%'
  canvas.style.transform = scale < 1 ? `scale(${1 / scale})` : ''
}
window.addEventListener('resize', resize)
resize()

const velocity = new T.Vector3(), lips = new T.Vector3(), gaze = new T.Vector3()
let nextWade = 0, nextStone = 0, nextVoice = 0
// Where the rider holds a rope, for the traffic to draw it.
const grip = driver.model.getObjectByName('grip')!, hand = new T.Vector3()
const taillight = driver.model.getObjectByName('taillight')!, rear = new T.Vector3()
let frame = 0
let previous = performance.now()
// Time that the last frames took to prepare, without counting what gets built on the way.
let busy = 8
// Seconds since a gate broke, for the moment of slow motion that comes with it.
let since = Infinity
const steadyPace = matchMedia('(prefers-reduced-motion: reduce)')
// Before the bicycle moves: does its wheel reach a closed gate on this frame?
function ram(dt: number, push: number) {
  const { pose } = game.state, hit = meet(closed, pose, dt, push)
  if (!hit) return
  const { gate, breaks, speed } = hit
  if (breaks) {
    driver.knock(breaking.keep)
    shortcuts.unlock(gate.id)
    gates.smash(gate.id, hit)
    audio.cue('smash')
    rumble(.75, 150)
    if (!steadyPace.matches) since = 0
    return
  }
  const felt = speed > .8
  driver.knock(felt ? -breaking.bounce : 0)
  if (!felt) return
  const strength = Math.min(1, .3 + speed / breaking.speed * .7)
  gates.shake(gate.id, hit, strength)
  audio.cue('groan', strength)
  rumble(.3 * strength, 90)
  if (shortcuts.advise()) hud.hint(shortcutTexts.slow)
}
function tick(now: number) {
  const began = performance.now()
  if (!software && sharpness.frame(now - previous)) soften()
  const passed = Math.min(.05, Math.max(0, (now - previous) / 1000)), dt = passed * slowed(since)
  previous = now
  if (!hud.paused && !photo.open) since += passed
  let bell = false
  if (!hud.paused && !photo.open) {
    let controls = input.sample()
    if (encounter.playing) {
      const pressed = !!(controls.throttle || controls.steer || controls.brake || controls.bell || controls.grab || controls.crouch)
      if (pressed && !holding) skip()
      holding = pressed
      // The bicycle waits with a foot on the ground.
      if (encounter.playing) controls = { throttle: 0, steer: 0, brake: true }
    } else if (!handover?.linger) {
      const { mission } = game.state, order = mission.phase === 'delivery' ? orders.find(({ id }) => id === mission.orderId) : undefined
      encounter.expect(order?.person, order?.destinationId)
      if (order?.cargo !== strapped) carry(strapped = order?.cargo)
    }
    // Return focus to the road when driving after a phone or map click.
    if ((controls.throttle || controls.steer) && document.activeElement !== canvas) {
      canvas.focus({ preventScroll: true })
    }
    driver.tow(traffic.anchor(driver.focus, driver.feedback?.towed))
    driver.draft(traffic.shelter(driver.focus))
    ram(dt, controls.brake ? 0 : controls.throttle)
    game.updatePose(driver.step(dt, controls, world), arrival(driver.feedback?.cargo))
    controlsHost.toggleAttribute('data-rope', driver.feedback?.towed !== undefined)
    bell = !!controls.bell
  } else if (encounter.playing) close()
  const feedback = hud.paused ? undefined : driver.feedback
  hud.render(game.state, feedback)
  const { pose } = game.state
  const trial = lab?.hear(passed)
  if (trial) audio.update(trial.state, trial.feedback, trial.wet)
  else audio.update(hud.paused ? { ...game.state, pose: { ...pose, speed: 0 } } : game.state, feedback, almanac.now.wet)
  if (bell) {
    audio.cue('bell')
    const answer = traffic.hail(driver.focus)
    if (answer) audio.cue(answer)
    // Whoever is waiting hears it too.
    if (Math.abs(pose.speed) < standing) bus.emit('action', { type: 'interact' })
  }
  if (!hud.paused) {
    const { position, rotation } = driver.model
    const { skid = 0, surface = 'street', air, landed = 0 } = feedback ?? {}, bump = Math.max(feedback?.bump ?? 0, landed)
    // During a hop the wheels touch nothing: no marks, no dust, no stones and no puddles.
    const aloft = air !== undefined, speed = aloft ? 0 : pose.speed, { focus } = driver
    const water = splash.update(dt, { x: focus.x, z: focus.z, yaw: -rotation.y, speed, wet: almanac.now.wet, shower: waterfalls.under(focus), aloft })
    waterfalls.wader.set(focus.x, focus.z, water.inside ? .35 + .65 * water.wading : 0, 0)
    if (water.entered) {
      audio.cue('splash', water.entered)
      rumble(water.entered * .5, 120)
    } else if (water.wading > .1 && now > nextWade) {
      audio.cue('wade', water.wading)
      nextWade = now + 210 - 90 * water.wading
    }
    const kicked = wake.update(dt, { x: position.x, z: position.z, yaw: -rotation.y, speed, surface, skid, bump, wet: almanac.now.wet, soaked: water.soaked, afloat: water.inside || aloft })
    if (kicked) audio.cue('rustle', kicked)
    const stones = gravel?.update(dt, { x: focus.x, z: focus.z, yaw: -rotation.y, speed, skid }) ?? 0
    if (stones && now > nextStone) {
      audio.cue('gravel', stones)
      nextStone = now + 130
    }
    const struck = props.update(dt, { x: position.x, z: position.z, yaw: -rotation.y, speed })
    if (struck) {
      audio.cue('clatter', struck)
      rumble(struck * .6, 70)
    }
    for (const leaves of foliage) {
      leaves.rider.set(driver.focus.x, driver.focus.z, Math.min(1, Math.abs(pose.speed) / 5), driver.focus.y)
      leaves.shake.z *= Math.exp(-2.4 * dt)
    }
    if (pigeons.update(dt, now / 1000, driver.focus, pose.speed, bell)) audio.cue('flutter')
    const voice = animals.update(dt, now / 1000, { x: focus.x, z: focus.z, yaw: pose.yaw, speed: pose.speed }, bell)
    if (voice && now > nextVoice) {
      audio.cue(voice.sound as Cue, Math.random(), voice)
      nextVoice = now + 420
    }
    neighbours?.update(dt, now / 1000, { x: focus.x, z: focus.z, yaw: pose.yaw, speed: pose.speed }, almanac.now.hour, bell)
    const stirred = fallen.update(dt, { x: focus.x, z: focus.z, yaw: -rotation.y, speed, wide: .08 },
      traffic.cars.map(({ model, type, speed: pace }) => ({ x: model.position.x, z: model.position.z, yaw: Math.PI - model.rotation.y, speed: pace, wide: type.width / 2 + .05 })), now / 1000)
    if (stirred.leaves) audio.cue('rustle', Math.min(8, stirred.leaves))
    if (stirred.soft) audio.cue('rustle', 1)
    if (stirred.hard) audio.cue('gravel', stirred.hard)
    const { cargo } = feedback ?? {}
    if (cargo?.cue) audio.cue(cargo.cue, Math.random())
    if (bump || skid) rumble(Math.max(bump, skid * .35), bump ? 90 : 40)
    for (const grass of meadow) grass.rider.set(focus.x, focus.z, aloft ? 0 : 1)
    closeGrass?.update(focus, pose.yaw, dt, !aloft, sharpness.scale)
  }
  // Time, weather and everything that moves on its own stop with the menu open.
  if (!hud.paused) almanac.update(dt)
  const { now: { hour, front, wet, rainbow } } = almanac
  const sky = skyAt(hour, front)
  climate.seconds.value = now / 1000
  world.setSky(sky, driver.focus, wet)
  if (hud.paused) islandLife.update(0, now / 1000, { x: pose.x, z: pose.z, yaw: pose.yaw, speed: 0 }, hour, sky.night, sky.rain, false, rig.camera.position)
  // Whatever is left of the frame goes to the country ahead: bias slightly forward so zones arrive before you do.
  const building = performance.now()
  world.explore({ x: driver.focus.x + Math.sin(pose.yaw) * 24, z: driver.focus.z - Math.cos(pose.yaw) * 24 }, software ? 3 : Math.max(1.2, Math.min(4, 13 - busy)))
  const built = performance.now() - building
  vista.paint(sky, rainbow)
  driver.light(sky.night)
  waterfalls.update(now / 1000, 1 - .75 * sky.night)
  if (!hud.paused) soundscape.update(dt, now / 1000, { x: driver.focus.x, z: driver.focus.z, yaw: pose.yaw, speed: pose.speed }, { hour, night: sky.night, rain: sky.rain }, feedback?.floor?.front.floor)
  audio.ambience(hud.paused ? undefined : soundscape.air)
  if (!hud.paused) {
    if (traffic.update(dt, driver.focus, sky.night, feedback?.towed ? grip.getWorldPosition(hand) : undefined)) audio.cue('honk', 1, traffic.cars.find(car => car.waiting === -7)?.model.position)
    if (traffic.tightened) {
      audio.cue('rope')
      rumble(.3, 90)
    }
    const { focus } = driver, events = encounter.update(dt, now / 1000, { x: focus.x, z: focus.z, yaw: pose.yaw, speed: pose.speed }, almanac.now.hour)
    if (events.taken) take()
    if (events.reveal || events.ended) reveal()
    if (events.ended) take()
    if (handover && !encounter.playing) handover.linger = Math.max(0, handover.linger - dt)
    if (!encounter.playing && !letters.length && Math.abs(pose.speed) > 1) request -= dt
    if (request <= 0) {
      request = Infinity
      letters.push({ wait: 0, ...workshop, read: () => { shortcuts.ask() } })
    }
    for (const post of letters) post.wait -= encounter.playing ? 0 : dt
    const [post] = letters
    if (post && post.wait <= 0) {
      letters.shift()
      hud.message(post.name, post.text)
      post.read?.()
      audio.cue('found')
    }
    changes.update(now / 1000, focus, almanac.now.hour, encounter.person)
    const opened = gates.update(dt, now / 1000, focus)
    lighting.add(changes.lamps)
    attractions.update(now / 1000, dt, sky.night)
    const { skid = 0, air, landed = 0 } = feedback ?? {}
    const live = islandLife.update(dt, now / 1000, { x: focus.x, z: focus.z, yaw: pose.yaw, speed: pose.speed, aloft: air !== undefined, landed, skid }, hour, sky.night, sky.rain, bell, rig.camera.position)
    if (live.carillon) audio.cue('carillon', 1, clockFront)
    if (live.fountainSplash) {
      audio.cue('splash', live.fountainSplash)
      rumble(live.fountainSplash * .35, 80)
    }
    if (live.rustle) audio.cue('rustle', live.rustle)
    rides.update(now / 1000, dt, sky.night, driver.focus)
    critters.update(dt, now / 1000, sky.night, sky.rain, { x: driver.focus.x, z: driver.focus.z, speed: pose.speed })
    if (!software) lighting.update(dt, now / 1000, sky.night, pose, driver.model.position.y, { at: taillight.getWorldPosition(rear), braking: !!feedback?.braking })
    const passage = passages.find(({ id }) => id === opened)
    if (passage) {
      hud.announce(passage.name, passage.note, `${shortcutTexts.opened} · ${shortcuts.open.size}/${passages.length}`)
      audio.cue('found')
    }
    const place = journal.visit(driver.focus)
    if (place) {
      hud.announce(place.name, place.note)
      audio.cue('found')
    }
  }
  if (!hud.paused && !photo.open) {
    const stamp = travelBook.checkStamp(driver.focus)
    if (stamp) {
      living.sync(travelBook.stamped, travelBook.foundKeepsakes)
      hud.announce(stamp.name, stamp.note, `${photoTexts.stampKind} · ${travelBook.stamped.size}/${travelBook.stamps.length}`)
      audio.cue('found')
    }
    const foundKeep = travelBook.checkKeepsake(driver.focus)
    if (foundKeep) {
      living.sync(travelBook.stamped, travelBook.foundKeepsakes)
      hud.announce(foundKeep.name, foundKeep.note, `${photoTexts.keepsakeKind} · ${travelBook.foundKeepsakes.size}/${travelBook.keepsakes.length}`)
      audio.cue('found')
    }
    if (driver.feedback?.air !== undefined) {
      jumpStart ??= { x: driver.focus.x, z: driver.focus.z }
    } else if (jumpStart) {
      const dist = Math.hypot(driver.focus.x - jumpStart.x, driver.focus.z - jumpStart.z)
      jumpStart = undefined
      if (travelBook.recordJump(dist)) {
        hud.announce(`Salto de ${travelBook.bestJump.toFixed(1)} m`, '¡Nuevo récord personal de salto!', photoTexts.jumpKind)
        audio.cue('found')
      }
    }
  }
  if (customTarget) {
    const gem = customBeacon.getObjectByName('gem')
    if (gem) { gem.rotation.y = now * .002; gem.position.y = 3.2 + Math.sin(now * .003) * .35 }
    const left = Math.hypot(customTarget.x - driver.focus.x, customTarget.z - driver.focus.z)
    if (left < 8) {
      customTarget = undefined
      customPath = []
      customBeacon.visible = false
      hud.announce('Destino alcanzado', 'Llegaste al punto marcado en el mapa.', 'Ruta completada')
      audio.cue('found')
    } else if (!lastRoutedFrom || Math.hypot(driver.focus.x - lastRoutedFrom.x, driver.focus.z - lastRoutedFrom.z) > 12) {
      lastRoutedFrom = { x: driver.focus.x, z: driver.focus.z }
      customPath = router.route(lastRoutedFrom, customTarget)
    }
  }
  living.update(now / 1000, hour, sky.night, driver.focus)
  const { engine } = traffic
  audio.engine(hud.paused ? 0 : engine.near, engine.speed, engine.effort, engine.pitch)
  // Heard from the rider, but left and right are the ones of the picture.
  rig.camera.getWorldDirection(gaze)
  audio.surround({ x: driver.focus.x, z: driver.focus.z, yaw: Math.atan2(gaze.x, -gaze.z) }, hud.paused ? [] : [...traffic.sounds, ...changes.sounds, ...soundscape.sounds])
  audio.score({ hour, night: sky.night, rain: sky.rain, speed: hud.paused ? 0 : pose.speed,
    altitude: driver.focus.y, forest: driver.feedback?.floor?.front.floor === 'forest',
    orders: game.state.completed.length, party: Math.min(...parties.map(p => Math.hypot(p.x - driver.focus.x, p.z - driver.focus.z))) })
  rig.stage(encounter.shot)
  if (photo.active) {
    const yaw = pose.yaw + photo.yawOffset, dist = 5.4
    const cx = driver.focus.x - Math.sin(yaw) * dist, cz = driver.focus.z + Math.cos(yaw) * dist
    const cy = Math.max(world.height({ x: cx, z: cz }) + .7, driver.focus.y + 1.85 + photo.pitchOffset * 3.2)
    rig.camera.position.set(cx, cy, cz)
    rig.camera.lookAt(driver.focus.x + Math.sin(yaw) * 4, driver.focus.y + 1.45 - photo.pitchOffset * 2.2, driver.focus.z - Math.cos(yaw) * 4)
    if (rig.camera.fov !== photo.zoomFov) {
      rig.camera.fov = photo.zoomFov
      rig.camera.updateProjectionMatrix()
    }
    rig.camera.getWorldDirection(gaze)
    photo.setFraming(matchPostcard(postcards, rig.camera.position, gaze, { night: sky.night, sunY: sky.sun.y }, travelBook.photos))
  } else {
    rig.follow(dt, pose, view)
  }
  const speaking = !hud.paused && handover?.taken && handover.linger > 0
  if (speaking) {
    rig.camera.updateMatrixWorld()
    lips.copy(encounter.mouth).project(rig.camera)
  }
  hud.scene(encounter.playing, speaking ? {
    name: people[handover!.order.person]!.name, text: handover!.order.reactions[handover!.outcome], x: (lips.x + 1) / 2, y: (1 - lips.y) / 2,
  } : undefined)
  velocity.set(Math.sin(pose.yaw) * pose.speed, 0, -Math.cos(pose.yaw) * pose.speed)
  rainfall.update(rig.camera, velocity)
  atmosphere.update(hud.paused ? 0 : dt, now / 1000, driver.focus, sky)
  clearSight(rig.camera, driver.focus, dt)
  marker.face(rig.camera, now / 1000)
  gulls.fly(now / 1000)
  vista.update(now / 1000)
  for (const material of streets) {
    const { position, rotation } = driver.model
    material.axle.set(position.x, position.z, Math.sin(rotation.y), Math.cos(rotation.y))
  }
  renderer.shadowMap.autoUpdate = !software
  if (software && frame++ % 6 === 0) renderer.shadowMap.needsUpdate = true
  puddles?.update(renderer, scene, rig.camera, { ...driver.focus, yaw: pose.yaw }, wet, dt)
  post.update(sky)
  post.render()
  if (wantPhoto) {
    wantPhoto = false
    const fullUrl = canvas.toDataURL('image/png')
    const thumb = document.createElement('canvas')
    thumb.width = 320
    thumb.height = 180
    thumb.getContext('2d')?.drawImage(canvas, 0, 0, 320, 180)
    const thumbUrl = thumb.toDataURL('image/jpeg', .72)
    rig.camera.getWorldDirection(gaze)
    const hit = matchPostcard(postcards, rig.camera.position, gaze, { night: sky.night, sunY: sky.sun.y }, travelBook.photos)
    audio.cue('found')
    if (hit) {
      const isNew = travelBook.recordPhoto(hit.id, thumbUrl)
      photo.flash(fullUrl, `app-rider-${hit.id}.png`)
      hud.announce(hit.title, isNew ? hit.hint : 'Foto de postal actualizada en tu álbum.', `${photoTexts.capturedKind} · ${travelBook.photos.size}/${travelBook.postcards.length}`)
    } else {
      photo.flash(fullUrl, 'app-rider-foto.png')
      hud.announce(photoTexts.freeCaptured, photoTexts.freeNote, photoTexts.button)
    }
  }
  busy += (Math.min(20, performance.now() - began - built) - busy) * .05
  if (import.meta.env.DEV) {
    canvas.dataset.pose = JSON.stringify(pose)
    const { air } = driver.feedback ?? {}
    if (air === undefined) delete canvas.dataset.air
    else canvas.dataset.air = air.toFixed(3)
  }
}

// Shaders build in parallel, with the panel already on screen, before anything has to wait for them.
hud.render(game.state)
{
  const { pose } = game.state, { now: { hour, front, wet, rainbow } } = almanac, sky = skyAt(hour, front)
  world.setSky(sky, driver.focus, wet)
  islandLife.update(0, 0, { x: pose.x, z: pose.z, yaw: pose.yaw, speed: 0 }, hour, sky.night, sky.rain, false)
  // Enough to stand on, wherever the last ride ended; the rest arrives while riding.
  world.explore(driver.focus, software ? 150 : 350)
  vista.paint(sky, rainbow)
  rig.follow(0, pose, view)
  renderer.setClearColor('#a9cbd6')
  renderer.clear()
}
// What gets drawn for the water needs its own versions, because it is not meant for the screen yet.
function prepare(target: T.WebGLRenderTarget | null) {
  renderer.setRenderTarget(target)
  return renderer.compileAsync(scene, rig.camera)
}
const offscreen = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType })
// With the lamps on and off, or the first evening would stop for a moment. The other one is not waited for.
const dark = skyAt(almanac.now.hour, almanac.now.front).night > .01
function prepareAll(lit: boolean) {
  lighting.root.visible = lit
  return Promise.all([prepare(offscreen), prepare(null)])
}
const ready = software ? prepare(null) : prepareAll(dark)
void ready.catch(() => { /* The first frame builds whatever is missing. */ }).then(() => {
  previous = performance.now()
  if (!software) void prepareAll(!dark).catch(() => { /* It will be built when it gets dark. */ })
  renderer.setAnimationLoop(tick)
})
