import type { Point } from '../core/contracts'
import { bandstand } from './bandstand'
import type { Look } from './folk'
import type { Guest } from './gathering'
import { looks } from './looks'

// Neighbours who come to listen once the way there is lit: the ones from the orders and some more.
const amparo: Look = { height: 1.65, shape: 'curvy', skin: '#c98d63', face: { eyes: '#4a2f20', smile: 1.7, lips: '#b8433f', cheeks: 1.15, jaw: .93 }, hair: ['long', '#3a241a'], top: ['tee', '#d9574a'], bottom: ['dress', '#d9574a'], length: .4, pleats: .08, print: 'dots', shoes: '#3a2219' }
const lucio: Look = { height: 1.79, build: .96, skin: '#e8b896', face: { eyes: '#4a7fa0', smile: 1.5, jaw: 1.04, nose: 1.1 }, hair: ['quiff', '#8a5a2f'], top: ['shirt', '#f3ead6'], rolled: true, bottom: ['trousers', '#3f5a7a'], belt: '#6d4a34', shoes: '#4a2f22' }
const abel: Look = { height: 1.68, build: 1.15, shape: 'broad', skin: '#f0c6a6', face: { eyes: '#5a7f9a', age: 1.1, smile: 1.2, nose: 1.35, brows: 1.4, blush: 1.5 }, hair: ['ring', '#e8e4dc'], top: ['sweater', '#6d7a4a'], pattern: 'buttons', bottom: ['trousers', '#5a4a40'], shoes: '#3a2a22', glasses: '#4a4240', beard: ['moustache', '#efeae0'], hat: ['cap', '#8a5a3a'], stoop: .5 }
const dina: Look = { height: 1.52, build: .9, skin: '#7a4d34', face: { eyes: '#2f1c12', open: 1.1, smile: 1.4, nose: .85, chin: .85 }, hair: ['afro', '#1f1714'], top: ['sweater', '#e8b23c', '#f3ead6'], pattern: 'stripes', bottom: ['trousers', '#4a6fa8'], jeans: true, roll: '#a9c3dc', shoes: '#f3eee2' }
const nico: Look = { child: true, height: 1.12, skin: '#e5ae87', face: { eyes: '#4f7a4a', open: 1.2, freckles: true, smile: 2, nose: .75, chin: .7 }, hair: ['short', '#a8562a'], top: ['tee', '#2f8f9a', '#f3ead6'], pattern: 'stripes', bottom: ['shorts', '#c98a3c'], socks: '#f3ead6', shoes: '#d9574a' }
const ramon: Look = { height: 1.8, build: 1.35, shape: 'broad', skin: '#d8a07a', face: { eyes: '#4a3626', smile: 1.5, jaw: 1.1, nose: 1.2, blush: 1.5, wide: 1.06 }, hair: ['short', '#3a2a22'], top: ['shirt', '#4a7a94', '#e8dcc0'], pattern: 'checks', bottom: ['trousers', '#5a4a3a'], belt: '#3a2a22', shoes: '#4a3429', boots: true, beard: ['full', '#4a342a'] }
export const listeners: readonly Look[] = [amparo, lucio, abel, dina, nico, ramon]

const along: readonly Point[] = [{ x: 88, z: 334.6 }, { x: 80, z: 336 }, { x: 72, z: 337 }, { x: 62, z: 336 }]
const between: readonly Point[] = [{ x: 57.6, z: 334.7 }, { x: 55.6, z: 334 }]
const facing = ({ x, z }: Point) => Math.atan2(bandstand.x - x, bandstand.z - z)
const seat = .495, west = -Math.PI / 2
// Once she has her lamps, Elvira stays here.
export const elvira = { way: [{ x: 56.4, z: 335.6 }, { x: 56, z: 337.7 }, { x: 51.9, z: 337.6 }] as readonly Point[], yaw: facing({ x: 51.9, z: 337.6 }) }
const guest = (look: Look, act: Guest['act'], way: readonly Point[], come: number, go: number, rest: Partial<Guest> = {}): Guest => ({ look, act, way: [...along, ...way], yaw: facing(way.at(-1)!), come, go, solid: true, ...rest })
export const audience: readonly Guest[] = [
  guest(looks.elvira!, 'listen', elvira.way, 5.72, 12.62, { name: 'elvira' }),
  guest(looks.ines!, 'listen', [...between, { x: 50.3, z: 334 }, { x: 50.35, z: 335.4 }, { x: 51.04, z: 335.4 }], 5.82, 12.5, { seat, yaw: west, lead: 15.5 }),
  guest(amparo, 'turned', [{ x: 57.5, z: 340.4 }, { x: 51.4, z: 340.6 }], 5.95, 12.58, { round: { reach: .28, start: 0 }, solid: false, lead: 17 }),
  guest(lucio, 'waltz', [{ x: 57.5, z: 340.4 }, { x: 51.4, z: 340.6 }], 5.98, 12.6, { round: { reach: .28, start: Math.PI }, solid: false, lead: 18.4 }),
  guest(nico, 'dance', [...between, { x: 50.3, z: 334 }, { x: 49.7, z: 335.7 }], 5.9, 12.52, { solid: false, lead: 13 }),
  guest(looks.tomasa!, 'listen', [{ x: 58, z: 331.6 }, { x: 55.6, z: 330.2 }, { x: 51.7, z: 330.2 }], 5.86, 12.56, { lead: 14 }),
  guest(abel, 'listen', [...between, { x: 51.95, z: 334 }, { x: 51.95, z: 336.2 }, { x: 52.64, z: 336.2 }], 5.78, 12.66, { seat, yaw: west, lead: 21 }),
  guest(dina, 'listen', [...between, { x: 50.3, z: 334 }, { x: 50.35, z: 332.4 }, { x: 51.04, z: 332.4 }], 6.04, 12.54, { seat, yaw: west, lead: 23.5 }),
  guest(ramon, 'listen', [{ x: 57.7, z: 332.4 }], 5.88, 12.64, { lead: 25 }),
]
