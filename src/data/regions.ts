// Names of the country, for the maps and the corner of the screen. Each one reaches about `size` metres.
// `label` moves the name on the map to where it covers nothing.
export const regions = [
  { name: 'Isla Brisa', x: 22, z: -250, size: 165, label: { x: -244, z: -250 } },
  { name: 'Villa Junco', x: 22, z: 20, size: 95, label: { x: -8, z: 152 } },
  { name: 'Costa del Faro', x: 215, z: 30, size: 110, label: { x: 210, z: 76 } },
  { name: 'Puerto Viejo', x: 386, z: 16, size: 95, label: { x: 392, z: 22 } },
  { name: 'Llano Dorado', x: 270, z: 270, size: 150, label: { x: 300, z: 222 } },
  { name: 'Los Viñedos', x: 250, z: 520, size: 150 },
  { name: 'Valle Hondo', x: 70, z: 330, size: 120, label: { x: 6, z: 350 } },
  { name: 'Bosque Misterioso', x: -180, z: 280, size: 130 },
  { name: 'Pueblo del Cañón', x: -280, z: 425, size: 105 },
  { name: 'Sierra Poniente', x: -190, z: 500, size: 150 },
  { name: 'Pinar del Lago', x: -300, z: 90, size: 140 },
  { name: 'Faro Viejo', x: -340, z: -20, size: 80 },
  { name: 'Alto del Cóndor', x: -250, z: 650, size: 120 },
  { name: 'Pico del Águila', x: -335, z: 785, size: 130 },
  { name: 'Termas y Volcán', x: -190, z: 865, size: 105 },
  { name: 'Laguna del Sur', x: 10, z: 820, size: 130 },
  { name: 'Molinos y Tulipanes', x: 196, z: 824, size: 105 },
  { name: 'Estación Antigua', x: 296, z: 902, size: 110 },
  { name: 'Jardín Botánico', x: 460, z: 468, size: 100 },
  { name: 'Bike Park', x: 464, z: 248, size: 100 },
] as const
