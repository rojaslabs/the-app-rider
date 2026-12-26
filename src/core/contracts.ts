import type { Object3D, PerspectiveCamera } from 'three'

export type Point = Readonly<{ x: number; z: number }>
export type Pose = Point & { readonly yaw: number; readonly speed: number }
// The back of a vehicle, for whoever rides behind it. What it offers to hold on to is a rope of a certain
// length or, with `rail`, a bar half as wide as that and `rope` metres off the tail; `trail` is where a
// rider settles. All of it in metres, and with the usual values when nothing is said.
export type Tail = Pose & Readonly<{ rope?: number, height?: number, rail?: number, trail?: number }>
// `grab` stays true while the rider wants to hold on to a rope.
export type Controls = {
  throttle: number; steer: number; brake: boolean; bell?: boolean; grab?: boolean
  crouch?: boolean // held down to gather for a hop
  hop?: boolean // true once, when it is let go
}
export interface Input { sample(): Controls; dispose(): void }
// Instantaneous drive effort (0..1) and brake state. Never persisted in saves.
export type Surface = 'street' | 'trail' | 'offroad'
// What a tyre is heard on. Only for the ears: grip and drag depend on `Surface` alone.
export type Floor = 'asphalt' | 'paving' | 'trail' | 'gravel' | 'grass' | 'forest' | 'sand' | 'crop' | 'wood' | 'bridge' | 'stone' | 'water'
export type Crop = 'wheat' | 'sunflower' | 'lavender' | 'vine'
export type Footing = Readonly<{
  floor: Floor
  crop?: Crop // what grows there
  depth?: number // metres of water
}>
// Kinds of load the rack can carry, and how one is doing on the way.
export type CargoKind = 'normal' | 'delicate' | 'heavy' | 'light' | 'alive' | 'liquid' | 'wide' | 'tall'
// How a load looks when it is not the usual one of its kind.
export type LoadLook = 'lanterns'
export type CargoFeedback = Readonly<{
  kind: CargoKind
  state: 'carried' | 'intact' | 'leaning' | 'risky' | 'damaged' | 'still' | 'sloshing' | 'wild' | 'quiet' | 'restless' | 'pulling' | 'calm'
    | 'breeze' | 'gust' | 'fits' | 'tight' | 'wobbly' | 'steady'
  gauge: number // how far it has gone, 0..1, or to which side, -1..1
  cue?: 'crack' | 'creak' | 'slosh' | 'cluck' | 'coo' // heard on this frame
}>
export type DriveFeedback = Readonly<{
  effort: number
  braking: boolean
  surface?: Surface
  skid?: number // 0..1 while the rear wheel is locked
  bump?: number // 0..1 on the frame a wheel takes a knock
  flow?: number // 1..3 while the pedalling rhythm holds
  grade?: number // rise per horizontal metre in the direction of the rider
  cargo?: CargoFeedback
  floor?: Readonly<{ front: Footing, rear: Footing }> // under each wheel
  travelled?: number // metres ridden so far, backwards too, without counting the ones in the air
  corner?: number // 0..1, how hard it is turning
  load?: CargoKind // what is on the rack, only for the ears; nothing when it is empty
  crouch?: number // 0..1, how much is gathered for a hop
  air?: number // metres below the lower wheel, only during a hop
  landed?: number // 0..1, how hard the wheels came down on this frame
  towed?: boolean // true while holding a rope, false when one is within reach
  draft?: number // 0..1, how sheltered from the wind behind a big vehicle
}>
export interface Driver {
  readonly feedback?: DriveFeedback
  model: Object3D
  readonly focus: Object3D['position'] // where the rider is
  step(dt: number, input: Controls, world: Terrain): Pose
  // Straps another load to the rack, as good as new unless it was already broken. With nothing the rack
  // is left empty.
  carry(kind?: CargoKind, how?: { broken?: boolean, look?: LoadLook | undefined }): void
  // A copy of what is on the rack, where it is now, for whoever takes it.
  unload(): Object3D
  // Something on the way gives in, or pushes back, before the next step: which share of the speed is
  // left, and in which direction. A light jolt for rider and load, never a fall.
  knock(keep: number): void
  // How dark it is, from 0 to 1: the rear light comes on with it.
  light(level: number): void
  // Tail of the closest vehicle with a rope, once per frame before `step`; nothing when there is none.
  tow(anchor?: Tail): void
  // Tail of the closest vehicle that parts the wind, once per frame before `step`. Yaw is that of its wake.
  draft(tail?: Tail): void
  // Moves the bicycle directly to a chosen pose, resetting motion and settling both wheels on the ground.
  teleport?(pose: Pose, world: Terrain): Pose
  // Repaints the bicycle frame to a chosen hex colour.
  paint?(hex: string): void
}
export interface CameraRig {
  camera: PerspectiveCamera
  follow(dt: number, pose: Pose, terrain?: Terrain): void
  // Moves over to look at something from somewhere else, and with nothing back behind the rider.
  stage(shot?: { from: Object3D['position'], at: Object3D['position'] }): void
}
export interface Terrain {
  height(p: Point): number
  surface(p: Point): Surface
  resolve(from: Point, to: Point, radius: number): {
    position: Point
    blocked: boolean
  }
  // What it sounds like to ride there.
  floor?(p: Point): Footing
  // Depth of the water to wade through, in metres; 0 on dry land.
  wade?(p: Point): number
  // Lasting edge (wall, railing, shore) on the way ahead: how far it is and the turn, right
  // positive, that would run along it. `bend` is how much the path curves, in radians per metre.
  // `alive` when it is a person: a rider never touches them, however slowly they go.
  ahead?(from: Point, yaw: number, bend: number, reach: number): { distance: number, turn: number, alive?: boolean } | undefined
}
export type POI = { id: string; name: string; position: Point; radius: number }
export interface World extends Terrain {
  root: Object3D
  places: readonly POI[]
}

// How a load arrived: only what can break ever arrives 'rough'.
export type Outcome = 'perfect' | 'rough'
export type Order = Readonly<{
  id: string
  chain: string // the story it belongs to
  requires: readonly string[] // orders to deliver before this one opens
  person: string // who asks for it, and waits at the destination
  message: string
  cargo: CargoKind
  look?: LoadLook
  pickupId: string
  destinationId: string
  reactions: Readonly<Record<Outcome, string>>
  change?: string // what is different in the valley from then on
  after?: string // message for whoever did not see it happen
}>
export type Mission =
  | { phase: 'idle' }
  | { phase: 'pickup'; orderId: string }
  | { phase: 'delivery'; orderId: string; rough?: true } // `rough` once the load has broken

export type GameState = Readonly<{
  pose: Pose
  mission: Readonly<Mission>
  completed: readonly string[] // in the order they were delivered
  results: Readonly<Record<string, Outcome>> // one for each completed order
}>
export type SaveV2 = { version: 2; state: GameState }
export interface StoragePort {
  load(): SaveV2 | null
  save(snapshot: SaveV2): void
}
export type Action =
  | { type: 'accept'; orderId: string }
  | { type: 'interact' }
export interface Gameplay {
  state: GameState
  dispatch(action: Action): void
  // Every frame, with how the load is doing: once it breaks that is remembered.
  updatePose(pose: Pose, load?: Outcome): void
}
// Something that can be heard from where it stands. Whoever moves or draws it says where it is on every
// frame; `sound` names a row of src/audio/performers.ts. `pitch` is 1 unless it moves.
export type Sounding = Readonly<{ id: string, sound: string, x: number, z: number, level?: number, pitch?: number }>
// Where it is heard from, and which way whoever listens is looking.
export type Ear = Point & { readonly yaw: number }
export interface HUD { render(state: GameState, feedback?: DriveFeedback): void; dispose(): void }
export interface AudioPort { unlock(): Promise<void>; dispose(): void }
export type Events = {
  action: Action
  changed: GameState
  collision: Point
  delivered: { order: Order, outcome: Outcome }
}
