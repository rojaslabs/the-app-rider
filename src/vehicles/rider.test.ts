import { Mesh, SkinnedMesh, Vector3 } from 'three'
import { expect, it } from 'vitest'
import type { DriveFeedback } from '../core/contracts'
import { createModel } from './model'

const riding: DriveFeedback = { effort: .6, braking: false }
function parts() {
  const made = createModel(), drawn: Mesh[] = []
  made.model.traverseVisible(node => { if (node instanceof Mesh) drawn.push(node) })
  const [bicycle, person] = ['welded', 'person'].map(name => drawn.find(node => node.name === name) as SkinnedMesh)
  // Corners as they are drawn, by the bones that hold them.
  const corners = (mesh: SkinnedMesh, wanted: (bone: number) => boolean = () => true) => {
    made.model.updateMatrixWorld(true)
    const { skinIndex, skinWeight } = mesh.geometry.attributes, list: Vector3[] = []
    for (let i = 0; i < skinIndex!.count; i++) if (wanted(skinWeight!.getY(i) > .5 ? skinIndex!.getY(i) : skinIndex!.getX(i))) list.push(mesh.getVertexPosition(i, new Vector3()).applyMatrix4(mesh.matrixWorld))
    return list
  }
  return { ...made, drawn, bicycle: bicycle!, person: person!, corners }
}
const middle = (list: Vector3[]) => list.reduce((sum, p) => sum.add(p), new Vector3()).divideScalar(list.length)

it('draws the bicycle in one call and its rider in another, on bones that follow every joint', () => {
  const { drawn, bicycle, person, corners } = parts()
  expect(drawn.filter(node => node instanceof SkinnedMesh)).toHaveLength(2)
  // Besides, only the rear light and the parcel, which come and go.
  expect(drawn.length).toBeLessThan(10)
  expect(person.geometry.index!.count / 3).toBeLessThan(45000)
  const all = [...corners(bicycle), ...corners(person)], on = (axis: 'x' | 'y') => all.map(p => p[axis])
  expect(all.every(p => Number.isFinite(p.x + p.y + p.z))).toBe(true)
  expect(Math.min(...on('y'))).toBeGreaterThan(-.02)
  expect(Math.max(...on('y'))).toBeGreaterThan(1.6)
  expect(Math.max(...on('y'))).toBeLessThan(2)
  expect(Math.max(...on('x')) - Math.min(...on('x'))).toBeLessThan(.95)
}, 20000)

it('keeps both shoes on the pedals and both hands on the handlebar while pedalling', () => {
  const { animate, model, person, corners } = parts()
  for (let i = 0; i < 8; i++) {
    const phase = i / 8 * Math.PI * 2
    let stance = animate(1 / 60, 4, 0, phase, riding, 0)
    for (let k = 0; k < 30; k++) stance = animate(1 / 60, 4, 0, phase, riding, 0)
    for (const [index, foot, hand] of [[0, 12, 6], [1, 11, 4]] as const) {
      const sole = Math.min(...corners(person, bone => bone === foot).map(p => p.y)), shoe = middle(corners(person, bone => bone === foot)), pedal = model.localToWorld(stance.feet[index].clone())
      // The pedal is under the ball of the foot: no gap, and no shoe through it.
      expect(Math.abs(sole - (pedal.y - .085))).toBeLessThan(.05)
      expect(Math.hypot(shoe.x - pedal.x, shoe.z - pedal.z)).toBeLessThan(.12)
      const fist = corners(person, bone => bone === hand).filter(p => p.distanceTo(model.localToWorld(stance.hands[index].clone())) < .07)
      expect(fist.length).toBeGreaterThan(80)
      expect(middle(fist).distanceTo(model.localToWorld(stance.hands[index].clone()))).toBeLessThan(.035)
    }
  }
}, 30000)

it('bends knees forwards and elbows down, whatever he does', () => {
  const { animate, model } = parts(), bones: Record<string, Vector3> = {}
  for (const [speed, steer, effort] of [[4, 0, .6], [7, 1, .3], [7, -1, .3], [9, 0, 0], [-1, 0, 0]] as const) for (let i = 0; i < 40; i++) {
    animate(1 / 60, speed, steer, i * .3, { effort, braking: false, ...i > 30 ? { air: .2, crouch: .5 } : {} }, 0)
    model.updateMatrixWorld(true)
    const list = (model.getObjectByName('person') as SkinnedMesh).skeleton.bones
    for (const [name, n] of [['hip', 9], ['knee', 10], ['foot', 12], ['shoulder', 5], ['elbow', 6]] as const) bones[name] = model.worldToLocal(list[n]!.getWorldPosition(new Vector3()))
    expect(bones.knee!.z).toBeLessThan((bones.hip!.z + bones.foot!.z) / 2)
    expect(bones.elbow!.y).toBeLessThan(bones.shoulder!.y)
    expect(list.every(b => Number.isFinite(b.quaternion.x + b.quaternion.w))).toBe(true)
  }
}, 20000)
