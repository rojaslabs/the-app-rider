import type { Object3D, PerspectiveCamera } from 'three'

export type Point = Readonly<{ x: number; z: number }>
export type Vehicle = 'bike' | 'motorbike'
export type Pose = Point & { readonly yaw: number; readonly speed: number }
// `run` is held; `dismount` is a single press that gets off or back on.
export type Controls = { throttle: number; steer: number; brake: boolean; run?: boolean; dismount?: boolean; bell?: boolean }
export interface Input { sample(): Controls; dispose(): void }
// Instantaneous drive effort (0..1) and brake state. Never persisted in saves.
export type Surface = 'street' | 'trail' | 'offroad'
export type DriveFeedback = Readonly<{
  effort: number
  braking: boolean
  surface?: Surface
  skid?: number // 0..1 while the rear wheel is locked
  bump?: number // 0..1 on the frame a wheel takes a knock
  flow?: number // 1..3 while the pedalling rhythm holds
  grade?: number // rise per horizontal metre in the direction of the rider
  foot?: 'near' | 'away' // set while walking; 'near' allows getting back on
}>
export interface Driver {
  readonly feedback?: DriveFeedback
  model: Object3D
  readonly focus: Object3D['position'] // where the rider is, mounted or walking
  readonly onFoot: boolean
  step(dt: number, input: Controls, world: Terrain): Pose
}
export interface CameraRig {
  camera: PerspectiveCamera
  follow(dt: number, pose: Pose, terrain?: Terrain, onFoot?: boolean): void
}
export interface Terrain {
  height(p: Point): number
  surface(p: Point): Surface
  resolve(from: Point, to: Point, radius: number, vehicle: Vehicle): {
    position: Point
    blocked: boolean
  }
  // Depth of the water to wade through, in metres; 0 on dry land.
  wade?(p: Point): number
  // Lasting edge (wall, railing, shore) on the way ahead: how far it is and the turn, right
  // positive, that would run along it. `bend` is how much the path curves, in radians per metre.
  ahead?(from: Point, yaw: number, bend: number, reach: number, vehicle: Vehicle): { distance: number, turn: number } | undefined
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
  vehicle: Vehicle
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
  | { type: 'vehicle'; vehicle: Vehicle }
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
