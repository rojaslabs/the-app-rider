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
    key('KeyX', true)
    expect(input.sample().brake).toBe(true)
    tap()
    key('KeyX', false)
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
    // The rope is held for as long as the key is down.
    expect(input.sample().grab).toBe(false)
    key('KeyF', true)
    expect(input.sample().grab).toBe(true)
    expect(input.sample().grab).toBe(true)
    key('KeyF', false)
    expect(input.sample().grab).toBe(false)
    // Crouches while the key is down and hops once when it is let go, even after a quick tap.
    key('Space', true)
    expect(input.sample()).toMatchObject({ crouch: true, hop: false })
    expect(input.sample()).toMatchObject({ crouch: true, hop: false })
    key('Space', false)
    expect(input.sample()).toMatchObject({ crouch: false, hop: true })
    expect(input.sample()).toMatchObject({ crouch: false, hop: false })
    key('Space', true)
    key('Space', false)
    expect(input.sample().hop).toBe(true)
    // Leaving the window or opening a menu halfway does not make it jump.
    key('Space', true)
    target.dispatchEvent(new Event('blur'))
    key('Space', false)
    expect(input.sample()).toMatchObject({ crouch: false, hop: false })
    input.dispose()
  } finally {
    vi.unstubAllGlobals()
  }
})

it('holds the rope with X on a gamepad', () => {
  const target = new EventTarget(), buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }))
  vi.stubGlobal('window', target)
  vi.stubGlobal('navigator', { maxTouchPoints: 0, getGamepads: () => [{ connected: true, axes: [0, 0], buttons }] })
  vi.stubGlobal('matchMedia', () => ({ matches: false }))
  vi.stubGlobal('document', Object.assign(new EventTarget(), { createElement: () => ({ style: {}, setAttribute() {}, remove() {} }) }))
  vi.stubGlobal('MutationObserver', class { observe() {} disconnect() {} })
  try {
    const input = createInput({ append() {} } as unknown as HTMLElement)
    expect(input.sample()).toMatchObject({ grab: false, brake: false, throttle: 0 })
    buttons[2] = { pressed: true, value: 1 }
    expect(input.sample()).toMatchObject({ grab: true, brake: false, throttle: 0 })
    expect(input.sample().grab).toBe(true)
    buttons[5] = { pressed: true, value: 1 }
    expect(input.sample()).toMatchObject({ crouch: true, hop: false })
    buttons[5] = { pressed: false, value: 0 }
    expect(input.sample()).toMatchObject({ crouch: false, hop: true })
    expect(input.sample().hop).toBe(false)
    input.dispose()
  } finally {
    vi.unstubAllGlobals()
  }
})
