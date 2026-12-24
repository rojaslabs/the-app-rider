import type { Object3D, PerspectiveCamera } from 'three'

export type Point = Readonly<{ x: number; z: number }>
export type Pose = Point & { readonly yaw: number; readonly speed: number }
// `grab` stays true while the rider wants to hold on to a rope.
export type Controls = { throttle: number; steer: number; brake: boolean; bell?: boolean; grab?: boolean }
export interface Input { sample(): Controls; dispose(): void }
// Instantaneous drive effort (0..1) and brake state. Never persisted in saves.
export type Surface = 'street' | 'trail' | 'offroad'
// Kinds of load the rack can carry, and how one is doing on the way.
export type CargoKind = 'normal' | 'delicate' | 'heavy' | 'light' | 'alive' | 'liquid' | 'wide' | 'tall'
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
  towed?: boolean // true while holding a rope, false when one is within reach
}>
export interface Driver {
  readonly feedback?: DriveFeedback
  model: Object3D
  readonly focus: Object3D['position'] // where the rider is
  step(dt: number, input: Controls, world: Terrain): Pose
  // Straps another load to the rack, as good as new.
  carry(kind: CargoKind): void
  // Tail of the closest vehicle with a rope, once per frame before `step`; nothing when there is none.
  tow(anchor?: { x: number, z: number, yaw: number, speed: number }): void
}
export interface CameraRig {
  camera: PerspectiveCamera
  follow(dt: number, pose: Pose, terrain?: Terrain): void
}
export interface Terrain {
  height(p: Point): number
  surface(p: Point): Surface
  resolve(from: Point, to: Point, radius: number): {
    position: Point
    blocked: boolean
  }
  // Depth of the water to wade through, in metres; 0 on dry land.
  wade?(p: Point): number
  // Lasting edge (wall, railing, shore) on the way ahead: how far it is and the turn, right
  // positive, that would run along it. `bend` is how much the path curves, in radians per metre.
  ahead?(from: Point, yaw: number, bend: number, reach: number): { distance: number, turn: number } | undefined
}
export type POI = { id: string; name: string; position: Point; radius: number }
export interface World extends Terrain {
  root: Object3D
  places: readonly POI[]
}

export type Day = 1 | 2 | 3
export type Order = {
  id: string
  day: Day
  title: string
  pickupId: string
  destinationId: string
  size: number
}
export type Mission =
  | { phase: 'idle' | 'dayEnd' }
  | { phase: 'pickup' | 'delivery'; orderId: string }

export type GameState = Readonly<{
  day: Day
  pose: Pose
  mission: Readonly<Mission>
  completed: readonly string[]
}>
export type SaveV1 = { version: 1; state: GameState }
export interface StoragePort {
  load(): SaveV1 | null
  save(snapshot: SaveV1): void
}
export type Action =
  | { type: 'accept'; orderId: string }
  | { type: 'interact' | 'nextDay' }
export interface Gameplay {
  state: GameState
  dispatch(action: Action): void
  updatePose(pose: Pose): void
}
export interface HUD { render(state: GameState, feedback?: DriveFeedback): void; dispose(): void }
export interface AudioPort { unlock(): Promise<void>; dispose(): void }
export type Events = {
  action: Action
  changed: GameState
  collision: Point
  delivered: Order
  dayEnd: Day
}
