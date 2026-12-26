import { Group, type Object3D } from 'three'
import type { Point, Terrain } from '../core/contracts'
import { createActivity, groundedActivities, type Activity } from './activities'
import { createPerson, type Act, type Gesture, type Person } from './folk'
import { neighbours as looks } from './looks'
import type { Tailor } from './tailor'
import { movers } from './terrain'

// Who lives where, by their place in `looks`. With more than one point they stroll from one to the
// other; `face` is where they look otherwise, from the south towards the east.
type Spot = { look: number, at: readonly (readonly [x: number, z: number])[], face?: number, pace?: number, hours?: readonly [from: number, to: number], activity?: Activity }
const day = [7.5, 20.5] as const, east = Math.PI / 2
export const spots: readonly Spot[] = [
  // The villa: two children in the park, a chat at the door, a walk by the houses and another by the shore.
  { look: 2, at: [[11.5, 11], [14.8, 6.4], [10.6, 4.6]], pace: 2, hours: day },
  { look: 7, at: [[14, 9.4]], face: -2, hours: day },
  { look: 5, at: [[-5.7, 23.8]], face: east, hours: day },
  { look: 8, at: [[5.3, 3], [5.3, 23]], pace: .9 },
  { look: 4, at: [[14, -18.2], [31, -18.2]], hours: day },
  // Around it: the farm, the mill, the campsite and the petrol station.
  { look: 0, at: [[116, 58]], face: -2.2, hours: day },
  { look: 14, at: [[68, 86]], face: .6, hours: day },
  { look: 3, at: [[-42, 6]], face: -1.9 },
  { look: 13, at: [[71.4, 121]], face: -2.6 },
  { look: 9, at: [[53.2, 121.4]], face: 2.4 },
  // Further away.
  { look: 10, at: [[378, -15.5], [397, -15.5]], pace: 1 },
  { look: 6, at: [[200, -22.5], [226, -22.5]], pace: 2.3, hours: day },
  { look: 1, at: [[250, 291], [257.6, 283]], pace: .9 },
  { look: 11, at: [[257, 406]], face: -2, hours: day },
  { look: 12, at: [[380, 470]], face: .6, hours: day },
  { look: 15, at: [[44, 455]], face: 1.9, hours: day },
  { look: 16, at: [[93.7, -201]], face: east, hours: day, activity: 'chat' },
  { look: 17, at: [[106.3, -213]], face: -east, hours: day, activity: 'chat' },
  { look: 18, at: [[102.4, -229], [102.4, -196]], pace: .85, hours: day },
  { look: 19, at: [[-15.5, -225]], face: east, activity: 'sit' },
  { look: 20, at: [[-10, -203], [-1, -202.5], [3, -202.5]], pace: 1.7, hours: day },
  { look: 21, at: [[4, -333], [39, -333]], pace: .8 },
  { look: 22, at: [[31, -234], [31, -189]], pace: 1.2 },
  { look: 23, at: [[-92, -299], [-92, -208]], pace: 2.5, hours: day },
  { look: 24, at: [[150, -264], [150, -238]], pace: .95, hours: day },
  { look: 25, at: [[206, -262], [206, -238]], pace: 1.35, hours: day },
  // Mercado de los Colores shoppers and vendors.
  { look: 26, at: [[98.2, -226], [98.2, -198]], pace: .9, hours: day },
  { look: 27, at: [[101.2, -214], [101.2, -195]], pace: .85, hours: day },
  { look: 28, at: [[93.7, -219]], face: east, hours: day, activity: 'chat' },
  { look: 29, at: [[106.3, -201]], face: -east, hours: day, activity: 'chat' },
  // Plaza de los Tilos strollers and carts (kept clear of the raised r=8 m fountain plinth around -4,-213).
  { look: 30, at: [[-15.5, -219], [-15.5, -207]], pace: .9, hours: day },
  { look: 31, at: [[5.6, -219], [5.6, -207]], pace: .95 },
  { look: 32, at: [[-8, -222.5], [0, -222.5]], pace: 1.6, hours: day },
  { look: 33, at: [[-13.5, -201]], face: -east, hours: day, activity: 'chat' },
  { look: 34, at: [[11.5, -187.5]], face: east, hours: day, activity: 'chat' },
  // Torre del Reloj square, avenues, sidewalks, courtyards and west shore pier.
  { look: 35, at: [[12, -331.5], [32, -331.5]], pace: .9 },
  { look: 36, at: [[22, -331.5]], face: 0, activity: 'stretch' },
  { look: 37, at: [[31.5, -311], [31.5, -264]], pace: 1.1 },
  { look: 38, at: [[12.5, -311], [12.5, -264]], pace: 1.05, hours: day },
  { look: 39, at: [[-39.5, -234], [-39.5, -191]], pace: 1.0, hours: day },
  { look: 40, at: [[-20.5, -311], [-20.5, -264]], pace: 1.15 },
  { look: 41, at: [[64.5, -234], [64.5, -191]], pace: 1.0, hours: day },
  { look: 42, at: [[83.5, -311], [83.5, -264]], pace: 1.1, hours: day },
  { look: 43, at: [[48, -218], [48, -208]], pace: 1.4, hours: day },
  { look: 44, at: [[-56, -292], [-56, -282]], pace: .85, hours: day },
  { look: 45, at: [[-104, -254], [-104, -246]], pace: .85 },
  // Playa Brisa beachgoers along boardwalk, cabanas, chiringuito, volleyball court and golden sand.
  { look: 46, at: [[148, -286], [148, -266]], pace: 1.0, hours: day },
  { look: 47, at: [[148, -234], [148, -212]], pace: 1.05, hours: day },
  { look: 48, at: [[162, -228]], face: -east, hours: day, activity: 'chat' },
  { look: 49, at: [[165, -264], [165, -254]], pace: .9, hours: day },
  { look: 50, at: [[191, -265]], face: east, hours: day, activity: 'volley' },
  { look: 51, at: [[201, -264]], face: -east, hours: day, activity: 'volley' },
  { look: 52, at: [[186, -248], [204, -248]], pace: 1.15, hours: day },
  { look: 53, at: [[176, -236], [190, -232]], pace: 1.9, hours: day },
  // Extra mainland town, port, beach and fairground walkers.
  { look: 54, at: [[17, 14], [25, 14]], pace: .95, hours: day },
  { look: 55, at: [[26, 4], [36, 4]], pace: 1.0 },
  { look: 56, at: [[360, -15.5], [374, -15.5]], pace: .95 },
  { look: 57, at: [[414, 16], [424, 16]], pace: .9, hours: day },
  { look: 58, at: [[206, -15], [220, -15]], pace: 1.1, hours: day },
  { look: 59, at: [[248, 286], [260, 286]], pace: 1.6, hours: day },
  // More Isla Brisa avenues, sidewalks and interior courtyards.
  { look: 60, at: [[-72.5, -234], [-72.5, -191]], pace: 1.0, hours: day },
  { look: 61, at: [[-72.5, -311], [-72.5, -264]], pace: 1.05 },
  { look: 62, at: [[-39.5, -311], [-39.5, -264]], pace: .95, hours: day },
  { look: 63, at: [[64.5, -311], [64.5, -264]], pace: 1.1 },
  { look: 64, at: [[116.5, -311], [116.5, -264]], pace: 1.0, hours: day },
  { look: 65, at: [[-56, -218], [-56, -208]], pace: .9, hours: day },
  { look: 66, at: [[-4, -292], [-4, -282]], pace: .85 },
  { look: 67, at: [[48, -292], [48, -282]], pace: 1.5, hours: day },
  { look: 68, at: [[100, -292], [100, -282]], pace: .95, hours: day },
  { look: 69, at: [[12.5, -234], [12.5, -194]], pace: 1.05 },
  // More Plaza de los Tilos, Mercado de los Colores and Clock Tower square folk.
  { look: 70, at: [[-10, -225], [-10, -218]], pace: .85, hours: day },
  { look: 71, at: [[-1, -223.5], [3, -223.5]], pace: .9 },
  { look: 72, at: [[-8, -202.5], [0, -202.5]], pace: 1.5, hours: day },
  { look: 73, at: [[99.2, -230], [99.2, -204]], pace: .9, hours: day },
  { look: 74, at: [[100.8, -228], [100.8, -200]], pace: .95, hours: day },
  { look: 75, at: [[93.7, -207]], face: east, hours: day, activity: 'chat' },
  { look: 76, at: [[106.3, -225]], face: -east, hours: day, activity: 'chat' },
  { look: 77, at: [[14, -330], [30, -330]], pace: .85 },
  // New green-zone parks around Isla Brisa (gazebo, playground, southwest/southeast lawns, west park).
  { look: 78, at: [[-50, -334], [-40, -334]], pace: .9, hours: day },
  { look: 79, at: [[-64, -334]], face: 0, hours: day, activity: 'sit' },
  { look: 80, at: [[70, -334], [84, -334]], pace: 1.6, hours: day },
  { look: 81, at: [[76, -335]], face: 0, hours: day, activity: 'chat' },
  { look: 82, at: [[-60, -157], [-48, -157]], pace: .95, hours: day },
  { look: 83, at: [[72, -157], [84, -157]], pace: 1.0, hours: day },
  { look: 84, at: [[-96, -286], [-96, -268]], pace: 1.1, hours: day },
  { look: 85, at: [[-96, -230], [-96, -214]], pace: .95 },
  // More Playa Brisa beachgoers across the golden sand, boardwalk, cabanas, lounge and both courts.
  { look: 86, at: [[148, -262], [148, -242]], pace: 1.0, hours: day },
  { look: 87, at: [[155, -286], [155, -274]], pace: .95, hours: day },
  { look: 88, at: [[164, -271]], face: east, hours: day, activity: 'chat' },
  { look: 89, at: [[168, -220]], face: -east, hours: day, activity: 'bench' },
  { look: 90, at: [[175, -249], [192, -249]], pace: 1.1, hours: day },
  { look: 91, at: [[186, -215]], face: east, hours: day, activity: 'volley' },
  { look: 92, at: [[198, -214]], face: -east, hours: day, activity: 'volley' },
  { look: 93, at: [[206, -288], [206, -268]], pace: 1.2, hours: day },
  { look: 94, at: [[206, -230], [206, -218]], pace: 1.05, hours: day },
  { look: 95, at: [[178, -265]], face: east, hours: day, activity: 'play' },
  // Playa Brisa wave 3: 30 more beachgoers sunbathing, sitting, stretching, building sandcastles & playing.
  { look: 96, at: [[169, -287]], face: east, hours: day, activity: 'sunbathe' },
  { look: 97, at: [[182, -290]], face: east, hours: day, activity: 'sit' },
  { look: 98, at: [[194, -283]], face: -east, hours: day, activity: 'sunbathe' },
  { look: 99, at: [[172, -268]], face: east, hours: day, activity: 'sit' },
  { look: 100, at: [[187, -272]], face: east, hours: day, activity: 'sunbathe' },
  { look: 101, at: [[174, -260]], face: 0, hours: day, activity: 'stretch' },
  { look: 102, at: [[188, -255]], face: east, hours: day, activity: 'sunbathe' },
  { look: 103, at: [[180, -240]], face: east, hours: day, activity: 'sit' },
  { look: 104, at: [[194, -238]], face: -east, hours: day, activity: 'sunbathe' },
  { look: 105, at: [[203, -232]], face: east, hours: day, activity: 'sit' },
  { look: 106, at: [[188, -222]], face: east, hours: day, activity: 'sandcastle' },
  { look: 107, at: [[174, -207]], face: east, hours: day, activity: 'play' },
  { look: 108, at: [[167, -198]], face: east, hours: day, activity: 'sunbathe' },
  { look: 109, at: [[200, -276]], face: east, hours: day, activity: 'sit' },
  { look: 110, at: [[212, -266], [212, -257]], pace: 1.0, hours: day },
  { look: 111, at: [[212, -247], [212, -236]], pace: 1.1, hours: day },
  { look: 112, at: [[209, -274], [209, -262]], pace: 1.15, hours: day },
  { look: 113, at: [[209, -244], [209, -232]], pace: 1.05, hours: day },
  { look: 114, at: [[170, -248]], face: east, hours: day, activity: 'sandcastle' },
  { look: 115, at: [[184, -234]], face: 0, hours: day, activity: 'play' },
  { look: 116, at: [[164, -295]], face: east, hours: day, activity: 'sunbathe' },
  { look: 117, at: [[176, -298]], face: east, hours: day, activity: 'sit' },
  { look: 118, at: [[188, -294]], face: 0, hours: day, activity: 'sunbathe' },
  { look: 119, at: [[200, -292]], face: east, hours: day, activity: 'sit' },
  { look: 120, at: [[154, -264], [154, -252]], pace: .95, hours: day },
  { look: 121, at: [[154, -236], [154, -222]], pace: .9, hours: day },
  { look: 122, at: [[165, -238]], face: east, hours: day, activity: 'sit' },
  { look: 123, at: [[171, -243]], face: -east, hours: day, activity: 'sunbathe' },
  { look: 124, at: [[188, -210]], face: 0, hours: day, activity: 'stretch' },
  { look: 125, at: [[196, -206]], face: east, hours: day, activity: 'sunbathe' },
  // Isla Brisa roadworks crew: 10 construction workers actively working and directing beside the 4 excavations.
  { look: 126, at: [[-58.5, -255.2]], face: 0, hours: day, activity: 'work' },
  { look: 127, at: [[-53.5, -255.2]], face: 0, hours: day, activity: 'work' },
  { look: 128, at: [[-56, -244.8]], face: Math.PI, hours: day, activity: 'chat' },
  { look: 129, at: [[-6.5, -244.8]], face: Math.PI, hours: day, activity: 'work' },
  { look: 130, at: [[-1.5, -244.8]], face: Math.PI, hours: day, activity: 'work' },
  { look: 131, at: [[-4, -255.2]], face: 0, hours: day, activity: 'chat' },
  { look: 132, at: [[45.5, -255.2]], face: 0, hours: day, activity: 'work' },
  { look: 133, at: [[50.5, -255.2]], face: 0, hours: day, activity: 'work' },
  { look: 134, at: [[97.5, -244.8]], face: Math.PI, hours: day, activity: 'work' },
  { look: 135, at: [[102.5, -244.8]], face: Math.PI, hours: day, activity: 'work' },
  // Isla Brisa city wave 3: 30 more residents across sidewalks, avenues, courtyards, plaza, market & parks.
  { look: 136, at: [[-66, -183.5], [-46, -183.5]], pace: 1.0, hours: day },
  { look: 137, at: [[-14, -183.5], [6, -183.5]], pace: .95 },
  { look: 138, at: [[38, -183.5], [58, -183.5]], pace: 1.05, hours: day },
  { look: 139, at: [[90, -183.5], [110, -183.5]], pace: .9, hours: day },
  { look: 140, at: [[-66, -316.5], [-46, -316.5]], pace: 1.0, hours: day },
  { look: 141, at: [[-14, -316.5], [6, -316.5]], pace: 1.4, hours: day },
  { look: 142, at: [[38, -316.5], [58, -316.5]], pace: .95 },
  { look: 143, at: [[90, -316.5], [110, -316.5]], pace: .85, hours: day },
  { look: 144, at: [[-72.5, -226], [-72.5, -198]], pace: 1.7, hours: day },
  { look: 145, at: [[-39.5, -228], [-39.5, -200]], pace: 1.0, hours: day },
  { look: 146, at: [[31.5, -228], [31.5, -196]], pace: .95 },
  { look: 147, at: [[64.5, -228], [64.5, -198]], pace: 1.0, hours: day },
  { look: 148, at: [[116.5, -228], [116.5, -198]], pace: 1.5, hours: day },
  { look: 149, at: [[-20.5, -228], [-20.5, -198]], pace: .9, hours: day },
  { look: 150, at: [[83.5, -228], [83.5, -198]], pace: 1.05 },
  { look: 151, at: [[12.5, -304], [12.5, -272]], pace: 1.1, hours: day },
  { look: 152, at: [[31.5, -304], [31.5, -272]], pace: .95, hours: day },
  { look: 153, at: [[64.5, -304], [64.5, -272]], pace: 1.0 },
  { look: 154, at: [[83.5, -304], [83.5, -272]], pace: .9, hours: day },
  { look: 155, at: [[-56, -222], [-56, -214]], pace: 1.6, hours: day },
  { look: 156, at: [[48, -222], [48, -214]], pace: .9, hours: day },
  { look: 157, at: [[-4, -296], [-4, -288]], pace: .85, hours: day },
  { look: 158, at: [[100, -296], [100, -288]], pace: 1.0, hours: day },
  { look: 159, at: [[-9.5, -231], [-9.5, -222]], pace: .9, hours: day },
  { look: 160, at: [[1.5, -231], [1.5, -222]], pace: .95 },
  { look: 161, at: [[97.2, -224], [97.2, -200]], pace: .85, hours: day },
  { look: 162, at: [[102.8, -224], [102.8, -200]], pace: .9, hours: day },
  { look: 163, at: [[-70, -157], [-54, -157]], pace: .95, hours: day },
  { look: 164, at: [[66, -157], [80, -157]], pace: 1.6, hours: day },
  { look: 165, at: [[-94, -264], [-94, -242]], pace: 1.0, hours: day },
  // Feria del Llano: visitors playing games, resting on benches/picnic tables, chatting & strolling.
  { look: 166, at: [[259.5, 277.5]], face: east, hours: day, activity: 'volley' },
  { look: 167, at: [[264.5, 277.5]], face: -east, hours: day, activity: 'volley' },
  { look: 168, at: [[248.2, 280.5]], face: -east, hours: day, activity: 'play' },
  { look: 169, at: [[272.5, 275.5]], face: east, hours: day, activity: 'play' },
  { look: 170, at: [[247.4, 285.4]], face: .4, activity: 'bench' },
  { look: 171, at: [[257.2, 282.8]], face: -.35, activity: 'bench' },
  { look: 172, at: [[263.1, 282.0]], face: east, hours: day, activity: 'sit' },
  { look: 173, at: [[271.2, 275.8]], face: -1.2, activity: 'bench' },
  { look: 174, at: [[252.2, 273.8]], face: east, activity: 'chat' },
  { look: 175, at: [[255.0, 273.8]], face: -east, activity: 'chat' },
  { look: 176, at: [[270.0, 271.2]], face: .8, activity: 'chat' },
  { look: 177, at: [[245.5, 288.5], [256.5, 288.5]], pace: .95 },
  { look: 178, at: [[250.5, 279.5], [271.5, 279.5]], pace: 1.0 },
  { look: 179, at: [[244.5, 274.5], [262.0, 274.5]], pace: .9, hours: day },
]
const ordered = 150, drawn = 78, forgotten = 300 // metres to the rider
const girth = .22
type Rider = Point & { yaw: number, speed: number }
const angle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export function createNeighbours(terrain: Pick<Terrain, 'height' | 'resolve'>, tailor: Pick<Tailor, 'order'>, added: (person: Object3D) => void = () => { /* Nothing else to do. */ }) {
  const root = new Group()
  root.name = 'neighbours'
  const folk = spots.map((spot, i) => {
    const [[x, z]] = spot.at as [readonly [number, number]]
    return { spot, x, z, yaw: spot.face ?? 0, leg: 0, rest: 1 + i % 4, body: { x, z, r: girth, alive: true }, person: undefined as Person | undefined, act: undefined as Act | undefined, asked: false }
  })
  type Neighbour = typeof folk[number]
  const awake = ({ spot: { hours } }: Neighbour, hour: number) => !hours || (hour > hours[0] && hour < hours[1])

  function show(o: Neighbour, on: boolean) {
    if (o.person!.root.visible === on) return
    o.person!.root.visible = on
    if (on) movers.push(o.body)
    else movers.splice(movers.indexOf(o.body), 1)
  }
  function forget(o: Neighbour) {
    if (!o.person) return
    show(o, false)
    o.person.root.removeFromParent()
    o.person.dispose()
    o.person = undefined
    o.act = undefined
    o.asked = false
  }
  // Takes a step, unless something is in the way. Returns the pace.
  function step(o: Neighbour, ux: number, uz: number, pace: number, dt: number) {
    const { position } = terrain.resolve(o, { x: o.x + ux * pace * dt, z: o.z + uz * pace * dt }, girth), gone = Math.hypot(position.x - o.x, position.z - o.z)
    o.x = position.x
    o.z = position.z
    return gone / dt
  }

  function live(o: Neighbour, dt: number, seconds: number, rider: Rider, away: number) {
    const { spot } = o, dx = o.x - rider.x, dz = o.z - rider.z, vx = Math.sin(rider.yaw) * rider.speed, vz = -Math.cos(rider.yaw) * rider.speed, fast = Math.abs(rider.speed)
    // Nobody jumps aside: whoever strolls stops while a bicycle comes their way, and it is the rider who brakes.
    const soon = fast > 1 ? (dx * vx + dz * vz) / fast ** 2 : -1, miss = fast > 1 ? (dx * -vz + dz * vx) / fast : 9
    const wary = away < 1.9 || (soon > 0 && soon < 2.5 && Math.abs(miss) < 2.6)
    const grounded = !!spot.activity && groundedActivities.has(spot.activity)
    let pace = 0, face = spot.face ?? o.yaw
    if (!grounded && (wary || (away < 5.5 && fast < 1.5))) face = Math.atan2(-dx, -dz)
    else if (spot.at.length > 1) {
      const [x, z] = spot.at[o.leg]!, left = Math.hypot(x - o.x, z - o.z)
      if (left > .12 && (o.rest -= dt) <= 0) {
        pace = step(o, (x - o.x) / left, (z - o.z) / left, Math.min(spot.pace ?? 1.2, left / dt), dt)
        face = Math.atan2(x - o.x, z - o.z)
      } else if (left <= .12) {
        o.rest = 1.5 + 3.5 * Math.abs(Math.sin(seconds * 7 + x))
        o.leg = (o.leg + 1) % spot.at.length
      }
    }
    const gesture: Gesture | Act = pace < .1 && o.act ? o.act : 'idle'
    o.yaw += angle(face - o.yaw) * (1 - Math.exp(-7 * dt))
    o.body.x = o.x
    o.body.z = o.z
    const { root } = o.person!
    root.position.set(o.x, terrain.height(o), o.z)
    root.rotation.y = o.yaw
    // Sync beach-volleyball players to the animated rally ball (west hits at t=0, east hits at t=1.4).
    const clock = spot.activity === 'volley' ? seconds + ((spot.face ?? 0) < 0 ? 1.4 : 0) : seconds + spot.look * 3.7
    o.person!.update(dt, clock, gesture, pace)
  }

  return {
    root,
    update(dt: number, seconds: number, rider: Rider, hour: number, bell = false) {
      void bell
      for (const o of folk) {
        const away = Math.hypot(o.x - rider.x, o.z - rider.z), look = looks[o.spot.look]!
        if (away > forgotten) forget(o)
        if (away > ordered && !o.person) continue
        if (!o.person) {
          // One at a time is enough, and long before anybody could see them.
          if (o.asked) continue
          o.asked = true
          void tailor.order(look).then(figure => {
            o.person = createPerson(look, figure)
            o.act = o.spot.activity ? createActivity(o.spot.activity, o.person.tall / 1.74) : undefined
            o.person.root.visible = false
            root.add(o.person.root)
            added(o.person.root)
          })
          continue
        }
        const seen = o.person.root.visible
        // Nobody comes or goes in front of the rider.
        if (away > drawn) show(o, false)
        else if (!seen ? awake(o, hour) : away < 45 || awake(o, hour)) show(o, true)
        else show(o, false)
        if (o.person.root.visible && dt) live(o, dt, seconds, rider, away)
      }
    },
    // Where they are, for the tests.
    get folk(): readonly { x: number, z: number, yaw: number, here: boolean, waving: boolean, look: number }[] {
      return folk.map(o => ({ x: o.x, z: o.z, yaw: o.yaw, here: !!o.person?.root.visible, waving: false, look: o.spot.look }))
    },
    dispose() { folk.forEach(forget) },
  }
}
