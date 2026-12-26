export type Postcard = {
  readonly id: string
  readonly title: string
  readonly place: string
  readonly hint: string
  readonly x?: number
  readonly z?: number
  readonly radius?: number
  readonly time?: 'golden' | 'night'
}

export type Stamp = {
  readonly id: string
  readonly name: string
  readonly badge: string
  readonly note: string
  readonly x: number
  readonly z: number
}

export const postcards: readonly Postcard[] = [
  { id: 'fair-wheel', title: 'Luces de la Feria', place: 'Feria del Llano', hint: 'Encuadra la rueda de la fortuna y los juegos del llano.', x: 254, z: 270, radius: 65 },
  { id: 'tulips-mills', title: 'Molinos y Tulipanes', place: 'Campos de Molinos', hint: 'Captura los molinos holandeses sobre las franjas de flores.', x: 196, z: 824, radius: 60 },
  { id: 'botanic-pond', title: 'Estanque de Loto', place: 'Jardín Botánico', hint: 'Fotografía el puente sobre los nenúfares entre los cerezos.', x: 459, z: 468, radius: 55 },
  { id: 'canyon-oasis', title: 'Oasis del Cañón', place: 'Pueblo del Cañón', hint: 'Retrata las mesas rojas, casas de adobe y el oasis.', x: -280, z: 425, radius: 65 },
  { id: 'mystic-lagoon', title: 'Laguna Escondida', place: 'Bosque Misterioso', hint: 'Asómate a la laguna esmeralda entre árboles gigantes.', x: -180, z: 280, radius: 70 },
  { id: 'eagle-peak', title: 'Cumbre del Águila', place: 'Pico del Águila', hint: 'Sube a la cima nevada y encuadra el refugio o el valle.', x: -335, z: 785, radius: 75 },
  { id: 'island-clock', title: 'Plaza de Isla Brisa', place: 'Isla Brisa', hint: 'Captura el reloj y la vida de la ciudad costera.', x: 10, z: -260, radius: 85 },
  { id: 'volcano-springs', title: 'Termas del Volcán', place: 'Reserva de Termas', hint: 'Enfoca el cono volcánico y las pozas humeantes.', x: -190, z: 865, radius: 65 },
  { id: 'old-station', title: 'Túnel del Tren', place: 'Estación Antigua', hint: 'Encuadra los vagones clásicos junto al túnel iluminado.', x: 296, z: 902, radius: 65 },
  { id: 'old-lighthouse', title: 'Faro del Cabo', place: 'Ruinas del Viejo Faro', hint: 'Fotografía el viejo faro costero frente al mar.', x: -344, z: -22, radius: 65 },
  { id: 'golden-hour', title: 'Hora Dorada', place: 'Cualquier lugar', hint: 'Toma una foto al amanecer o al atardecer con el sol bajo.', time: 'golden' },
  { id: 'night-lights', title: 'Noche en el Valle', place: 'Cualquier lugar', hint: 'Captura las luces encendidas bajo las estrellas.', time: 'night' },
] as const

export const stamps: readonly Stamp[] = [
  { id: 'stamp-fair', name: 'Sello de la Feria', badge: '🎡', note: 'Timbrado en la entrada de la Feria del Llano.', x: 249.5, z: 292.2 },
  { id: 'stamp-tulips', name: 'Sello de los Molinos', badge: '🌷', note: 'Timbrado junto al puente de los tulipanes.', x: 207.2, z: 822.4 },
  { id: 'stamp-botanic', name: 'Sello Botánico', badge: '🌸', note: 'Timbrado junto al estanque de nenúfares.', x: 452.2, z: 463.8 },
  { id: 'stamp-canyon', name: 'Sello del Cañón', badge: '🏜️', note: 'Timbrado en la plaza del Pueblo del Cañón.', x: -288.2, z: 427.6 },
  { id: 'stamp-mystic', name: 'Sello del Bosque', badge: '🌲', note: 'Timbrado en la orilla del Bosque Misterioso.', x: -144.5, z: 271.5 },
  { id: 'stamp-eagle', name: 'Sello de la Cumbre', badge: '🏔️', note: 'Timbrado en lo más alto del Pico del Águila.', x: -331.5, z: 781.5 },
  { id: 'stamp-springs', name: 'Sello Termal', badge: '🌋', note: 'Timbrado en la Reserva de Termas y Volcán.', x: -180.5, z: 858.0 },
  { id: 'stamp-lighthouse', name: 'Sello del Faro', badge: '🗼', note: 'Timbrado en las Ruinas del Viejo Faro.', x: -339.5, z: -19.5 },
] as const

export type Keepsake = {
  readonly id: string
  readonly name: string
  readonly place: string
  readonly note: string
  readonly color: string
  readonly x: number
  readonly z: number
}

export type BikePaint = {
  readonly id: string
  readonly name: string
  readonly color: string
  readonly need: number // total postcards + stamps + keepsakes required to unlock
  readonly unlockHint: string
}

export const keepsakes: readonly Keepsake[] = [
  { id: 'straw-hat', name: 'Sombrero de paja', place: 'Playa Larga', note: 'El viento lo arrastró hasta la arena junto al lago.', color: '#f0d484', x: 212, z: -18 },
  { id: 'music-sheet', name: 'Partitura del quiosco', place: 'Quiosco del Parque', note: 'Una hoja con el vals de Villa Junco.', color: '#fff4d6', x: 46, z: 326 },
  { id: 'brass-compass', name: 'Brújula de latón', place: 'Bosque Misterioso', note: 'Apunta siempre hacia la laguna escondida.', color: '#e5b84c', x: -162, z: 254 },
  { id: 'clay-flask', name: 'Cantimplora de barro', place: 'Pueblo del Cañón', note: 'Guardaba agua fresca del oasis rojo.', color: '#c85a32', x: -279, z: 429 },
  { id: 'rail-lantern', name: 'Farol ferroviario', place: 'Estación Antigua', note: 'Aún conserva el brillo de los trenes de antaño.', color: '#ffd478', x: 284, z: 904 },
  { id: 'alpine-scarf', name: 'Bufanda de lana', place: 'Pico del Águila', note: 'Tejida para resistir el viento de la cumbre.', color: '#d94848', x: -339, z: 787 },
] as const

export const bikePaints: readonly BikePaint[] = [
  { id: 'teal', name: 'Turquesa clásico', color: '#2b8a8a', need: 0, unlockHint: 'Disponible desde el inicio' },
  { id: 'terracotta', name: 'Terracota del Cañón', color: '#c85636', need: 2, unlockHint: 'Consigue 2 recuerdos (postales, sellos u objetos)' },
  { id: 'sakura', name: 'Rosa Cerezo', color: '#df789c', need: 4, unlockHint: 'Consigue 4 recuerdos de viaje' },
  { id: 'sunflower', name: 'Amarillo Girasol', color: '#e5a928', need: 7, unlockHint: 'Consigue 7 recuerdos de viaje' },
  { id: 'emerald', name: 'Esmeralda del Bosque', color: '#2d7a58', need: 10, unlockHint: 'Consigue 10 recuerdos de viaje' },
  { id: 'midnight', name: 'Azul Medianoche', color: '#2f4e84', need: 14, unlockHint: 'Consigue 14 recuerdos de viaje' },
] as const

export const photoTexts = {
  button: 'Cámara',
  openAlbum: 'Álbum',
  title: 'Álbum de Viaje',
  tabPostcards: 'Postales',
  tabStamps: 'Sellos',
  tabKeepsakes: 'Objetos',
  tabWorkshop: 'Mi bici',
  shutter: 'Tomar foto',
  download: 'Guardar PNG',
  close: 'Salir',
  zoom: 'Rueda / Z-X: Zoom · Arrastrar: Encuadrar · Espacio: Disparar',
  framing: (title: string) => `Encuadre listo: ${title}`,
  freeShot: 'Foto libre (apunta a un lugar del álbum para desbloquear una postal)',
  capturedKind: 'Postal revelada',
  stampKind: 'Sello de ruta',
  keepsakeKind: 'Objeto encontrado',
  jumpKind: '¡Gran salto!',
  freeCaptured: 'Foto guardada',
  freeNote: 'Puedes descargarla desde el botón Guardar PNG.',
  pending: 'Por descubrir',
  stampPending: 'Busca el poste de sellos de madera en esta zona.',
  keepsakePending: 'Explora esta zona para encontrarlo.',
  paintUnlocked: 'Pintura desbloqueada',
  paintActive: 'En uso',
  paintUse: 'Pintar bici',
} as const
