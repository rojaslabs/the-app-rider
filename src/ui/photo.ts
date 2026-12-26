import type { BikePaint, Keepsake, Postcard, Stamp } from '../data/postcards'
import { photoTexts } from '../data/postcards'
import type { CapturedPostcard } from '../gameplay/postcards'
import { icon } from './icons'

export type TravelBookView = {
  readonly postcards: readonly Postcard[]
  readonly stamps: readonly Stamp[]
  readonly keepsakes: readonly Keepsake[]
  readonly paints: readonly BikePaint[]
  readonly photos: ReadonlyMap<string, CapturedPostcard>
  readonly stamped: ReadonlySet<string>
  readonly foundKeepsakes: ReadonlySet<string>
  readonly paint: BikePaint | undefined
  readonly bestJump: number
  readonly score: number
  unlocked(paint: BikePaint): boolean
  setPaint(id: string): BikePaint | undefined
}

type Tab = 'postcards' | 'stamps' | 'keepsakes' | 'workshop'

function esc(text = '') {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// Photo viewfinder overlay + Travel Album dialog (postcards, route stamps, keepsakes & bike paint workshop).
export function createPhotoUI(
  host: HTMLElement,
  book: TravelBookView,
  callbacks: {
    onShoot(): void
    onPaint(paint: BikePaint): void
    onToggle?(open: boolean): void
  },
) {
  let active = false
  let albumOpen = false
  let tab: Tab = 'postcards'
  let yawOffset = 0
  let pitchOffset = 0
  let zoomFov = 54
  let lastShotDataUrl = ''
  let lastShotName = 'app-rider-foto.png'

  const overlay = document.createElement('div')
  overlay.className = 'photo-hud'
  overlay.hidden = true
  overlay.innerHTML = `
    <div class="photo-grid" aria-hidden="true"><span></span><span></span><span></span><span></span></div>
    <div class="photo-flash" aria-hidden="true"></div>
    <div class="photo-top">
      <div class="photo-badge" role="status"></div>
      <div class="photo-actions">
        <button data-photo="album" class="photo-btn">${photoTexts.openAlbum} <b></b></button>
        <button data-photo="close" class="photo-btn">${icon('close')}${photoTexts.close}<kbd>Esc</kbd></button>
      </div>
    </div>
    <div class="photo-bottom">
      <small class="photo-help">${photoTexts.zoom}</small>
      <div class="photo-controls">
        <button data-photo="download" class="photo-btn" hidden>${photoTexts.download}</button>
        <button data-photo="shoot" class="photo-shutter" aria-label="${photoTexts.shutter}">${icon('camera')}${photoTexts.shutter}<kbd>Espacio</kbd></button>
      </div>
    </div>`

  const dialog = document.createElement('dialog')
  dialog.className = 'travel-album'
  dialog.innerHTML = `<button data-album="close" class="album-close" aria-label="${photoTexts.close}">${icon('close')}</button><section></section>`

  host.append(overlay, dialog)

  const badge = overlay.querySelector<HTMLElement>('.photo-badge')!
  const countEl = overlay.querySelector<HTMLElement>('[data-photo=album] b')!
  const flashEl = overlay.querySelector<HTMLElement>('.photo-flash')!
  const dlBtn = overlay.querySelector<HTMLButtonElement>('[data-photo=download]')!
  const section = dialog.querySelector<HTMLElement>('section')!

  function updateCount() {
    countEl.textContent = `${book.photos.size}/${book.postcards.length}`
  }

  function renderAlbum() {
    updateCount()
    const tabs: readonly [Tab, string, string][] = [
      ['postcards', photoTexts.tabPostcards, `${book.photos.size}/${book.postcards.length}`],
      ['stamps', photoTexts.tabStamps, `${book.stamped.size}/${book.stamps.length}`],
      ['keepsakes', photoTexts.tabKeepsakes, `${book.foundKeepsakes.size}/${book.keepsakes.length}`],
      ['workshop', photoTexts.tabWorkshop, `${book.score}`],
    ]
    let body: string
    if (tab === 'postcards') {
      body = `<div class="album-grid">${book.postcards.map(c => {
        const cap = book.photos.get(c.id)
        return `<article class="album-card${cap ? ' done' : ''}">
          <div class="album-thumb">${cap ? `<img src="${cap.image}" alt="${esc(c.title)}"/>` : `<span>📷</span>`}</div>
          <b>${esc(c.title)}</b>
          <small>${esc(c.place)}</small>
          <p>${esc(c.hint)}</p>
        </article>`
      }).join('')}</div>`
    } else if (tab === 'stamps') {
      body = `<div class="album-list">${book.stamps.map(s => {
        const ok = book.stamped.has(s.id)
        return `<article class="stamp-item${ok ? ' done' : ''}">
          <span class="stamp-badge">${ok ? s.badge : '○'}</span>
          <div><b>${esc(s.name)}</b><p>${esc(ok ? s.note : photoTexts.stampPending)}</p></div>
        </article>`
      }).join('')}</div>`
    } else if (tab === 'keepsakes') {
      body = `<div class="album-list">${book.keepsakes.map(k => {
        const ok = book.foundKeepsakes.has(k.id)
        return `<article class="stamp-item${ok ? ' done' : ''}">
          <span class="stamp-badge" style="${ok ? `background:${k.color}` : ''}">${ok ? '★' : '?'}</span>
          <div><b>${esc(k.name)}</b><small> · ${esc(k.place)}</small><p>${esc(ok ? k.note : photoTexts.keepsakePending)}</p></div>
        </article>`
      }).join('')}</div>`
    } else {
      body = `<p class="workshop-note">Recuerdos reunidos: <b>${book.score}</b> · Salto más largo: <b>${book.bestJump.toFixed(1)} m</b></p>
      <div class="album-list">${book.paints.map(p => {
        const unlocked = book.unlocked(p)
        const current = book.paint?.id === p.id
        return `<article class="stamp-item${unlocked ? ' done' : ''}">
          <span class="stamp-badge" style="background:${p.color}"></span>
          <div><b>${esc(p.name)}</b><p>${esc(unlocked ? photoTexts.paintUnlocked : p.unlockHint)}</p></div>
          ${unlocked ? `<button data-paint="${p.id}" class="paint-btn"${current ? ' disabled' : ''}>${current ? photoTexts.paintActive : photoTexts.paintUse}</button>` : ''}
        </article>`
      }).join('')}</div>`
    }
    section.innerHTML = `
      <h2>${photoTexts.title}</h2>
      <div class="album-tabs">${tabs.map(([id, label, count]) =>
        `<button data-tab="${id}" class="${tab === id ? 'active' : ''}">${label} <span>${count}</span></button>`).join('')}
      </div>
      ${body}`
  }

  function setActive(on: boolean) {
    if (active === on) return
    active = on
    overlay.hidden = !on
    if (on) {
      yawOffset = 0
      pitchOffset = 0
      zoomFov = 54
      updateCount()
    } else if (albumOpen) {
      closeAlbum()
    }
    callbacks.onToggle?.(on)
  }

  function openAlbum(initialTab: Tab = tab) {
    tab = initialTab
    albumOpen = true
    renderAlbum()
    if (!dialog.open) dialog.showModal()
  }

  function closeAlbum() {
    albumOpen = false
    if (dialog.open) dialog.close()
  }

  // Drag to frame camera in photo mode.
  let dragging = false, lastX = 0, lastY = 0
  overlay.addEventListener('pointerdown', e => {
    if ((e.target as HTMLElement).closest('button')) return
    dragging = true
    lastX = e.clientX
    lastY = e.clientY
  })
  window.addEventListener('pointermove', e => {
    if (!dragging || !active) return
    yawOffset -= (e.clientX - lastX) * .005
    pitchOffset = Math.max(-.35, Math.min(.45, pitchOffset + (e.clientY - lastY) * .004))
    lastX = e.clientX
    lastY = e.clientY
  })
  window.addEventListener('pointerup', () => { dragging = false })
  overlay.addEventListener('wheel', e => {
    if (!active) return
    e.preventDefault()
    zoomFov = Math.max(28, Math.min(68, zoomFov + Math.sign(e.deltaY) * 3))
  }, { passive: false })

  overlay.addEventListener('click', e => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-photo]')
    if (!btn) return
    if (btn.dataset.photo === 'shoot') callbacks.onShoot()
    else if (btn.dataset.photo === 'album') openAlbum('postcards')
    else if (btn.dataset.photo === 'close') setActive(false)
    else if (btn.dataset.photo === 'download' && lastShotDataUrl) {
      const a = document.createElement('a')
      a.href = lastShotDataUrl
      a.download = lastShotName
      a.click()
    }
  })

  dialog.addEventListener('click', e => {
    if (e.target === dialog) { closeAlbum(); return }
    const target = e.target as HTMLElement
    if (target.closest('[data-album=close]')) { closeAlbum(); return }
    const tabBtn = target.closest<HTMLButtonElement>('[data-tab]')
    if (tabBtn) { tab = tabBtn.dataset.tab as Tab; renderAlbum(); return }
    const paintBtn = target.closest<HTMLButtonElement>('[data-paint]')
    if (paintBtn) {
      const chosen = book.setPaint(paintBtn.dataset.paint!)
      if (chosen) { callbacks.onPaint(chosen); renderAlbum() }
    }
  })
  dialog.addEventListener('cancel', e => { e.preventDefault(); closeAlbum() })

  window.addEventListener('keydown', e => {
    if (!active && !albumOpen) return
    if (e.code === 'Escape') {
      e.preventDefault()
      if (albumOpen) closeAlbum()
      else setActive(false)
      return
    }
    if (!active || albumOpen) return
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); callbacks.onShoot() }
    else if (e.code === 'KeyZ') zoomFov = Math.max(28, zoomFov - 4)
    else if (e.code === 'KeyX') zoomFov = Math.min(68, zoomFov + 4)
    else if (e.code === 'ArrowLeft' || e.code === 'KeyA') yawOffset += .12
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') yawOffset -= .12
    else if (e.code === 'ArrowUp' || e.code === 'KeyW') pitchOffset = Math.min(.45, pitchOffset + .08)
    else if (e.code === 'ArrowDown' || e.code === 'KeyS') pitchOffset = Math.max(-.35, pitchOffset - .08)
  })

  return {
    get active() { return active },
    get open() { return active || albumOpen },
    get yawOffset() { return yawOffset },
    get pitchOffset() { return pitchOffset },
    get zoomFov() { return zoomFov },
    toggle() { setActive(!active) },
    openAlbum,
    setFraming(card: Postcard | undefined) {
      if (!active) return
      badge.textContent = card ? photoTexts.framing(card.title) : photoTexts.freeShot
      badge.classList.toggle('matched', !!card)
    },
    flash(dataUrl: string, fileName: string) {
      lastShotDataUrl = dataUrl
      lastShotName = fileName
      dlBtn.hidden = false
      updateCount()
      flashEl.classList.remove('go')
      void flashEl.offsetWidth
      flashEl.classList.add('go')
    },
    dispose() {
      overlay.remove()
      dialog.remove()
    },
  }
}
