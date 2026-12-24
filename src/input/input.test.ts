import { expect, it, vi } from 'vitest'
import { createInput, stick } from './index'

it('filters drift and preserves full analog travel', () => {
  expect(stick(.12)).toBe(0)
  expect(stick(-1)).toBe(-1)
  expect(stick(.575)).toBeCloseTo(.5)
})

it('captures taps once and clears pending propulsion on brake, blur and pause', () => {
  const target = new EventTarget()
  let paused = false
  class Dialog {}
  let open = () => {}
  vi.stubGlobal('window', target)
  vi.stubGlobal('Element', class {})
  vi.stubGlobal('HTMLDialogElement', Dialog)
  vi.stubGlobal('navigator', { maxTouchPoints: 1 })
  vi.stubGlobal('document', Object.assign(new EventTarget(), {
    querySelector: () => paused,
    createElement: () => ({ style: {}, setAttribute() {}, remove() {} }),
  }))
  vi.stubGlobal('MutationObserver', class {
    constructor(callback: MutationCallback) {
      open = () => callback([{ target: new Dialog(), oldValue: null } as MutationRecord], this as unknown as MutationObserver)
    }
    observe() {}
    disconnect() {}
  })
  try {
    const input = createInput({ append() {} } as HTMLElement)
    const key = (code: string, down: boolean) =>
      target.dispatchEvent(Object.assign(new Event(down ? 'keydown' : 'keyup'), { code }))
    function tap() {
      key('KeyW', true)
      key('KeyW', false)
    }
    tap()
    expect(input.sample().throttle).toBe(1)
    expect(input.sample().throttle).toBe(0)
    key('Space', true)
    expect(input.sample().brake).toBe(true)
    tap()
    key('Space', false)
    expect(input.sample().throttle).toBe(0)
    tap()
    target.dispatchEvent(new Event('blur'))
    expect(input.sample().throttle).toBe(0)
    tap()
    paused = true
    open()
    tap()
    paused = false
    expect(input.sample().throttle).toBe(0)
    key('KeyQ', true)
    expect(input.sample().bell).toBe(true)
    expect(input.sample().bell).toBe(false)
    input.dispose()
  } finally {
    vi.unstubAllGlobals()
  }
})
