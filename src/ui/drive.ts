import type { DriveFeedback, Vehicle } from '../core/contracts'
import { es } from './es'

export function terrainLabel(feedback?: DriveFeedback) {
  const grade = feedback?.grade ?? 0
  const ground = feedback?.surface ? es[feedback.surface] : ''
  if (Math.abs(grade) < .025) return ground
  return `${ground} ${grade > 0 ? es.climb : es.descent} ${Math.round(Math.abs(grade) * 100)}%`.trim()
}

export function driveLabel(vehicle: Vehicle, speed: number, feedback?: DriveFeedback) {
  if (feedback?.braking) return es.braking
  if (feedback?.effort) return vehicle === 'bike' ? es.stroke : es.power
  if (Math.abs(speed) >= .1) return es.coast
  return vehicle === 'bike' ? es.pedal : es.accelerate
}

export function createMeter(element: HTMLElement) {
  const speed = element.querySelector('b')!
  const label = element.querySelector('span')!
  const bar = element.querySelector('i')!
  let lastSpeed = -1
  let lastLabel = ''
  let lastLevel = -1
  return (vehicle: Vehicle, velocity: number, feedback: DriveFeedback | undefined, pad: boolean) => {
    const kmh = Math.round(Math.abs(velocity) * 3.6)
    if (kmh !== lastSpeed) speed.textContent = String(lastSpeed = kmh)
    let text = driveLabel(vehicle, velocity, feedback)
    if (text === es.pedal || text === es.accelerate) {
      text = (pad ? es.pad : navigator.maxTouchPoints ? es.touch : es.keyboard) + ' · ' + text
    }
    if (text !== lastLabel) {
      label.textContent = lastLabel = text
      element.classList.toggle('braking', !!feedback?.braking)
    }
    const level = feedback?.braking ? 10 : Math.round((feedback?.effort ?? 0) * 10)
    if (level !== lastLevel) {
      lastLevel = level
      bar.style.transform = `scaleX(${level / 10})`
    }
  }
}
