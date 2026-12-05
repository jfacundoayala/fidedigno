# Trabajo previo dentro del evento

Este repositorio nació el **26/11/2026**, dentro del período de Stellar Codember Perú, con otra propuesta. Buscaba verificar el contenido de una evidencia antes de que un contrato de Stellar la utilizara.

Ese primer enfoque tenía un contrato de verificación con índice de confianza y fianza, un escrow de ejemplo, un módulo verificador en TypeScript y una extensión de navegador para analizar contratos.

El 3/12 cambiamos de rumbo hacia la **garantía de alquiler en soles**, un problema más concreto para Perú.

## Dónde quedó ese código

- **Fuera de la rama principal**, para que el repositorio muestre un único proyecto.
- **En el historial**, con la etiqueta [`trabajo-previo-verificacion`](https://github.com/jfacundoayala/fidedigno/tree/trabajo-previo-verificacion).

| Commit | Contenido |
|---|---|
| [`23893ae`](https://github.com/jfacundoayala/fidedigno/commit/23893ae) | Punto de partida (26/11) |
| [`e8f3e15`](https://github.com/jfacundoayala/fidedigno/commit/e8f3e15) | Contrato de verificación y escrow de ejemplo |
| [`823d105`](https://github.com/jfacundoayala/fidedigno/commit/823d105) | Despliegue en Testnet de ese enfoque |
| [`b160406`](https://github.com/jfacundoayala/fidedigno/commit/b160406) | Extensión, web e investigación |

## Qué se reutilizó

La garantía no depende de ese código. Solo se aprovecharon `scripts/contratos.sh`, para compilar y probar con Docker, y el estilo base de la web.

**Lo que se evalúa es la garantía de alquiler**, es decir `contracts/garantia`, `contracts/pen-prueba`, `garantia-web` y `scripts/garantia-testnet.sh`.
