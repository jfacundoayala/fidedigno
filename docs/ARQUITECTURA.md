# Arquitectura

```mermaid
flowchart LR
  E[Emisor] -->|captura firmada con ancla de red| V[Verificador<br/>módulo TypeScript]
  V -->|rechazada| X[Sin pago]
  E -->|firma + fianza| C[(Contrato de verificación)]
  V -->|firma del resultado| C
  D[Contraparte] -->|disputa con fianza| C
  A[Árbitro registrado] -->|resolución| C
  S[Escrow de ejemplo] -->|require_verified_for| C
```

## Componentes
| Componente | Entorno | Responsabilidad | Estado |
|---|---|---|---|
| Contrato de verificación ([código](../contracts/verificacion/src/lib.rs)) | Testnet | Roles, política por nivel, firma de la captura, fianza proporcional, plazo, disputa y consulta | Implementado y desplegado |
| Escrow de ejemplo ([código](../contracts/escrow-ejemplo/src/lib.rs)) | Testnet | Consulta el contrato de verificación antes de liberar un pago | Implementado y desplegado |
| Módulo de verificación ([código](../verificador/src)) | Verificador, fuera de la red | Huellas, firma de la captura, reglas bloqueantes y cálculo determinista del ICE | Implementado |
| Página de captura ([código](../web/src/main.ts)) | Dispositivo del emisor | Toma la imagen, calcula las huellas, incluye el ancla de red y firma el registro. La imagen no sale del dispositivo | Implementada. Falta el envío al contrato |

Los contratos están escritos en Rust con `soroban-sdk` 30. IDs y transacciones: [evidencia/TESTNET.md](evidencia/TESTNET.md).

## Interfaz del contrato de verificación
| Función | Quién firma | Descripción |
|---|---|---|
| `register_issuer(issuer, capture_key)` | Admin | Alta de emisor, con la clave pública con la que firma sus capturas |
| `register_verifier(verifier)` | Admin | Alta de verificador |
| `register_arbiter(arbiter)` | Admin | Alta de árbitro |
| `set_policy(level, policy)` | Admin | Política de un nivel: ICE mínimo, plazo, `k`, fianza mínima y si exige captura firmada |
| `submit(hash, issuer, verifier, amount, level, result, anchor_ledger, capture)` | Emisor y verificador | Registra la evidencia y retiene la fianza. Falla si las dos cuentas son la misma, si el ICE es menor al mínimo del nivel, si el ancla está fuera de margen, si la huella ya se envió, si la firma de la captura no es válida o si el nivel exige captura y no se envió |
| `dispute(hash, challenger)` | Quien disputa | Deposita una fianza igual. Solo con el plazo abierto |
| `resolve(hash, arbiter, valid)` | Árbitro | El árbitro no puede ser parte. Quien gana recibe las dos fianzas |
| `finalize(hash)` | Nadie | Vencido el plazo sin disputa, marca la evidencia como verificada y devuelve la fianza |
| `require_verified(hash, min_level) -> bool` | Nadie | `true` solo si la evidencia está verificada con ese nivel o uno mayor |
| `require_verified_for(hash, issuer, min_level, min_amount) -> bool` | Nadie | Además exige que la evidencia sea de `issuer` y por un monto igual o mayor. Es la consulta que tiene que usar un escrow |
| `get(hash)`, `get_policy(level)` | Nadie | Lectura |

`result` contiene el ICE en puntos básicos, la huella de las señales y la versión de reglas. `capture` es opcional y contiene la firma del emisor y la huella de los datos de la captura que el contrato no usa.

`require_verified_for` existe para que una evidencia verificada por un monto chico, con una fianza chica, no habilite un pago grande.

## Firma de la captura
El emisor firma un texto de cinco líneas:

```
fidedigno:captura:v2
<huella SHA-256 de la imagen, en hexadecimal>
<número del ledger ancla>
<huella de los demás datos de la captura, en hexadecimal>
<dirección del emisor>
```

Se firma como indica [SEP-53](https://github.com/stellar/stellar-protocol/blob/master/ecosystem/sep-0053.md), que es lo que hacen las wallets al firmar un mensaje. El módulo de verificación y el contrato arman el mismo texto. El contrato lo reconstruye con los datos del envío y comprueba la firma con `ed25519_verify` contra la clave registrada del emisor, de modo que una firma hecha para otra imagen, otro ledger u otro emisor no sirve.

Una prueba de cada lado comprueba el mismo caso con el mismo resultado, para que los dos no se desalineen.

## Diferencias con el marco
El contrato implementa una versión reducida de [MARCO-DE-VERIFICACION.md](MARCO-DE-VERIFICACION.md):

| En el marco | En el contrato |
|---|---|
| Verificador y árbitro con depósito | Se registran sin depósito |
| Disputa de cálculo y disputa de hecho | Un solo tipo de disputa, que resuelve el árbitro |
| Comisión del árbitro | No hay comisión |
| El ancla es el hash de un ledger | El contrato comprueba que el número de ledger sea reciente. El hash lo tiene que comprobar el verificador fuera de la red |
| Huella perceptual, hash del ancla y ubicación | El contrato recibe solo su huella. El contenido lo comprueba el verificador fuera de la red |

## Decisiones pendientes
- Almacenamiento de la imagen fuera de la red y acceso de las partes durante el plazo.
- Biblioteca para la huella perceptual y umbral de similitud.
- Cómo liga un escrow la evidencia con un hito concreto. Hoy una misma evidencia podría usarse en dos escrows del mismo beneficiario.
