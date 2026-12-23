# Trabajo en App Rider

TypeScript estricto, nombres de código en inglés y textos visibles en español en src/data. Mantén commits pequeños por propósito. Pide al coordinador aprobación previa para dependencias y solicita cualquier cambio de contratos antes de depender de él.

- A mantiene src/vehicles, src/input y src/camera.
- B mantiene src/world salvo src/world/vista, a cargo del worker de paisaje lejano.
- C mantiene src/gameplay y src/data.
- D mantiene src/ui y src/audio.
- El coordinador mantiene src/core, ensamblado, HTML y configuración.

Lee docs/integracion.md y docs/GDD.md. Usa mocks estructurales de las otras áreas y evita importar sus implementaciones. Añade pruebas propias *.test.ts en tu módulo. El coordinador mantiene tests/unit y tests/e2e. Ejecuta build, lint, test y test:e2e según README. Informa rama, commits, archivos, comandos, resultados y pendientes. Registra recursos propios o CC0 en CREDITS.md con fuente y licencia.
