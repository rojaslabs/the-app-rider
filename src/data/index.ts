import type { Dialogue, Neighbor, Order } from '../core/contracts'

export const neighbors: readonly Neighbor[] = [
  { id: 'ines', name: 'Inés', bio: 'Cruza el lago en su bote y dibuja las aves de Villa Junco.' },
]

export const orders: readonly Order[] = [{
  id: 'rolls',
  day: 1,
  title: 'Dos pancitos de anís',
  pickupId: 'bakery',
  destinationId: 'pier',
  neighborId: 'ines',
  dialogueId: 'sketch',
  size: 1,
}]

export const dialogues: readonly Dialogue[] = [{
  id: 'sketch',
  start: 'bird',
  nodes: {
    bird: {
      text: '¡Todavía están tibios! Uno es para ti. Mira, dibujé esa garza tres veces y siempre me sale con cara de mi abuelo.',
      choices: [
        { label: '¿Cómo se llamaba tu abuelo?', next: 'name', affinity: 2 },
        { label: 'Le faltan unos lentes.', next: 'glasses', affinity: 1 },
      ],
    },
    name: {
      text: 'Jacinto. Me enseñó a remar aquí mismo. ¿Vuelves mañana? Te llevo a ver el nido de don Jacinto.',
      choices: [{ label: 'Mañana traigo el pan.', next: null, affinity: 0 }],
    },
    glasses: {
      text: '¡Redonditos, como los suyos! Toma el lápiz. Mañana vuelve a ver si la garza reconoce su retrato.',
      choices: [{ label: 'Yo dibujo los lentes.', next: null, affinity: 0 }],
    },
  },
}]
