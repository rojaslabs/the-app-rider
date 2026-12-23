import type { Bus } from '../core/bus'
import type { Dialogue, GameState, HUD, Neighbor, Order, POI, Terrain } from '../core/contracts'
import { chart, type Road } from './map'
import { icon } from './icons'
import { es } from './es'
import { createMeter, terrainLabel } from './drive'
import './style.css'

type Data = {
  terrain?: Terrain
  replay(): void
  orders: readonly Order[]
  neighbors: readonly Neighbor[]
  dialogues: readonly Dialogue[]
  places: readonly POI[]
  roads: readonly Road[]
}
type Panel = 'phone' | 'menu' | 'map' | 'conversation' | null

function escapeText(text = '') {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function createHUD(host: HTMLElement, bus: Bus, data: Data): HUD & { readonly paused: boolean } {
  const map = chart(data.roads, data.places.map(place => place.position), data.terrain)
  const root = document.createElement('div')
  root.className = 'junco'
  root.innerHTML = `
    <div class="ticket">
      <small>${icon('sun')} ${es.town} · ${es.day}</small>
      <strong role="status"></strong>
      <div class="route"><span class="distance"></span><span class="ground"></span></div>
      <button data-act="phone" class="primary">${icon('phone')}${es.phone}<kbd>P</kbd></button>
      <div class="drive"><b></b> ${es.speedUnit}<span></span><i></i></div>
    </div>
    <div class="tools">
      <button data-act="menu" aria-label="${es.menu}">${icon('menu')}</button>
      <button data-act="map" aria-label="${es.map}">${map.svg}</button>
    </div>
    <button data-act="interact" class="primary" hidden></button>
    <dialog><button data-act="back" aria-label="${es.back}">${icon('close')}</button><section></section></dialog>`
  host.append(root)
  function find<T extends Element = HTMLElement>(selector: string) {
    return root.querySelector<T>(selector)!
  }
  const dialog = find<HTMLDialogElement>('dialog')
  const meter = createMeter(find('.drive'))
  const section = find('section')
  const status = find('strong')
  const distance = find('.distance')
  const ground = find('.ground')
  let lastGround = ''
  const interact = find<HTMLButtonElement>('[data-act="interact"]')
  const player = find('.player')
  const goal = find('.goal')
  const back = find('[data-act="back"]')
  let state: GameState
  let panel: Panel = null
  let muted = false
  let signature = ''
  let previousArrow = ''
  let previousDistance = ''

  function show(next: Panel) {
    if (!state || (state.mission.phase === 'conversation' && next !== 'conversation')) return
    panel = next
    render(state)
  }

  function render(snapshot: GameState) {
    const { mission, pose, vehicle, completed, affinity } = state = snapshot
    const talking = mission.phase === 'conversation'
    if (talking) panel = 'conversation'
    else if (panel === 'conversation') panel = null
    const order = 'orderId' in mission ? data.orders.find(item => item.id === mission.orderId) : data.orders[0]
    const done = !!order && completed.includes(order.id)
    const pickup = mission.phase === 'pickup'
    const target = pickup || mission.phase === 'delivery'
      ? data.places.find(place => place.id === (pickup ? order?.pickupId : order?.destinationId))
      : undefined
    const arrow = map.player(pose)
    if (arrow !== previousArrow) player.setAttribute('transform', previousArrow = arrow)
    const meters = target ? Math.hypot(pose.x - target.position.x, pose.z - target.position.z) : Infinity
    const near = !!target && meters <= target.radius
    const range = target ? `${Math.ceil(meters)} ${es.meters}` : ''
    if (range !== previousDistance) distance.textContent = previousDistance = range
    if (interact.hidden === near) interact.hidden = !near

    const neighbor = data.neighbors.find(n => n.id === order?.neighborId)
    const score = affinity[neighbor?.id ?? ''] ?? 0
    const key = [mission.phase, order?.id, talking && mission.nodeId, done, vehicle, score, panel, muted].join('|')
    if (signature === key) return
    signature = key
    goal.setAttribute('visibility', target ? 'visible' : 'hidden')
    if (target) goal.setAttribute('transform', map.marker(target.position))
    const verb = pickup ? es.pickup : es.delivery
    const friend = escapeText(neighbor?.name)
    const summary = `${es.affinity} · ${friend} ♥ ${score}`
    status.textContent = target ? `${verb} · ${target.name}` : done || talking ? es.done : es.available
    if (done) status.innerHTML = `${icon('check')} ${es.done}<small>${summary}</small>`
    interact.innerHTML = `${icon('box')}${verb}<kbd>E</kbd>`
    if (!panel) {
      if (dialog.open) dialog.close()
      return
    }
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.act : undefined
    back.hidden = talking
    const button = (act: string, label: string) => `<button data-act="${act}">${label}</button>`
    let title = ''
    let body = ''
    const access = vehicle === 'bike' ? es.bikeRange : es.motorRange
    if (panel === 'menu') {
      title = es.menu
      body = `<small>${es[vehicle]}</small><p>${vehicle === 'bike' ? es.bikeHelp : es.motorHelp} ${es.driveHelp}</p>
        <p>${es.controls}</p>${button('mute', muted ? es.sound : es.mute)}${button('back', es.resume)}`
    } else if (panel === 'map') {
      title = es.town
      body = `<div class="atlas">${find('[data-act="map"]').innerHTML}</div>
        <small>▲ ${es.you} ${target ? '<span class="dot">●</span>' + es.goal + ' · ' + escapeText(target.name) : ''}</small>
        <small class="legend"><i></i>${es.street}<i></i>${es.shortcut}</small><small>${access}</small>`
    } else if (panel === 'phone' && order) {
      title = done ? es.done : escapeText(order.title)
      const place = (id: string) => escapeText(data.places.find(p => p.id === id)?.name)
      const option = (id: 'bike' | 'motorbike') =>
        `<button data-act="${id}" aria-pressed="${vehicle === id}">${icon(id)}${es[id]}</button>`
      body = done ? `<p>${es.thanks}</p><small>${summary}</small>${button('replay', es.replay)}` :
        `<small>${es.for} ${friend}</small>
        <p>${place(order.pickupId)} → ${place(order.destinationId)}</p>
        ${mission.phase === 'idle' ? `<small>${es.select}</small>
          <div class="vehicles">${option('bike')}${option('motorbike')}</div>
          <small>${access}</small>
          ${button('accept', es.accept)}` : `<small>${es.active}</small>${button('back', es.resume)}`}`
    } else if (talking) {
      const node = data.dialogues.find(d => d.id === order?.dialogueId)?.nodes[mission.nodeId]
      title = friend
      body = `<small>${es.affinity} ♥ ${score}</small><p>${escapeText(node?.text)}</p>
        ${node?.choices.map((choice, i) => button(String(i), escapeText(choice.label))).join('') ?? ''}`
    }
    section.innerHTML = `<h2>${title}</h2>${body}`
    dialog.setAttribute('aria-label', title)
    const opening = !dialog.open
    if (opening) dialog.showModal()
    const buttons = Array.from(section.querySelectorAll('button'))
    const selected = !opening && !talking ? buttons.find(b => b.dataset.act === focus) : undefined
    ;(selected ?? buttons[0] ?? back).focus()
  }

  root.onclick = event => {
    const act = (event.target as Element).closest('button')?.dataset.act
    if (!act || !state) return
    if (act === 'phone' || act === 'menu' || act === 'map') show(act)
    else if (act === 'back') show(null)
    else if (act === 'replay' && state.completed.length) data.replay()
    else if (act === 'mute') {
      muted = !muted
      document.dispatchEvent(new CustomEvent('rider-mute', { detail: muted }))
      render(state)
    } else if (act === 'bike' || act === 'motorbike') bus.emit('action', { type: 'vehicle', vehicle: act })
    else if (act === 'accept' && data.orders[0]) {
      show(null)
      bus.emit('action', { type: 'accept', orderId: data.orders[0].id })
    } else if (act === 'interact') bus.emit('action', { type: 'interact' })
    else if (/^\d+$/.test(act)) bus.emit('action', { type: 'choose', index: Number(act) })
  }
  dialog.oncancel = event => {
    event.preventDefault()
    show(null)
  }
  function move(step: number) {
    const buttons = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not([hidden])'))
    const index = buttons.findIndex(button => button === document.activeElement)
    buttons[(index + step + buttons.length) % buttons.length]?.focus()
  }
  function keydown(event: KeyboardEvent) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.code === 'Escape') show(panel ? null : 'menu')
    else if (event.code === 'KeyP') show(panel === 'phone' ? null : 'phone')
    else if (event.code === 'KeyE' && !panel && !interact.hidden) interact.click()
    else if (panel && event.code.startsWith('Arrow')) move(['ArrowUp','ArrowLeft'].includes(event.code) ? -1 : 1)
    else return
    event.preventDefault()
  }
  window.addEventListener('keydown', keydown)
  let held = 0
  let hasPad = false
  let gamepadsAllowed = !!navigator.getGamepads
  function poll() {
    if (!gamepadsAllowed) return
    let pad
    try {
      pad = navigator.getGamepads().find(Boolean)
    } catch {
      // Embedded hosts can disable the Gamepad API via Permissions Policy.
      gamepadsAllowed = false
      return
    }
    hasPad = !!pad
    let pressed = 0
    if (pad) for (let i = 0; i < 16; i++) {
      if (!pad.buttons[i]?.pressed) continue
      pressed |= 1 << i
      if (held & (1 << i)) continue
      if (i === 9) show(panel ? null : 'menu')
      else if (!panel && i === 3) show('phone')
      else if (!panel && i === 0 && !interact.hidden) interact.click()
      else if (panel && i === 1) show(null)
      else if (panel && i === 0 && document.activeElement instanceof HTMLButtonElement) document.activeElement.click()
      else if (panel && i >= 12 && i <= 15) move(i % 2 ? 1 : -1)
    }
    held = pressed
  }
  const off = bus.on('changed', render)
  return {
    get paused() { return panel !== null },
    render(snapshot, feedback) {
      render(snapshot)
      poll()
      if (!panel) {
        meter(snapshot.vehicle, snapshot.pose.speed, feedback, hasPad)
        const terrain = terrainLabel(feedback)
        if (terrain !== lastGround) ground.textContent = lastGround = terrain
      }
    },
    dispose() {
      off()
      window.removeEventListener('keydown', keydown)
      root.remove()
    },
  }
}
