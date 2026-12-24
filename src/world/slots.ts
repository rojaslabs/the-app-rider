import type { InstancedMesh } from 'three'

// Places of an instanced mesh handed out one by one, always the lowest free ones, so that only the first
// few have to be drawn: a place in use costs the same as one that is hidden.
export function createSlots(mesh: InstancedMesh) {
  const size = mesh.count, used = new Uint8Array(size), spare: number[] = []
  let top = 0
  mesh.count = 0
  return {
    take(): number | undefined {
      let index = spare.pop()
      // Whatever lies over the top is free already.
      while (index !== undefined && index >= top) index = spare.pop()
      index ??= top < size ? top++ : undefined
      if (index === undefined) return undefined
      used[index] = 1
      mesh.count = top
      return index
    },
    give(index: number) {
      used[index] = 0
      spare.push(index)
      while (top && !used[top - 1]) top--
      mesh.count = top
    },
  }
}
