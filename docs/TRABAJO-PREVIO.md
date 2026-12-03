# Trabajo previo dentro del evento

Este repositorio empezó el **26/11/2026**, dentro del período de Stellar Codember Perú. La primera idea fue otra: verificar el contenido de una evidencia antes de que un contrato de Stellar la use.

Ese enfoque incluía:
- un contrato de verificación con índice de confianza y fianza;
- un escrow de ejemplo;
- un módulo verificador en TypeScript;
- una extensión de navegador para analizar contratos.

El 3/12 pivotamos a la **garantía de alquiler en soles**, que resuelve un problema más concreto para Perú.

- **El código anterior no está en la rama principal**, para que el repositorio muestre un solo proyecto.
- **Sigue en el historial**, con la etiqueta [`trabajo-previo-verificacion`](https://github.com/jfacundoayala/fidedigno/tree/trabajo-previo-verificacion). Commits principales:
  - [`23893ae`](https://github.com/jfacundoayala/fidedigno/commit/23893ae): punto de partida (26/11);
  - [`e8f3e15`](https://github.com/jfacundoayala/fidedigno/commit/e8f3e15): contrato de verificación y escrow de ejemplo;
  - [`823d105`](https://github.com/jfacundoayala/fidedigno/commit/823d105): despliegue en Testnet de ese enfoque;
  - [`b160406`](https://github.com/jfacundoayala/fidedigno/commit/b160406): extensión, web e investigación.
- **La garantía no depende de ese código.** Se reutilizaron dos cosas:
  - `scripts/contratos.sh`, para compilar y probar con Docker;
  - el estilo de la web.

**Lo que se evalúa es la garantía de alquiler:** `contracts/garantia`, `contracts/pen-prueba`, `garantia-web` y `scripts/garantia-testnet.sh`.
