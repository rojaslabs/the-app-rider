import { expect, it, vi } from 'vitest'
import { Bus } from '../core/bus'
import { createAudio } from './index'

it('is safe without Web Audio and cleans up mute listeners', async () => {
  const target = new EventTarget()
  const remove = vi.spyOn(target, 'removeEventListener')
  vi.stubGlobal('document', target)
  vi.stubGlobal('window', {})
  try {
    const bus = new Bus()
    const audio = createAudio(bus)
    target.dispatchEvent(new CustomEvent('rider-mute', {detail:true}))
    await audio.unlock()
    bus.emit('collision', {x:0,z:0})
    audio.dispose()
    expect(remove).toHaveBeenCalledWith('rider-mute', expect.any(Function))
  } finally {
    vi.unstubAllGlobals()
  }
})
