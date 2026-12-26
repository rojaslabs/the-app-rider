export type TeleportSpot = Readonly<{
  id: string
  group: 'island' | 'valley'
  name: string
  note: string
  x: number
  z: number
  yaw: number
}>

export const teleportTexts = {
  button: 'Lugares',
  title: 'Lugares para probar',
  hint: 'Elige un destino para teletransportarte al instante.',
  arrived: 'Teletransportado a',
  groups: { island: 'Isla Brisa y Playa Brisa', valley: 'Valle del Junco' },
  quick: 'Pruebas rápidas de cielo',
  golden: 'Hora dorada (17:24)',
  pink: 'Hora rosa (19:12)',
  blue: 'Hora azul (20:09)',
  comets: 'Noche estrellada (cometas)',
  rainbow: 'Tras la lluvia (arcoíris)',
} as const

export const teleports: readonly TeleportSpot[] = [
  { id: 'playa-brisa', group: 'island', name: 'Playa Brisa', note: 'Arena dorada, quitasoles, olas y bañistas en traje de baño.', x: 156, z: -250, yaw: Math.PI / 2 },
  { id: 'isla-entrada', group: 'island', name: 'Isla Brisa · Avenida y Taxis', note: 'Avenida principal, edificios y taxis amarillos circulando.', x: 22, z: -172, yaw: 0 },
  { id: 'obras-oeste', group: 'island', name: 'Calles en construcción (Obra Oeste)', note: 'Zanja abierta, tuberías, conos, balizas y trabajadores.', x: -45, z: -248, yaw: -Math.PI / 2 },
  { id: 'obras-este', group: 'island', name: 'Calles en construcción (Obra Este)', note: 'Obra vial con hoyos, cemento, señales y cuadrilla.', x: 89, z: -252, yaw: Math.PI / 2 },
  { id: 'plaza-tilos', group: 'island', name: 'Plaza de los Tilos', note: 'Fuente iluminada con chorros de agua y jardines.', x: -4, z: -201, yaw: 0 },
  { id: 'mercado-colores', group: 'island', name: 'Mercado de los Colores', note: 'Toldos a rayas, banderines, cajones de fruta y vecinos.', x: 100, z: -194, yaw: 0 },
  { id: 'torre-reloj', group: 'island', name: 'Torre del Reloj', note: 'Cuatro carátulas y autómata campanero (toca el timbre con Q).', x: 22, z: -328, yaw: 0 },
  { id: 'parque-isla', group: 'island', name: 'Parque de Juegos (Isla Brisa)', note: 'Columpios, sube y baja, mesas de picnic y zonas verdes.', x: 76, z: -332, yaw: 0 },
  { id: 'puente-lago', group: 'island', name: 'Puente del Lago', note: 'Cruce principal sobre el lago rumbo a Isla Brisa.', x: 22, z: -66, yaw: 0 },
  { id: 'villa-junco', group: 'valley', name: 'Villa Junco (Inicio)', note: 'Panadería, parque y calles del pueblo original.', x: 22, z: 8, yaw: 0 },
  { id: 'bosque-misterioso', group: 'valley', name: 'Bosque Misterioso', note: 'Pinos gigantes, senderos ocultos, hongos luminosos y laguna escondida.', x: -180, z: 244, yaw: Math.PI },
  { id: 'pico-aguila-base', group: 'valley', name: 'Pico del Águila (Base del ascenso)', note: 'Inicio del sendero empinado en zigzag hacia la cumbre más alta.', x: -268, z: 664, yaw: Math.PI * 1.15 },
  { id: 'pico-aguila-cumbre', group: 'valley', name: 'Pico del Águila (Cumbre 145 m)', note: 'El punto más alto del mapa: refugio alpino, nieve y vista panorámica.', x: -335, z: 785, yaw: 0 },
  { id: 'invernadero', group: 'valley', name: 'El Invernadero', note: 'Invernadero victoriano con palmeras, cítricos, estanque y jardín vivero.', x: 81.5, z: 572, yaw: -Math.PI / 2 },
  { id: 'pueblo-canon', group: 'valley', name: 'Pueblo del Cañón', note: 'Acantilados rojizos, casas de adobe, puente colgante y oasis.', x: -292, z: 424, yaw: Math.PI / 2 },
  { id: 'termas-volcan', group: 'valley', name: 'Reserva de Termas y Volcán', note: 'Volcán humeante y pozas termales turquesa con pasarelas de madera.', x: -178, z: 865, yaw: -Math.PI / 2 },
  { id: 'jardin-botanico', group: 'valley', name: 'Jardín Botánico y Nenúfares', note: 'Cerezos en flor, estanque con puente rojo arqueado y pabellón de vidrio.', x: 448, z: 470, yaw: Math.PI / 2 },
  { id: 'bike-park', group: 'valley', name: 'Bike Park de Montaña', note: 'Circuito de saltos y lomas con torre de salida y rampas de madera.', x: 458, z: 218, yaw: Math.PI / 2 },
  { id: 'faro-viejo', group: 'valley', name: 'Faro Viejo y Ruinas Hundidas', note: 'Antiguo faro de piedra, columnas sumergidas y velero encallado.', x: -340, z: -17, yaw: 0 },
  { id: 'molinos-tulipanes', group: 'valley', name: 'Campos de Molinos y Tulipanes', note: 'Tres molinos, canal con puente de ladrillo y tulipanes de colores.', x: 210, z: 825, yaw: -Math.PI / 2 },
  { id: 'estacion-tren', group: 'valley', name: 'Estación Antigua y Túnel', note: 'Estación ferroviaria, vagones cafetería y túnel de piedra para cruzar en bici.', x: 285, z: 902, yaw: Math.PI / 2 },
  { id: 'laguna-sur', group: 'valley', name: 'Laguna del Sur', note: 'Aguas bajas para cruzar la laguna completa en bicicleta.', x: 12, z: 882, yaw: 0 },
  { id: 'puerto-viejo', group: 'valley', name: 'Puerto Viejo', note: 'Muelle de los faroles, barcos y mercado de pescadores.', x: 386, z: -13, yaw: 0 },
  { id: 'faro-junco', group: 'valley', name: 'Faro del Junco', note: 'Acantilado sobre el lago con vista a Isla Brisa.', x: 112, z: -14, yaw: -Math.PI / 2 },
  { id: 'mirador', group: 'valley', name: 'Mirador del Valle', note: 'Vista panorámica desde lo alto del acantilado.', x: -76, z: 85, yaw: Math.PI / 4 },
  { id: 'feria-llano', group: 'valley', name: 'Feria del Llano', note: 'Rueda de la fortuna, luces y música en el valle.', x: 254, z: 294, yaw: 0 },
  { id: 'playa-larga', group: 'valley', name: 'Playa Larga', note: 'Costa norte del valle frente al lago.', x: 208, z: -14, yaw: 0 },
]
