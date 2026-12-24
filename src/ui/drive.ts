import type { DriveFeedback } from '../core/contracts'
import { es } from './es'

export function terrainLabel(feedback?: DriveFeedback) {
  const grade = feedback?.grade ?? 0
  const ground = feedback?.surface ? es[feedback.surface] : ''
  if (Math.abs(grade) < .025) return ground
  return `${ground} ${grade > 0 ? es.climb : es.descent} ${Math.round(Math.abs(grade) * 100)}%`.trim()
}

export function footHint(speed: number, feedback?: DriveFeedback) {
  if (feedback?.foot) return feedback.foot === 'near' ? es.getOn : es.sprint
  return Math.abs(speed) < .1 ? es.getOff : ''
}

export function createSpeedometer(element: HTMLElement) {
  let last = -1
  return (velocity: number) => {
    const kmh = Math.round(Math.abs(velocity) * 3.6)
    if (kmh !== last) element.textContent = `${last = kmh} ${es.speedUnit}`
  }
}
