# Integración prevista

Las firmas viven en src/core/contracts.ts y el bus síncrono en src/core/bus.ts. La escena jugable se ensambla en src/main.ts. La fase 1 implementa un pedido, sin transición al día 2. El coordinador inyecta un Bus compartido y las dependencias al construir los módulos.

## Fotograma

Origen en el centro del pueblo. Una unidad equivale a un metro. +X este, +Z sur, +Y arriba. Yaw cero mira al norte (−Z) y aumenta hacia el este en radianes. Velocidad en m/s, dt en segundos limitado a 0,05. El coordinador gestiona resize y añade World.root y Driver.model a la escena.

1. A combina teclado, mando y táctil en Input.sample. Throttle y steer van de −1 a 1, positivo para avanzar y girar a la derecha. Brake indica frenado.
2. Driver.step consulta Terrain. B devuelve altura en metros, superficie y posición permitida tras barrer un disco de radio en metros. La moto solo circula en street. La bici admite street, trail y offroad dentro del terreno firme y libre de obstáculos. Si blocked, A frena y emite collision con la posición al iniciar el contacto. A actualiza su modelo y devuelve Pose. La física integra en intervalos de hasta 1/120 s. Una pulsación breve en bici completa media vuelta de biela y sostener el control encadena pedaladas. En moto el acelerador aumenta gradualmente. DriveFeedback comunica al HUD y al audio el esfuerzo instantáneo de 0 a 1, el estado de frenado, la superficie y la pendiente longitudinal en metros de desnivel por metro horizontal. No se guarda entre sesiones.
3. El coordinador pasa Pose a Gameplay.updatePose y CameraRig.follow. B recibe en setDaylight la fracción de entregas del día completadas entre 0 y 1. La cámara sigue la cota del terreno y el repartidor apoya ambas ruedas en la misma malla mediante Terrain.height. El coordinador aplica el mismo valor de luz al cielo, a las montañas y al lago de createVista. El agua y las nubes se animan en segundos absolutos. El mapa de relieve se calcula al crear el HUD.

## Estado y eventos

C es dueño de Gameplay.state. D emite action desde controles y teléfono. El coordinador conecta action con dispatch. C valida interact por distancia al POI dentro de su radio, avanza de pickup a delivery y emite delivered al iniciar conversation. Al terminar el diálogo añade el pedido a completed y vuelve a idle o emite dayEnd al tercero. NextDay solo avanza hasta el día 3.

C emite changed con la instantánea tras cada transición, sin emitir por cada movimiento. D renderiza cada changed y actualiza posición y distancia en cada fotograma. El coordinador pausa la conducción con HUD.paused. El coordinador desbloquea el audio de D con unlock desde el primer gesto y escucha collision, delivered y dayEnd. Guarda las bajas que devuelve on y ejecútalas en dispose.

C proporciona catálogos por ID estable. PickupId y destinationId referencian POI de B, neighborId y dialogueId apuntan a los catálogos de C. Size cuenta plazas de carga. Start y next son claves de nodes. Choose usa índice desde cero, affinity suma puntos al vecino desde cero y next nulo termina la charla. C valida referencias y guarda SaveV1 en localStorage bajo app-rider tras transiciones. Load devuelve null ante datos ausentes, inválidos o de versión desconocida.

## Pruebas aisladas

A puede simular B con terreno plano sin obstáculos. B puede probar resolve con puntos literales. C usa StoragePort en memoria y POI fijos. D recibe una instantánea fija y eventos de un Bus local.

```ts
const flat: Terrain = {
  height: () => 0,
  surface: () => 'street',
  resolve: (_, to) => ({ position: to, blocked: false }),
}
```
