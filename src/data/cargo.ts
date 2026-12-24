import type { CargoFeedback, CargoKind } from '../core/contracts'

// Loads to try out: what each one does, its figures and what to look for.
export const cargoList: readonly { id: CargoKind, name: string, about: string, values: string, test: string }[] = [
  { id: 'normal', name: 'Normal', about: 'No cambia nada.', values: 'Masa 90 · frenado 16 · tope en bajada 10', test: 'Es la referencia para comparar.' },
  { id: 'delicate', name: 'Delicada', about: 'Se ladea con curvas, frenazos y golpes, y se endereza sola.', values: 'Inclinación de 0 a 1 · se endereza en 3 s · en 1 se daña', test: 'Andando suave llega intacta; a fondo, no.' },
  { id: 'heavy', name: 'Pesada', about: 'Cuesta partir y subir, frena largo y baja más rápido.', values: 'Masa 130 · frenado 10 · tope en bajada 12', test: 'Se nota en los primeros 3 segundos y aun así sube todas las cuestas.' },
  { id: 'light', name: 'Liviana', about: 'Acelera antes, salta más y el viento la empuja.', values: 'Masa 80 · gravedad en el aire 60 % · empuje de hasta 0,5 m/s', test: 'El viento se corrige con toques, sin pelear con la bici.' },
  { id: 'alive', name: 'Viva', about: 'Se mueve sola y te desvía.', values: 'Un tirón de 1 s cada 6 a 10 s · el timbre (Q) la calma 5 s', test: 'Da risa, no rabia.' },
  { id: 'liquid', name: 'Líquida', about: 'Se mece con retraso y sigue empujando después de la curva.', values: 'Vaivén de 1,2 s · se apaga en unos 3 s', test: 'Zigzaguear seguido la descontrola; esperar entre curvas la calma.' },
  { id: 'wide', name: 'Ancha', about: 'Sobresale y choca con lo que está al lado.', values: '0,8 m por lado', test: 'Se ve claro si cabes antes de entrar.' },
  { id: 'tall', name: 'Alta', about: 'Sube el centro de peso y se ladea al andar lento.', values: 'Desequilibrio +60 % bajo 3 m/s · giro 15 % más abierto', test: 'Rápido va estable, lento exige corregir.' },
]
export const cargoTexts = {
  title: 'Carga', open: 'Elegir carga', help: 'En desarrollo, C elige cualquier carga.', try: 'Prueba', values: 'Valores', reset: 'Elegir de nuevo la deja como nueva.',
  states: {
    carried: '', intact: 'Intacta', leaning: 'Se ladea', risky: '¡Cuidado!', damaged: 'Dañada', still: 'Quieta', sloshing: 'Se mece', wild: '¡Descontrolada!',
    quiet: 'Tranquila', restless: 'Inquieta…', pulling: '¡Tira!', calm: 'Calmada', breeze: 'Brisa', gust: 'Ráfaga', fits: 'Cabes', tight: 'No cabes', wobbly: 'Se ladea', steady: 'Estable',
  } satisfies Record<CargoFeedback['state'], string>,
} as const
