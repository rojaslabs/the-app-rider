# App Rider · fase 0

Con Node 24 y npm 11, desde la raíz:

```sh
npm ci
npx playwright install chromium --only-shell
npm run build
npm run lint
npm test
npm run test:e2e
npm run dev
```

Abre la URL de Vite y mueve el cubo con WASD o flechas. Playwright inicia su propio servidor en 127.0.0.1 puerto 5179. Sirve dist/ desde la raíz de un servidor estático.

Consulta [diseño](docs/GDD.md), [contratos](docs/integracion.md) y [convenciones](AGENTS.md).
