import type { Order } from '../core/contracts'

// Every order of the game. A new chain only needs its orders here, and a drawing for each new `change`.
export const orders: readonly Order[] = [
  {
    id: 'rolls', chain: 'music', requires: [], person: 'ines', cargo: 'normal', pickupId: 'bakery', destinationId: 'pier',
    message: '¿Me traes dos pancitos de anís? Te espero en el muelle, mirando el lago.',
    reactions: {
      perfect: '¡Todavía están tibios! Pan de anís frente al lago: no pido nada más.',
      rough: 'Un poco aplastados, pero huelen igual de rico. ¡Gracias!',
    },
  },
  {
    id: 'flour', chain: 'music', requires: ['rolls'], person: 'tomasa', cargo: 'heavy', pickupId: 'mill', destinationId: 'bakery',
    message: 'Con esos pancitos se me acabó la harina. ¿Me traes un saco del molino?',
    reactions: {
      perfect: '¡Harina recién molida! Enciendo el horno ahora mismo.',
      rough: 'Viene golpeado, pero alcanza de sobra. ¡Enciendo el horno!',
    },
    change: 'bakery',
    after: 'El horno ya está encendido. Pasa por la panadería, hay pan calentito.',
  },
  {
    id: 'cake', chain: 'music', requires: ['flour'], person: 'nilo', cargo: 'delicate', pickupId: 'bakery', destinationId: 'bandstand',
    message: 'Volvemos a tocar en el quiosco. ¿Nos traes una torta? Despacito, eso sí.',
    reactions: {
      perfect: '¡Ni una cereza fuera de lugar! Hoy tocamos con ganas.',
      rough: '¡Se desarmó! Da igual: la comemos con cuchara y tocamos.',
    },
    change: 'music',
    after: 'Tocamos en el quiosco desde el atardecer. ¡Ven a escucharnos!',
  },
  {
    id: 'lamps', chain: 'music', requires: ['cake'], person: 'elvira', cargo: 'tall', look: 'lanterns', pickupId: 'port', destinationId: 'bandstand',
    message: 'La música es linda, pero el camino está oscuro. ¿Traes faroles del puerto?',
    reactions: {
      perfect: '¡Qué lindos! Esta noche nadie vuelve a oscuras.',
      rough: 'Alguno llegó abollado, pero todos alumbran. ¡Gracias!',
    },
    change: 'lamps',
    after: 'De noche el camino al quiosco se ve precioso. Ven con nosotros.',
  },
]
