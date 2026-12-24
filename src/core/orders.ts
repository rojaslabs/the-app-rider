import type { Order } from './contracts'

// An order opens once everything it needs has been delivered, and never expires.
export const isOpen = (order: Order, completed: readonly string[]) =>
  !completed.includes(order.id) && order.requires.every(id => completed.includes(id))
// Slower than this counts as having stopped, in m/s.
export const standing = .5
