export const islandSigns = {
  welcome: 'ISLA BRISA', back: 'VILLA JUNCO', east: 'ISLA BRISA  →', west: '←  ISLA BRISA',
  square: 'PLAZA DE LOS TILOS', market: 'MERCADO DE LOS COLORES', clock: 'TORRE DEL RELOJ', beach: 'PLAYA BRISA',
}

export const signTexts = {
  west: ['VILLA JUNCO  →', '↑  PUENTE DEL LAGO'],
  westBack: ['←  VILLA JUNCO', '↑  CASCADAS'],
  forest: ['CAMPING  →', '↑  PUENTE DEL LAGO'],
  coast: ['PLAYA  →', '↑  FARO'],
  east: ['VILLA JUNCO  →', '↑  GASOLINERA'],
  eastBack: ['←  VILLA JUNCO', '↑  FARO'],
  south: ['VILLA JUNCO  →', '←  VALLE HONDO'],
  southBack: ['←  VILLA JUNCO', 'VALLE HONDO  →'],
  lookout: ['←  MIRADOR', '↑  PUENTE DEL LAGO'],
  park: ['←  PISTA DE SALTOS', '↑  CIRCUNVALACIÓN'],
  coastGate: ['←  PUERTO VIEJO', '↑  GASOLINERA'],
  coastGateBack: ['PUERTO VIEJO  →', '↑  FARO'],
  lakeGate: ['←  PINAR DEL LAGO', '↑  PUENTE DEL LAGO'],
  lakeGateBack: ['PINAR DEL LAGO  →', '↑  CASCADAS'],
  fork: ['←  LLANO DORADO', '↑  LAGUNA DEL SUR'],
  forkBack: ['LLANO DORADO  →', '↑  VILLA JUNCO'],
  plain: ['LLANO DORADO  →', '↑  LAGUNA DEL SUR'],
  plainBack: ['←  LLANO DORADO', '↑  PUERTO VIEJO'],
  plainEnd: ['←  PUERTO VIEJO', 'LAGUNA DEL SUR  →'],
  plaza: ['VILLA JUNCO  →', '↑  ALTO DEL CÓNDOR'],
  plazaBack: ['←  VILLA JUNCO', '↑  LOS VIÑEDOS'],
  valleyEnd: ['←  LOS VIÑEDOS', 'ALTO DEL CÓNDOR  →'],
  saddle: ['CÍRCULO DE PIEDRA  →', '↑  ALTO DEL CÓNDOR'],
  orchard: ['CÍRCULO DE PIEDRA  →', '↑  LAGUNA DEL SUR'],
  pines: ['TORRE DEL PINAR  →', '↑  CALETA'],
  vines: ['BODEGA  →', '↑  COSTA ESTE'],
} as const
export const boards = { town: 'VILLA JUNCO', station: 'CAFÉ · GASOLINA', camp: 'CAMPING LOS PINOS', winery: 'BODEGA LOS VIÑEDOS', boats: 'LAGUNA DEL SUR', pass: 'ALTO DEL CÓNDOR · 62 m',
  port: 'PUERTO VIEJO', fish: 'MERCADO DE PESCADORES', fair: 'FERIA DEL LLANO', airfield: 'AERÓDROMO JUNCO', cinema: 'AUTOCINE ESTRELLA', balloons: 'CAMPO DE GLOBOS',
  observatory: 'OBSERVATORIO', mine: 'MINA VIEJA', giant: 'EL ABUELO · 1.200 años', dino: 'DON DINO', maze: 'LABERINTO VERDE', descent: 'DESCENSO DEL CÓNDOR',
  beach: 'PLAYA LARGA', condor: 'ALTO DEL CÓNDOR', pines: 'TORRE DEL PINAR', wreck: 'EL NAUFRAGIO',
}
// Signs that point at one place. The arrow is added by the side it lies on.
export const wayNames = {
  fair: 'FERIA', observatory: 'OBSERVATORIO', castle: 'CASTILLO', maze: 'LABERINTO', airfield: 'AERÓDROMO', cinema: 'AUTOCINE', treehouse: 'CASA DEL ÁRBOL',
  bandstand: 'QUIOSCO', breeze: 'JARDÍN DEL VIENTO', mine: 'MINA VIEJA', descent: 'DESCENSO', port: 'PUERTO VIEJO', giant: 'EL ABUELO', beach: 'PLAYA LARGA', balloons: 'GLOBOS',
} as const
