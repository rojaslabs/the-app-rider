// Old ways that a gate of worn planks keeps closed until somebody rides through it.
export type Shortcut = Readonly<{
  id: string
  name: string
  note: string // shown with the name the moment it opens
  line: readonly (readonly [x: number, z: number])[] // joins two roads that already exist
  gate: Readonly<{ x: number, z: number }> // on the line, where nothing leads around it
}>
export const shortcuts: readonly Shortcut[] = [
  {
    id: 'orchard', name: 'Pasaje del Huerto', note: 'Cruza la manzana, de la calle del sur al embarcadero.',
    line: [[25, 40], [25, 20], [25, -4], [25, -24]], gate: { x: 25, z: 15.4 },
  },
]
export const shortcutTexts = { opened: 'Atajo abierto', slow: 'Con más vuelo se abre' } as const
