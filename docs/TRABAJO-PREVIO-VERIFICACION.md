# Fidedigno

Extensión de navegador para quienes construyen en Stellar. Mientras armás tu dApp, revisa los contratos inteligentes que usa y te avisa de los problemas antes de que los encuentre un usuario.

Incluye un contrato inteligente en Stellar que verifica la evidencia de un hito (por ejemplo, la foto de una entrega) antes de liberar un pago.

Proyecto para **Stellar Codember Perú 2026**.

> **Estado: en construcción.** Los dos contratos están implementados, probados y desplegados en Stellar Testnet. El módulo que calcula el índice de confianza está implementado y probado. La extensión detecta los contratos de una página, los analiza con datos de la red y muestra el informe.

| Contrato en Testnet | ID |
|---|---|
| Verificación | [`CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM`](https://stellar.expert/explorer/testnet/contract/CBHRZ6DBDJNG2T2D2DZCU2BLFI5664DWG5OAI5M33HUVEDO2CC6VNMBM) |
| Escrow de ejemplo | [`CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G`](https://stellar.expert/explorer/testnet/contract/CDHNNZMIFBYIIPCIRQVD4WC3BRWH6AMU5LHWPBXDM45JM7RJHYBAST3G) |

Recorrido completo con sus transacciones: [docs/evidencia/TESTNET.md](docs/evidencia/TESTNET.md).

## Problema
Quien construye una dApp se entera tarde de los problemas de los contratos que usa: uno que está por archivarse y va a encarecer la próxima llamada, un build que nadie puede comprobar, una sola cuenta que puede cambiar el código o una transacción que vence por la comisión. Esos datos son públicos, pero están repartidos y nadie los mira mientras programa.

## Solución
**La extensión.** Se activa sobre la página que estás construyendo. Detecta los contratos que aparecen en la página y en sus llamadas al RPC, lee sus datos en la red y muestra un panel con un índice de 0 a 100 y los avisos de cada uno:

| Aviso | Qué mira |
|---|---|
| Margen de cada acción | Con la huella de cada llamada, el dato que se archiva primero entre todos los que usa |
| Se archiva pronto | Días que le quedan a la instancia y al código del contrato |
| Usa datos archivados | Si la simulación marcó datos que la transacción tiene que restaurar |
| Build sin verificar | Si el programa desplegado se puede rastrear a un código público |
| Una cuenta puede cambiar el código | Función de actualización con una sola cuenta como administrador |
| Mucho error o poco uso | Invocaciones y errores registrados |
| Comisión base | Transacciones enviadas con la comisión mínima |
| No existe | ID que no está en Testnet ni en Mainnet |

La extensión solo lee: no firma, no pide wallet y no modifica las llamadas de la página. Corre sola en `localhost`; en cualquier otro sitio se activa recién cuando tocás su botón y aceptás el permiso para ese sitio.

Desde el Protocolo 23 un dato archivado no rompe la llamada: la red lo restaura dentro de la misma transacción y quien llama paga ese costo. Por eso los avisos de TTL hablan de costo y de margen, no de caída.

**El contrato de verificación.** Un contrato puede guardar la huella de un archivo y probar que no cambió, pero no puede saber si es una prueba válida. Fidedigno lo resuelve en tres pasos:

1. **Captura firmada con ancla de red.** La imagen se firma en el momento, junto con el hash de un ledger reciente de Stellar. El contrato comprueba esa firma.
2. **Índice de confianza de la evidencia (ICE).** Combina las señales como razones de verosimilitud, distingue una señal ausente de una en contra y limita el peso de las señales que dependen entre sí. Lo firma un verificador distinto de quien presenta la evidencia.
3. **Fianza proporcional y disputa.** Quien presenta la evidencia deposita una fianza que depende del ICE y del monto. Durante un plazo se puede disputar; quien pierde la disputa pierde su fianza.

La extensión y el contrato usan la misma fórmula para el índice:

```
odds   = Π_familias limitar( Π_señales LR , 1/20 , 20 )
ICE    = odds / (1 + odds)
fianza = máx( fianza_mínima , k × (1 − ICE) × monto )
```

Detalle, tabla de señales y ejemplos: [docs/MARCO-DE-VERIFICACION.md](docs/MARCO-DE-VERIFICACION.md).

## Alcance del prototipo
Objetivo para la entrega del 4/12/2026:

- [x] Contrato de verificación: roles, firma de la captura, fianza proporcional, plazo de disputa y consulta
- [x] Contrato de escrow de ejemplo que consulta el resultado antes de pagar
- [x] Despliegue en Stellar Testnet, con IDs y transacciones en `docs/evidencia/`
- [x] Pruebas automáticas de los contratos (21)
- [x] Módulo TypeScript con las reglas bloqueantes y el cálculo del ICE para **imágenes** (22 pruebas)
- [x] Página de captura firmada con ancla de red: huellas, ancla, ubicación opcional y firma
- [x] Extensión de navegador: detección de contratos, análisis, índice, vida útil de cada acción y panel (20 pruebas)
- [ ] Aviso en la extensión cuando un hito tiene evidencia sin verificar
- [ ] Envío de la evidencia al contrato desde la página
- [ ] Video de la demo

Queda fuera del prototipo: audio y video, varios verificadores con quórum, depósitos de verificador y árbitro, panel de árbitros, calibración de la tabla de señales, red principal y auditoría.

## Cómo ejecutarlo
**Extensión.** Requiere Node.js 24 o superior y Chrome 111 o superior.

```bash
cd extension
npm install
npm run build                       # arma la extensión en extension/dist
npm test                            # corre las 20 pruebas
npm run preview                     # página de ejemplo con el panel en http://localhost:5174
```

Para instalarla: abrí `chrome://extensions`, activá el modo de desarrollador, elegí "Cargar descomprimida" y seleccioná la carpeta `extension/dist`.

**Contratos.** Requiere Docker y Bash. No hace falta instalar Rust ni el CLI de Stellar.

```bash
bash scripts/contratos.sh test      # corre las 21 pruebas
bash scripts/contratos.sh build     # compila los .wasm en wasm/
bash scripts/contratos.sh script scripts/demo-testnet.sh   # despliega y recorre el flujo en Testnet
```

El último comando crea cuentas de prueba en Testnet. Sus claves quedan en un volumen de Docker, fuera del repositorio.

**Módulo de verificación.** Requiere Node.js 24 o superior. No tiene dependencias.

```bash
cd verificador
npm test                            # corre las 22 pruebas
```

**Página de captura.** Requiere Node.js 24 o superior.

```bash
cd web
npm install
npm run dev                         # abre la página en http://localhost:5173
```

Se puede firmar con una wallet o con una clave de prueba que la página genera en el momento y no guarda.

## Limitaciones
- Los índices estiman confianza con datos públicos; no prueban que un hecho haya ocurrido ni reemplazan una auditoría.
- La captura firmada prueba cuándo se firmó la imagen, no qué había delante de la cámara.
- Los valores de la tabla de señales son iniciales y no están calibrados con datos reales.
- El verificador y el árbitro son roles de confianza en el prototipo.
- El módulo no decodifica imágenes ni valida manifiestos C2PA: recibe los píxeles y el resultado de C2PA ya procesados.
- Este proyecto toma ideas de ALCOA+ y GAMP 5. No es una certificación ni una validación regulatoria.
- Solo Stellar Testnet y tokens de prueba.

## Documentación
| Documento | Contenido |
|---|---|
| [MARCO-DE-VERIFICACION.md](docs/MARCO-DE-VERIFICACION.md) | Captura firmada, ICE, fianza, disputa, reglas y niveles de riesgo |
| [ARQUITECTURA.md](docs/ARQUITECTURA.md) | Componentes, interfaz del contrato y diferencias con el marco |
| [evidencia/TESTNET.md](docs/evidencia/TESTNET.md) | Contratos desplegados y transacciones del recorrido |
| [INVESTIGACION-SIMILARES.md](docs/INVESTIGACION-SIMILARES.md) | Proyectos relacionados en Stellar y otras redes |
| [BACKLOG.md](docs/BACKLOG.md) | Plan de trabajo hasta la entrega |

## Hitos del evento
| Hito | Fecha (hora de Lima) |
|---|---|
| Registro del repositorio en el Hub | 25/11/2026 23:59 |
| Entrega final | 4/12/2026 23:59 |
| Demo Day (Lima) | 5/12/2026 |

## Autoría
- El código se escribe durante el período del evento (del 14/11 al 4/12/2026).
- No incorpora código previo ni de terceros. Cualquier reutilización futura se declarará con su origen y licencia.
- La documentación se preparó con asistencia de IA.

## Licencia
Pendiente de definir.
