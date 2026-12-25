import { BufferAttribute, BufferGeometry } from 'three'
import { model, type Figure, type Look } from '../core/people/figure'

type Cut = { id: number, list: { name: string, array: Float32Array | Uint16Array, itemSize: number }[], index: Uint16Array | Uint32Array, picture?: ImageBitmap }

// Orders a figure and gets it some moments later, without stopping the game. Where there are no
// workers it is modelled on the spot.
export function createTailor() {
  const waiting = new Map<number, { look: Look, done(figure: Figure): void }>()
  let worker: Worker | undefined, next = 0, works = typeof Worker !== 'undefined'
  function open() {
    const opened = new Worker(new URL('./tailor.worker.ts', import.meta.url), { type: 'module' })
    opened.onmessage = ({ data: { id, list, index, picture } }: MessageEvent<Cut>) => {
      const geometry = new BufferGeometry(), order = waiting.get(id)
      for (const { name, array, itemSize } of list) geometry.setAttribute(name, new BufferAttribute(array, itemSize))
      geometry.setIndex(new BufferAttribute(index, 1))
      waiting.delete(id)
      order?.done({ geometry, ...picture ? { sheet: picture } : {} })
    }
    // Blocked by the page or by an old browser: whoever is waiting still gets a figure.
    opened.onerror = () => {
      works = false
      opened.terminate()
      for (const { look, done } of waiting.values()) done(model(look))
      waiting.clear()
    }
    return opened
  }
  return {
    order(look: Look) {
      if (!works) return Promise.resolve(model(look))
      return new Promise<Figure>(done => {
        waiting.set(++next, { look, done })
        worker ??= open()
        worker.postMessage({ id: next, look })
      })
    },
    dispose() { worker?.terminate(); worker = undefined },
  }
}
export type Tailor = ReturnType<typeof createTailor>
