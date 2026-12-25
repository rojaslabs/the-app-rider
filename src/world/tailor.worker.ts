import { model, type Look } from '../core/people/figure'

// Models people away from the game: each one takes longer than a frame.
addEventListener('message', ({ data: { id, look } }: MessageEvent<{ id: number, look: Look }>) => {
  const { geometry, sheet } = model(look), list = Object.entries(geometry.attributes).map(([name, { array, itemSize }]) => ({ name, array, itemSize })), index = geometry.index!.array
  const picture = sheet instanceof OffscreenCanvas ? sheet.transferToImageBitmap() : undefined
  postMessage({ id, list, index, picture }, { transfer: [...list.map(o => o.array.buffer as ArrayBuffer), index.buffer as ArrayBuffer, ...picture ? [picture] : []] })
})
