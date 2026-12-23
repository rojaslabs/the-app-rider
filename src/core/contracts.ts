import type { Object3D, PerspectiveCamera } from 'three'

export type Point = Readonly<{ x: number; z: number }>
export type Vehicle = 'bike' | 'motorbike'
export type Pose = Point & { readonly yaw: number; readonly speed: number }
export type Controls = { throttle: number; steer: number; brake: boolean }
export interface Input { sample(): Controls; dispose(): void }
// Instantaneous drive effort (0..1) and brake state. Never persisted in saves.
export type Surface = 'street' | 'trail' | 'offroad'
export type DriveFeedback = Readonly<{
  effort: number
  braking: boolean
  surface?: Surface
  grade?: number // rise per horizontal metre in the direction of the rider
}>
export interface Driver {
  readonly feedback?: DriveFeedback
  model: Object3D
  step(dt: number, input: Controls, world: Terrain): Pose
}
export interface CameraRig {
  camera: PerspectiveCamera
  follow(dt: number, pose: Pose, terrain?: Terrain): void
}
export interface Terrain {
  height(p: Point): number
  surface(p: Point): Surface
  resolve(from: Point, to: Point, radius: number, vehicle: Vehicle): {
    position: Point
    blocked: boolean
  }
}
export type POI = { id: string; name: string; position: Point; radius: number }
export interface World extends Terrain {
  root: Object3D
  places: readonly POI[]
  setDaylight(progress: number): void
}

export type Day = 1 | 2 | 3
export type Order = {
  id: string
  day: Day
  title: string
  pickupId: string
  destinationId: string
  neighborId: string
  dialogueId: string
  size: number
}
export type Neighbor = { id: string; name: string; bio: string }
export type Choice = { label: string; next: string | null; affinity: number }
export type Dialogue = {
  id: string
  start: string
  nodes: Record<string, { text: string; choices: readonly Choice[] }>
}
export type Mission =
  | { phase: 'idle' | 'dayEnd' }
  | { phase: 'pickup' | 'delivery'; orderId: string }
  | { phase: 'conversation'; orderId: string; nodeId: string }

export type GameState = Readonly<{
  day: Day
  vehicle: Vehicle
  pose: Pose
  mission: Readonly<Mission>
  completed: readonly string[]
  affinity: Readonly<Record<string, number>>
}>
export type SaveV1 = { version: 1; state: GameState }
export interface StoragePort {
  load(): SaveV1 | null
  save(snapshot: SaveV1): void
}
export type Action =
  | { type: 'accept'; orderId: string }
  | { type: 'interact' | 'nextDay' }
  | { type: 'choose'; index: number }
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
