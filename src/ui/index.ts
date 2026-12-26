import type { Bus } from '../core/bus'
import type { CargoKind, DriveFeedback, GameState, HUD, Order, POI, Point, Pose } from '../core/contracts'
import { chart, type Building, type Region, type Road } from './map'
import type { Land } from './relief'
import { icon } from './icons'
import { isOpen, standing } from '../core/orders'
import { es } from './es'
import { cargoList, cargoTexts } from '../data/cargo'
import { people } from '../data/people'
import { skyTexts } from '../data/sky'
import { findTexts } from '../data/discoveries'
import { ridingHelp } from '../data/riding'
import { teleports, teleportTexts, type TeleportSpot } from '../data/teleports'
import { photoTexts } from '../data/postcards'
import { draftHint, towHelp, towTexts } from '../data/towing'
import { createSpeedometer, terrainLabel } from './drive'
import './style.css'

type Data = {
  land?: Land
  buildings?: readonly Building[]
  replay(): void
  orders: readonly Order[]
  places: readonly POI[]
  roads: readonly Road[]
  brooks?: readonly (readonly Point[])[]
  ponds?: readonly (readonly Point[])[]
  regions?: readonly (Region & { size: number })[]
  almanac?: Almanac
  // What is on the rack. With `carry` any load can be tried out, whatever the order says.
  cargo?: { readonly kind: CargoKind, carry?: ((kind: CargoKind) => void) | undefined }
  // Old ways, drawn on the maps once they are open.
  shortcuts?: { all: readonly { id: string, road: Road }[], open: ReadonlySet<string> }
  journal?: { all: readonly (Point & { id: string, name: string })[], found: ReadonlySet<string> }
  // From 0 to 1. `sample` plays something at the volume just chosen.
  volumes?: { readonly now: Readonly<Record<Volume, number>>, set(name: Volume, value: number): void, sample(name: Volume): void }
  // Direct jumps to showcase and test areas across the island and the valley.
  teleport?(spot: TeleportSpot): void
  // Opens photo mode & travel album.
  camera?(): void
  photoOpen?(): boolean
  // Custom map route / waypoint marker placed by clicking on the atlas.
  route?: { readonly target: Point | undefined, readonly path: readonly Point[], set(at: Point): void, clear(): void }
}
const volumes = ['effects', 'ambience', 'music'] as const
type Volume = (typeof volumes)[number]
// Clock and weather, as the menu sees them.
type Almanac = {
  readonly now: { hour: number, weather: keyof typeof skyTexts.names }
  readonly chosen: string | undefined
  readonly still: boolean
  setHour(hour?: number): void
  setWeather(weather?: keyof typeof skyTexts.names): void
}
type Panel = 'phone' | 'menu' | 'map' | 'load' | 'places' | null

function escapeText(text = '') {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

export function createHUD(host: HTMLElement, bus: Bus, data: Data): HUD & {
  readonly paused: boolean
  // A place, or whatever `kind` says, found for the first time.
  announce(name: string, note: string, kind?: string): void
  // A piece of advice, for a moment.
  hint(text: string): void
  // A letter that has just arrived.
  message(name: string, text: string): void
  // While a delivery is being watched the rest steps aside. `x` and `y` go from 0 to 1 across the screen.
  scene(playing: boolean, words?: { name: string, text: string, x: number, y: number }): void
} {
  const map = chart(data.roads, data.places.map(place => place.position), { ...data, sights: data.journal?.all, shortcuts: data.shortcuts?.all })
  const chooser = !!data.cargo?.carry, root = document.createElement('div')
  root.className = 'junco'
  root.innerHTML = `
    <div class="ticket">
      <small class="sky"><span></span><b>${es.town}</b> · <time></time></small>
      <strong role="status"></strong>
      <div class="route"><span class="distance"></span><span class="ground"></span><span class="speed"></span></div>
      <button data-act="phone" class="primary">${icon('phone')}${es.phone}<kbd>P</kbd></button>
      ${data.cargo ? `<${chooser ? `button data-act="load" aria-label="${cargoTexts.open}"` : 'div'} class="load">${icon('box')}<span><b></b><i></i></span><u><s></s></u>${chooser ? '<kbd>C</kbd></button>' : '</div>'}` : ''}
    </div>
    <div class="tools">
      <button data-act="menu" aria-label="${es.menu}">${icon('menu')}</button>
      ${data.camera ? `<button data-act="camera" class="tp-btn" aria-label="${photoTexts.button}">${icon('camera')}${photoTexts.button}<kbd>V</kbd></button>` : ''}
      ${data.teleport ? `<button data-act="places" class="tp-btn" aria-label="${teleportTexts.title}">${icon('star')}${teleportTexts.button}<kbd>T</kbd></button>` : ''}
      <button data-act="map" aria-label="${es.map}">${map.svg}<kbd>M</kbd></button>
    </div>
    <button data-act="interact" class="primary" hidden></button>
    <div class="rope" role="status" hidden></div>
    <div class="found" role="alert"></div>
    <div class="bubble" aria-live="polite" hidden></div>
    <dialog><button data-act="back" aria-label="${es.back}">${icon('close')}</button><section></section></dialog>`
  host.append(root)
  function find<T extends Element = HTMLElement>(selector: string) {
    return root.querySelector<T>(selector)!
  }
  const dialog = find<HTMLDialogElement>('dialog')
  const speedometer = createSpeedometer(find('.speed'))
  const section = find('section')
  const status = find('strong')
  const mini = find('[data-act="map"] svg'), region = find('.sky b')
  // The small map shows about 120 m around whoever stands still, and further ahead the faster they go.
  const corner = find('[data-act="map"]')
  let around = 120, side = 0, looked = 0
  function look(pose: Pose) {
    const now = performance.now(), wanted = Math.min(330, 120 + 17 * Math.max(0, Math.abs(pose.speed) - 1.5))
    // Backs off quickly and comes closer at leisure.
    around += (wanted - around) * (1 - Math.exp(-Math.min(100, now - looked) / (wanted > around ? 700 : 1500)))
    looked = now
    const next = Math.min(92, around * map.scale)
    if (Math.abs(next - side) < side * .004) return false
    side = next
    corner.style.setProperty('--pin', (side / 92).toFixed(3))
    return true
  }
  const clock = find('time'), skyIcon = find('.sky span'), found = find('.found')
  let lastClock = '', hideFound = 0
  let lastIcon: '' | 'cloudy' | 'rain' | 'moon' | 'sun' = ''
  function sky() {
    if (!data.almanac) return
    const { hour, weather } = data.almanac.now
    // Five-minute steps are easier to read than a running clock.
    const minutes = Math.floor(hour * 12) * 5 % 1440
    const text = `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
    if (text !== lastClock) clock.textContent = lastClock = text
    const name = weather !== 'sunny' ? weather : hour < 6 || hour > 19.5 ? 'moon' : 'sun'
    if (name !== lastIcon) skyIcon.innerHTML = icon(lastIcon = name)
  }
  const distance = find('.distance')
  // The load on the rack: its name, how it is doing and a small gauge.
  let lastLoad = ''
  function rack(feedback?: DriveFeedback) {
    if (!data.cargo) return
    const { kind, state: mood, gauge } = feedback?.cargo ?? { kind: data.cargo.kind, state: 'carried', gauge: 0 }, level = Math.round(gauge * 40) / 40, key = `${kind}|${mood}|${level}`
    if (key === lastLoad) return
    lastLoad = key
    const chip = find('.load'), centred = kind === 'liquid' || kind === 'light'
    chip.hidden = kind === 'normal' && !chooser
    chip.dataset.mood = mood
    chip.dataset.gauge = centred ? 'centre' : kind === 'delicate' || kind === 'alive' ? 'bar' : 'none'
    chip.style.setProperty('--level', String(level))
    find('.load b').textContent = `${cargoTexts.title} · ${cargoList.find(o => o.id === kind)!.name}`
    find('.load i').textContent = cargoTexts.states[mood]
  }
  // The rope of a passing vehicle: how to take it, and for a moment how to let go.
  const rope = find('.rope')
  let lastRope = '', since = 0, advice = '', adviceEnds = 0, sheltered = false
  function tether(feedback?: DriveFeedback) {
    const { towed, draft = 0 } = feedback ?? {}
    if (!sheltered && draft > .9) { sheltered = true; advice = draftHint; adviceEnds = performance.now() + 4500 }
    if (towed) since ||= performance.now()
    else since = 0
    const text = towed === false ? towTexts.grab : since && performance.now() - since < 5000 ? towTexts.hold : performance.now() < adviceEnds ? advice : ''
    if (text === lastRope) return
    lastRope = text
    rope.hidden = !text
    const { keys } = towTexts, key = padded ? keys.gamepad : matchMedia('(hover: none)').matches ? keys.touch : keys.keyboard
    if (text) rope.innerHTML = text.replace('{key}', `<kbd>${key}</kbd>`)
  }
  const ground = find('.ground')
  let lastGround = ''
  const interact = find<HTMLButtonElement>('[data-act="interact"]')
  const player = find('.player')
  const goal = find('.goal')
  const routeLine = find('.route-line')
  const customPin = find('.custom-pin')
  const back = find('[data-act="back"]')
  let state: GameState
  let panel: Panel = null
  let atlasZoom = 2.6
  let sightsOpen = false
  const atlasCenter = { x: 100, y: 100 }
  function atlasBox() {
    const aspect = Math.max(.55, innerWidth / Math.max(1, innerHeight))
    const vh = 200 / atlasZoom
    const vw = vh * aspect
    const mx = Math.max(0, 105 - vw / 2), my = Math.max(0, 105 - vh / 2)
    atlasCenter.x = Math.max(100 - mx, Math.min(100 + mx, atlasCenter.x))
    atlasCenter.y = Math.max(100 - my, Math.min(100 + my, atlasCenter.y))
    return { vx: atlasCenter.x - vw / 2, vy: atlasCenter.y - vh / 2, vw, vh }
  }
  function scaleBarInfo(vw: number) {
    const pxPerMeter = (innerWidth / Math.max(1, vw)) * map.scale
    const choices = [50, 100, 200, 500, 1000]
    const meters = choices.find(m => m * pxPerMeter >= 72) ?? 1000
    const px = Math.round(meters * pxPerMeter)
    return { px: Math.max(48, Math.min(180, px)), label: meters >= 1000 ? '1 km' : `${meters} m` }
  }
  function applyAtlas() {
    const box = dialog.querySelector<HTMLElement>('.atlas')
    const svg = box?.querySelector(':scope > svg')
    if (!box || !svg) return
    const { vx, vy, vw, vh } = atlasBox()
    svg.setAttribute('viewBox', `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`)
    box.style.setProperty('--pin', (.36 / Math.sqrt(atlasZoom)).toFixed(3))
    box.style.setProperty('--label', (1 / Math.pow(atlasZoom, .62)).toFixed(3))
    box.classList.toggle('zoomed', vw < 205 || vh < 205)
    const bar = box.querySelector<HTMLElement>('.atlas-scale-bar')
    const lbl = box.querySelector<HTMLElement>('.atlas-scale-label')
    if (bar && lbl) {
      const s = scaleBarInfo(vw)
      bar.style.width = `${s.px}px`
      lbl.textContent = s.label
    }
  }
  function focusPlayerOnAtlas(zoom = 2.6) {
    const [px, py] = map.at(state.pose)
    atlasZoom = Math.max(1, Math.min(6, zoom))
    atlasCenter.x = px
    atlasCenter.y = py
    applyAtlas()
  }
  let muted = false
  let signature = ''
  let previousArrow = ''
  let previousDistance = ''

  // Names of the places found so far, and which way to go for the next one.
  function finds(pose: Point) {
    const { journal } = data
    if (!journal) return ''
    const known = journal.all.filter(p => journal.found.has(p.id)), away = (p: Point) => Math.hypot(p.x - pose.x, p.z - pose.z)
    const next = journal.all.filter(p => !journal.found.has(p.id)).sort((a, b) => away(a) - away(b))[0]
    const hint = next && `${findTexts.next} ${Math.max(10, Math.round(away(next) / 10) * 10)} ${es.meters} ${findTexts.towards} ${findTexts.compass[(Math.round(Math.atan2(next.x - pose.x, pose.z - next.z) / Math.PI * 4) + 8) % 8]!}`
    return `<small class="hint">${hint ?? findTexts.all}</small>${known.length ? `<ul class="finds">${known.map(p => `<li>${escapeText(p.name)}</li>`).join('')}</ul>` : ''}`
  }

  function show(next: Panel) {
    if (!state) return
    const openingMap = next === 'map' && panel !== 'map'
    panel = next
    if (openingMap) {
      const [px, py] = map.at(state.pose)
      atlasZoom = 2.6
      atlasCenter.x = px
      atlasCenter.y = py
      sightsOpen = false
    }
    render(state)
  }

  function render(snapshot: GameState) {
    const { mission, pose, completed } = state = snapshot
    map.refine(panel === 'map' ? 6 : 1.5, picture => { for (const image of root.querySelectorAll('.relief')) image.setAttribute('href', picture) })
    const order = mission.phase === 'idle' ? undefined : data.orders.find(item => item.id === mission.orderId)
    const done = !order && completed.length > 0
    const pickup = mission.phase === 'pickup'
    const target = pickup || mission.phase === 'delivery'
      ? data.places.find(place => place.id === (pickup ? order?.pickupId : order?.destinationId))
      : undefined
    const arrow = map.player(pose), zoomed = look(pose)
    if (arrow !== previousArrow || zoomed) {
      player.setAttribute('transform', previousArrow = arrow)
      // The small map follows the rider; the big one shows the whole valley.
      const [x, z] = map.at(pose)
      const from = (at: number) => Math.max(0, Math.min(200 - side, at - side / 2)).toFixed(2)
      mini.setAttribute('viewBox', `${from(x)} ${from(z)} ${side.toFixed(2)} ${side.toFixed(2)}`)
      const reach = (o: Point & { size: number }) => Math.hypot(pose.x - o.x, pose.z - o.z) / o.size
      const here = data.regions?.reduce((best, o) => reach(o) < reach(best) ? o : best).name ?? es.town
      if (region.textContent !== here) region.textContent = here
    }
    const nav = data.route
    const hasRoute = !!nav?.target && nav.path.length > 1
    routeLine.setAttribute('visibility', hasRoute ? 'visible' : 'hidden')
    customPin.setAttribute('visibility', nav?.target ? 'visible' : 'hidden')
    if (hasRoute) routeLine.setAttribute('points', map.polyline(nav!.path))
    if (nav?.target) customPin.setAttribute('transform', map.marker(nav.target))
    const meters = target ? Math.hypot(pose.x - target.position.x, pose.z - target.position.z) : Infinity
    const near = !!target && meters <= target.radius
    const customMeters = nav?.target ? Math.ceil(Math.hypot(pose.x - nav.target.x, pose.z - nav.target.z)) : 0
    const range = target ? `${Math.ceil(meters)} ${es.meters}` : nav?.target ? `📍 ${customMeters} ${es.meters}` : ''
    if (range !== previousDistance) distance.textContent = previousDistance = range
    if (interact.hidden === near) interact.hidden = !near
    const early = near && !pickup && Math.abs(pose.speed) >= standing

    const sights = data.journal?.found.size ?? 0, ways = data.shortcuts?.open.size ?? 0
    const key = [mission.phase, order?.id, completed.length, early, panel, muted, sights, ways, sightsOpen, nav?.target?.x, nav?.target?.z, data.almanac?.still && data.almanac.now.hour, data.almanac?.chosen].join('|')
    if (signature === key) return
    signature = key
    goal.setAttribute('visibility', target ? 'visible' : 'hidden')
    if (target) goal.setAttribute('transform', map.marker(target.position))
    const verb = pickup ? es.pickup : es.delivery
    for (const pin of root.querySelectorAll<SVGElement>('[data-sight]')) pin.classList.toggle('known', !!data.journal?.found.has(pin.dataset.sight!))
    for (const line of root.querySelectorAll<SVGElement>('[data-shortcut]')) line.setAttribute('visibility', data.shortcuts?.open.has(line.dataset.shortcut!) ? 'visible' : 'hidden')
    const messages = order ? [] : data.orders.filter(item => isOpen(item, completed)).slice(0, 3)
    status.textContent = target ? `${verb} · ${target.name}` : es.available
    if (done) status.innerHTML = `${icon('check')} ${es.done}${messages.length ? `<small>${es.another}</small>` : ''}`
    interact.classList.toggle('early', early)
    interact.innerHTML = early ? es.stop : `${icon('box')}${verb}<kbd>E</kbd>`
    if (!panel) {
      if (dialog.open) dialog.close()
      return
    }
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.act : undefined
    const button = (act: string, label: string) => `<button data-act="${act}">${label}</button>`
    let title = ''
    let body = ''
    const chip = (act: string, label: string, pressed: boolean) => `<button data-act="${act}" aria-pressed="${pressed}">${label}</button>`
    const skyMenu = () => {
      const { almanac } = data
      if (!almanac) return ''
      return `<small>${skyTexts.hour}</small><div class="chips">${chip('hour:', skyTexts.auto, !almanac.still)}${skyTexts.hours
        .map(([label, hour]) => chip('hour:' + hour, label, almanac.still && almanac.now.hour === hour)).join('')}</div>
        <small>${skyTexts.weather}</small><div class="chips">${chip('sky:', skyTexts.auto, !almanac.chosen)}${skyTexts.weathers
        .map(([label, id]) => chip('sky:' + id, label, almanac.chosen === id)).join('')}</div>`
    }
    const volumeMenu = () => data.volumes ? `<small>${es.volume}</small><div class="volumes">${volumes.map(name => {
      const value = Math.round(data.volumes!.now[name] * 100)
      return `<label>${es[name]}<input type="range" data-volume="${name}" min="0" max="100" step="5" value="${value}" style="--at:${value}%"><output>${value} %</output></label>`
    }).join('')}</div>` : ''
    if (panel === 'menu') {
      title = es.menu
      body = `${skyMenu()}${volumeMenu()}${data.teleport ? button('places', `${teleportTexts.title} (T)`) : ''}<p>${es.bikeHelp} ${es.driveHelp}</p>
        <p>${es.controls} ${chooser ? cargoTexts.help : ''} ${ridingHelp}</p><p>${towHelp}</p>${button('mute', muted ? es.sound : es.mute)}${button('back', es.resume)}`
    } else if (panel === 'map') {
      title = ''
      const { vx, vy, vw, vh } = atlasBox()
      const vb = `${vx.toFixed(2)} ${vy.toFixed(2)} ${vw.toFixed(2)} ${vh.toFixed(2)}`
      const scaleInfo = scaleBarInfo(vw)
      const routeDist = nav?.target ? Math.ceil(Math.hypot(pose.x - nav.target.x, pose.z - nav.target.z)) : 0
      body = `<div class="atlas${vw < 205 || vh < 205 ? ' zoomed' : ''}" style="--pin:${(.36 / Math.sqrt(atlasZoom)).toFixed(3)};--label:${(1 / Math.pow(atlasZoom, .62)).toFixed(3)}">
          ${mini.outerHTML.replace(/viewBox="[^"]*"/, `viewBox="${vb}"`)}
          <div class="atlas-tl">
            <div class="atlas-pill">
              <strong class="atlas-title">${es.valley}</strong>
              ${data.journal ? `<button data-act="map:sights" class="atlas-star" aria-expanded="${sightsOpen}">${icon('star')}${sights}/${data.journal.all.length} ▾</button>` : ''}
            </div>
            ${data.journal && sightsOpen ? `<div class="atlas-drawer">${finds(pose)}<small>${es.bikeRange}</small></div>` : ''}
          </div>
          <div class="atlas-tr">
            ${data.teleport ? `<button data-act="places" class="atlas-btn">${icon('star')}${teleportTexts.button}<kbd>T</kbd></button>` : ''}
            <button data-act="back" class="atlas-btn atlas-x" aria-label="${es.back}">${icon('close')}</button>
          </div>
          <div class="atlas-bar">
            <button data-act="map:me" title="Centrar en tu posición">Mi zona</button>
            <button data-act="map:in" aria-label="Acercar">+</button>
            <button data-act="map:out" aria-label="Alejar">−</button>
            <button data-act="map:all" title="Ver todo el mapa">Todo</button>
            ${nav?.target ? '<button data-act="map:clear" class="atlas-clear" title="Quitar trayectoria marcada">Quitar ruta</button>' : ''}
          </div>
          <div class="atlas-br">
            ${nav?.target ? `<div class="atlas-route-card"><span class="atlas-dot"></span><div><b>Ruta marcada · ${routeDist} m</b><small>Clic en el mapa para cambiar</small></div></div>`
              : target ? `<div class="atlas-route-card"><span class="atlas-dot goal"></span><div><b>${escapeText(target.name)}</b><small>${Math.ceil(meters)} m</small></div></div>`
              : '<div class="atlas-hint">Arrastra para explorar · Clic para marcar ruta</div>'}
            <div class="atlas-footer">
              <div class="atlas-legend">
                <span><i style="background:#f1f4f7;border:1px solid #3a4956"></i>${es.street}</span>
                <span><i style="background:#e6d2a0;border:1px solid #78684a"></i>${es.shortcut}</span>
                <span><i style="background:#00e0ff"></i>Ruta</span>
              </div>
              <div class="atlas-scale">
                <span class="atlas-scale-label">${scaleInfo.label}</span>
                <div class="atlas-scale-bar" style="width:${scaleInfo.px}px"></div>
              </div>
            </div>
          </div>
        </div>`
    } else if (panel === 'places' && data.teleport) {
      title = teleportTexts.title
      const renderGroup = (group: TeleportSpot['group']) => `<small>${teleportTexts.groups[group]}</small><div class="teleports">${teleports
        .filter(o => o.group === group)
        .map(o => `<button data-act="tp:${o.id}"><b>${escapeText(o.name)}</b><span>${escapeText(o.note)}</span></button>`).join('')}</div>`
      const skyQuick = data.almanac ? `<small>${teleportTexts.quick}</small><div class="chips">${button('quick:golden', teleportTexts.golden)}${button('quick:pink', teleportTexts.pink)}${button('quick:blue', teleportTexts.blue)}${button('quick:comets', teleportTexts.comets)}${button('quick:rainbow', teleportTexts.rainbow)}</div>` : ''
      body = `<small>${teleportTexts.hint}</small>${skyQuick}${renderGroup('island')}${renderGroup('valley')}`
    } else if (panel === 'load' && data.cargo?.carry) {
      title = cargoTexts.title
      body = `<div class="cargo">${cargoList.map(o => `<button data-act="cargo:${o.id}" aria-pressed="${data.cargo!.kind === o.id}"><b>${o.name}</b><span>${o.about}</span><small>${o.values}</small><small><em>${cargoTexts.try}:</em> ${o.test}</small></button>`).join('')}</div>
        <small>${cargoTexts.reset}</small>`
    } else if (panel === 'phone') {
      title = messages.length ? es.messages : order ? es.active : es.done
      const place = (id: string) => escapeText(data.places.find(p => p.id === id)?.name)
      const note = (item: Order) => {
        const { name = '', from = '' } = people[item.person] ?? {}
        return `<article><b>${escapeText(name)}</b><small>${escapeText(from)}</small><p>${escapeText(item.message)}</p>
          <small>${icon('box')}${cargoTexts.title} · ${cargoList.find(o => o.id === item.cargo)!.name}</small><small>${place(item.pickupId)} → ${place(item.destinationId)}</small>
          ${order ? '' : `<button data-act="accept" data-order="${item.id}" class="primary">${es.accept}</button>`}</article>`
      }
      body = order ? note(order) + button('back', es.resume)
        : `${messages.length ? `<div class="notes">${messages.map(note).join('')}</div>` : `<p>${es.quiet}</p>`}${done ? button('replay', es.replay) : ''}`
    }
    section.innerHTML = `<h2>${title}</h2>${body}`
    dialog.setAttribute('aria-label', title)
    const opening = !dialog.open
    if (opening) dialog.showModal()
    const buttons = Array.from(section.querySelectorAll('button'))
    const selected = !opening ? buttons.find(b => b.dataset.act === focus) : undefined
    ;(selected ?? buttons[0] ?? back).focus()
  }

  root.onclick = event => {
    const { act, order } = (event.target as Element).closest('button')?.dataset ?? {}
    if (!act || !state) return
    if (act.startsWith('hour:')) {
      data.almanac?.setHour(act.length > 5 ? Number(act.slice(5)) : undefined)
      render(state)
    } else if (act.startsWith('sky:')) {
      data.almanac?.setWeather(skyTexts.weathers.find(([, id]) => id === act.slice(4))?.[1])
      render(state)
    } else if (act.startsWith('cargo:')) {
      const chosen = cargoList.find(o => o.id === act.slice(6))
      if (chosen) data.cargo?.carry?.(chosen.id)
      show(null)
    } else if (act.startsWith('tp:')) {
      const spot = teleports.find(o => o.id === act.slice(3))
      if (spot && data.teleport) {
        show(null)
        data.teleport(spot)
      }
    } else if (act === 'quick:golden') {
      data.almanac?.setHour(17.4)
      data.almanac?.setWeather('sunny')
      show(null)
    } else if (act === 'quick:pink') {
      data.almanac?.setHour(19.2)
      data.almanac?.setWeather('sunny')
      show(null)
    } else if (act === 'quick:blue') {
      data.almanac?.setHour(20.15)
      data.almanac?.setWeather('sunny')
      show(null)
    } else if (act === 'quick:comets') {
      data.almanac?.setHour(23)
      data.almanac?.setWeather('sunny')
      show(null)
    } else if (act === 'quick:rainbow') {
      data.almanac?.setHour(15.5)
      data.almanac?.setWeather('rain')
      data.almanac?.setWeather('sunny')
      show(null)
    } else if (act === 'map:me') {
      focusPlayerOnAtlas(3.2)
    } else if (act === 'map:in') {
      atlasZoom = Math.min(6, atlasZoom * 1.45)
      applyAtlas()
    } else if (act === 'map:out') {
      atlasZoom = Math.max(1, atlasZoom / 1.45)
      if (atlasZoom <= 1.05) { atlasZoom = 1; atlasCenter.x = 100; atlasCenter.y = 100 }
      applyAtlas()
    } else if (act === 'map:all') {
      atlasZoom = 1
      atlasCenter.x = 100
      atlasCenter.y = 100
      applyAtlas()
    } else if (act === 'map:clear') {
      data.route?.clear()
      render(state)
    } else if (act === 'map:sights') {
      sightsOpen = !sightsOpen
      render(state)
    } else if (act === 'camera' && data.camera) {
      show(null)
      data.camera()
    } else if (act === 'phone' || act === 'menu' || act === 'map' || act === 'load' || act === 'places') show(act)
    else if (act === 'back') show(null)
    else if (act === 'replay' && state.completed.length) data.replay()
    else if (act === 'mute') {
      muted = !muted
      document.dispatchEvent(new CustomEvent('rider-mute', { detail: muted }))
      render(state)
    } else if (act === 'accept' && order) {
      show(null)
      bus.emit('action', { type: 'accept', orderId: order })
    } else if (act === 'interact') bus.emit('action', { type: 'interact' })
  }
  const sliderOf = (node: EventTarget | null) => node instanceof HTMLInputElement && node.dataset.volume ? node : undefined
  root.oninput = event => {
    const slider = sliderOf(event.target)
    if (!slider) return
    data.volumes?.set(slider.dataset.volume as Volume, slider.valueAsNumber / 100)
    slider.style.setProperty('--at', slider.value + '%')
    slider.nextElementSibling!.textContent = slider.value + ' %'
  }
  root.onchange = event => {
    const slider = sliderOf(event.target)
    if (slider) data.volumes?.sample(slider.dataset.volume as Volume)
  }
  function slide(slider: HTMLInputElement, step: number) {
    slider.stepUp(step)
    for (const type of ['input', 'change']) slider.dispatchEvent(new Event(type, { bubbles: true }))
  }
  dialog.oncancel = event => {
    event.preventDefault()
    show(null)
  }
  // Wheel zoom, drag pan & click-to-route inside the fullscreen map atlas.
  let pan = false, panX = 0, panY = 0, downX = 0, downY = 0, downOnAtlas = false
  dialog.addEventListener('wheel', event => {
    if (panel !== 'map' || !(event.target instanceof Element) || !event.target.closest('.atlas')) return
    event.preventDefault()
    if (event.deltaY < 0) {
      atlasZoom = Math.min(6, atlasZoom * 1.25)
      applyAtlas()
    } else {
      atlasZoom = Math.max(1, atlasZoom / 1.25)
      if (atlasZoom <= 1.05) { atlasZoom = 1; atlasCenter.x = 100; atlasCenter.y = 100 }
      applyAtlas()
    }
  }, { passive: false })
  dialog.addEventListener('pointerdown', event => {
    if (panel !== 'map' || !(event.target instanceof Element) || !event.target.closest('.atlas') || event.target.closest('button')) return
    downOnAtlas = true; downX = panX = event.clientX; downY = panY = event.clientY
    pan = true
  })
  window.addEventListener('pointermove', event => {
    if (!pan || panel !== 'map') return
    const svg = dialog.querySelector('.atlas > svg')
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const { vw, vh } = atlasBox()
    atlasCenter.x -= (event.clientX - panX) * (vw / Math.max(1, rect.width))
    atlasCenter.y -= (event.clientY - panY) * (vh / Math.max(1, rect.height))
    panX = event.clientX; panY = event.clientY
    applyAtlas()
  })
  window.addEventListener('resize', () => { if (panel === 'map') applyAtlas() })
  window.addEventListener('pointerup', event => {
    const moved = Math.hypot(event.clientX - downX, event.clientY - downY)
    if (downOnAtlas && moved < 6 && panel === 'map' && data.route) {
      const svg = dialog.querySelector<SVGSVGElement>('.atlas > svg')
      if (svg) {
        const rect = svg.getBoundingClientRect()
        const [vx, vy, vw, vh] = (svg.getAttribute('viewBox') ?? '0 0 200 200').split(/\s+/).map(Number)
        const sx = vx! + ((event.clientX - rect.left) / Math.max(1, rect.width)) * vw!
        const sy = vy! + ((event.clientY - rect.top) / Math.max(1, rect.height)) * vh!
        data.route.set(map.unproject(sx, sy))
        render(state)
      }
    }
    pan = false
    downOnAtlas = false
  })
  function move(step: number) {
    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([hidden]), input'))
    const index = buttons.findIndex(button => button === document.activeElement)
    buttons[(index + step + buttons.length) % buttons.length]?.focus()
  }
  function keydown(event: KeyboardEvent) {
    // On a slider the browser takes care of left and right, while up and down go on through the menu.
    if (sliderOf(document.activeElement)) {
      if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') return
      if (event.repeat && event.code.startsWith('Arrow')) event.preventDefault()
    }
    if (data.photoOpen?.()) return
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
    if (event.code === 'Escape') show(panel ? null : 'menu')
    else if (event.code === 'KeyV' && data.camera) { show(null); data.camera() }
    else if (event.code === 'KeyP') show(panel === 'phone' ? null : 'phone')
    else if (event.code === 'KeyM') show(panel === 'map' ? null : 'map')
    else if (event.code === 'KeyT' && data.teleport) show(panel === 'places' ? null : 'places')
    else if (event.code === 'KeyC' && chooser) show(panel === 'load' ? null : 'load')
    else if (event.code === 'KeyE' && !panel && !interact.hidden) interact.click()
    else if (panel && event.code.startsWith('Arrow')) move(['ArrowUp','ArrowLeft'].includes(event.code) ? -1 : 1)
    else return
    event.preventDefault()
  }
  window.addEventListener('keydown', keydown)
  let held = 0
  let gamepadsAllowed = !!navigator.getGamepads, padded = false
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
    padded = !!pad
    let pressed = 0
    if (pad) for (let i = 0; i < 16; i++) {
      if (!pad.buttons[i]?.pressed) continue
      pressed |= 1 << i
      if (held & (1 << i)) continue
      if (i === 9) show(panel ? null : 'menu')
      else if (i === 8) show(panel === 'map' ? null : 'map')
      else if (!panel && i === 3) show('phone')
      else if (!panel && i === 0 && !interact.hidden) interact.click()
      else if (panel && i === 1) show(null)
      else if (panel && i === 0 && document.activeElement instanceof HTMLButtonElement) document.activeElement.click()
      else if (panel && i >= 14 && sliderOf(document.activeElement)) slide(sliderOf(document.activeElement)!, i === 15 ? 1 : -1)
      else if (panel && i >= 12 && i <= 15) move(i % 2 ? 1 : -1)
    }
    held = pressed
  }
  const off = bus.on('changed', render)
  function toast(name: 'star' | 'phone', small: string, title: string, text: string, time: number) {
    found.innerHTML = `${icon(name)}<span><small>${small}</small><b>${escapeText(title)}</b>${escapeText(text)}</span>`
    found.classList.add('shown')
    found.classList.toggle('letter', name === 'phone')
    clearTimeout(hideFound)
    hideFound = window.setTimeout(() => found.classList.remove('shown'), time)
  }
  const bubble = find('.bubble')
  let spoken = ''
  return {
    get paused() { return panel !== null },
    announce(name, note, kind = `${skyTexts.found} · ${data.journal?.found.size}/${data.journal?.all.length}`) { toast('star', kind, name, note, 5200) },
    hint(text) { advice = escapeText(text); adviceEnds = performance.now() + 4500 },
    message(name, text) { toast('phone', es.message, name, text, 7000) },
    scene(playing, words) {
      root.classList.toggle('watching', playing)
      const next = words ? `${words.name}|${words.text}` : ''
      if (next !== spoken) {
        spoken = next
        bubble.hidden = !words
        if (words) bubble.innerHTML = `<b>${escapeText(words.name)}</b>${escapeText(words.text)}`
      }
      if (!words) return
      bubble.style.setProperty('--x', `${(words.x * 100).toFixed(1)}vw`)
      bubble.style.setProperty('--y', `${(words.y * 100).toFixed(1)}vh`)
    },
    render(snapshot, feedback) {
      render(snapshot)
      sky()
      poll()
      if (!panel) {
        speedometer(snapshot.pose.speed)
        rack(feedback)
        tether(feedback)
        const terrain = terrainLabel(feedback)
        if (terrain !== lastGround) ground.textContent = lastGround = terrain
      }
    },
    dispose() {
      off()
      clearTimeout(hideFound)
      window.removeEventListener('keydown', keydown)
      root.remove()
    },
  }
}
