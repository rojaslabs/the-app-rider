# App Rider · Villa Junco

Prototipo de la fase 1. Hay un pedido en la mañana del día 1. Inés espera dos pancitos de anís en el embarcadero.

## Jugar

1. Abre el teléfono con **P**. Elige bici o moto y acepta el pedido.
2. Sigue recto hasta el círculo frente a Panadería Miga. Frena con **Espacio** y recoge con **E**.
3. Sigue la calle hasta el lago y gira a la derecha. La bici también puede tomar el sendero diagonal desde la panadería.
4. Pulsa **E** en el círculo del embarcadero. Elige una respuesta y termina la conversación.
5. Para probar la otra ruta o el otro vehículo, abre el teléfono y elige **Volver a jugar desde el inicio**. Esto reemplaza el guardado del prototipo.

## Explorar la pradera

Desde la salida pedalea recto hasta la cima. Al bajar verás la panadería a la izquierda. Frente al toldo hay un paso entre los cercos de la derecha. Gira allí en bici y cruza el pasto hasta los árboles. Puedes volver a la calle por el mismo paso o desviarte al sendero de grava.

La flecha junto al tipo de suelo indica si subes o bajas. El porcentaje mide la pendiente en la dirección en que miras. Suelta el acelerador o deja de pedalear en la bajada para sentir la gravedad. Al detenerte puedes descansar en la cuesta sin que el vehículo retroceda.

## Conducción

- **Bici**. Toca W o ↑ para dar una pedalada. Mantén pulsado para seguir pedaleando. Al soltar, el ciclista termina la pedalada y las ruedas siguen girando. La grava y el pasto ofrecen más resistencia y menos agarre que la calle.
- **Moto**. Mantén W o ↑ para acelerar progresivamente. Con un mando puedes dosificar el acelerador con RT.
- **Ambos vehículos**. Suelta para rodar por inercia, usa A/D o ←/→ para girar y Espacio para frenar. S o ↓ permite retroceder. El velocímetro indica la velocidad en km/h y la barra muestra el esfuerzo o el freno.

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

El build estático queda en `dist/`. Playwright arranca Vite en el puerto 5179 y guarda capturas de los recorridos en `test-results/`. Las pruebas de navegador incluyen los dos finales de conversación, persistencia, repetición, pantalla táctil y mando simulado.

Consulta el [diseño](docs/GDD.md), los [contratos](docs/integracion.md), las [convenciones](AGENTS.md) y los [créditos](CREDITS.md).
