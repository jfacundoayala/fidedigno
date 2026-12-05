# Auditorías de Fidedigno

Antes de entregar pusimos a prueba Fidedigno con cinco revisiones independientes. Ninguna encontró una forma de robar ni de trabar el dinero de una garantía.

Versión revisada: `main` del 4/12/2026, con el contrato 0.4.0 desplegado y verificado en Testnet.

## Resumen

| Revisión | Qué miró | Resultado |
|---|---|---|
| **Devin** | Contrato, web, README y documentos. Corrió las pruebas y el build | Sin hallazgos críticos ni altos. Contrato **8.5/10** |
| **Stellar Raven** | Competencia en el ecosistema y lista de seguridad oficial de contratos Stellar | Ningún proyecto de garantías de alquiler en soles. El contrato cumple autorización, constructor, aritmética, almacenamiento y build verificado |
| **Revisión de código en dos ejes** | El contrato contra los estándares de seguridad de Stellar y contra la especificación del proyecto | Sin incumplimientos graves. Depósito, salida con dos firmas, devolución sin reclamo, reclamo firme, laudo y retiro funcionan como dice la especificación |
| **Interrogatorio de 95 preguntas** | Problema, negocio, contrato, uso de Stellar, presentación y escalabilidad, con la rúbrica del Codember | **82.5/100** |
| **Google PageSpeed y Cloudflare** | La web publicada | 100 en buenas prácticas y SEO, 98 en accesibilidad. Cloudflare sin riesgos y certificados al día |

## Pruebas

- **51 pruebas** de los contratos, 50 de la garantía y 1 de la canilla de soles de prueba.
- **43 pruebas** de la web sobre la lógica de cada paso, el modo demo y la bóveda.
- **CI en cada cambio** con las dos suites y el build. Todo en verde.
- **Código verificado** en stellar.expert y Stellar Lab (SEP-55), con el wasm atestado por GitHub Actions.

## Lo que confirmaron

- **Nadie tiene la llave.** No hay administrador ni forma de cambiar el contrato después de desplegado. Cada salida de dinero sigue una regla escrita en el código.
- **Nadie puede trabar el dinero callándose.** Cada estado tiene un plazo y una salida por defecto. Si nadie reclama, cualquiera puede devolver la garantía al inquilino y nadie lo puede frenar.
- **Solo se acepta el PEN.** El token queda fijo al desplegar y el contrato rechaza cualquier otro.
- **Lo que no se reclama vuelve enseguida.** En un reclamo, la parte no reclamada vuelve al inquilino en el mismo paso.
- **El árbitro tiene límites.** Decide entre cero y lo reclamado, nunca más, y si no resuelve a tiempo todo vuelve al inquilino.
- **Cada paso deja un evento público**, así la inmobiliaria y las partes pueden seguir la garantía en cualquier explorador.

## Lo que llevamos a la hoja de ruta

Las revisiones dejaron mejoras para la versión de mainnet. Están en [A dónde vamos](../README.md#a-dónde-vamos).

- Auditoría externa del contrato antes de mover soles reales.
- Pausa de emergencia y un plan ante cualquier congelamiento de fondos por parte del emisor.
- Plazos mínimos de 72 horas fijados en el contrato de mainnet.
- Tope por rubro, así ningún concepto se lleva más de lo que corresponde.
- Árbitros elegidos de una lista que las dos partes ven antes de firmar.
- Servicio que ejecuta solo la devolución al vencer el plazo.
