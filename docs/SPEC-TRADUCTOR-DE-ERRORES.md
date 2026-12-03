# SPEC: traductor de errores en vivo

| | |
|---|---|
| Producto | Fidedigno, extensión de navegador para quien construye sobre Stellar |
| Versión objetivo | 0.2.0 |
| Estado | Aprobado el 27/11/2026. Casos 1 a 4 hechos y probados en la página de prueba. Falta la prueba en Chrome real |
| Fecha | 26/11/2026 |
| Entrega | Stellar Codember Perú 2026, 4/12/2026 23:59 (hora de Lima) |

## 1. Resumen

Cuando una llamada a un contrato falla, el desarrollador recibe un código como `HostError: Error(Contract, #3)`. Para saber qué significa tiene que abrir el código del contrato, o copiar la transacción y pegarla en otra herramienta.

Esta función hace que Fidedigno muestre, en el mismo momento y en la misma página, **qué falló, en qué contrato, por qué y qué hacer**. No pide configuración: la extensión ya observa las llamadas que la página le hace al RPC.

## 2. Problema y evidencia

**El dato central se comprobó hoy contra Testnet**, con el escrow de ejemplo del repo (`CDHN…ST3G`) y una llamada a `release` sin fondos:

| Lo que devuelve la red | Lo que necesita leer el dev |
|---|---|
| `HostError: Error(Contract, #3)` | `NotFunded`: el escrow todavía no recibió los fondos |

La respuesta de la simulación trae todo lo necesario para traducir, sin adivinar:

- El campo `error` con el tipo y el número del error.
- Los eventos de diagnóstico, que dicen **qué contrato** lo emitió. Esto importa cuando un contrato llama a otro.
- La interfaz publicada del contrato, que relaciona cada número con su nombre (`1=InvalidAmount`, `2=NotCreated`, `3=NotFunded`, …).

**Evidencia del dolor** (ver `INVESTIGACION-REDES-2026-11-26.md`, sección 3):

- 140 issues de GitHub de 2025–2026 mencionan `Error(Contract`. Es el conteo más alto entre los dolores que la extensión puede atender.
- Límite de ese dato: es un conteo por palabra clave, con ruido. La mayoría de los issues los abrieron mantenedores y parte ya se resolvió en la CLI, el SDK y el Lab.
- No se encontró ninguna extensión de navegador para desarrolladores de Stellar. La búsqueda interna de la tienda de Chrome no se pudo revisar.

**Lo que ya existe:** Stellar Lab traduce errores, pero a mano: hay que copiar la transacción y pegarla. Fidedigno lo hace solo, en la página que el dev está construyendo.

## 3. Usuario

El desarrollador individual que arma una dApp sobre Stellar: primerizo, o que trabaja solo, y que prueba en `localhost` contra Testnet. No tiene equipo a quien preguntarle ni tiempo para aprender a leer XDR.

## 4. Objetivos y límites

**Objetivos**

1. Traducir toda falla de simulación o de envío que la extensión vea, en menos de 2 segundos.
2. Nombrar el error con las palabras del propio contrato, no con un número.
3. Decir qué contrato falló y en qué función.
4. Proponer un paso concreto para resolverlo cuando la causa es conocida.
5. No inventar: si no se puede traducir, mostrar el código original y decirlo.

**Fuera de alcance en esta versión**

- Detectar que la wallet y la dApp están en redes distintas.
- Avisar de trustlines faltantes antes de enviar.
- Corregir la transacción o reenviarla. Fidedigno solo observa.
- Explicaciones generadas con IA.
- Otros navegadores que no sean Chrome.

## 5. Qué se traduce

| # | Situación | De dónde sale el dato | Qué muestra el panel |
|---|---|---|---|
| 1 | Error propio del contrato en la simulación | Campo `error`, eventos de diagnóstico e interfaz del contrato | Nombre del error, su descripción si el contrato la publicó, contrato y función |
| 2 | Error del entorno en la simulación (autorización, datos, límites) | Campo `error`: tipo y código | Causa en claro y paso sugerido |
| 3 | La red rechaza el envío | `sendTransaction` con estado `ERROR` y su `errorResultXdr` | Código del rechazo en claro (secuencia, comisión, vencimiento, firma) |
| 4 | La transacción entra y falla al ejecutarse | `getTransaction` con estado `FAILED` y su `resultXdr` | Código de la operación, y los casos 1 o 2 si hay eventos de diagnóstico |

**Tabla inicial de errores del entorno (caso 2)**

| Tipo y código | Texto para el dev | Paso sugerido |
|---|---|---|
| `Auth, InvalidAction` | Falta la firma de una dirección que el contrato exige | Revisar quién llama a `require_auth` y firmar esa autorización |
| `Storage, MissingValue` | El contrato buscó un dato que no existe | Revisar si falta inicializar o crear ese dato antes |
| `Storage, ExceededLimit` | La llamada toca datos que no declaró | Volver a simular y usar la huella que devuelve la simulación |
| `Budget, ExceededLimit` | La llamada supera el límite de cómputo o memoria | Dividir la operación o reducir el trabajo por llamada |
| `WasmVm, InvalidAction` | El contrato se detuvo por un `panic` o un `unwrap` | Revisar esa función: conviene devolver un error con nombre |
| `Value, InvalidInput` | Un argumento tiene un tipo o un formato que el contrato no acepta | Comparar los argumentos con la interfaz del contrato |
| Cualquier otro | Código original, sin traducir | Enlace a la documentación de errores |

**Tabla inicial de rechazos y fallas (casos 3 y 4)**

| Código | Texto para el dev |
|---|---|
| `txBAD_SEQ` | El número de secuencia no coincide: hay que volver a leer la cuenta antes de armar la transacción |
| `txINSUFFICIENT_FEE` | La comisión no alcanza |
| `txTOO_LATE` | La transacción venció antes de entrar |
| `txBAD_AUTH` | Falta una firma o se firmó para otra red |
| `txNO_ACCOUNT` | La cuenta de origen no existe en esta red |
| `txINSUFFICIENT_BALANCE` | La cuenta no tiene saldo para la comisión |
| `txSOROBAN_INVALID` | Los datos de recursos de la transacción no son válidos: hay que simular antes de enviar |
| `INVOKE_HOST_FUNCTION_TRAPPED` | El contrato falló al ejecutarse |
| `INVOKE_HOST_FUNCTION_RESOURCE_LIMIT_EXCEEDED` | Usó más recursos que los declarados |
| `INVOKE_HOST_FUNCTION_ENTRY_ARCHIVED` | Usa datos archivados: hay que restaurarlos antes |
| `INVOKE_HOST_FUNCTION_INSUFFICIENT_REFUNDABLE_FEE` | La comisión de recursos no alcanza para el alquiler o los eventos |

Los textos de ambas tablas se confirman contra la documentación oficial y el código del entorno antes de publicarlos. Ninguno se da por bueno de memoria.

## 6. Experiencia en el panel

Una sección nueva, **Fallas**, arriba de los contratos. Cada falla ocupa una tarjeta:

```
✕  release · Escrow CDHN…ST3G                         hace 3 s
   NotFunded  (error 3 del contrato)
   El contrato publicó este nombre para el error 3.
   ▸ Ver el error original

✕  fund · Escrow CDHN…ST3G                            hace 1 min
   Falta la firma de una dirección que el contrato exige
   Qué hacer: revisar quién llama a `require_auth` y firmar esa autorización.
   ▸ Ver el error original
```

Reglas:

- El panel se abre solo cuando llega la primera falla de la página. Después respeta lo que el dev elija.
- Se guardan las últimas 10 fallas de la pestaña. Las repetidas se agrupan con un contador.
- "Ver el error original" muestra el texto sin tocar, con un botón para copiarlo.
- "Qué hacer" solo aparece si la causa está en las tablas. Para un error propio del contrato se muestra la descripción que publicó su autor; si no publicó ninguna, solo el nombre.
- Si no hay traducción, la tarjeta dice "Sin traducción para este código" y muestra el original.

## 7. Diseño técnico

**Flujo** (el que ya existe, con un paso más):

```
página → injected.ts → content.ts → background.ts → tracker.ts → panel.ts
         (copia la      (límites)    (decodifica y   (lleva la     (muestra)
          respuesta)                  traduce)        cuenta)
```

**Cambios por archivo**

| Archivo | Cambio |
|---|---|
| `src/injected.ts` | Hoy solo copia la respuesta de `simulateTransaction`. Suma `sendTransaction` y `getTransaction`. Para `getTransaction`, que la página repite muchas veces, solo avisa si la respuesta contiene `"FAILED"`. |
| `src/core/errors.ts` (nuevo) | Funciones puras: leer el campo `error`, leer los eventos de diagnóstico, decodificar los resultados en XDR y aplicar las tablas de la sección 5. Sin acceso a la red. |
| `src/core/analyze.ts` | Ya lee la interfaz del contrato (`contract.Spec.fromWasm`). Expone los casos de error (`errorCases()`), con la misma caché de 5 minutos. |
| `src/core/detect.ts` | `RpcObservation` suma una lista de fallas. |
| `src/tracker.ts` y `src/panel.ts` | Lista de fallas y sección nueva. |
| `preview/` | Un botón por cada caso, para probar sin wallet. |
| `test/errors.test.ts` (nuevo) | Pruebas con respuestas reales guardadas. |

**Tipo de dato nuevo**

```ts
interface Failure {
  readonly id: string;           // para agrupar repetidas
  readonly method: "simulate" | "send" | "execute";
  readonly contractId?: string;  // contrato que emitió el error
  readonly action?: string;      // función llamada
  readonly code: string;         // p. ej. "Contract #3" o "txBAD_SEQ"
  readonly title: string;        // qué pasó: "NotFunded" o el texto de la tabla
  readonly explanation?: string; // descripción que publicó el contrato
  readonly fix?: string;         // paso sugerido, si la causa es conocida
  readonly hostMessage?: string; // mensaje que agrega la red, en inglés
  readonly raw: string;          // error original, sin tocar
}
```

**Decisiones**

- **Sin permisos nuevos.** La interfaz del contrato se lee del mismo RPC que la extensión ya usa.
- **Contratos sin interfaz.** Los contratos de activos de Stellar no publican interfaz porque son parte de la red. Sus errores se traducen con una tabla fija, que se arma leyendo el código del entorno. Si no se llega a confirmar esa tabla, se muestra el código original.
- **Llamadas entre contratos.** El contrato que se muestra es el del evento de diagnóstico con el error, no el que llamó la página.
- **Solo observa.** No se modifica ninguna llamada ni respuesta. La página recibe su respuesta intacta, como hoy.

## 8. Privacidad y seguridad

- Nada sale del navegador, salvo las consultas al RPC público de Stellar que la extensión ya hace.
- No se guardan transacciones ni direcciones en disco. Las fallas viven en la memoria de la pestaña.
- Todo texto que venga de la red o del contrato (nombres y descripciones de errores) se inserta como texto, nunca como HTML.
- Se mantienen los límites actuales: 200.000 caracteres por mensaje y 20 mensajes cada 10 segundos por página.
- La extensión sigue activa solo en `localhost`, y en otro sitio solo si el dev la activa ahí.

## 9. Criterios de aceptación

La función está terminada cuando se cumplen todos:

| # | Criterio | Cómo se verifica |
|---|---|---|
| 1 | `release` sin fondos sobre el escrow de Testnet muestra `NotFunded` con el contrato y la función | Prueba automática con la respuesta guardada, y a mano en Chrome |
| 2 | Un error de un contrato llamado por otro se atribuye al contrato correcto | Prueba automática con el escrow llamando al contrato de verificación |
| 3 | Cada fila de las tablas de la sección 5 tiene una prueba | `npm test` |
| 4 | Un código desconocido muestra el original y no rompe el panel | Prueba automática |
| 5 | Una respuesta mal formada o enorme no rompe la página ni el panel | Prueba automática |
| 6 | La página recibe su respuesta sin cambios en los tres métodos | Prueba automática sobre `injected.ts` |
| 7 | La tarjeta aparece en menos de 2 segundos desde la falla | Medición a mano en Chrome |
| 8 | Funciona con la extensión cargada en Chrome real, en una dApp en `localhost` | Captura de pantalla en `docs/evidencia/` |
| 9 | `npm run build` y `npm test` pasan | Salida de ambos comandos |

## 10. Plan

| Fecha | Trabajo | Resultado |
|---|---|---|
| 27/11 | `core/errors.ts` con los casos 1 y 2, y sus pruebas | Criterios 1, 2 y 4 |
| 28/11 | Casos 3 y 4, captura de `sendTransaction` y `getTransaction` | Criterios 3, 5 y 6 |
| 29/11 | Panel: sección Fallas y página de prueba | Demo en la página de prueba |
| 30/11 | Prueba en Chrome real con una dApp de ejemplo | Criterios 7 y 8 |
| 1/12 | README: qué hace, cómo instalarla, integrantes, licencia, código previo declarado | Repo listo para leer |
| 2/12 | Video de hasta 3 minutos y pitch | Material de entrega |
| 3/12 | Margen para arreglos | — |
| 4/12 | Entrega en APEX | — |

Cada día cierra con un commit propio, previa aprobación. Las bases piden historial de commits dentro del período.

## 11. Demo para el jurado

1. Una dApp en `localhost` llama a `release` y falla. La consola muestra `Error(Contract, #3)`.
2. Se abre el panel de Fidedigno solo: `NotFunded`, en el escrow y en la función `release`.
3. El dev llama a `fund`, repite, y la llamada pasa.
4. Segundo caso: una transacción sin la firma que exige el contrato. El panel dice qué autorización falta.

Dura menos de un minuto y no necesita explicación previa.

## 12. Relación con la rúbrica

| Criterio | Peso | Qué aporta esta función |
|---|---|---|
| Uso de Stellar | 25 % | Lee simulaciones, resultados en XDR, eventos de diagnóstico e interfaces de contratos, sobre contratos propios en Testnet |
| Funcionalidad y calidad técnica | 25 % | Núcleo de funciones puras con pruebas sobre respuestas reales |
| Problema e impacto | 20 % | Dolor medido, y útil para cualquier participante de un hackathon de Stellar |
| Innovación | 15 % | No se encontró otra extensión de navegador para desarrolladores de Stellar |
| Presentación y experiencia | 15 % | La demo se entiende sin saber qué es XDR |

## 13. Riesgos

| Riesgo | Qué se hace |
|---|---|
| Un texto de las tablas es incorrecto y confunde | Cada texto se confirma con la documentación o el código antes de publicarlo. Siempre se puede ver el error original |
| El formato del campo `error` cambia con un protocolo nuevo | El análisis vive en un solo archivo, con pruebas sobre respuestas guardadas. Si no reconoce el formato, muestra el original |
| El RPC que usa la dApp no devuelve eventos de diagnóstico | Se traduce con el campo `error` solo, y se atribuye al contrato que llamó la página |
| La extensión nunca se probó cargada en Chrome real | Es el trabajo del 30/11. Si falla, hay dos días de margen |
| El plan no entra en el tiempo | Orden de recorte: caso 4, tabla de contratos de activos, agrupado de repetidas. Los casos 1 y 2 no se recortan |

## 14. Sostenibilidad

- **Costo de operación: cero.** No hay servidores. Todo corre en el navegador del dev.
- **Mantenimiento:** una persona. El trabajo recurrente es revisar las tablas cuando cambia el protocolo.
- **Ingresos:** esta función no se cobra. El camino investigado es por fondos: el premio del Codember, después un Instaward a través del capítulo local, y después el fondo comunitario de Stellar, que financió 49 herramientas para desarrolladores entre las rondas 33 y 45.

## 15. Decisiones pendientes

1. **Idioma del panel.** Hoy está en español. Los textos pueden quedar en español, o sumar inglés para llegar a más desarrolladores. Recomendación: español para el Codember, con los textos en un solo archivo para traducirlos después.
2. **Apertura automática del panel** ante la primera falla. Recomendación: sí, es lo que hace visible la función.
3. **Licencia del repo.** Recomendación: MIT.
4. **Commits diarios.** Hace falta el visto bueno para empezar a subir el trabajo de la extensión, que hoy no está en el repo.
