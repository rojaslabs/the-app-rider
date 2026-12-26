# Créditos de App Rider

## Recursos originales

Autoría del equipo de App Rider. Derechos reservados por sus autores. Los archivos fuente son parte del repositorio.

| Recurso | Fuente |
| --- | --- |
| Pasto cercano, sombreado de hojas y huella temporal de las ruedas | `src/world/meadow.ts` |
| Araucarias, álamos, abetos, lupinos, hojas de otoño y techumbres de Villa Junco | `src/world/landscape.ts`, `src/world/palette.ts`, `src/world/village.ts` |
| Texturas de árboles y áridos de la versión anterior, fuera del juego compilado | `src/world/textures/` |
| Letreros esmaltados, materiales de fachadas y gaviotas animadas | `src/data/shops.ts`, `src/world/shops.ts`, `src/world/materials.ts`, `src/world/gulls.ts` |
| Villa Junco, fachadas, veredas, postes, faroles, autos, árboles, muelle, colinas, texturas de pasto y grava | `src/world/` |
| Perfiles de montañas, nieve, bosque lejano, nubes, lago y reflejos animados. La técnica de reflejo plano, ondas cruzadas y Fresnel sigue el ejemplo [webgpu_ocean](https://threejs.org/examples/#webgpu_ocean) de three.js (MIT), con código propio | `src/world/vista/` |
| Modelo articulado de baja poligonización, mochila, bicicleta y pedaleo | `src/vehicles/model.ts`, `src/vehicles/rider.ts`, `src/vehicles/courier.ts`, `src/core/people/facets.ts` |
| Circunvalación, puente colgante, señalética, faro, granja, molino, camping, café, arco, cultivos y bosques | `src/world/roads.ts`, `src/world/roadmesh.ts`, `src/world/bridge.ts`, `src/world/outskirts.ts`, `src/world/signs.ts`, `src/data/signs.ts` |
| Isla Brisa, ramal del puente, fachadas, mercado, fuente, torre del reloj y vecinos | `src/data/island.ts`, `src/world/bridge.ts`, `src/world/islandCity.ts`, `src/world/islandPlan.ts`, `src/world/looks.ts` |
| Farallones, pretil, cascadas, arroyos, alcantarillas, puente de piedra y salpicaduras | `src/world/landform.ts`, `src/world/cliffs.ts`, `src/world/parapet.ts`, `src/world/waterfalls.ts`, `src/world/water.ts`, `src/world/waterworks.ts`, `src/world/splash.ts` |
| Cielo, hora, clima, lluvia, luces nocturnas, tráfico, globos, turbinas y fogata | `src/world/sky.ts`, `src/world/climate.ts`, `src/world/rainfall.ts`, `src/world/lighting.ts`, `src/world/traffic.ts`, `src/world/attractions.ts` |
| Valle de 1 km², laguna, bodega, ermita, torre, caleta, colmenar, círculo de piedra y paso de montaña | `src/world/country.ts`, `src/world/zones.ts`, `src/world/countryside.ts`, `src/world/stops/first.ts`, `src/world/undergrowth.ts` |
| Puerto Viejo, muelle, feria, autocine y su película, aeródromo, globos, invernadero, observatorio, castillo, mina, árbol gigante, casa del árbol, naufragio, playa, dinosaurio, laberinto, molinetes y quiosco | `src/world/stops/`, `src/world/port.ts`, `src/world/rides.ts`, `src/world/maze.ts` |
| Animales, mariposas, luciérnagas, hojas, piñas, hongos, flores y conchas | `src/world/animals.ts`, `src/world/species.ts`, `src/world/critters.ts`, `src/world/litter.ts` |
| Reflejos en charcos y piedras sueltas | `src/world/puddles.ts`, `src/world/gravel.ts` |
| Camioneta con cuerda, marcas de derrape y polvo según el suelo | `src/world/cars.ts`, `src/world/fleet.ts`, `src/world/rope.ts`, `src/world/tracks.ts` |
| Cargas: torta, sacos de harina, globos, gallina, estanque, tablones, cajas apiladas y faroles | `src/vehicles/loads.ts`, `src/core/shapes/lantern.ts`, `src/data/cargo.ts` |
| Personas: cuerpos, ropa, peinados, sombreros y animaciones | `src/world/folk.ts`, `src/world/looks.ts`, `src/core/people/`, `src/core/shapes/loft.ts` |
| Humo, luz y pan de la panadería, y escena de entrega | `src/world/changes.ts`, `src/world/encounter.ts` |
| Trío del quiosco: contrabajo, acordeón, guitarra, gestos, banderines y mesa | `src/world/instruments.ts`, `src/world/play.ts`, `src/world/concert.ts`, `src/world/gathering.ts` |
| Faroles del camino al quiosco y vecinos que van a escuchar | `src/core/shapes/lantern.ts`, `src/world/lampway.ts`, `src/world/audience.ts` |
| Vals del quiosco, compuesto para el juego y sintetizado con Web Audio, y aplausos | `src/data/trio.ts`, `src/audio/trio.ts` |
| Portones de los atajos, sus tablas, astillas y letrero | `src/world/shortcuts.ts`, `src/data/shortcuts.ts` |
| Marcador de objetivo | `src/waypoint.ts` |
| Mapa, iconos SVG, interfaz y controles táctiles | `src/ui/`, `src/input/` |
| Ambiente: olas, arroyos, cascadas, árboles, aves, grillos, ranas, lluvia, molino, campanas, botes, ovejas, feria y autos, sintetizados con Web Audio | `src/audio/water.ts`, `trees.ts`, `birds.ts`, `night.ts`, `rain.ts`, `landmarks.ts`, `passing.ts` |
| Música del valle, seis arreglos sintetizados con Web Audio | `src/audio/music/` |
| Mañana en Villa Junco, Lluvia en el embarcadero y Subida al mirador. Grabaciones instrumentales originales generadas para App Rider con OpenAI Sound a partir de las muestras A, C y D del proyecto. Mismos derechos reservados que los demás recursos originales del equipo | `public/music/folk.mp3`, `public/music/rain.mp3`, `public/music/summit.mp3` |
| Vals del carrusel, melodía original del proyecto | `src/audio/carousel.ts` |
| Bicicleta y carga: cadena, piñón, frenos, marco, viento y golpes de la parrilla, sintetizados con Web Audio | `src/audio/bike.ts`, `src/audio/loads.ts` |
| Brisa, timbre, bocinas, motor, cuerda, portones y señales de entrega y choque sintetizados con Web Audio | `src/audio/synth.ts`, `src/audio/mix.ts` |
| Sonido de los pisos: rodado, juntas, piedras, hojas, tallos, derrape y agua, sintetizados con Web Audio | `src/audio/floors.ts`, `src/audio/ground.ts`, `src/audio/noise.ts`, `src/audio/voices.ts` |
| Pedido, nombres y textos | `src/data/`, `src/world/places.ts`, `src/ui/es.ts`, `src/input/data.ts` |

El prototipo usa fuentes del sistema. Salvo lo indicado abajo, no se han incorporado archivos de terceros.

## Recursos de terceros

| Recurso | Archivo | Fuente y licencia |
| --- | --- | --- |
| Personaje anterior de MPFB 2.0.18 (MakeHuman), conservado fuera del juego compilado | `src/vehicles/courier.glb` | [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Movimiento de reposo, caminata y carrera extraído del personaje CC0 de Quaternius, fuera del juego compilado | `src/vehicles/gait.ts` | [Poly Pizza](https://poly.pizza/m/gKLBoRsyKe), [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

## Motor de renderizado

[Three.js](https://github.com/mrdoob/three.js), incluidas las geometrías primitivas, RoundedBoxGeometry y BufferGeometryUtils, bajo [licencia MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE). Copia local en `node_modules/three/LICENSE`.
