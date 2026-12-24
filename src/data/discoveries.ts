// Places worth the ride: name, note shown on arrival, and where they are.
export const discoveries = [
  { id: 'bridge', name: 'Puente del Lago', note: 'Une las dos orillas y cierra la vuelta a la villa.', x: 21, z: -66, radius: 9 },
  { id: 'lighthouse', name: 'Faro del Junco', note: 'De noche su luz barre todo el lago.', x: 114.5, z: -14, radius: 7 },
  { id: 'lookout', name: 'Mirador', note: 'Toda la villa y el lago a tus pies.', x: -74, z: 85, radius: 6 },
  { id: 'camp', name: 'Camping Los Pinos', note: 'Siempre hay una fogata encendida.', x: -45, z: 3, radius: 9 },
  { id: 'park', name: 'Pista de saltos', note: 'Bombea en las lomas para ganar velocidad.', x: 80, z: 74, radius: 9 },
  { id: 'farm', name: 'Granja Roja', note: 'El trigo se abre al pasar.', x: 119, z: 52, radius: 11 },
  { id: 'mill', name: 'Molino de los Girasoles', note: 'Sigue moliendo con el viento del valle.', x: 65, z: 90, radius: 9 },
  { id: 'station', name: 'Café de la Ruta', note: 'Última parada antes de los cerros.', x: 61, z: 116, radius: 10 },
  { id: 'arch', name: 'Arco de Piedra', note: 'La carretera pasa justo por debajo.', x: -36.6, z: 99.4, radius: 7 },
  { id: 'lavender', name: 'Campo de lavanda', note: 'Huele a verano incluso con lluvia.', x: -14, z: 82, radius: 12 },
  { id: 'waterfall', name: 'Cascada del Farallón', note: 'Baja en dos saltos hasta el borde del camino.', x: -5, z: 111, radius: 8 },
] as const
export type Discovery = { id: string, name: string, note: string, x: number, z: number, radius: number }
