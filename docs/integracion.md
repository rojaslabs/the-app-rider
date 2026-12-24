# Integración prevista

Las firmas viven en src/core/contracts.ts y el bus síncrono en src/core/bus.ts. La escena jugable se ensambla en src/main.ts. La fase 1 implementa un pedido, sin transición al día 2. El coordinador inyecta un Bus compartido y las dependencias al construir los módulos.

## Fotograma

Origen en el centro del pueblo. Una unidad equivale a un metro. +X este, +Z sur, +Y arriba. Yaw cero mira al norte (−Z) y aumenta hacia el este en radianes. Velocidad en m/s, dt en segundos limitado a 0,05. El coordinador gestiona resize y añade World.root y Driver.model a la escena.

1. A combina teclado, mando y táctil en Input.sample. Throttle y steer van de −1 a 1, positivo para avanzar y girar a la derecha. Brake indica frenado.
2. Driver.step consulta Terrain. B devuelve altura en metros, superficie y posición permitida tras barrer un disco de radio en metros. La moto solo circula en street. La bici admite street, trail y offroad dentro del terreno firme y libre de obstáculos. Si blocked, A frena y emite collision con la posición al iniciar el contacto. A actualiza su modelo y devuelve Pose. La física integra en intervalos de hasta 1/120 s. Una pulsación breve en bici completa media vuelta de biela y sostener el control encadena pedaladas. En moto el acelerador aumenta gradualmente. DriveFeedback comunica al HUD y al audio el esfuerzo instantáneo de 0 a 1, el estado de frenado, la superficie y la pendiente longitudinal en metros de desnivel por metro horizontal. No se guarda entre sesiones.
3. El coordinador pasa Pose a Gameplay.updatePose y CameraRig.follow. La cámara sigue la cota del terreno y el repartidor apoya ambas ruedas en la misma malla mediante Terrain.height. createAlmanac lleva hora y clima, y skyAt los convierte en un Sky con sol, colores, nubes, lluvia y noche. El coordinador entrega el mismo Sky a World.setSky (luces, niebla, piso mojado y sombras centradas en el repartidor) y a paint de createVista (cielo, montañas y lago). El agua y las nubes se animan en segundos absolutos. El mapa de relieve se calcula al crear el HUD.

## Red vial y mundo exterior

`src/world/roads.ts` define la circunvalación, las avenidas y los senderos como curvas con perfil propio. `src/world/relief.ts` talla el terreno bajo ellas y `height` devuelve la calzada o el tablero del puente. El orden de `routes` es la prioridad en los cruces: la vía menor se acomoda a la mayor. `clearOfRoads(p, margen)` sirve para ubicar escenografía. `src/world/outland.ts` decide dónde va cada cosa y sus obstáculos, y `src/world/outskirts.ts` la dibuja.

`src/world/ringline.ts` contiene el trazado de la circunvalación. La tabla `corniche` de `src/world/landform.ts` fija la cota de la carretera, el alto del farallón y la distancia al segundo escalón en cada punto. `src/world/cliffs.ts` cubre de bloques cualquier ladera muy inclinada y dibuja el pretil, `src/world/parapet.ts` lo ubica. `src/world/pools.ts` traza el agua completa (`headwaters`, `pools`, `outlets`, `brooks`), `carve` de `src/world/relief.ts` cava los cauces con un nivel que nunca sube, `src/world/waterfalls.ts` dibuja el agua y `src/world/waterworks.ts` las vertientes, las alcantarillas, el puente de piedra y las rocas de la orilla. `nearWater(p, margen)` sirve para no plantar nada en el agua y `overpass(p)` marca el tablero del puente de piedra. Una vía con `deadEnd` termina en una puerta o un mirador en vez de otra vía. El coordinador entrega los cauces al mapa con `waters`. `waterAt(p, mojado)` de `src/world/water.ts` dice si hay arroyo, poza o charco en un punto, y `createSplash` lo usa para salpicaduras y ondas. Los charcos repiten en CPU el ruido de `climateUniforms`: si cambia uno, cambia el otro. `tooSteep(p)` marca lo que no se puede pedalear ni caminar, y Terrain.resolve se desliza a su pie.

`ahead` de Terrain es opcional: dice a qué distancia hay un borde largo (muro, pretil, cerco, orilla o límite del mapa) siguiendo la curva actual y cuánto girar para correr junto a él. Con eso `brace` de `src/vehicles/index.ts` derrapa antes de tocar, y `touch` resuelve el roce: se pierde la velocidad que iba contra el borde y el resto sigue a lo largo. Árboles, postes y autos no cuentan como bordes.

`src/world/growth.ts` reparte la vegetación: `patches` da manchas irregulares y `thicket` guarda distancia entre troncos. `src/world/flora.ts` da una forma propia a cada árbol según su altura y semilla.

`src/world/vista/mirror.ts` dibuja en baja resolución lo que refleja el lago. Solo aparece lo marcado con `reflected(objeto)`; cielo y cerros los calcula el sombreador del agua.

`movers` de `src/world/terrain.ts` es la lista de cuerpos circulares en movimiento. `createTraffic` agrega ahí sus autos y resolve los trata como obstáculos para ambos vehículos.

El arranque muestra primero el HUD y compila los sombreadores en paralelo (`compileAsync`); el bucle parte cuando terminan. Sin tarjeta gráfica (`software` en `src/main.ts`) se quitan suavizado de bordes, pasto, reflejos del lago, luces móviles y parte del tráfico y la lluvia. Las pruebas e2e corren en ese modo.

`climate` de `src/world/climate.ts` reúne los uniforms de lluvia, humedad, noche y tiempo que comparten los materiales.

## Cambios de contratos

- World pierde setDaylight. createWorld devuelve además setSky.
- Controls suma bell. DriveFeedback suma skid, bump y flow, todos opcionales.
- HUD acepta almanac y journal en sus datos y ofrece announce(nombre, nota) para los lugares descubiertos, que se guardan aparte bajo app-rider-lugares.

## Estado y eventos

C es dueño de Gameplay.state. D emite action desde controles y teléfono. El coordinador conecta action con dispatch. C valida interact por distancia al POI dentro de su radio, avanza de pickup a delivery y al entregar añade el pedido a completed, vuelve a idle y emite delivered, o dayEnd al tercero. NextDay solo avanza hasta el día 3.

C emite changed con la instantánea tras cada transición, sin emitir por cada movimiento. D renderiza cada changed y actualiza posición y distancia en cada fotograma. El coordinador pausa la conducción con HUD.paused. El coordinador desbloquea el audio de D con unlock desde el primer gesto y escucha collision, delivered y dayEnd. Guarda las bajas que devuelve on y ejecútalas en dispose.

C proporciona catálogos por ID estable. PickupId y destinationId referencian POI de B. Size cuenta plazas de carga. C valida referencias y guarda SaveV1 en localStorage bajo app-rider tras transiciones. Load devuelve null ante datos ausentes, inválidos o de versión desconocida.

## Pruebas aisladas

A puede simular B con terreno plano sin obstáculos. B puede probar resolve con puntos literales. C usa StoragePort en memoria y POI fijos. D recibe una instantánea fija y eventos de un Bus local.

```ts
const flat: Terrain = {
  height: () => 0,
  surface: () => 'street',
  resolve: (_, to) => ({ position: to, blocked: false }),
}
```
