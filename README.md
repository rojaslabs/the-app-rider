# App Rider · Villa Junco

Prototipo de la fase 1. Hay un pedido en la mañana del día 1. Lleva dos pancitos de anís al embarcadero.

## Jugar

1. Abre el teléfono con **P**. Elige bici o moto y acepta el pedido.
2. Sigue recto hasta el círculo frente a Panadería Miga. Frena con **Espacio** y recoge con **E**.
3. Sigue la calle hasta el lago y gira a la derecha. La bici también puede tomar el sendero diagonal desde la panadería.
4. Pulsa **E** en el círculo del embarcadero para entregar.
5. Para probar la otra ruta o el otro vehículo, abre el teléfono y elige **Volver a jugar desde el inicio**. Esto reemplaza el guardado del prototipo.

## Explorar la pradera

Desde la salida pedalea recto hasta la cima. Al bajar verás la panadería a la izquierda. Frente al toldo hay un paso entre los cercos de la derecha. Gira allí en bici y cruza el pasto hasta los árboles. Puedes volver a la calle por el mismo paso o desviarte al sendero de grava.

La flecha junto al tipo de suelo indica si subes o bajas. El porcentaje mide la pendiente en la dirección en que miras. Suelta el acelerador o deja de pedalear en la bajada para sentir la gravedad. Al detenerte puedes descansar en la cuesta sin que el vehículo retroceda.

## La circunvalación y el valle

Una carretera de 580 m rodea la villa y cruza el lago por un puente colgante. Tres avenidas la unen con el pueblo por el oeste, el este y el sur, y varios senderos de grava se desvían a los lugares interesantes. Hay once por descubrir: cascada, puente, faro, mirador, camping, pista de saltos, granja, molino, café de la ruta, arco de piedra y campo de lavanda. Los visitados quedan marcados en el mapa y se recuerdan en el navegador.

Al suroeste la carretera sube 18 m por una cornisa, con farallones y dos cascadas a un lado y un pretil sobre el valle al otro. Desde el tramo oeste, un sendero en zigzag trepa hasta el mirador, a 28 m de altura. Las paredes de roca no se pueden escalar.

El agua hace todo su recorrido a la vista: brota en lo alto del farallón, cae por dos saltos hasta una poza junto a la carretera, pasa por debajo en una alcantarilla y sigue por el valle. Los dos arroyos se juntan al oeste del pueblo, cruzan bajo la avenida por un puente de piedra y llegan al lago. El mapa los muestra. Pozas y arroyos se pueden atravesar: las ruedas salpican, dejan ondas y salen goteando. Con lluvia pasa lo mismo en los charcos.

Por la circunvalación pasan autos. Van por la derecha, frenan detrás de ti y tocan la bocina si esperan mucho.

El día dura unos 14 minutos, con amanecer, atardecer y noche. El clima cambia solo entre sol, nubes y lluvia. La lluvia moja las calles y levanta agua tras las ruedas, pero no cambia el agarre. En el **menú** (Esc) puedes fijar la hora y el clima o devolverlos a automático.

## Equilibrio en bicicleta

Al detenerte sigues montado y apoyas un pie. Para retroceder te empujas con él, despacio. A baja velocidad, en terreno irregular o tras un choque, da toques cortos con A/D o las flechas hacia el lado contrario de la inclinación para estabilizar la bici. Al ganar velocidad recuperas estabilidad.

La bici se inclina para girar y las curvas se abren con la velocidad. Frena antes de una esquina cerrada. La horquilla absorbe bordillos y baches y se hunde al frenar. Si das cada pedalada justo al terminar la anterior, tomas ritmo y avanzas más rápido. Con buen ritmo o cuesta arriba el repartidor pedalea de pie, y en bajadas rápidas se agacha.

Frena mientras giras para derrapar y salir apuntando a otro lado. Si vas directo a un muro, un pretil o la orilla, el repartidor derrapa y se detiene justo antes; si giras a tiempo, sigues de largo. Al rozar un borde pierdes solo la velocidad que iba contra él. Las ruedas levantan hojas y polvo, apartan el pasto y dejan huella. Los setos se agitan al pasar, los árboles botan hojas si los chocas, y los conos, cajas y pelotas salen volando. Toca el timbre con **Q** (LB en mando, ♪ en pantalla) para espantar a las palomas.

## A pie desde la moto

Pulsa **F** casi detenido para bajarte. Camina con W/S y gira con A/D. Mantén **Shift** para correr. El vehículo queda estacionado; acércate y pulsa **F** para volver a subir. En mando usa X y RB; en pantalla táctil, ⇅ y ».

## Conducción

- **Bici**. Toca W o ↑ para dar una pedalada. Mantén pulsado para seguir pedaleando. Al soltar, el ciclista termina la pedalada y las ruedas siguen girando. La grava y el pasto ofrecen más resistencia y menos agarre que la calle.
- **Moto**. Mantén W o ↑ para acelerar progresivamente. Con un mando puedes dosificar el acelerador con RT.
- **Ambos vehículos**. Suelta para rodar por inercia, usa A/D o ←/→ para girar y Espacio para frenar. S o ↓ permite retroceder. La tarjeta indica el tipo de suelo, la pendiente y la velocidad en km/h.

Puedes girar en el sitio. Esc abre o cierra el menú y el mapa se amplía al pulsarlo. La partida se guarda en el navegador en cada cambio de etapa. Vuelve a la misma dirección para retomarla. La moto circula solo por calles. Si la eliges desde el sendero o la pradera, aparecerá en la calle más cercana.

En pantallas táctiles usa los controles de abajo y toca los botones de la interfaz. En un mando estándar usa el stick izquierdo, Y para el teléfono, la cruceta para navegar, A para seleccionar o interactuar, B para volver y Start para el menú.

## Desarrollo local

Probado con Node 24 y npm 11. Desde la raíz del proyecto ejecuta estos comandos.

```sh
npm ci
npx playwright install chromium --only-shell
npm run dev
```

Abre la dirección indicada por Vite. El navegador necesita WebGL 2.

## Comprobaciones y distribución

```sh
npm run build
npm run lint
npm test
npm run test:e2e -- --workers=1
npx vite preview --host 127.0.0.1 --port 5173
```

El build estático queda en `dist/`. Playwright arranca Vite en el puerto 5179 y guarda capturas de los recorridos en `test-results/`. Las pruebas de navegador incluyen la entrega con ambos vehículos, persistencia, repetición, pantalla táctil y mando simulado.

Consulta el [diseño](docs/GDD.md), los [contratos](docs/integracion.md), las [convenciones](AGENTS.md) y los [créditos](CREDITS.md).
