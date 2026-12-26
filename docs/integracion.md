# Integración prevista

Las firmas viven en src/core/contracts.ts y el bus síncrono en src/core/bus.ts. La escena jugable se ensambla en src/main.ts. Los pedidos se definen en src/data/orders.ts y se abren en cadena. El coordinador inyecta un Bus compartido y las dependencias al construir los módulos.

## Fotograma

Origen en el centro del pueblo. Una unidad equivale a un metro. +X este, +Z sur, +Y arriba. Yaw cero mira al norte (−Z) y aumenta hacia el este en radianes. Velocidad en m/s, dt en segundos limitado a 0,05. El coordinador gestiona resize y añade World.root y Driver.model a la escena.

1. A combina teclado, mando y táctil en Input.sample. Throttle y steer van de −1 a 1, positivo para avanzar y girar a la derecha. Brake indica frenado.
2. Driver.step consulta Terrain. B devuelve altura en metros, superficie y posición permitida tras barrer un disco de radio en metros. La bici admite street, trail y offroad dentro del terreno firme y libre de obstáculos. Si blocked, A frena y emite collision con la posición al iniciar el contacto. A actualiza su modelo y devuelve Pose. La física integra en intervalos de hasta 1/120 s. Una pulsación breve completa media vuelta de biela y sostener el control encadena pedaladas. DriveFeedback comunica al HUD y al audio el esfuerzo instantáneo de 0 a 1, el estado de frenado, la superficie y la pendiente longitudinal en metros de desnivel por metro horizontal. No se guarda entre sesiones.
3. El coordinador pasa Pose a Gameplay.updatePose y CameraRig.follow. La cámara sigue la cota del terreno y el repartidor apoya ambas ruedas en la misma malla mediante Terrain.height. createAlmanac lleva hora y clima, y skyAt los convierte en un Sky con sol, colores, nubes, lluvia y noche. El coordinador entrega el mismo Sky a World.setSky (luces, niebla, piso mojado y sombras centradas en el repartidor) y a paint de createVista (cielo, montañas y lago). El agua y las nubes se animan en segundos absolutos. El relieve del mapa se pinta de a poco desde HUD.render y aparece cuando está listo.

## Red vial y mundo exterior

`src/world/roads.ts` define la circunvalación, las avenidas y los senderos como curvas con perfil propio. `src/world/relief.ts` talla el terreno bajo ellas y `height` devuelve la calzada o el tablero del puente. El orden de `routes` es la prioridad en los cruces: la vía menor se acomoda a la mayor. `clearOfRoads(p, margen)` sirve para ubicar escenografía. `src/world/outland.ts` decide dónde va cada cosa y sus obstáculos, y `src/world/outskirts.ts` la dibuja.

`src/world/ringline.ts` contiene el trazado de la circunvalación. La tabla `corniche` de `src/world/landform.ts` fija la cota de la carretera, el alto del farallón y la distancia al segundo escalón en cada punto. `src/world/cliffs.ts` cubre de bloques cualquier ladera muy inclinada y dibuja el pretil, `src/world/parapet.ts` lo ubica. `src/world/pools.ts` traza el agua completa (`headwaters`, `pools`, `outlets`, `brooks`), `carve` de `src/world/relief.ts` cava los cauces con un nivel que nunca sube, `src/world/waterfalls.ts` dibuja el agua y `src/world/waterworks.ts` las vertientes, las alcantarillas, el puente de piedra y las rocas de la orilla. `nearWater(p, margen)` sirve para no plantar nada en el agua y `overpass(p)` marca el tablero del puente de piedra. Una vía con `deadEnd` termina en una puerta o un mirador en vez de otra vía. El coordinador entrega los cauces al mapa con `brooks`. `waterAt(p, mojado)` de `src/world/water.ts` dice si hay arroyo, poza o charco en un punto, y `createSplash` lo usa para salpicaduras y ondas. Los charcos repiten en CPU el ruido de `climateUniforms`: si cambia uno, cambia el otro. `tooSteep(p)` marca lo que no se puede pedalear ni caminar, y Terrain.resolve se desliza a su pie.

`ahead` de Terrain es opcional: dice a qué distancia hay un borde largo (muro, pretil, cerco, orilla o límite del mapa) siguiendo la curva actual y cuánto girar para correr junto a él. Las personas son cuerpos de `movers` con `alive`; `ahead` las avisa con esa misma marca, y ante ellas la bici frena siempre, aunque sea un roce o vaya al paso. Con eso `brace` de `src/vehicles/index.ts` derrapa antes de tocar, y `touch` resuelve el roce: se pierde la velocidad que iba contra el borde y el resto sigue a lo largo. Árboles, postes y autos no cuentan como bordes.

Los autos estacionados y los que circulan también activan el aviso de frenado obligatorio de `ahead`. El cálculo usa el contorno del auto estacionado o la posición prevista de los círculos del vehículo en movimiento hasta 0,55 segundos después. Cada conductor reserva espacio para que la bici frene si viene de frente.

En equipos con GPU, `src/world/meadow.ts` añade pasto en un radio de 32 m centrado 6 m por delante del ciclista, con desvanecimiento lejano entre 20 y 31 m. Reutiliza celdas de 2 m y actualiza hasta 48 por cuadro. Las ruedas dejan marcas solo en contacto con el suelo. El shader inclina las hojas y las devuelve a su posición en 3,5 segundos. Al subir de 18 a 83 m de altura, la niebla acorta la vista lejana de forma gradual y mantiene despejado el primer plano.

### Isla Brisa

`src/data/island.ts` define el contorno y la pendiente suave de Playa Brisa al este que usan el relieve, la playa, los límites de circulación y el mapa. La vía `causeway` de `src/world/roads.ts` baja desde el puente hasta la costanera. Las calles de la isla se unen a esta y a las tres avenidas en `src/world/junctions.ts`. El plano de `src/world/islandPlan.ts` proporciona tanto las posiciones de los modelos de `src/world/islandCity.ts` como los obstáculos de `src/world/layout.ts`. `src/world/islandLife.ts` anima las partes vivas (manecillas y autómata de la Torre del Reloj, chorros, espuma, salpicaduras e iluminación de la Fuente de los Tilos, toldos y guirnaldas del Mercado de los Colores y banderas/fogata de Playa Brisa).

### El valle de 1 km²

`src/world/plot.ts` marca el cuadrado hecho a mano alrededor de la villa. Todo lo demás se divide en zonas de 64 m (`src/world/zones.ts`): cada una decide sola y siempre igual qué árboles y cuerpos tiene, la primera vez que alguien pregunta. `src/world/country.ts` da la altura con una tabla de una cota cada 100 m, más lomas, terrazas y la laguna. `beyond` mezcla el terreno antiguo con el nuevo.

`src/world/countryside.ts` dibuja las zonas en tres capas: completa a menos de 86 m, pasto y cultivos a menos de 58 m, y un boceto barato (`sketch.ts`) para el resto. Los bocetos y el terreno lejano van en dos `BatchedMesh` (`distance.ts`). Mientras una zona no está lista se ve su terreno base, así que nunca hay un hueco. El trabajo se reparte en generadores: `World.explore(punto, presupuesto)` avanza unos milisegundos por cuadro. Lo que se crea pasa por `dress` y lo que se bota por `dropped`, para reflejos y transparencias.

Para construir algo nuevo se agrega un `Site` en `src/world/stops/` (`port`, `plain`, `wild`, `south` o `first`): posición, espacio libre alrededor, cuerpos sólidos, `near` (completo) y `far` (boceto). Los letreros van en las listas `*Plates`, las luces nocturnas en `*Lights`, los accesos en `lanes` de `src/world/roads.ts`, el suelo pavimentado o de arena en `floors` de `src/world/country.ts` y los carteles de camino en `ways` de `src/world/outland.ts`, que calcula solo hacia qué lado apunta la flecha. Lo que se mueve está en `src/world/rides.ts` (rueda, carrusel, cúpula, molinetes, globo, avioneta y película). `src/world/maze.ts` genera el laberinto. El muelle es una vía más (`pier`): `ashore` deja avanzar sobre el agua mientras haya tablero. Los nombres de zona están en `src/data/regions.ts`. `src/world/chart.ts` entrega al mapa la altura y el color del terreno.

`src/world/block.ts` define la calle de la villa como un rectángulo de esquinas redondeadas (`townRoad`, `blockLine`); el mapa pintado, la vereda, el sombreador y la conducción miden desde ahí. `offAsphalt` dice cuánto falta para el asfalto y corta los senderos justo en su borde.

Para muebles sueltos se usa `resting(brush, x, z, giro)` de `src/world/palette.ts`, que los inclina con el terreno; `src/world/resting.test.ts` revisa que nada quede en el aire.

`src/world/junctions.ts` une las calles que se encuentran. `spotAt` da la distancia al borde de la forma completa, con esquinas redondeadas, y de ahí salen el dibujo (`junctionMesh` en `src/world/roadmesh.ts`), la altura de las esquinas (`cornerAt`) y el lugar libre para plantar (`clearGround`, que reemplaza a `clearOfRoads` fuera de `roads.ts`). Cada cruce son dos láminas: la vía principal y las que llegan. Las cintas de calle ceden ese tramo con `handedOver`. Una calle nueva en `highways` o `avenues` obtiene su cruce sin más pasos.

`src/world/litter.ts` reparte cosas sueltas alrededor del repartidor en cuadros de 4 m. `src/world/animals.ts` tiene las manadas (`herds`) y sus hábitos, `src/world/species.ts` los cuerpos, hechos de tubos con anillos a lo largo de lomo, cuello y patas, que el sombreador articula en cadera, rodilla y cuello, y `src/world/critters.ts` mariposas y luciérnagas.

`wade` de Terrain es opcional: profundidad del agua en metros en un punto. La bici la usa para frenar. `ashore` deja entrar en el lago hasta 0,42 m de profundidad (salvo junto al muelle, el embarcadero y el puente), y Laguna del Sur es poco profunda (~0,36 m) para poder cruzarla completa de orilla a orilla en bicicleta.

`src/world/puddles.ts` dibuja el entorno visto desde el agua cuando llueve y `wetGround` de `src/world/climate.ts` lo mezcla en charcos y asfalto. `src/world/gravel.ts` mueve las piedras sueltas cerca del repartidor; `update` devuelve cuántas se movieron, para el sonido.

`src/world/growth.ts` reparte la vegetación: `patches` da manchas irregulares y `thicket` guarda distancia entre troncos. `src/world/flora.ts` da una forma propia a cada árbol según su altura y semilla.

`src/world/vista/mirror.ts` dibuja en baja resolución lo que reflejan el lago, la laguna y los charcos, cada uno con su capa (`lakeLayer`, `pondLayer`, `puddleLayer`). Solo aparece lo marcado con `reflected(objeto, filtro, capa)`; cielo y cerros los calcula el sombreador del agua. Cada reflejo se redibuja un cuadro de cada tres.

`movers` de `src/world/terrain.ts` es la lista de cuerpos circulares en movimiento. `createTraffic(fijos, errantes)` agrega ahí sus autos y resolve los trata como obstáculos. Los fijos dan vueltas a la circunvalación; los errantes recorren las calles del valle y reaparecen lejos del repartidor cuando los deja atrás.

`src/world/fleet.ts` es la tabla de tipos de vehículo: medidas, círculos de choque, velocidades, colores, bocina, rutas permitidas, frecuencia y ayuda. El tráfico no conoce ningún tipo por su nombre. Agregar uno es una fila más y su carrocería en `src/world/bodywork.ts`, hecha con las herramientas de `carKit`; `src/world/fleet.test.ts` revisa que medidas, modelo y choques coincidan. El último parámetro de `createTraffic` dice cuántos especiales hay a la vez: cada vez que uno queda fuera de la vista sale otro tipo, elegido por `share`, y nunca dos iguales. Con una lista de tipos salen siempre esos, para las pruebas. `voice` es el sonido propio de un tipo, que va en `traffic.sounds`, y `engine` el tono de su motor. `pace.chase` y `pace.pass` son las velocidades con que alcanza y adelanta al repartidor; los que nunca lo alcanzan aparecen delante.

`src/world/dust.ts` levanta lo que las ruedas sacan del suelo: nubes de polvo y terrones en tierra, briznas y algún pétalo en el pasto, paja en los cultivos y barro o gotas con lluvia. La tabla `gives` dice cuánto suelta cada suelo por metro; los colores salen de `dustOf`. Lo usa `src/world/wake.ts`.

### Salto

`Controls` lleva `crouch` mientras se mantiene el botón y `hop` una sola vez al soltarlo; perder el foco o abrir un menú borra ambos. `src/vehicles/hop.ts` acumula la carga del salto y entrega la velocidad de despegue. La suspensión lleva cada rueda por el aire, primero la delantera, y avisa la altura (`air`) y la fuerza de la caída (`landed`). Con las ruedas en el aire no hay pedaleo, freno, pendiente ni agua, y el giro baja al 30 %. Los obstáculos y los portones cerrados siguen deteniendo la bici: `Terrain.resolve` no sabe de alturas. `src/main.ts` trata a la bici como detenida para huellas, polvo, piedras y charcos mientras `air` exista. Los valores están en `hopping`, y `Load.hop` dice cuánto salta cada carga.

### Remolque

`src/main.ts` une las dos partes, que no se conocen. Cada cuadro pide `traffic.anchor(foco, remolcado)`, que da la cola del vehículo con cuerda más cercano (posición, rumbo con la convención de Pose y velocidad), y la entrega con `driver.tow(ancla)` antes de `driver.step`. Como el tráfico se mueve después, el ancla llega con un cuadro de atraso y `src/vehicles/tow.ts` la adelanta por su cuenta dentro del paso. La cola (`Tail`) dice también cuánto mide la cuerda, a qué altura va amarrada y, si es una baranda, su medio ancho y a qué distancia se acomoda el repartidor; lo que falte toma los valores de `towing`. Mientras `feedback.towed` sea verdadero, `traffic.update` recibe la posición de la mano (objeto `grip` del modelo): con ella dibuja la cuerda, acelera y no reubica el vehículo. `traffic.hail(foco)` responde al timbre y `traffic.engine` y `traffic.tightened` alimentan el sonido.

Los valores para ajustar jugando están al inicio de `src/vehicles/tow.ts` (alcance, distancia, vaivén, resorte y cuándo se suelta), de `src/world/traffic.ts` (oído, aparición, adelantamiento) y en `tow` de cada fila de `fleet`.

Para tomar la cuerda hacen falta las dos ruedas en el suelo: con el botón apretado durante un salto, se agarra al caer. Remolcado no se puede saltar ni juntar impulso, y un golpe contra un portón suelta la mano.

El rebufo sigue el mismo camino, sin botón. Cada cuadro `src/main.ts` pide `traffic.shelter(foco)`, la cola de la caja más cercana con el rumbo de su estela, y la entrega con `driver.draft(cola)`. Todo el efecto vive en `src/vehicles/draft.ts`: entre 3 y 9 m detrás y a menos de 1 m del centro baja la resistencia del aire y la velocidad máxima sube a 12 m/s, con medio segundo para entrar y otro para salir. Quien sigue pedaleando se acomoda a unos 4,4 m de la caja en vez de chocarla. El tráfico solo pone la caja y, con `draft` en la fila del vehículo, la velocidad a la que baja mientras lleva a alguien detrás. En el rebufo se puede saltar.

Un vehículo de más de 6 m mira antes de cruzar un empalme: si en ese rato va a pasar alguien, lo espera.

Los paraderos están en `halts` de `src/world/stops/bus.ts`, uno por sentido en cada lugar. Un vehículo con `stops` en su fila se arrima a la orilla, para allí esos segundos y sigue; los demás esperan detrás sin impacientarse. Cada vehículo pone los dos ejes sobre su pista, así que uno largo corta la curva por el medio en vez de barrer la pista contraria. Aun así el bus solo entra a `circuit`: en los empalmes de las otras calles sus esquinas pasan al otro lado.

### Atajos con portón

`src/data/shortcuts.ts` describe cada atajo: id, nombre, nota, trazado y posición del portón. `roads.ts` agrega los trazados al final de `lanes`, con el id como nombre de la vía. `src/world/gateways.ts` calcula el rumbo y el ancho del portón, y dónde van los postes, que sí son cuerpos fijos de `layout.ts`.

Los portones cerrados están en `closed` de `src/world/terrain.ts`, una lista que cambia durante la partida. Solo `resolve` la consulta: `ahead` no sabe de ellos, así que la bici no frena antes del golpe. `createGates` (`src/world/shortcuts.ts`) la llena al crearse y saca cada portón al romperse. También dibuja las tablas, las astillas y el letrero.

Las reglas del golpe están en `src/gameplay/shortcuts.ts`. Cada cuadro, antes de `driver.step`, `meet` mira si la rueda que va adelante llegará a un portón. Con 5 m/s o más, main.ts llama a `driver.knock(.9)`, `shortcuts.unlock(id)` y `gates.smash`; más lento, a `driver.knock` con un valor negativo y `gates.shake`. `slowed` da el ritmo de la cámara lenta. Los valores para ajustar jugando están en `breaking`. Los abiertos se guardan aparte bajo `app-rider-atajos`.

En campo abierto se puede pedalear por todas partes, así que cada portón trae su barrera: `barrier` en `src/data/shortcuts.ts` dice de qué es (`wall`, `rocks` o `logs`) y por dónde va a cada lado. `src/world/barriers.ts` la reparte en trozos de 6 m que son `Site` como cualquier otro. Debe terminar a 60 m o más del portón, o junto a una calle; las pruebas revisan que nada la cruce. `views` despeja de árboles el tramo entre la carretera y el portón, para que se vea.

La carta de Taller Junco llega una sola vez, a los 50 s de pedaleo, mientras quede algún portón cerrado (`shortcuts.letter` y `shortcuts.ask`). No es un pedido.

Quien pruebe la conducción sin `createGates` tiene todos los atajos abiertos.

### Sonido de los pisos

`Surface` decide el agarre y la resistencia. Lo que se oye va aparte: `Terrain.floor(punto)` devuelve un `Footing` con el piso, el cultivo si hay uno y la profundidad del agua. `src/world/floors.ts` lo calcula con lo que ya existe (`waterAt`, `overpass`, el tramo del puente en `ring`, `groundAt`, `fieldsNear`, `pebbles`, los árboles y `woodland`). El conductor pregunta por cada rueda y lo entrega en `DriveFeedback.floor`; nada de la conducción lo lee.

`src/audio/floors.ts` describe cada piso con datos: rodado, juntas cada tantos metros, golpes sueltos, curva, derrape, frenado y efecto del agua. `level` es su volumen general. Para agregar uno se suma una fila allí, su nombre en `Floor` y en `src/data/sound.ts`, y el lugar donde aparece en `src/world/floors.ts`; el sintetizador no se toca. Mojado no es un piso: `audio.update` recibe la humedad de 0 a 1, que suma un siseo (`hiss`) y apaga polvo y hojas (`hush`).

`src/audio/ground.ts` lleva una pista por rueda y cruza de un piso a otro en 100 ms. Las juntas y los golpes sueltos avanzan con `DriveFeedback.travelled`, en metros, así que suenan igual a cualquier cantidad de cuadros. `src/audio/pool.ts` admite 24 sonidos cortos a la vez y descarta los más débiles. `src/audio/synth.ts` reúne todo sobre cualquier `BaseAudioContext`, con grupos de efectos, ambiente y música, todos estéreo, y un limitador final.

Cada junta o tabla suena dos veces: `createSteps` guarda las que ya cruzó la rueda delantera y las repite, más graves y suaves, 1,18 m después. `ground.land` y `ground.bump` dan la caída y el bache según el piso.

`src/audio/bike.ts` hace sonar la bicicleta: cadena, piñón libre (por metros rodados), crujido del marco en subidas de más de 4,5 %, roce de los frenos, chillido corto solo con llantas mojadas y a más de 4,5 m/s, y viento, que en una curva pasa al oído de afuera. Los volúmenes están en `bikeMix` (`src/audio/mix.ts`). `src/audio/loads.ts` tiene una fila por tipo de carga: qué se oye con un golpe (`jolt`) y qué se acomoda sola cada tantos metros (`idle`). La carga llega en `DriveFeedback.load`, ausente con la parrilla vacía.

Para comparar volúmenes, `render` de `src/audio/lab.ts` acepta `alone: 'ground' | 'bike' | 'weather' | 'places' | 'music'`. Júzgalos en dBA, como oye el oído: el rodado en tierra a 5 m/s da −41,5 dBA y ningún sonido continuo debe pasar de ahí.

Lo que suena desde un lugar no se toca con `cue`. Quien lo dibuja entrega cada cuadro una lista de `Sounding` (id, sonido, posición y nivel): `traffic.sounds`, `changes.sounds`, `soundscape.sounds`. main.ts las junta en `audio.surround(oído, fuentes)` y `src/audio/places.ts` pone cada una a su lado, la atenúa y la opaca con la distancia. Lo que falta en la lista se apaga solo. Cada `sound` es una fila de `src/audio/performers.ts`, con los metros hasta donde suena entero y hasta donde se oye. Las melodías son datos (`Tune`, en `src/audio/tune.ts`) y siguen el reloj del audio.

`src/world/soundscape.ts` arma el ambiente con lo que ya existe en el mundo y no sabe cómo suena: orilla del lago y de la laguna, arroyos y caídas de `pools.ts` y `water.ts`, árboles agrupados en cuadros de 24 m, aves posadas en el más alto, grillos, ranas, molino, ermita, feria, puerto, corral y los autos de `traffic.cars`. Lo quieto se revisa cinco veces por segundo; los autos, en cada cuadro, con su `pitch`, que sube al acercarse y baja al alejarse. También entrega `air`: cuánto llueve y si cae sobre copas, madera o agua. Para sumar un lugar basta una fuente allí y una fila en `performers.ts`.

La lluvia (`src/audio/rain.ts`) son cuatro capas continuas que `rainMix` mezcla según `air`. Con `audio.ambience()` sin datos el ambiente se duerme en cerca de un segundo; así se hace en pausa. Las voces cortas del ambiente son invitadas en `pool.ts`: usan 10 de las 24 como mucho y ceden siempre ante la bicicleta y los efectos.

`src/audio/volumes.ts` guarda los volúmenes de efectos, de ambiente y de música bajo `app-rider-volumen`. En 70 % el sonido es el de las mediciones; al máximo sube 6 dB. Silenciar manda sobre todos.

La música vive en `src/audio/music/`. En cada cuadro, `main.ts` entrega a `audio.score` la hora, la oscuridad, la lluvia, la velocidad, las entregas, la distancia a la fiesta, la altura y si el piso es bosque. `director.ts` elige el momento y `album.ts` reproduce una pista de `public/music/` por vez. El volumen responde al pedaleo. El folk acompaña el día, el lo-fi suena desde el atardecer y la orquesta acompaña la exploración y los festejos. La lluvia tiene prioridad.

| Canción | Momento |
| --- | --- |
| `return` | 6 a 11 h |
| `bossa` | 11 a 17 h |
| `dusk` | 17 a 20:30 h |
| `lamps` | 20:30 a 6 h |
| `rain` | con lluvia, a cualquier hora |
| `waltz` | bosque, altura sobre 45 m, a menos de 220 m de la feria o del quiosco y después de una entrega |

Cada canción dura cerca de dos minutos y deja entre 35 y 75 segundos de silencio. Si cambia el momento, la siguiente puede llegar antes. La música cede el espacio al carrusel, al trío y al camión de helados. Con el menú abierto baja a la mitad. Para evitar repeticiones consecutivas, previsualizar el volumen, trabajar en el laboratorio o cubrir un error de reproducción, se usan los arreglos de `songs.ts`, con los instrumentos de `band.ts` y el secuenciador de `player.ts`.

Con `npm run dev`, la tecla O abre un panel para oír cada piso a 2, 5 y 10 m/s, seco y mojado, y guardarlo como WAV. `render` de `src/audio/lab.ts` hace lo mismo con un `OfflineAudioContext` y lo usan las pruebas de `tests/e2e/sound.spec.ts`. El panel no llega al juego compilado.

El arranque muestra primero el HUD y compila los sombreadores en paralelo (`compileAsync`); el bucle parte cuando terminan. Sin tarjeta gráfica (`software` en `src/main.ts`) se quitan suavizado de bordes, pasto, reflejos del lago, luces móviles y parte del tráfico y la lluvia. Las pruebas e2e corren en ese modo.

Para sostener 60 cuadros, `createSteady` (`src/core/steady.ts`) mide los cuadros y baja o sube los píxeles del dibujo sin cambiar el lienzo: el juego ocupa una esquina y la página la estira. Las luces de noche no existen de día, y sus sombreadores se compilan aparte. La bicicleta y el repartidor son una sola malla (`src/vehicles/weld.ts`). Lo que se dibuja con piezas repetidas y cantidad variable usa `createSlots` (`src/world/slots.ts`), y el ruido del suelo mojado sale de una textura (`dotAt` en `src/world/climate.ts` da los mismos valores en TypeScript).

`climate` de `src/world/climate.ts` reúne los uniforms de lluvia, humedad, noche y tiempo que comparten los materiales.

## Cambios de contratos

- World pierde setDaylight. createWorld devuelve además setSky.
- Controls suma bell. DriveFeedback suma skid, bump y flow, todos opcionales.
- World.setSky recibe el foco y la humedad. createWorld devuelve además explore(punto, presupuesto) y acepta light, dress y dropped.
- El HUD recibe land, brooks, ponds y regions en vez de terrain y waters.
- La bicicleta es el único vehículo: desaparecen Vehicle, GameState.vehicle, la acción vehicle, Controls.run y dismount, DriveFeedback.foot, Driver.onFoot y el último parámetro de Terrain.resolve, Terrain.ahead y CameraRig.follow. createDriver recibe pose y bus. Las partidas guardadas con moto se abren igual.
- Terrain suma wade, opcional.
- Controls suma grab, verdadero mientras se mantiene el botón. DriveFeedback suma towed: verdadero al ir remolcado, falso cuando hay una cuerda al alcance y ausente en otro caso. Driver suma tow(ancla?).
- DriveFeedback suma cargo y Driver suma carry(tipo). Con la carga normal no se informa nada.
- Las formas compartidas (`sketch`, `clay`, `hen`) viven en `src/core/shapes` para que src/vehicles no dependa de src/world.
- El audio suma las señales gravel, bleat, moo, cluck, quack, bark, meow, crack, creak, slosh, coo, toot y rope, y engine(cercanía, velocidad, esfuerzo, tono?) para un motor próximo.
- Desaparecen los días: Day, Order.day, title y size, GameState.day, la acción nextDay y el evento dayEnd.
- Order pasa a tener id, chain, requires, person, message, cargo, pickupId, destinationId, reactions (perfect y rough), change y after, estos dos opcionales. Outcome es 'perfect' o 'rough'.
- GameState suma results, con el resultado de cada pedido completado. El evento delivered lleva el pedido y su resultado. SaveV1 pasa a SaveV2.
- createGameplay recibe además una función que dice cómo está la carga al entregarla. Las reglas compartidas entre el juego y el HUD, isOpen y standing, viven en src/core/orders.ts.
- Driver.carry acepta no recibir nada, que deja la parrilla vacía, y Driver suma unload(), una copia de lo que lleva para quien lo recibe.
- CameraRig suma stage(toma?): la cámara va con suavidad a mirar desde otro lugar y, sin toma, vuelve tras el repartidor.
- HUD ofrece message(nombre, texto) para un mensaje recién llegado y scene(activa, palabras?) para la escena de entrega.
- Driver suma light(nivel), de 0 a 1 según lo oscuro que esté: enciende la luz trasera. createLighting.update recibe dónde está y si frena, para alumbrar el piso.
- createLighting suma add(faroles) para los que aparecen durante la partida.
- Driver suma knock(parte): algo del camino cede o devuelve la bici antes del próximo paso. Recibe qué parte de la velocidad queda, negativa si rebota. Es un golpe leve para la carga y nunca bota al repartidor.
- El HUD acepta shortcuts (vías que el mapa dibuja solo cuando están abiertas) y ofrece hint(texto), un consejo breve. announce recibe un tercer dato opcional, el título chico.
- El audio suma las señales smash y groan, para la madera que se rompe y la que resiste.
- Aparecen Floor, Crop y Footing. Terrain suma floor, opcional. DriveFeedback suma floor (rueda delantera y trasera), travelled (metros recorridos, también hacia atrás) y corner (0 a 1), presentes solo si el terreno informa el piso. `audio.update` recibe la humedad como tercer parámetro, opcional.
- Aparecen Sounding y Ear. El audio suma surround(oído, fuentes), y createTraffic y createChanges ofrecen sounds.
- DriveFeedback suma load, el tipo de carga de la parrilla solo para el sonido, presente si el terreno informa el piso.
- Sounding suma pitch, opcional: 1 si nada se mueve.
- `audio.ambience` recibe `{ rain, trees?, wood?, water? }`, o nada para dormir el ambiente; los grillos y las caídas de agua ahora son fuentes con lugar. `audio.cue` acepta un punto como tercer dato y entonces suena desde allí. El audio suma volumes (now, set y sample) y el HUD lo recibe en sus datos.
- createAnimals.update devuelve la voz con su lugar (sound, x, z). createWaterfalls pierde near. Aparece createSoundscape(tráfico, animales).
- HUD.cargo.carry es opcional: solo existe en modo desarrollo y es lo que habilita la tecla C.
- HUD acepta almanac y journal en sus datos y ofrece announce(nombre, nota) para los lugares descubiertos, que se guardan aparte bajo app-rider-lugares.

- Aparece Tail, una Pose con las medidas de la cuerda o la baranda, todas opcionales. Driver.tow la recibe en vez de la posición sola.
- Driver suma draft(cola?) y DriveFeedback suma draft (0 a 1), presente solo al abrigo del viento detrás de un vehículo grande.
- Controls suma crouch y hop. DriveFeedback suma crouch (0 a 1), air (metros bajo la rueda más baja, solo durante un salto) y landed (0 a 1, en el cuadro de la caída), todos opcionales.
- Mission en fase delivery suma `rough`, opcional: verdadero desde que se rompe lo que se lleva. Gameplay.updatePose recibe además cómo va la carga y lo guarda en el momento, para que una torta rota siga rota al recargar. Driver.carry acepta un segundo dato: si ya venía rota y su aspecto. La versión guardada sigue siendo la 2.
- Order suma `look`, opcional: cómo se ve la carga cuando no es la habitual de su tipo (LoadLook, hoy solo 'lanterns'). No cambia cómo se anda con ella.
- createLighting.add acepta en cada farol `power` y `aside`, opcionales.
- createChanges recibe en update la hora y quién está atendiendo una entrega, y ofrece later(cambio, hora): si lo mejor de ese cambio no se ve a esa hora. createEncounter recibe la hora en update.

## Estado y eventos

C es dueño de Gameplay.state. D emite action desde controles y teléfono. El coordinador conecta action con dispatch. C valida interact por distancia al POI dentro de su radio, avanza de pickup a delivery y al entregar, solo con la bici detenida, añade el pedido a completed y su resultado a results, vuelve a idle y emite delivered. Accept solo vale para un pedido abierto y sin otro en curso. Tocar el timbre detenido también emite interact.

Un pedido se abre cuando todos los de requires están completados. Para agregar una cadena basta con sumar sus pedidos a src/data/orders.ts y sus personas a src/data/people.ts.

C emite changed con la instantánea tras cada transición, sin emitir por cada movimiento. D renderiza cada changed y actualiza posición y distancia en cada fotograma. El coordinador pausa la conducción con HUD.paused. El coordinador desbloquea el audio de D con unlock desde el primer gesto y escucha collision y delivered. Guarda las bajas que devuelve on y ejecútalas en dispose.

C proporciona catálogos por ID estable. PickupId y destinationId referencian POI de B. C valida referencias y guarda SaveV2 en localStorage bajo app-rider tras transiciones. Load migra la versión 1 y devuelve null ante datos ausentes, inválidos o de versión desconocida: la partida empieza de nuevo.

### Cambios del valle y escena de entrega

`src/world/changes.ts` recibe los pedidos completados con show(completados, recién) y calcula qué cambios se ven; nunca se guardan aparte. Cada cambio declara su lugar, desde dónde mirarlo y cómo se dibuja. Se construye la primera vez que el repartidor se acerca y se oculta al alejarse. Con `recién` se ve ocurrir; sin él aparece ya hecho, como al cargar la partida. Para un cambio nuevo basta agregar su dibujo con el mismo id que `change` en el pedido. Un pedido cuyo cambio aún no tiene dibujo se completa igual. Con `always` parte del dibujo existe antes del pedido, con edad negativa, como los instrumentos que esperan en el quiosco.

`src/world/folk.ts` modela personas con un esqueleto de 13 huesos, una sola malla y una lámina pintada propia para la ropa; `src/world/looks.ts` describe a cada una (rostro, peinado, ropa y forma de pararse). El cuerpo se arma en `src/core/people/` con `loft` (`src/core/shapes/loft.ts`), al alcance de todas las áreas: `figure` tiene los huesos (`model(look)` devuelve la geometría y la lámina, `assemble` la malla lista para mover); `head` tiene la cabeza de todos, `hair` peinados y barbas, `wear` sombreros y anteojos, `body` tronco y extremidades, `dress` la ropa. Agregar a alguien es agregar un `Look`. `src/world/encounter.ts` decide dónde espera la persona del pedido y dirige la escena: expect(persona, lugar), begin(carga, repartidor, cámara, proporción, vista), update y finish. main.ts pausa la conducción mientras dura y ejecuta de una vez lo que falte si se salta. Quien tiene un recado en `errands` va después a su lugar: Nilo deja la torta en la mesa y sube a tocar.

### Cabezas

Repartidor y vecinos comparten una cabeza cortada en planos grandes, `src/core/people/head.ts`: `at` guarda las esquinas de la mitad, en centímetros y con nombre; `planes` dice cuáles forman cada plano, y `dim` dónde llega menos luz. Los ojos son iguales para todos. `Face` cambia proporciones (`jaw`, `nose`, `long`…) y suma labios, pestañas, pecas o arrugas; con `lips` o `lashes` las cejas y la mandíbula parten más finas. `figure.ts` ajusta la escala para que la cabeza mida lo mismo, sea cual sea la estatura: `heads` da la de adultos y la de niños.

`dressHair` parte siempre del pelo corto de la base, mueve sus esquinas y agrega piezas: rizos, moño, trenza, melena. Un sombrero aprieta lo que queda sobre su borde. `facets.ts` tiene las herramientas: `plane` da a cada plano una sola normal, así que se ve plano aunque sus esquinas no lo estén; `sheet`, `gem`, `tube` y `hoops` arman láminas, bolas, mechones y copas. Para un peinado o sombrero nuevo basta un caso en `dressHair` o `drawHat`; las pruebas revisan cada combinación.

### Quiosco

`src/world/gathering.ts` reúne gente en un lugar según la hora. Cada `Guest` trae su aspecto, el camino que recorre, lo que hace al llegar y a qué hora viene y se va, contada desde el mediodía. Dónde está cada uno sale solo de la hora, así que nada se guarda y el reloj puede saltar. Las personas se crean en un único lugar (`make`), de a una, antes de que hagan falta y en el worker de `tailor.ts` cuando lo hay. Nadie se aparta de la bicicleta: quien viene caminando la espera mientras pasa y rodea la que está detenida, y quien ya llegó se queda en su sitio y es el repartidor quien frena. `src/world/play.ts` tiene los gestos que siguen un compás, con las manos llevadas al instrumento, y `src/world/instruments.ts` los instrumentos. El trío (`src/world/concert.ts`) y su sonido (`src/audio/trio.ts`) leen la misma partitura, `src/data/trio.ts`, con el reloj de la página: `strikeUp` marca el momento en que empiezan.

`src/world/lampway.ts` pone los faroles del camino y `src/world/audience.ts` a quienes van a escuchar. Las cuatro luces reales de siempre alcanzan para todos: cada farol puede declarar `power`, qué parte de la luz usual da, y `aside`, cuántos metros más lejos cuenta al repartirlas, para que el escenario no se quede sin la suya. El resto del camino se aclara con manchas de luz dibujadas sobre el pasto.

### Repartidor

`src/vehicles/courier.ts` lo modela con las mismas piezas de `src/core/people/` y su propia ropa; se arma una vez y se reutiliza. Su cabeza es la misma de todos. `loft` acepta `flat` (cuánto se aplanan las normales, de 0 a 1), `dense` (anillos extra donde la ropa se pliega), `fold` (pliegues) y `facing` (láminas abiertas). `src/vehicles/rider.ts` lo sienta en la bici: resuelve brazos y piernas hasta el manubrio y los pedales, y `tread` de la postura dice cuánto trabaja cada tobillo: 1 al pedalear, 0 con el pie en el suelo. Los huesos 11 y 12 son los pies, derecho e izquierdo.

### Vecinos

`src/world/neighbours.ts` ubica a los 24 vecinos de `looks.ts`: `spots` dice dónde está cada uno, hacia dónde mira, por dónde pasea, a qué paso y en qué horario. Saludan al pasar cerca o al oír el timbre, miran a quien se detiene junto a ellos, y nadie se aparta: quien pasea se detiene si viene una bicicleta y es el repartidor quien frena. Modelar a alguien toma de 50 a 100 ms, así que `src/world/tailor.ts` lo encarga a un worker cuando el repartidor está a 150 m; se dibujan a menos de 78 m, se olvidan a más de 300 m y nadie aparece ni desaparece a menos de 45 m. Sin tarjeta gráfica no hay vecinos. Para sumar a alguien basta un `Look` y su línea en `spots`.

## Pruebas aisladas

A puede simular B con terreno plano sin obstáculos. B puede probar resolve con puntos literales. C usa StoragePort en memoria y POI fijos. D recibe una instantánea fija y eventos de un Bus local.

```ts
const flat: Terrain = {
  height: () => 0,
  surface: () => 'street',
  resolve: (_, to) => ({ position: to, blocked: false }),
}
```
