import type { Input } from '../core/contracts'
import { buttons } from './data'

const codes = new Set<string>([...buttons.map(([key]) => key), 'KeyW', 'KeyA', 'KeyS', 'KeyD'])
const clamp = (value: number) => Math.max(-1, Math.min(1, value))

export function stick(value: number) {
  return Math.sign(value) * Math.max(0, Math.abs(value) - .15) / .85
}

export function createInput(host: HTMLElement): Input {
  const keys = new Set<string>()
  const touches = new Map<number, string>()
  let advance = false
  let stop = false
  let ring = false
  let ringing = false
  // Let go since the last sample, and whether the shoulder button is down.
  let released = false, shoulder = false
  function press(code: string) {
    if (code === 'KeyQ') ring = true
    if (code === 'KeyX') {
      stop = true
      advance = false
    }
    if (stop || keys.has('KeyX') || [...touches.values()].includes('KeyX')) return
    if (code === 'KeyW' || code === 'ArrowUp') advance = true
  }
  const controller = new AbortController()
  const options = { signal: controller.signal }
  window.addEventListener('keydown', event => {
    if (!codes.has(event.code) || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return
    if (event.target instanceof Element && event.target.closest('input,textarea,select,[contenteditable],dialog,[role=dialog]')) return
    if (event.code === 'Space' && event.target instanceof Element && event.target.closest('button,a,[role=button]')) return
    event.preventDefault()
    if (event.repeat || document.querySelector('dialog[open]')) return
    press(event.code)
    keys.add(event.code)
  }, options)
  function lift(code: string) {
    if (code === 'Space') released = true
  }
  window.addEventListener('keyup', event => { if (keys.delete(event.code)) lift(event.code) }, options)
  const pads = buttons.map(([code, icon, label], index) => {
    // The bell sits in a second row above the movement pads, and the rope next to it.
    const row = index < 5 ? 0 : 1
    const place = row ? `right:calc(12px + ${index - 5} * (var(--size) + 6px))`
      : `${index < 2 ? 'left' : 'right'}:calc(12px + ${index < 2 ? index : 4-index} * (var(--size) + 6px))`
    const pad = document.createElement('button')
    pad.type = 'button'
    pad.className = code
    pad.textContent = icon
    pad.setAttribute('aria-label', label)
    pad.style.cssText = `position:absolute;bottom:calc(max(18px,env(safe-area-inset-bottom)) + ${row} * (var(--size) + 8px));
      --size:clamp(42px,13vw,64px);width:var(--size);height:var(--size);
      ${place};
      border:2px solid #fff5db;border-radius:50%;background:#154544df;color:#fff5db;
      font: bold 26px system-ui;pointer-events:auto;touch-action:none;user-select:none`
    pad.onpointerdown = event => {
      event.preventDefault()
      pad.setPointerCapture(event.pointerId)
      press(code)
      touches.set(event.pointerId, code)
      pad.style.background = '#df604b'
    }
    pad.onlostpointercapture = pad.onpointercancel = pad.onpointerup = event => {
      if (touches.delete(event.pointerId) && event.type === 'pointerup') lift(code)
      if (![...touches.values()].includes(code)) pad.style.background = '#154544df'
    }
    if (navigator.maxTouchPoints || matchMedia('(any-pointer: coarse)').matches) host.append(pad)
    return pad
  })
  function reset() {
    // Whoever was crouching stands up again without hopping.
    advance = stop = ring = released = shoulder = false
    keys.clear()
    touches.clear()
    pads.forEach(pad => pad.style.background = '#154544df')
  }
  window.addEventListener('blur', reset, options)
  document.addEventListener('visibilitychange', reset, options)
  // The game stops sampling while a modal is open. Drop unsampled taps on entry.
  const modal = new MutationObserver(records => {
    if (records.some(record => record.target instanceof HTMLDialogElement && record.oldValue === null)) reset()
  })
  modal.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'], attributeOldValue: true })
  return {
    sample() {
      const active = new Set([...keys, ...touches.values()])
      if (advance) active.add('ArrowUp')
      if (stop) active.add('KeyX')
      const rung = ring, up = released
      advance = stop = ring = released = false
      const down = (arrow: string, key: string) => Number(active.has(arrow) || active.has(key))
      const gamepad = navigator.getGamepads?.().find(pad => pad?.connected)
      const trigger = (index: number) => gamepad?.buttons[index]?.value ?? 0
      // LB rings the bell once per press.
      const thumb = !!gamepad?.buttons[4]?.pressed
      const chimed = thumb && !ringing
      ringing = thumb
      // RB gathers and hops.
      const finger = !!gamepad?.buttons[5]?.pressed, raised = shoulder && !finger
      shoulder = finger
      return {
        bell: rung || chimed,
        throttle: clamp(down('ArrowUp','KeyW') - down('ArrowDown','KeyS')
          - stick(gamepad?.axes[1] ?? 0) + trigger(7) - trigger(6)),
        steer: clamp(down('ArrowRight','KeyD') - down('ArrowLeft','KeyA') + stick(gamepad?.axes[0] ?? 0)),
        brake: active.has('KeyX') || trigger(0) > .5,
        // X on the gamepad.
        grab: active.has('KeyF') || trigger(2) > .5,
        crouch: active.has('Space') || finger,
        hop: up || raised,
      }
    },
    dispose() {
      modal.disconnect()
      controller.abort()
      pads.forEach(pad => pad.remove())
    },
  }
}
