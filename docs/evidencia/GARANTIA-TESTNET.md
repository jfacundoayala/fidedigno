# Evidencia en Testnet de la garantía de alquiler

| | |
|---|---|
| **Fecha** | 3/12/2026, hora de Lima (versión 0.3.0) |
| **Script** | [`scripts/garantia-testnet.sh`](../../scripts/garantia-testnet.sh), ejecutado con `bash scripts/contratos.sh script scripts/garantia-testnet.sh` |
| **Versión del contrato** | 0.3.0, revisada internamente y con herramientas (sin auditoría externa). El token y el plazo mínimo quedan fijos al desplegar (120 segundos en Testnet), el inquilino firma los términos completos, quien acepta una propuesta firma los mismos valores la huella del laudo o del acta queda guardada, las propuestas vencen y toda oferta de acuerdo abre la disputa. Incluye las correcciones de la auditoría de Devin |
| **Herramientas** | Rust 1.99.1 y Stellar CLI 30.0.1, fijados en `scripts/contratos.sh` y en el workflow de release |
| **Datos** | Todo es sintético (cuentas, PEN y hashes de archivos de ejemplo) |

## Contratos y cuentas

| Qué | ID | Explorador |
|---|---|---|
| Contrato de la garantía | `CDNRT73HQ4MXKNFL6ZUU4ESYMXYEC75FP6WODPCEGVFK4OYAFV6DGEW4` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDNRT73HQ4MXKNFL6ZUU4ESYMXYEC75FP6WODPCEGVFK4OYAFV6DGEW4) |
| SAC del PEN de prueba | `CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CAY3C6CMHGXCGRIBMOL7OFAGALTWRAIQXR7IODKSAVUS7L4MZPGVIDCZ) |
| Canilla de PEN de prueba (admin del SAC) | `CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD` | [stellar.expert](https://stellar.expert/explorer/testnet/contract/CDKJDZKAE3PDFQER6WH4X4JHE4RIOJVFI4QB4KPKWVROTBVO6ISEL7QD) |
| Emisor del PEN de prueba | `GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GB25IFHOLW3IIYW6UPJG7VKHCDPCCWMA27W2455JK5HVLUJPKE4HI4JF) |
| Propietario | `GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCL2VAK6DYWU7LJQMIGYMPRKNYITU2U2XXNUDXTXD4XY4OF6XQIPZXMJ) |
| Inquilino | `GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GCUF24B2PIUPYINBEJWU73QLVEAD3MC3RETY4EPPQMIOMBE2LCDXOF5A) |
| Árbitro | `GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU` | [stellar.expert](https://stellar.expert/explorer/testnet/account/GA6WU74MYMDAXDKSNYCPIPMZT2ZUTPL5JN7GOKSOHE7K5WTB6ZDWKNCU) |

### El código desplegado es el de este repositorio

| Prueba | Resultado |
|---|---|
| Build atestado (SEP-55) | El workflow `.github/workflows/release.yml` compila el contrato en GitHub Actions, publica el [release v0.3.0](https://github.com/jfacundoayala/fidedigno/releases/tag/v0.3.0) y firma una atestación de origen. `gh attestation verify` la valida contra este repositorio |
| Hash del wasm | `0086968089a7cf7c36dfb3fe8889eabba74f43fa0df6bd734105ba7893394314` en el release, en la red y en la compilación local con `scripts/contratos.sh` |
| Stellar Lab | La [ficha del contrato](https://lab.stellar.org/r/testnet/contract/CDNRT73HQ4MXKNFL6ZUU4ESYMXYEC75FP6WODPCEGVFK4OYAFV6DGEW4) muestra "Verified Build" y enlaza el código fuente `jfacundoayala/fidedigno` |
| stellar.expert | Recibió el aviso de verificación desde GitHub Actions (respuesta `{"ok":1}` en Testnet y mainnet). Al 3/12/2026 su ficha sigue en "unverified" porque ese servicio no está procesando validaciones por ahora, según la documentación de Stellar |

## Caso 1. Salida anticipada con dos firmas, reclamo con prueba, disputa y laudo

El propietario pide una garantía de dos rentas, S/ 6,712.00 con una renta de S/ 3,356.00. El contrato de alquiler termina dentro de un año.

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 1 con el hash del contrato de alquiler y del acta de entrada | Evento `Creada` | [697a85de…](https://stellar.expert/explorer/testnet/tx/697a85de054e58721299afa56d791903dd4b1090e96888a73980de9d1c96ac8b) |
| 2 | El inquilino **firma los términos completos** (con la misma acta) y deposita S/ 6,712.00 | Transferencia al contrato y evento `Depositada` | [52f3983b…](https://stellar.expert/explorer/testnet/tx/52f3983b13fa4cf47adaa8013ed46e2efa95d882a47c93772df44c017a40ee7a) |
| 3 | El inquilino **propone** la salida anticipada con el acta de salida | Evento `SalidaPropuestaEv`. **Todavía no hay salida porque falta la otra firma** | [aef59f90…](https://stellar.expert/explorer/testnet/tx/aef59f906dc518655aa1cba4a03fc2d301c71ab030ffea466d28223a3e8e31c3) |
| 4 | El propietario **confirma** la salida firmando el mismo hash de acta | Evento `Salida`. Empieza la ventana de reclamo | [50d7d9a7…](https://stellar.expert/explorer/testnet/tx/50d7d9a7d0f1f35900c790b889edd468f68f34e64734bc2edbbbd7048dcb008b) |
| 5 | El propietario reclama S/ 620.00 en tres rubros con prueba (daños S/ 380.00, limpieza S/ 120.00 y servicios S/ 120.00) | **S/ 6,092.00 vuelven al inquilino en la misma transacción.** Evento `Reclamo` | [8b40ba1c…](https://stellar.expert/explorer/testnet/tx/8b40ba1c59c2cab9454749a239afcf2f835730514ee28ba821b26c8f692fd6a2) |
| 6 | El inquilino disputa el reclamo | Evento `Disputa` | [63aa45fe…](https://stellar.expert/explorer/testnet/tx/63aa45fe18170eec9cebe7f6c7df606f38910156e47da7b9ad0d5804974cf7a1) |
| 7 | El árbitro laudea S/ 300.00 para el propietario | S/ 300.00 al propietario y S/ 320.00 al inquilino. Evento `Cerrada` (motivo `Laudo`) con la huella del laudo | [9370108f…](https://stellar.expert/explorer/testnet/tx/9370108f070fa2fdd43df773ca3849352fba767ddea8333296bc8bed7852a3da) |

Según `obtener --id 1`, la garantía quedó cerrada con S/ 300.00 para el propietario y S/ 6,412.00 para el inquilino. Su campo `hash_cierre` guarda la huella del laudo, `721f428b…c338`, la misma que trae el evento `Cerrada`.

## Caso 2. Devolución automática

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El propietario crea la garantía N.º 2 | Evento `Creada` | [1978a34a…](https://stellar.expert/explorer/testnet/tx/1978a34a47065efdd0a455e5fa7c89e59a6f1d9b79ee81a9fdd7f684ea471677) |
| 2 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [27ccfef4…](https://stellar.expert/explorer/testnet/tx/27ccfef41fbc1752b985be1278664e97670c524e75ab80418e6063ea58637376) |
| 3 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [bdd2e446…](https://stellar.expert/explorer/testnet/tx/bdd2e446844db418eb0535ff967ec4578564e18a0486a02ce596a319d9133625) |
| 4 | El propietario confirma la salida | Evento `Salida` | [514ce59d…](https://stellar.expert/explorer/testnet/tx/514ce59d46b2917fb1a555c58c8a235675f315f20a61657a9ea3a3963f79b1d2) |
| 5 | **El propietario no reclama.** Vencida la ventana de 180 segundos, **un tercero** (la cuenta del emisor, que no es parte) ejecuta `devolver_sin_reclamo` | **S/ 6,712.00 (el 100%) vuelven al inquilino.** Evento `Cerrada` (motivo `SinReclamo`) | [e39595a4…](https://stellar.expert/explorer/testnet/tx/e39595a405d93de352c237171db7fcf22a6120a6a66f8c1bbdbe5cbb7b9e917e) |

## Caso 3. Reclamo, disputa y acuerdo de conciliación

| # | Paso | Resultado | Transacción |
|---|---|---|---|
| 1 | El inquilino pide más PEN de prueba a la canilla | Evento `mint` | [69360c65…](https://stellar.expert/explorer/testnet/tx/69360c652390d9b80ac8310d2b0b9856fb2aeb0179546946599c29b4a93b28dd) |
| 2 | El propietario crea la garantía N.º 3 | Evento `Creada` | [1e3142c3…](https://stellar.expert/explorer/testnet/tx/1e3142c35e8f18e0ab0671268396de977190970936e4caa19a8fa07beafb9507) |
| 3 | El inquilino firma los términos y deposita S/ 6,712.00 | Evento `Depositada` | [b2776b79…](https://stellar.expert/explorer/testnet/tx/b2776b795e2ac26241f7afa2fa3f61e6754be07333571a15a9a1f6b96cb6a574) |
| 4 | El inquilino propone la salida | Evento `SalidaPropuestaEv` | [42caeeb1…](https://stellar.expert/explorer/testnet/tx/42caeeb1144583d145f1f94f572e555f9fb49c6fb41bdad67ed2f6051c7cb520) |
| 5 | El propietario confirma la salida | Evento `Salida` | [c14b0c51…](https://stellar.expert/explorer/testnet/tx/c14b0c516928c31032f2b078aa5fcba0a387a9e185f1d856ba6fc9cdb3a37aaf) |
| 6 | El propietario reclama S/ 1,000.00 de renta impaga, con prueba | **S/ 5,712.00 vuelven al inquilino en el acto.** Evento `Reclamo` | [2973e405…](https://stellar.expert/explorer/testnet/tx/2973e405221261a5a3074bde47bcf1b06e57bd549a7c44b9c4a5e13f1c8579fe) |
| 7 | El inquilino disputa | Evento `Disputa` | [0509a1f5…](https://stellar.expert/explorer/testnet/tx/0509a1f57239e6e48eaaba2819543c9cb3cfd32692eafbe483fda8caf5f8b927) |
| 8 | El inquilino propone **S/ 500.00 para el propietario**, con el hash del acta de conciliación | Evento `AcuerdoPropuesto` | [4a302313…](https://stellar.expert/explorer/testnet/tx/4a302313324c93a8b7a49416224cda7809eba25270e67bfb23e43ded4f15c89e) |
| 9 | El propietario acepta **el mismo monto y el mismo hash** | S/ 500.00 al propietario y S/ 500.00 al inquilino. Evento `Cerrada` (motivo `Acuerdo`) | [0396613a…](https://stellar.expert/explorer/testnet/tx/0396613ab88bcf88c953ebe748f74f1ad8656ab2bd1a3ce6336059eaf2be468d) |

## Historial verificable
Después de los tres casos, cualquiera puede consultar `historial(cuenta)`.

| Cuenta | como_inquilino | como_dueno | devueltas_completas | con_reclamo | disputas |
|---|---|---|---|---|---|
| Inquilino | 3 | 0 | 1 | 0 | 2 |
| Propietario | 0 | 3 | 0 | 2 | 2 |

## Transacciones de preparación
La canilla, el SAC y el emisor del PEN de prueba se reutilizan de un despliegue anterior. El contrato de la garantía es nuevo, se desplegó con el wasm del release v0.3.0 y recibe en el constructor el SAC del PEN y el plazo mínimo.

| Qué | Transacción |
|---|---|
| Subida del wasm de la garantía | [51f1619b…](https://stellar.expert/explorer/testnet/tx/51f1619b7e98a3e8daa6f7759b0780d4b2ebcffc14d8036d47a19d1ccdc2491d) |
| Despliegue de la garantía (con el token y el plazo mínimo en el constructor) | [91e6461e…](https://stellar.expert/explorer/testnet/tx/91e6461e12c4500d8cd659c6b5341f3b0717d6dcf3c78b5f6172ff16aa88854a) |
| Líneas de confianza y PEN de prueba para las partes | [90a603d7…](https://stellar.expert/explorer/testnet/tx/90a603d7992971babd8e2f0877202cb5642c4cc1ab1f511a660b5c5395840e53) |
