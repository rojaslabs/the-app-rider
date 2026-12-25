// Old ways that a gate of worn planks keeps closed until somebody rides through it.
export type Shortcut = Readonly<{
  id: string
  name: string
  note: string // shown with the name the moment it opens
  line: readonly (readonly [x: number, z: number])[] // joins two roads that already exist
  gate: Readonly<{ x: number, z: number }> // on the line, where nothing leads around it
  // What keeps everybody else out in the open country: from each side of the gate to its last corner.
  barrier?: Readonly<{ kind: 'wall' | 'rocks' | 'logs', sides: readonly (readonly (readonly [x: number, z: number])[])[] }>
}>
export const shortcuts: readonly Shortcut[] = [
  {
    id: 'orchard', name: 'Pasaje del Huerto', note: 'Cruza la manzana, de la calle del sur al embarcadero.',
    line: [[25, 40], [25, 20], [25, -4], [25, -24]], gate: { x: 25, z: 15.4 },
  },
  {
    id: 'wheatfields', name: 'Paso de los Trigales', note: 'Entre dos campos, de los setos a la carretera del este.',
    line: [[244.4, 222], [262, 217], [300, 216], [362, 216], [410, 216], [434.3, 219]], gate: { x: 362, z: 216 },
    barrier: { kind: 'wall', sides: [[[362, 213.4], [362, 150]], [[362, 218.6], [362, 282]]] },
  },
  {
    id: 'crest', name: 'Portezuelo del Viento', note: 'Por arriba de la cresta, sin dar la vuelta al Alto del Cóndor.',
    line: [[-160, 579.4], [-178, 585], [-200, 590], [-250, 590], [-276, 590.5], [-293.6, 592]], gate: { x: -250, z: 590 },
    barrier: { kind: 'rocks', sides: [[[-250, 587.2], [-249, 578], [-244, 562], [-240, 545], [-238, 526]], [[-250, 592.8], [-251, 604], [-256, 620], [-258, 640], [-257, 657]]] },
  },
  {
    id: 'woodcutters', name: 'Huella del Leñador', note: 'Corta la gran curva del pinar por donde bajaban la leña.',
    line: [[-393.8, 86.2], [-372, 85], [-345, 84], [-318, 83.6], [-299.6, 84.3]], gate: { x: -345, z: 84 },
    barrier: { kind: 'logs', sides: [[[-345, 81.4], [-345, 38]], [[-345, 86.6], [-345, 146]]] },
  },
]
export const shortcutTexts = { opened: 'Atajo abierto', slow: 'Con más vuelo se abre' } as const
// Not an order: nothing waits for it.
export const workshop = { name: 'Taller Junco', text: '¿Nos ayudas a despejar los caminos viejos? Esas tablas ceden si llegas con vuelo.' } as const
